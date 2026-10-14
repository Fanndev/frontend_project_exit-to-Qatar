"""Temporary HTTP server for FE acceptance tests; never uses the application DB."""
import json
import logging
import os
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch
from wsgiref.simple_server import WSGIRequestHandler, make_server

run = os.environ["FEEDBACK_HTTP_RUN"]
database = os.environ["DB_NAME"]
if database != "qa_feedback_" + run or os.environ["DB_HOST"] != "feedback-http-db":
    raise RuntimeError("Refusing a non-isolated feedback database.")

# Do not load the mounted application's credentials.
import dotenv
dotenv.load_dotenv = lambda *args, **kwargs: False
from config import settings as project_settings
from django.conf import settings
values = {key: getattr(project_settings, key) for key in dir(project_settings) if key.isupper()}
values.update(
    SECRET_KEY="feedback-http-fixture-only-" + run,
    DEBUG=False, ALLOWED_HOSTS=["127.0.0.1", "localhost"],
    MEDIA_ROOT="/tmp/feedback-media", CACHES={"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}},
    CELERY_BROKER_URL="memory://", CELERY_RESULT_BACKEND="cache+memory://", CELERY_TASK_ALWAYS_EAGER=False,
    BALESOTOMATIS_API_KEY="", BALESOTOMATIS_NUMBER_ID="", RESEND_API_KEY="",
    MIDTRANS_SERVER_KEY="", MIDTRANS_CLIENT_KEY="", FEEDBACK_FORM_URL="http://127.0.0.1:5287/pesan-dan-kesan",
)
settings.configure(**values)
logging.disable(logging.CRITICAL)
import django
django.setup()
from django.core.management import call_command
from django.db import connection
from django.utils import timezone
from django.core.files.base import ContentFile
from django.core.wsgi import get_wsgi_application
from accounts.models import User
from paket.models import TravelPackage
from form.models import Jamaah, VisaHandoverConfirmation
from feedback.models import FeedbackInvitation, FeedbackResponse, FeedbackNote, FeedbackDeliveryAttempt
from feedback.form_definition import get_form_definition
from rest_framework_simplejwt.tokens import AccessToken

call_command("migrate", verbosity=0, interactive=False)
with connection.cursor() as cursor:
    cursor.execute("SELECT current_database()")
    if connection.vendor != "postgresql" or cursor.fetchone()[0] != database:
        raise RuntimeError("Unexpected database connection.")

outbound = []
def block_outbound(*args, **kwargs):
    outbound.append("blocked")
    raise RuntimeError("Outbound providers are disabled for this isolated test.")

# Delivery is deliberately not exercised: enqueue stays in memory and no worker runs.
patch("requests.sessions.Session.request", side_effect=block_outbound).start()
queue = patch("feedback.tasks.send_invitation_task.apply_async", return_value=None).start()
now = timezone.now()
actors = {role: User.objects.create_user(username="http-feedback-" + role, role=role) for role in ["staff", "admin"]}
full = TravelPackage.objects.create(name="HTTP Full Package", group="HTTP A", price=1000000,
    departure_date=(now - timedelta(days=7)).date(), package_stage="journey_completed")
visa = TravelPackage.objects.create(name="HTTP Visa Only", group="HTTP B", price=1000000, visa_price=1000000,
    departure_date=(now - timedelta(days=7)).date())

def jamaah(name, package=full, service="full_package"):
    return Jamaah.objects.create(package=package, full_name=name, service_type=service,
        status="returned" if service == "full_package" else "registered", visa_status="visa_issued" if service == "visa_only" else "form_filled")

def invitation(person, key, *, expired=False, failed=False):
    package = person.package
    item = FeedbackInvitation.objects.create(jamaah=person, package=package, service_type=person.service_type,
        context_key=key, package_name=package.name, package_group=package.group,
        departure_date=package.departure_date, form_snapshot=get_form_definition(),
        completed_at=now - timedelta(days=4), send_after=now - timedelta(days=3),
        expires_at=now - timedelta(days=1) if expired else now + timedelta(days=30),
        delivery_status="failed" if failed else "accepted")
    if failed:
        FeedbackDeliveryAttempt.objects.create(invitation=item, attempt_number=1, status="failed", failure_code="fixture_failure", finished_at=now)
    return item

public = {"full_package": invitation(jamaah("HTTP Jamaah Full"), "http:full"),
          "visa_only": invitation(jamaah("HTTP Jamaah Visa", visa, "visa_only"), "http:visa")}
expired = invitation(jamaah("HTTP Expired"), "http:expired", expired=True)
retry = invitation(jamaah("HTTP Retry"), "http:retry", failed=True)
used = invitation(jamaah("HTTP Used"), "http:used")
response = FeedbackResponse.objects.create(invitation=used, overall_rating=3, staff_rating=4,
    message="HTTP jawaban asli", suggestion="", allow_follow_up=False)
used.consumed_at = response.submitted_at
used.save(update_fields=["consumed_at"])
handover = jamaah("HTTP Handover", visa, "visa_only")
handover.visa_document.save("fixture.pdf", ContentFile(b"%PDF-1.4 isolated fixture"), save=True)
# Enough real records to exercise the second page rather than fabricated pagination.
for i in range(26):
    invitation(jamaah("HTTP Pagination " + str(i)), "http:page:" + str(i))

manifest = {"run": run, "database": database, "actors": {role: {"id": user.pk, "name": user.username,
    "token": str(AccessToken.for_user(user))} for role, user in actors.items()},
    "public": {key: {"id": str(item.pk), "token": item.token, "jamaah": item.jamaah_id} for key, item in public.items()},
    "expired_token": expired.token, "used_token": used.token, "retry_id": str(retry.pk), "response_id": str(response.pk),
    "handover_id": handover.pk, "package_id": full.pk}
Path("/qa/manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
os.chmod("/qa/manifest.json", 0o600)

application = get_wsgi_application()
def isolated_application(environ, start_response):
    def attest(status, headers, exc_info=None):
        return start_response(status, headers + [("X-Feedback-HTTP-Run", run), ("X-Feedback-HTTP-Database", database)], exc_info)
    if environ["PATH_INFO"] == "/__feedback_http_health/":
        state = {"database": database, "outbound_attempts": len(outbound), "queued": queue.call_count,
            "responses": FeedbackResponse.objects.count(), "notes": FeedbackNote.objects.count(),
            "handovers": VisaHandoverConfirmation.objects.count(), "invitations": FeedbackInvitation.objects.count()}
        attest("200 OK", [("Content-Type", "application/json"), ("Cache-Control", "no-store")])
        return [json.dumps(state).encode()]
    return application(environ, attest)

class QuietHandler(WSGIRequestHandler):
    def log_message(self, format, *args):
        pass

with make_server("0.0.0.0", 8000, isolated_application, handler_class=QuietHandler) as server:
    server.serve_forever()

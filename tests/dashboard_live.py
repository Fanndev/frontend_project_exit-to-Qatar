"""Dashboard QA on an exported backend and disposable PostgreSQL, never real accounts."""
import json
import os
import sys
from datetime import timedelta
from pathlib import Path

root = Path(os.environ["DASHBOARD_QA_ROOT"]).resolve()
backend = root / "backend"
database = os.environ["DASHBOARD_QA_DATABASE"]
if not root.name.startswith("exit-accounts-qa-dashboard-") or not database.startswith("qa_accounts_dashboard"):
    raise RuntimeError("Refusing non-isolated dashboard QA environment.")
sys.path.insert(0, str(backend))
os.environ["PYTHON_DOTENV_DISABLED"] = "1"
os.environ["QA_DB_NAME"] = database
os.environ["DJANGO_SETTINGS_MODULE"] = "qa_account_settings"
# The reused backend runner must not overwrite the existing account QA evidence.
os.environ["QA_RESULT_PATH"] = str(root / "dashboard-backend-results.json")
os.environ["QA_REQUEST_EVIDENCE_PATH"] = str(root / "dashboard-backend-requests.jsonl")
# Reuse the backend's committed QA isolation; adapt credentials only for this private Docker DB.
import qa_account_settings
qa_account_settings.DATABASES["default"].update(
    USER="postgres", PASSWORD=os.environ["DASHBOARD_QA_DB_PASSWORD"],
    HOST="127.0.0.1", PORT=os.environ["DASHBOARD_QA_DB_PORT"],
)
import django
django.setup()
from django.core.management import execute_from_command_line

if sys.argv[1] == "seed":
    from django.contrib.auth import get_user_model
    from django.db import connection
    from django.utils import timezone
    from bus.models import Bus
    from reports.models import ActivityLog
    from v1.reports.tests_dashboard import OperationalDashboardTests
    if get_user_model().objects.exists():
        raise RuntimeError("Seeding requires a fresh disposable QA database.")
    fixture = OperationalDashboardTests()
    fixture.setUp()
    password = "Fixture-Dashboard9!Only"
    for user in (fixture.admin, fixture.staff):
        user.set_password(password)
        user.save()
    today = timezone.localdate()
    full = fixture.package("QA Keberangkatan Hari Ini", today, package_stage="departure_preparation")
    visa = fixture.package("QA Visa Tanpa Bus", today + timedelta(days=6), visa_price=5000000)
    fixture.package("QA Di Luar 7 Hari", today + timedelta(days=7))
    bus = Bus.objects.create(package=full, bus_number=1, capacity=20, status="active")
    fixture.jamaah(full, 1, bus=bus, seat_number=1, status="active", is_checked_in=True, check_in_time=timezone.now())
    fixture.jamaah(full, 2, bus=bus, seat_number=2, status="pending_approval")
    proof = fixture.jamaah(full, 3, bus=bus, seat_number=3, status="registered")
    fixture.jamaah(full, 4, bus=bus, seat_number=4, status="registered", is_deleted=True)
    passenger = fixture.jamaah(visa, 5, service_type="visa_only", status="registered")
    fixture.payment(proof, 1, transfer_proof="proof/dummy.jpg")
    fixture.payment(passenger, 2, status="success")
    ActivityLog.objects.create(type="ops", message="QA persetujuan jamaah", metadata={"event": "approval"})
    with connection.cursor() as cursor:
        cursor.execute("SELECT current_database(), version()")
        current_database, postgresql = cursor.fetchone()
    manifest = {"database": current_database, "postgresql": postgresql, "admin": fixture.admin.username, "staff": fixture.staff.username, "password": password, "package_id": full.pk, "today": today.isoformat()}
    (root / "dashboard-fixtures.json").write_text(json.dumps(manifest), encoding="utf-8")
    print("Dashboard fixtures seeded only in " + current_database)
else:
    execute_from_command_line([str(backend / "manage.py"), *sys.argv[1:]])

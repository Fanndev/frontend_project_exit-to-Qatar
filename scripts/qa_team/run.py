"""Run the unchanged exported Django backend with disposable QA settings."""
import json
import os
import sys
from pathlib import Path

root = Path(os.environ["TEAM_QA_ROOT"]).resolve()
if not root.name.startswith("exit-team-qa-") or not (root / "backend" / "manage.py").is_file():
    raise RuntimeError("Isolated backend snapshot required.")
sys.path.insert(0, str(root / "backend"))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ["PYTHON_DOTENV_DISABLED"] = "1"
os.environ["DJANGO_SETTINGS_MODULE"] = "qa_team.settings"
import django
django.setup()
from django.core.management import execute_from_command_line, call_command

if sys.argv[1:] == ["seed"]:
    from django.contrib.auth import get_user_model
    from django.db import connection
    from django.core.cache import cache
    from reports.models import TeamReport, StaffNote
    from django.utils import timezone
    call_command("migrate", interactive=False, verbosity=0)
    User = get_user_model()
    if User.objects.exists():
        raise RuntimeError("Seed requires an empty QA database; existing accounts are never deleted.")
    password = "Fixture-TeamOnly!2026"
    actors = {}
    for label, role in [("admin", "admin"), ("staff", "staff"), ("other", "staff")]:
        user = User.objects.create_user(username="qa_team_" + label, role=role, password=password, is_active=True)
        actors[label] = {"id": user.pk, "username": user.username, "role": role}
    for index in range(28):
        User.objects.create_user(username=f"qa_team_page_{index:02d}", role="staff", is_active=True)
    for index in range(14):
        TeamReport.objects.create(title=f"Laporan fixture {index:02d}", body="Kegiatan lapangan fixture QA.", report_date=timezone.localdate(), package_label="Qatar QA", author_id=actors["staff"]["id"], author_name=actors["staff"]["username"])
    TeamReport.objects.create(title="Laporan staff lain", body="Hanya pemilik dan admin.", report_date=timezone.localdate(), author_id=actors["other"]["id"], author_name=actors["other"]["username"])
    note = StaffNote.objects.create(title="Catatan awal QA", body="Buka dari header untuk menguji status dibaca.", sender_id=actors["admin"]["id"], sender_name=actors["admin"]["username"], recipient_id=actors["staff"]["id"], recipient_name=actors["staff"]["username"])
    cache.clear()
    with connection.cursor() as cursor:
        cursor.execute("SELECT current_database(), version()")
        database, version = cursor.fetchone()
    (root / "fixtures.json").write_text(json.dumps({"actors":actors,"password":password,"note_id":str(note.pk),"database":database,"postgresql":version}), encoding="utf-8")
    print("Seeded isolated PostgreSQL QA database with 3 actors, paginated reports and recipients.")
else:
    execute_from_command_line([str(root / "backend" / "manage.py"), *sys.argv[1:]])

"""Run exported backend code or seed an empty, explicitly named QA database."""
import json
import os
from pathlib import Path
import sys

root = Path(os.environ["TEAM_QA_ROOT"]).resolve()
if not root.name.startswith("exit-team-qa-") or not (root / "backend/manage.py").is_file():
    raise RuntimeError("An isolated exit-team-qa-* backend snapshot is required")
sys.path.insert(0, str(root / "backend"))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ["PYTHON_DOTENV_DISABLED"] = "1"
os.environ["DJANGO_SETTINGS_MODULE"] = "qa_team.structured_settings"
import django
django.setup()
from django.core.management import call_command, execute_from_command_line

if sys.argv[1:] == ["mutate"]:
    from django.db import connection
    if not connection.settings_dict["NAME"].startswith("qa_team_z8qu5d4546"):
        raise RuntimeError("Only this task's disposable database may be mutated")
    from paket.models import TravelPackage, PackageVariant
    from form.models import Jamaah
    fixture = json.loads((root / "fixtures.json").read_text(encoding="utf-8"))
    TravelPackage.objects.filter(pk=fixture["package"]).update(name="QA4546 Qatar UPDATED", price="999.00")
    PackageVariant.objects.filter(package_id=fixture["package"]).update(price="888.00")
    Jamaah.objects.filter(package_id=fixture["package"]).update(full_name="QA4546 SOURCE CHANGED")
    print("Changed only package/tariff/jamaah in the dedicated QA fixture database")
    raise SystemExit()

if sys.argv[1:] != ["seed"]:
    execute_from_command_line([str(root / "backend/manage.py"), *sys.argv[1:]])
    raise SystemExit()

from django.contrib.auth import get_user_model
from django.db import connection
from django.utils import timezone
from paket.models import TravelPackage, PackageVariant
from bus.models import Bus
from form.models import Jamaah
from reports.models import TeamReport, StaffNote, TeamReportAssignment

if not connection.settings_dict["NAME"].startswith("qa_team_z8qu5d4546"):
    raise RuntimeError("This seed may only use qa_team_z8qu5d4546* fixture databases")
call_command("migrate", interactive=False, verbosity=0)
User = get_user_model()
if User.objects.exists():
    raise RuntimeError("Seed requires an empty QA database; existing records are never deleted")
password = "Fixture-StructuredOnly!2026"
users = {key: User.objects.create_user(username=f"qa4546_{key}", role=role, password=password)
         for key, role in (("admin", "admin"), ("admin2", "admin"), ("staff", "staff"), ("other", "staff"))}
package = TravelPackage.objects.create(name="QA4546 Qatar", group="Batch audit", price="500.00", departure_date="2026-10-20")
private = TravelPackage.objects.create(name="QA4546 private", price="900.00", departure_date="2026-10-21")
variants = {key: PackageVariant.objects.create(package=package, name=label, variant_type=kind, price=price)
            for key, label, kind, price in (("full", "Paket Bus", "full_package", "500.00"),
                                           ("plane", "Pesawat Bus", "plane_bus", "700.00"),
                                           ("visa", "Visa Only", "visa_only", "200.00"),
                                           ("empty", "Varian Kosong", "full_package", "300.00"))}
foreign = PackageVariant.objects.create(package=private, name="PRIVATE FOREIGN VARIANT", variant_type="full_package", price="900.00")
buses = [Bus.objects.create(package=package, bus_number=i, capacity=34) for i in (1, 2)]
Bus.objects.create(package=package, bus_number=3, capacity=34, status="cancelled")
assignments = []
for kind in ("visa", "full_package", "hotel", "field_1", "field_2"):
    assignments.append(TeamReportAssignment.objects.create(staff=users["staff"], package=package, report_type=kind, created_by=users["admin"]).pk)
TeamReportAssignment.objects.create(staff=users["other"], package=private, report_type="hotel", created_by=users["admin"])
rows = []
for i in range(36):
    for index, key in enumerate(("full", "plane")):
        rows.append(Jamaah(package=package, variant=variants[key], bus=buses[index], full_name=f"QA Full {key} {i:03}", status="active", service_type="full_package", is_checked_in=i < 5))
rows.extend([Jamaah(package=package, variant=None, full_name="QA Unknown null", status="active"),
             Jamaah(package=package, variant=foreign, full_name="QA Unknown foreign", status="active")])
for i in range(137):
    rows.append(Jamaah(package=package, variant=variants["visa"], full_name=f"QA Visa pending {i:03}", status="active", service_type="visa_only", visa_status="visa_processing"))
for i in range(3):
    rows.append(Jamaah(package=package, variant=variants["visa"], full_name=f"QA Visa issued {i:03}", status="active", service_type="visa_only", visa_status="visa_issued"))
for i in range(2):
    rows.append(Jamaah(package=package, variant=variants["visa"], full_name=f"QA Visa unknown {i:03}", status="active", service_type="visa_only", visa_status=""))
for i, row in enumerate(rows):
    row.ktp_number = str(4546000000000000 + i)
Jamaah.objects.bulk_create(rows)  # Avoid unrelated registration/payment/notification signals.
for i in range(28):
    TeamReport.objects.create(title=f"QA4546 legacy {i:02}", body="Catatan legacy tetap terbaca.\nBaris kedua.",
                              report_date="2026-10-16", package_label="QA4546 Legacy", author=users["staff"], author_name=users["staff"].username)
private_report = TeamReport.objects.create(title="QA4546 OTHER PRIVATE", body="Tidak boleh bocor ke Staff utama", report_date="2026-10-16", author=users["other"], author_name=users["other"].username)
note = StaffNote.objects.create(title="QA4546 Instruksi air", body="Siapkan air minum.\nIni catatan satu arah, bukan tugas selesai.", sender=users["admin"], sender_name=users["admin"].username, recipient=users["staff"], recipient_name=users["staff"].username)
foreign_note = StaffNote.objects.create(title="QA4546 OTHER NOTE", body="Catatan untuk Staff lain", sender=users["admin"], sender_name=users["admin"].username, recipient=users["other"], recipient_name=users["other"].username)
admin2_note = StaffNote.objects.create(title="QA4546 OTHER ADMIN", body="Admin pertama tidak boleh membuka catatan ini", sender=users["admin2"], sender_name=users["admin2"].username, recipient=users["staff"], recipient_name=users["staff"].username)
with connection.cursor() as cursor:
    cursor.execute("SELECT current_database(), version()")
    database, version = cursor.fetchone()
data = {"actors": {key: {"id": user.pk, "username": user.username, "role": user.role} for key, user in users.items()},
        "password": password, "package": package.pk, "private_package": private.pk,
        "variants": {key: obj.pk for key, obj in variants.items()}, "buses": [b.pk for b in buses],
        "assignments": assignments, "private_report": str(private_report.pk), "note": str(note.pk),
        "foreign_note": str(foreign_note.pk), "admin2_note": str(admin2_note.pk),
        "database": database, "postgresql": version, "seeded_at": timezone.now().isoformat(),
        "expected": {"full": 74, "visa_pending": 137, "visa_unknown": 2, "all_jamaah": 216, "legacy": 28}}
(root / "fixtures.json").write_text(json.dumps(data, indent=2), encoding="utf-8")
print(json.dumps({"database": database, "postgresql": version, "jamaah": len(rows), "accounts": len(users), "legacy": 28}))

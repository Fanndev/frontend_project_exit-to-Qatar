"""Seed an empty disposable database; never deletes or updates existing user data."""
import json
import os
import sys
from datetime import date, datetime, timezone
sys.path.insert(0, '/app')
os.environ['DJANGO_SETTINGS_MODULE'] = 'field_finance_settings'
import django
django.setup()
from django.core.management import call_command
from django.contrib.auth import get_user_model
from django.db import connection
from paket.models import TravelPackage
from bus.models import Bus
from form.models import Jamaah
from invoice.models import Invoice, PaymentHistory
from reports.models import TeamReport, TeamReportAssignment
assert connection.settings_dict['NAME'] == 'qa_reports_structured'
call_command('migrate', interactive=False, verbosity=0)
User = get_user_model()
assert not User.objects.exists(), 'Only an empty disposable QA database may be seeded'
password = 'Disposable-FieldFinance!2026'
users = {key: User.objects.create_user(username=f'qa_finance_{key}', password=password,
    role='admin' if key == 'admin' else 'staff', report_format=kind)
    for key, kind in [('admin', None), ('field1', 'field_1'), ('field2', 'field_2'), ('outsider', 'field_1')]}
package = TravelPackage.objects.create(name='QA Finance Full', group='Synthetic', price=0, departure_date=date(2026, 11, 1))
bus = Bus.objects.create(package=package, bus_number=1, capacity=34)
for key in ['field1', 'field2']:
    TeamReportAssignment.objects.create(staff=users[key], package=package, report_type=users[key].report_format)
jamaah = [Jamaah(package=package, bus=bus, full_name=f'QA Finance Jamaah {i}', ktp_number=f'qa-finance-{i}', status='active', seat_number=i+1) for i in range(2)]
Jamaah.objects.bulk_create(jamaah)
cash = Invoice.objects.create(jamaah=jamaah[0], invoice_number='QA-FINANCE-SAR', currency='SAR', total_amount=100, remaining_amount=100)
gateway = Invoice.objects.create(jamaah=jamaah[1], invoice_number='QA-FINANCE-IDR', currency='IDR', total_amount=500, remaining_amount=0, status='fully_paid')
history = PaymentHistory.objects.create(invoice=gateway, currency='IDR', amount=500, payment_type='full', payment_method='midtrans_qris', status='success', created_by=None)
PaymentHistory.objects.filter(pk=history.pk).update(created_at=datetime(2026, 10, 22, tzinfo=timezone.utc))
TeamReport.objects.create(title='QA read-only legacy', body='Synthetic legacy coverage only', report_date=date(2026, 10, 22), package=package,
    package_label=package.name, author=users['outsider'], author_name=users['outsider'].username, report_type='field_1', schema_version=1, report_data={}, result={})
print(json.dumps({'database': connection.settings_dict['NAME'], 'package': package.pk, 'cash_invoice': cash.pk,
    'gateway_invoice': gateway.pk, 'gateway_payment': history.pk, 'password': password,
    'actors': {key: {'id': user.pk, 'username': user.username, 'role': user.role} for key, user in users.items()}}))

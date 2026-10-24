"""Seed only an empty disposable database, then expose real Django HTTP endpoints."""
import json
import os
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
from uuid import uuid4

os.environ['DJANGO_SETTINGS_MODULE'] = 'payment_records_settings'
import django
django.setup()
from django.core.management import call_command, execute_from_command_line
from django.db import connection
from accounts.models import User
from paket.models import TravelPackage
from form.models import Jamaah
from invoice.models import Invoice, PaymentHistory
from reports.models import TeamReport, TeamReportAssignment, FieldFinanceEntry
from v1.reports.field_finance_service import create_field_finance_report
from v1.reports.team_report_service import get_report_context
from rest_framework_simplejwt.tokens import AccessToken

assert os.environ.get('PAYMENT_RECORDS_QA') == '1'
assert connection.settings_dict['NAME'] == 'qa_payment_records'
assert connection.settings_dict['HOST'] == 'qa-payment-db'
call_command('migrate', interactive=False, verbosity=0)
assert not User.objects.exists(), 'Refuse to seed a nonempty database'
password = 'Synthetic-payment-records-only!'
actors = {key: User.objects.create_user(username=f'qa_payments_{key}', password=password,
    role='admin' if key == 'admin' else 'guest' if key == 'guest' else 'staff',
    report_format='field_2' if key == 'other' else 'field_1' if key == 'staff' else None)
    for key in ['admin', 'staff', 'other', 'guest']}
package = TravelPackage.objects.create(name='Paket Pembayaran Sintetis', group='QA', package_type='full_package',
    price=Decimal('1500.25'), departure_date=date(2027, 1, 1), created_by=actors['admin'])
for key in ['staff', 'other']:
    TeamReportAssignment.objects.create(staff=actors[key], package=package, report_type=actors[key].report_format)
invoices = {}
for index, key in enumerate(['pending', 'dp', 'paid', 'failed', 'unresolved', 'refund', 'verify', 'cancel', *[f'extra{i}' for i in range(8)]]):
    jamaah = Jamaah(package=package, full_name=f'Jamaah QA {key}', ktp_number=f'qa-payments-{index}', status='registered')
    Jamaah.objects.bulk_create([jamaah])  # Avoid registration signals and automatic invoices.
    cur = None if key == 'unresolved' else 'IDR' if key in ['paid', 'verify'] else 'SAR'
    total = Decimal('3600000.10') if cur == 'IDR' else Decimal('1500.25')
    paid = Decimal('300.10') if key == 'dp' else total if key in ['paid', 'failed'] else Decimal('0')
    status = 'dp_paid' if key == 'dp' else 'fully_paid' if key in ['paid', 'failed'] else 'refunded' if key == 'refund' else 'pending'
    invoices[key] = Invoice.objects.create(jamaah=jamaah, invoice_number=f'QA-PAYMENTS-{key.upper()}', currency=cur,
        total_amount=total, remaining_amount=total-paid, dp_amount=Decimal('300.10') if cur == 'SAR' else None, status=status)
histories = {}
def payment(key, amount, status='success', payment_type='full', method=None):
    inv = invoices[key]
    history = PaymentHistory.objects.create(invoice=inv, currency=inv.currency, amount=Decimal(amount), payment_type=payment_type,
        payment_method=method or ('bank_transfer' if inv.currency == 'IDR' else 'cash'), status=status,
        created_by=actors['staff'], reference=f'QA-{key}-{uuid4()}', note=f'Catatan QA {key}')
    histories.setdefault(key, []).append(history.pk)
    return history
payment('dp', '150.05', payment_type='installment')
payment('dp', '150.05', payment_type='installment')
gateway = payment('paid', '3600000.10', method='midtrans_qris')
PaymentHistory.objects.filter(pk=gateway.pk).update(created_at=datetime(2026, 10, 24, tzinfo=timezone.utc))
payment('failed', '1500.25', status='failed')
payment('refund', '1500.25')
payment('refund', '100.05', payment_type='refund', method='refund')
payment('verify', '3600000.10', status='pending')
reports = {}
for key in ['staff', 'other']:
    transactions = []
    for kind, amount, label in [('operational_expense', '50.25', 'Pengeluaran terpisah'),
        ('operational_funding', '200.00', 'Dana operasional QA'), ('operational_return', '20.00', 'Pengembalian operasional QA')]:
        entry = {'transaction_id': str(uuid4()), 'kind': kind, 'occurred_on': '2026-10-24',
                 'currency': 'SAR', 'description': f'{label} {key}'}
        entry.update({'item': label, 'basis': 'Pembelian', 'quantity': 1, 'unit_price': amount}
                     if kind == 'operational_expense' else {'amount': amount})
        transactions.append(entry)
    transactions.append({'transaction_id': str(uuid4()), 'kind': 'payment_link', 'occurred_on': '2026-10-24',
        'currency': 'IDR', 'amount': str(gateway.amount), 'description': 'Tautan gateway yang sama',
        'invoice_id': gateway.invoice_id, 'payment_history_id': gateway.pk})
    report = create_field_finance_report(actors[key], package.pk, actors[key].report_format, date(2026, 10, 24),
        {'transactions': transactions}, get_report_context(actors[key], package.pk)['preview_token'], uuid4())
    reports[key] = str(report.pk)
TeamReport.objects.create(title='Laporan lama QA', body='Tanpa rincian transaksi', report_date=date(2026, 10, 24),
    package=package, package_label=package.name, author=actors['staff'], author_name=actors['staff'].username,
    report_type='field_1', schema_version=1)
fixture = {'database': connection.settings_dict['NAME'], 'password': password, 'package': package.pk,
    'actors': {key: {'id': user.pk, 'username': user.username, 'role': user.role} for key, user in actors.items()},
    'invoices': {key: inv.pk for key, inv in invoices.items()}, 'histories': histories, 'reports': reports,
    'guest_token': str(AccessToken.for_user(actors['guest']))}
Path('/evidence/fixture.json').write_text(json.dumps(fixture), encoding='utf8')
print('Disposable payment-records fixture ready', flush=True)
execute_from_command_line(['manage.py', 'runserver', '0.0.0.0:8000', '--noreload', '--nothreading'])

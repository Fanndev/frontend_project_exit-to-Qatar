"""Read-only content/structure validation of PDFs actually downloaded by the browser."""
import json
import sys
from pathlib import Path
from pypdf import PdfReader

root = Path(sys.argv[1]).resolve()
results_path = root / 'results.json'
results = json.loads(results_path.read_text(encoding='utf8'))
expected = {
    'pending': ['Belum Dibayar', 'SAR 1,500.25', 'SAR 0.00'],
    'dp': ['Dibayar Sebagian', 'SAR 300.10', 'SAR 1,200.15'],
    'paid': ['Lunas', 'IDR 3,600,000.10', 'IDR 0.00'],
    'refund': ['Refund', 'SAR 100.05', 'SAR 1,400.20', 'Sisa Tercatat'],
    'unresolved': ['Belum terverifikasi', 'Belum dapat dipastikan'],
}
checks = []
for item in results['pdfs']:
    target = (root / item['file']).resolve()
    assert target.parent == root
    reader = PdfReader(target, strict=True)
    assert len(reader.pages) >= 1
    text = ' '.join(' '.join(page.extract_text() or '' for page in reader.pages).split())
    for value in [item['invoice_number'], f"Jamaah QA {item['key']}", *expected[item['key']]]:
        assert value.lower() in text.lower(), f"{item['file']}: expected {value!r}"
    assert 'bukan kwitansi' in text.lower() or 'bukan bukti pembayaran' in text.lower()
    checks.append({'file': item['file'], 'pages': len(reader.pages), 'invoice': item['invoice_number'], 'status_currency_amounts': 'passed'})
(root / 'pdf-validation.json').write_text(json.dumps(checks, indent=2), encoding='utf8')
print(f'Validated {len(checks)} real downloaded PDFs: structure, invoice, jamaah, status, currency and amounts')

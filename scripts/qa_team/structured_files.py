"""Read-only PDF/XLSX integrity checks. Run with bundled document Python."""
import json
import os
from pathlib import Path
from pypdf import PdfReader
from openpyxl import load_workbook
import pdfplumber

root = Path(os.environ["TEAM_QA_ROOT"]).resolve()
assert root.name.startswith("exit-team-qa-")
results = []


def check(name, actual, expected=True):
    assert actual == expected, (name, actual, expected)
    results.append({"case": name, "status": "PASS", "expected": expected, "actual": actual})
    print("PASS", name)


def excel(file):
    workbook = load_workbook(file, data_only=False)
    return {sheet.title: [[(cell.value, cell.data_type) for cell in row] for row in sheet] for sheet in workbook}


def pdf(file):
    return "\n".join(page.extract_text() for page in PdfReader(file).pages)


try:
    folder = root / "http-artifacts"
    for kind in ["hotel", "visa", "full_package", "field_1", "field_2"]:
        check(f"{kind} PDF snapshot unchanged after package/tariff/jamaah source mutation", pdf(folder / f"{kind}-before.pdf") == pdf(folder / f"{kind}-after.pdf"))
        check(f"{kind} XLSX typed cells unchanged after source mutation", excel(folder / f"{kind}-before.xlsx") == excel(folder / f"{kind}-after.xlsx"))
    legacy_pdf = pdf(folder / "legacy-filter.pdf")
    legacy_excel = excel(folder / "legacy-filter.xlsx")
    check("Filtered PDF contains all 28 reports, not page_size=1", all(f"QA4546 legacy {i:02}" in legacy_pdf for i in range(28)))
    check("Filtered XLSX contains all 28 reports", all(f"QA4546 legacy {i:02}" in str(legacy_excel) for i in range(28)))
    check("Visa PDF includes last pending name 136", "QA Visa pending 136" in pdf(folder / "visa-before.pdf"))
    check("Visa XLSX includes last pending name 136", "QA Visa pending 136" in str(excel(folder / "visa-before.xlsx")))
    expense_book = load_workbook(folder / "field_1-before.xlsx", data_only=False)
    numeric = [(s.title, c.coordinate, c.value) for s in expense_book for row in s for c in row if c.data_type == "n" and c.value is not None]
    check("Costs exported as numeric cells including SAR64/remaining56 and IDR20000/remaining30000", all(value in [c[2] for c in numeric] for value in [64,56,20000,30000,-1]))
    check("Export contains no executable spreadsheet formula cells", all(c.data_type != "f" for s in expense_book for row in s for c in row))
    (root / "expense-numeric-cells.json").write_text(json.dumps(numeric, indent=2), encoding="utf-8")
    pages = []
    paths = list(folder.glob("*-before.pdf")) + [folder / "legacy-filter.pdf", root / "artifacts/team-reports-snapshot.pdf"]
    for file in paths:
        with pdfplumber.open(file) as document:
            overflow = []
            for index, page in enumerate(document.pages, 1):
                for word in page.extract_words():
                    if word["x0"] < -1 or word["x1"] > page.width+1 or word["top"] < -1 or word["bottom"] > page.height+1:
                        overflow.append({"page":index,"text":word["text"]})
            check(f"PDF text stays within page bounds: {file.name}", len(overflow), 0)
            pages.append({"file":file.name,"pages":len(document.pages)})
    (root / "pdf-pages.json").write_text(json.dumps(pages, indent=2), encoding="utf-8")
    print(json.dumps(pages))
    for file in [root/"browser/hotel-ui.pdf", root/"browser/legacy-filter-ui.xlsx"]:
        if not file.exists():
            continue
        if file.suffix == ".pdf":
            check("Browser-downloaded Hotel PDF reopens and has both rooms", "Amin QA" in pdf(file) and "Dewi QA" in pdf(file))
        else:
            check("Browser-downloaded filtered XLSX reopens with all 28 legacy reports", all(f"QA4546 legacy {i:02}" in str(excel(file)) for i in range(28)))
finally:
    (root / "file-results.json").write_text(json.dumps(results, indent=2), encoding="utf-8")

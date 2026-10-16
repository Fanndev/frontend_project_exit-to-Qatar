"""Real HTTP/JWT acceptance probes against the isolated report QA server."""
from copy import deepcopy
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

root = Path(os.environ["TEAM_QA_ROOT"]).resolve()
fixture = json.loads((root / "fixtures.json").read_text(encoding="utf-8"))
if not root.name.startswith("exit-team-qa-") or not fixture["database"].startswith("qa_team_z8qu5d4546"):
    raise RuntimeError("Only isolated QA fixtures are accepted")
base = "http://127.0.0.1:8017/api/v1/"
report_url = "admin/reports/team-reports/"
notes_url = "admin/reports/staff-notes/"
results = []
tokens = {}
reports = {}
out = root / "http-artifacts"
out.mkdir(exist_ok=True)

def request(path, actor="staff", method="GET", payload=None, status=200, binary=False):
    headers = {"Content-Type": "application/json"}
    if actor:
        headers["Authorization"] = "Bearer " + tokens[actor]
    data = json.dumps(payload).encode() if payload is not None else None
    try:
        response = urlopen(Request(base + path, data=data, headers=headers, method=method), timeout=40)
    except HTTPError as error:
        response = error
    raw = response.read()
    assert response.status == status, (path, response.status, raw[:300])
    return (raw, dict(response.headers)) if binary else json.loads(raw)

def check(case, expected, actual):
    assert expected == actual, (case, expected, actual)
    results.append({"case": case, "expected": expected, "actual": actual, "status": "PASS"})

for key, actor in fixture["actors"].items():
    response = request("accounts/login/", None, "POST", {"username": actor["username"], "password": fixture["password"]})
    tokens[key] = response["access"]

hotel = {"hotel": "Ajwa Al Hutaim", "rooms": [
    {"number": "101", "beds": 2, "people": 3, "names": ["Amin QA", "Budi QA", "Citra QA"]},
    {"number": "202", "beds": 4, "people": 2, "names": ["Dewi QA", "Eka QA"]}], "notes": "Dua kamar, kasur bukan jumlah orang."}
expenses = {"expenses": [
    {"item": "Air", "basis": "2 bus nyata, satu unit per bus", "quantity": 2, "unit_price": "15.00", "currency": "SAR"},
    {"item": "Tip sopir", "basis": "2 penerima yang dikonfirmasi", "quantity": 2, "unit_price": "10.00", "currency": "SAR"},
    {"item": "eSIM", "basis": "7 penerima, bukan seluruh jamaah", "quantity": 7, "unit_price": "2.00", "currency": "SAR"},
    {"item": "Transport", "basis": "4 unit manual", "quantity": 4, "unit_price": "5000.00", "currency": "IDR"}],
    "balances": [{"currency": "SAR", "opening_balance": "100.00", "additional_funds": "20.00", "cash_on_hand": "55.00", "discrepancy_note": "Selisih satu SAR dicatat eksplisit."},
                 {"currency": "IDR", "opening_balance": "50000.00", "additional_funds": "0.00", "cash_on_hand": None}]}
inputs = {"hotel": hotel, "visa": {"activity_summary": "Memeriksa visa belum terbit", "issues": "", "notes": "Visa tersendiri"},
          "full_package": {"activity_summary": "Koordinasi keberangkatan", "follow_up": "Konfirmasi bus", "issues": "", "notes": "Full Paket tersendiri"},
          "field_1": expenses, "field_2": {"notes": "Rekap seluruh varian termasuk unknown"}}

def payload(kind, actor="staff", data=None):
    value = {"package": fixture["package"], "report_type": kind, "report_date": "2026-10-16", "report_data": deepcopy(inputs[kind] if data is None else data)}
    if kind in ("visa", "field_1", "field_2"):
        context = request("admin/reports/report-context/?" + urlencode({"package_id": fixture["package"], "report_type": kind, "page_size": 1, "page": 99}), actor)["data"]
        value["preview_token"] = context["preview_token"]
    return value

for actor in ("staff", "admin"):
    reports[actor] = {}
    for kind in inputs:
        value = payload(kind, actor)
        value.update(author=fixture["actors"]["other"]["id"], title="FORGED TITLE", result={"jamaah_count": 99999})
        saved = request(report_url, actor, "POST", value, 201)["data"]
        reports[actor][kind] = saved
        check(f"{actor}/{kind}: create, final author and detail", [kind, fixture["actors"][actor]["id"], saved], [saved["report_type"], saved["author"], request(report_url + saved["id"] + "/", actor)["data"]])
        assert "FORGED" not in saved["title"]
        invalid = deepcopy(inputs[kind])
        if kind == "hotel": invalid["rooms"][0]["names"].pop()
        elif kind in ("visa", "full_package"): invalid["activity_summary"] = "   "
        elif kind == "field_1": invalid["expenses"][0]["quantity"] = True
        else: invalid["jamaah"] = ["CLIENT MANIFEST MUST NOT BE ACCEPTED"]
        error = request(report_url, actor, "POST", payload(kind, actor, invalid), 400)
        check(f"{actor}/{kind}: invalid field rejected", True, "report_data" in error)

staff = reports["staff"]
check("Hotel beds/people independent, multiple rooms", [2, 5, 6], [staff["hotel"]["result"][k] for k in ("room_count", "people_count", "bed_count")])
check("Visa complete beyond one page", [137, 2, 137], [staff["visa"]["result"]["pending_count"], staff["visa"]["result"]["unknown_count"], len(staff["visa"]["source_snapshot"]["pending"])])
check("Full Paket server population/check-in", [74, 10], [staff["full_package"]["result"]["jamaah_count"], staff["full_package"]["result"]["checked_in_count"]])
groups = staff["field_2"]["source_snapshot"]["groups"]
check("Variant totals/name counts complete", [216, 216, True], [staff["field_2"]["result"]["jamaah_count"], sum(g["count"] for g in groups), all(g["count"] == len(g["jamaah"]) for g in groups)])
check("Unknown and empty variants preserved", [True, 2], [any(g["count"] == 0 and not g["is_unknown"] for g in groups), sum(g["count"] for g in groups if g["is_unknown"])])
assert "PRIVATE FOREIGN VARIANT" not in json.dumps(groups)
money = staff["field_1"]["result"]["currencies"]
check("SAR final arithmetic", ["64.00", "56.00", "-1.00"], [money["SAR"][k] for k in ("expenses_total", "remaining", "discrepancy")])
check("IDR remains separate; missing physical cash is not zero", ["20000.00", "30000.00", None, None], [money["IDR"][k] for k in ("expenses_total", "remaining", "cash_on_hand", "discrepancy")])
bad_balance = deepcopy(expenses); bad_balance["balances"][0]["discrepancy_note"] = ""
request(report_url, "staff", "POST", payload("field_1", data=bad_balance), 400)
check("Nonzero balance discrepancy requires explanation", 400, 400)

for actor, target in (("other", staff["hotel"]["id"]), ("staff", fixture["private_report"])):
    request(report_url + target + "/?role=admin", actor, status=404)
    for fmt in ("pdf", "xlsx"):
        request(report_url + target + "/export/?file_type=" + fmt, actor, status=404)
check("Staff direct-ID read/export isolation", "404 without foreign content", "404 without foreign content")
for path in (report_url, report_url + "export/?file_type=pdf", notes_url): request(path, None, status=401)
request(report_url + "export/?file_type=xlsx&author_id=" + str(fixture["actors"]["staff"]["id"]), "staff", status=403)
request(notes_url + fixture["foreign_note"] + "/", "staff", status=404)
request(notes_url + fixture["admin2_note"] + "/", "admin", status=404)
request(notes_url, "staff", "POST", {"title": "Reply", "body": "No replies", "recipient": fixture["actors"]["admin"]["id"]}, 403)
check("Guest, author export filter and private notes/reply restrictions", "401/403/404", "401/403/404")
note_before = request(notes_url + fixture["note"] + "/")["data"]
assert note_before["read_at"] is None
read = request(notes_url + fixture["note"] + "/read/", "staff", "PATCH")["data"]
again = request(notes_url + fixture["note"] + "/read/", "staff", "PATCH")["data"]
check("Read response idempotent, not completed", [True, True, False], [bool(read["read_at"]), read["read_at"] == again["read_at"], "completed_at" in again])

filters = {"package_id": fixture["package"], "report_type": "hotel", "author_id": fixture["actors"]["staff"]["id"], "date_from": "2026-10-16", "date_to": "2026-10-16", "search": "QA4546", "page_size": 1}
filtered = request(report_url + "?" + urlencode(filters), "admin")
check("Combined filters before pagination", [1, staff["hotel"]["id"]], [filtered["pagination"]["count"], filtered["data"][0]["id"]])
legacy_filters = {"report_type": "legacy", "search": "QA4546 legacy", "date_from": "2026-10-16", "date_to": "2026-10-16", "page": 2, "page_size": 1}
legacy = request(report_url + "?" + urlencode(legacy_filters))
check("Legacy filter total exceeds active page", [28, 1], [legacy["pagination"]["count"], len(legacy["data"])])
for fmt in ("pdf", "xlsx"):
    for kind, saved in staff.items():
        raw, headers = request(report_url + saved["id"] + "/export/?file_type=" + fmt, binary=True)
        (out / f"{kind}-before.{fmt}").write_bytes(raw)
        assert headers.get("Content-Type", "").startswith("application/")
    raw, _ = request(report_url + "export/?" + urlencode({**legacy_filters, "file_type": fmt}), binary=True)
    (out / f"legacy-filter.{fmt}").write_bytes(raw)

stale = payload("field_2")
subprocess.run([sys.executable, str(Path(__file__).with_name("structured_run.py")), "mutate"], check=True)
request(report_url, "staff", "POST", stale, 409)
check("Source changed since preview requires explicit refresh", 409, 409)
for kind, saved in staff.items():
    check(f"{kind}: historical snapshot unchanged after source edits", saved, request(report_url + saved["id"] + "/")["data"])
    for fmt in ("pdf", "xlsx"):
        raw, _ = request(report_url + saved["id"] + "/export/?file_type=" + fmt, binary=True)
        (out / f"{kind}-after.{fmt}").write_bytes(raw)

# Persist complete synthetic snapshots separately; never persist JWTs/preview tokens.
(root / "saved-reports.json").write_text(json.dumps(reports, indent=2), encoding="utf-8")
summary = {"task": "z8qu5d4546", "transport": "real HTTP + JWT + PostgreSQL", "database": fixture["database"], "postgresql": fixture["postgresql"],
           "cases": [{**case, "expected": hashlib.sha256(json.dumps(case["expected"], sort_keys=True).encode()).hexdigest() if isinstance(case["expected"], list) and len(str(case["expected"])) > 600 else case["expected"],
                      "actual": hashlib.sha256(json.dumps(case["actual"], sort_keys=True).encode()).hexdigest() if isinstance(case["actual"], list) and len(str(case["actual"])) > 600 else case["actual"]} for case in results]}
(root / "api-results.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
print(json.dumps({"pass": len(results), "fail": 0, "artifacts": str(out)}))

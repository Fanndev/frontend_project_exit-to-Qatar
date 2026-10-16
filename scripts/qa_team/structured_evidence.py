"""Capture sanitized real HTTP evidence; invalid POSTs only, no new reports."""
from copy import deepcopy
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from urllib.parse import urlencode

root = Path(os.environ["TEAM_QA_ROOT"]).resolve()
assert root.name.startswith("exit-team-qa-")
fixture = json.loads((root / "fixtures.json").read_text())
assert fixture["database"].startswith("qa_team_z8qu5d4546")
saved = json.loads((root / "saved-reports.json").read_text())
base = "http://127.0.0.1:8017/api/v1/"
tokens, evidence = {}, []


def call(route, actor, method="GET", payload=None):
    headers = {"Content-Type": "application/json"}
    if actor in tokens:
        headers["Authorization"] = "Bearer " + tokens[actor]
    try:
        response = urlopen(Request(base + route, method=method, headers=headers,
                                   data=json.dumps(payload).encode() if payload else None), timeout=30)
    except HTTPError as error:
        response = error
    return response.status, json.loads(response.read())


def capture(route, actor, status, method="GET", payload=None):
    code, body = call(route, actor, method, payload)
    assert code == status, (route, code, body)
    safe_payload = deepcopy(payload)
    if safe_payload and "preview_token" in safe_payload:
        safe_payload["preview_token"] = "<omitted signed preview token>"
    evidence.append({"actor": actor, "method": method, "path": route,
                     "payload": safe_payload, "status": code, "response": body})


for actor in ["admin", "staff", "other"]:
    code, body = call("accounts/login/", None, "POST", {"username": fixture["actors"][actor]["username"], "password": fixture["password"]})
    assert code == 200
    tokens[actor] = body["access"]
reports = "admin/reports/team-reports/"
for actor in ["staff", "other", "admin"]:
    authors, ids, page, pages = [], [], 1, 1
    while page <= pages:
        code, body = call(reports + "?" + urlencode({"page":page, "page_size":12}), actor)
        assert code == 200
        authors.extend(row["author"] for row in body["data"])
        ids.extend(row["id"] for row in body["data"])
        pages = body["pagination"]["num_pages"]
        page += 1
    assert len(ids) == len(set(ids)), "No duplicate rows across pages"
    if actor != "admin":
        assert set(authors) == {fixture["actors"][actor]["id"]}
    else:
        assert fixture["actors"]["other"]["id"] in authors
    evidence.append({"actor":actor, "method":"GET all pages", "path":reports,
                     "status":200, "count":len(ids), "distinct_author_ids":sorted(set(authors)),
                     "all_rows_have_expected_scope":True, "duplicate_ids":False})
for actor in ["staff", "admin"]:
    for kind in ["hotel", "visa", "full_package", "field_1", "field_2"]:
        data = deepcopy(saved[actor][kind]["report_data"])
        if kind == "hotel":
            data["rooms"][0]["names"].pop()
        elif kind in ["visa", "full_package"]:
            data["activity_summary"] = "   "
        elif kind == "field_1":
            data["expenses"][0]["quantity"] = True
        else:
            data["jamaah"] = ["Client manifest must not be accepted"]
        payload = {"package": fixture["package"], "report_type": kind,
                   "report_date": "2026-10-16", "report_data": data}
        if kind in ["visa", "field_1", "field_2"]:
            _, context = call("admin/reports/report-context/?" + urlencode({"package_id": fixture["package"], "report_type": kind}), actor)
            payload["preview_token"] = context["data"]["preview_token"]
        capture(reports, actor, 400, "POST", payload)
for fmt in ["pdf", "xlsx"]:
    capture(reports + fixture["private_report"] + "/export/?file_type=" + fmt, "staff", 404)
capture(reports + fixture["private_report"] + "/?role=admin", "staff", 404)
capture(reports + "export/?file_type=pdf", None, 401)
capture(reports + "export/?file_type=xlsx&author_id=" + str(fixture["actors"]["other"]["id"]), "staff", 403)
capture(reports + "export/?file_type=pdf&search=QA4546_NOT_FOUND_zz", "staff", 404)
capture("admin/reports/staff-notes/" + fixture["foreign_note"] + "/", "staff", 404)
capture("admin/reports/staff-notes/" + fixture["admin2_note"] + "/", "admin", 404)
capture("admin/reports/staff-notes/", "staff", 403, "POST", {"recipient": fixture["actors"]["admin"]["id"], "title": "Reply denied", "body": "No unsupported reply"})
for route in ["paket/", f"paket/{fixture['package']}/", "admin/reports/report-assignments/?page_size=100"]:
    code, body = call(route, "staff")
    assert code == 200
    # Shape evidence is sufficient: omit unrelated details and large manifest.
    evidence.append({"actor":"staff", "method":"GET", "path":route, "status":code,
                     "response_shape":"array" if isinstance(body,list) else "object",
                     "keys":list(body) if isinstance(body,dict) else None,
                     "first_item_keys":list(body[0]) if isinstance(body,list) and body else None})
(root / "request-response-evidence.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
print(json.dumps({"evidence_cases":len(evidence), "invalid_create_per_role":5, "secrets":"omitted"}))

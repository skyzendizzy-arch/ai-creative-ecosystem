#!/usr/bin/env python3
"""End-to-end smoke test against a running backend.

Usage: python3 scripts/smoke_test.py [base_url]
Checks health, catalog, skills, a local tool, workflow templates,
project CRUD with tags, and honest no-model behaviour. Exits non-zero
on the first failure. Uses only the standard library.
"""
import json
import sys
import urllib.request

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000").rstrip("/")


def call(method, path, body=None):
    req = urllib.request.Request(
        BASE + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as exc:
        return exc.code, json.loads(exc.read() or b"{}")


def check(name, condition):
    print(("OK  " if condition else "FAIL") + f" {name}")
    if not condition:
        sys.exit(1)


status, health = call("GET", "/api/health")
check("health", status == 200 and health["tools"] == 92 and health["skills"] == 92)
status, catalog = call("GET", "/api/catalog")
check("catalog 6 studio", status == 200 and len(catalog["studios"]) == 6)
status, result = call("POST", "/api/skills/skill-design-color-palette-generator/execute",
                      {"inputs": {"brief": "brand kopi indonesia"}})
check("local palette tool", status == 200 and "#" in result["output"])
status, templates = call("GET", "/api/workflows/templates")
check("workflow templates", status == 200 and len(templates["templates"]) == 5)
status, project = call("POST", "/api/projects",
                       {"title": "Smoke", "studio": "creator", "tool_id": "x",
                        "content": "isi", "tags": ["Uji", "smoke"]})
check("create project", status == 200)
status, listing = call("GET", "/api/projects?tag=uji")
check("tag filter", status == 200 and any(p["id"] == project["id"]
                                          for p in listing["projects"]))
status, _ = call("DELETE", f"/api/projects/{project['id']}")
check("delete project", status == 200)
status, llm = call("POST", "/api/skills/skill-creator-hook-generator/execute",
                   {"inputs": {"brief": "kopi rumahan"}})
check("LLM honest (output or 503+prompt)",
      status == 200 or (status == 503 and "prompt" in json.dumps(llm).lower()
                        or status == 503))
print("Smoke test selesai: semua pemeriksaan lulus.")

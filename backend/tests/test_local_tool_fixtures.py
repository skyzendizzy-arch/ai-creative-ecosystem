"""Kesetaraan executor lokal Python dengan fixture bersama browser."""

import json
from pathlib import Path

from app.local_tools import LOCAL_EXECUTORS

FIXTURES = json.loads(
    (Path(__file__).resolve().parents[2]
     / "shared" / "local-tool-fixtures.json").read_text(encoding="utf-8"))


def test_python_local_tools_match_shared_fixtures():
    assert len(FIXTURES["cases"]) == 16
    for case in FIXTURES["cases"]:
        assert LOCAL_EXECUTORS[case["tool_id"]](case["inputs"]) == case["expected"], case["id"]

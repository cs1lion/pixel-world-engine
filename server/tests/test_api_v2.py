"""API v2（`/api/v2/*`）：统一信封、Pydantic 响应模型、游标与错误面。"""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from events.api import create_app
from events.log import MAX_LIMIT, EventLog


@pytest.fixture()
def client_and_log(tmp_path: Path):
    log = EventLog(":memory:")
    with TestClient(create_app(log, tmp_path / "memory")) as client:
        yield client, log


def _fill(log: EventLog, n: int) -> None:
    for index in range(n):
        log.append(kind="world.changed", actor="world", payload={"n": index}, at=float(index))


def test_meta_返回统一信封与能力清单(client_and_log) -> None:
    client, log = client_and_log
    _fill(log, 2)
    response = client.get("/api/v2/meta")
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"ok", "data", "meta"}
    assert body["ok"] is True
    assert body["meta"]["api_version"] == "2"
    assert body["meta"]["server_version"] == "2.0.0"
    assert body["meta"]["request_id"]
    data = body["data"]
    assert data["event_count"] == 2
    assert data["latest_event_id"] == 2
    assert "events.cursor" in data["capabilities"]
    assert data["limits"]["events.max_limit"] == MAX_LIMIT
    assert data["limits"]["utterance_max_chars"] > 0


def test_request_id_透传(client_and_log) -> None:
    client, _ = client_and_log
    response = client.get("/api/v2/meta", headers={"X-Request-Id": "req-abc-123"})
    assert response.json()["meta"]["request_id"] == "req-abc-123"


def test_events_信封字段与游标语义(client_and_log) -> None:
    client, log = client_and_log
    _fill(log, 5)
    first = client.get("/api/v2/events", params={"since": 0, "limit": 2}).json()
    assert first["ok"] is True
    data = first["data"]
    assert [item["id"] for item in data["events"]] == [1, 2]
    assert data["latest_id"] == 5
    assert data["has_more"] is True
    assert data["next_since"] == 2
    assert set(data["events"][0]) == {"id", "at", "kind", "actor", "payload"}

    rest = client.get("/api/v2/events", params={"since": 2, "limit": 100}).json()["data"]
    assert [item["id"] for item in rest["events"]] == [3, 4, 5]
    assert rest["has_more"] is False
    assert rest["next_since"] == 5

    caught_up = client.get("/api/v2/events", params={"since": 5}).json()["data"]
    assert caught_up["events"] == []
    assert caught_up["has_more"] is False
    assert caught_up["next_since"] == 5


def test_events_越界游标走统一错误信封(client_and_log) -> None:
    client, _ = client_and_log
    response = client.get("/api/v2/events", params={"since": 2**63})
    assert response.status_code == 422
    body = response.json()
    assert body["ok"] is False
    assert body["error"]["code"] == "invalid_request"
    assert body["meta"]["api_version"] == "2"


def test_v1_契约不被_v2_升级改动(client_and_log) -> None:
    client, log = client_and_log
    _fill(log, 1)
    legacy = client.get("/api/events").json()
    assert legacy == {
        "events": [{"id": 1, "at": 0.0, "kind": "world.changed", "actor": "world", "payload": {"n": 0}}],
        "latestId": 1,
        "hasMore": False,
    }


def test_world_summary_投影建筑并接受世界尺寸(client_and_log) -> None:
    client, log = client_and_log
    log.append(
        kind="world.changed",
        actor="world",
        payload={"change": "building.built", "instanceId": "wave_house#1"},
        at=1.0,
    )
    log.append(
        kind="world.changed",
        actor="world",
        payload={"change": "building.built", "instanceId": "code_forge#2"},
        at=2.0,
    )
    log.append(
        kind="world.changed",
        actor="world",
        payload={"change": "building.removed", "instanceId": "wave_house#1"},
        at=3.0,
    )
    body = client.get("/api/v2/world/summary", params={"width": 96, "height": 72}).json()
    assert body["ok"] is True
    world = body["data"]["world"]
    assert world["buildingIds"] == ["code_forge#2"]
    assert world["buildingCount"] == 1
    assert world["width"] == 96 and world["height"] == 72
    assert body["data"]["latest_event_id"] == 3
    assert "as_of" in body["data"]


def test_memory_v2_目录与全文(client_and_log) -> None:
    client, log = client_and_log
    log.append(kind="world.changed", actor="world", payload={"change": "weather", "weather": "rain"}, at=2_000)
    draft = {
        "kind": "event",
        "title": "渡口的第一夜",
        "body": "我在旧站牌下点了一盏灯。",
        "source": "direct_observation",
        "evidence": [1],
        "at": 1500,
    }
    created = client.post("/api/memory/write", json=draft)
    assert created.status_code == 201, created.text

    listing = client.get("/api/v2/memory/entries").json()
    assert listing["ok"] is True
    assert listing["data"]["count"] == 1
    assert listing["data"]["entries"][0]["title"] == "渡口的第一夜"

    entry = client.get("/api/v2/memory/entry", params={"path": created.json()["path"]}).json()
    assert entry["ok"] is True
    assert "渡口的第一夜" in str(entry["data"])

    missing = client.get("/api/v2/memory/entry", params={"path": "events/不存在.md"})
    assert missing.status_code == 422
    assert missing.json()["ok"] is False
    assert missing.json()["error"]["code"] == "memory_lookup_failed"


def test_intent_v2_请求不合法走统一信封(client_and_log) -> None:
    client, _ = client_and_log
    response = client.post("/api/v2/world/intent", json={"utterance": "下雨"})
    assert response.status_code == 422
    body = response.json()
    assert body["ok"] is False
    assert body["error"]["code"] == "invalid_request"
    assert "templates" in body["error"]["message"]


def test_intent_v2_没配模型时是_503_信封(client_and_log, monkeypatch) -> None:
    client, _ = client_and_log
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    payload = {"utterance": "下雨", "templates": [{"id": "weather", "displayName": "天气", "boundTask": None}]}
    response = client.post("/api/v2/world/intent", json=payload)
    assert response.status_code == 503
    body = response.json()
    assert body["ok"] is False
    assert body["error"]["code"] == "model_unavailable"
    assert body["meta"]["api_version"] == "2"
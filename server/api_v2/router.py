"""API v2 路由：元信息、事件游标、世界摘要、记忆读面、意图解释。"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated, Any

from fastapi import APIRouter, Body, FastAPI, Query, Request

from api_v2.errors import ApiV2Error, _meta_of, install_error_handlers
from api_v2.schemas import (
    ApiSuccess,
    EventsPage,
    EventItem,
    IntentData,
    MemoryListData,
    ServerMetaData,
    WorldSummaryData,
)
from events.log import DEFAULT_LIMIT, MAX_LIMIT, EventLog
from events.projection import world_summary
from oracle import orchestrator
from oracle.api import _caller_of, _check_request, _envelope, _model_name, _world_summary
from oracle.orchestrator import MAX_UTTERANCE_CHARS, ModelUnavailable

API_VERSION = "2"
SERVER_VERSION = "2.0.0"
MAX_SINCE = 2**63 - 1

CAPABILITIES = [
    "meta",
    "events.cursor",
    "world.summary",
    "world.intent",
    "memory.entries",
    "memory.entry",
]

router = APIRouter(prefix="/api/v2", tags=["v2"])


def _log_of(request: Request) -> EventLog:
    log = getattr(request.app.state, "event_log", None)
    if log is None:  # pragma: no cover - 装配漏了才会走到
        raise RuntimeError("app.state.event_log 未装配")
    return log


def _writer_of(request: Request):
    writer = getattr(request.app.state, "memory_writer", None)
    if writer is None:  # pragma: no cover - 装配漏了才会走到
        raise RuntimeError("app.state.memory_writer 未装配")
    return writer


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


@router.get("/meta", response_model=ApiSuccess[ServerMetaData], summary="服务能力发现")
def get_meta(request: Request) -> ApiSuccess[ServerMetaData]:
    log = _log_of(request)
    return ApiSuccess(
        data=ServerMetaData(
            api_version=API_VERSION,
            server_version=SERVER_VERSION,
            event_count=log.count(),
            latest_event_id=log.latest_id(),
            capabilities=list(CAPABILITIES),
            limits={
                "events.default_limit": DEFAULT_LIMIT,
                "events.max_limit": MAX_LIMIT,
                "utterance_max_chars": MAX_UTTERANCE_CHARS,
            },
        ),
        meta=_meta_of(request),
    )


@router.get("/events", response_model=ApiSuccess[EventsPage], summary="按游标读取事件")
def list_events(
    request: Request,
    since: Annotated[int, Query(ge=0, le=MAX_SINCE, description="排他游标：只返回 id 更大的事件")] = 0,
    limit: Annotated[int, Query(ge=1, le=MAX_LIMIT)] = DEFAULT_LIMIT,
) -> ApiSuccess[EventsPage]:
    log = _log_of(request)
    try:
        events = log.read(since=since, limit=limit)
    except ValueError as exc:  # EventValidationError 是 ValueError 的子类
        raise ApiV2Error(422, "invalid_cursor", str(exc)) from exc
    latest = log.latest_id()
    items = [EventItem(**event.to_json()) for event in events]
    page = EventsPage(
        events=items,
        latest_id=latest,
        has_more=bool(items) and items[-1].id < latest,
        next_since=items[-1].id if items else since,
    )
    return ApiSuccess(data=page, meta=_meta_of(request))


@router.get("/world/summary", response_model=ApiSuccess[WorldSummaryData], summary="世界摘要（建筑投影）")
def get_world_summary(
    request: Request,
    width: Annotated[int | None, Query(ge=1, le=4096, description="世界宽度（格）；与 height 同时给")] = None,
    height: Annotated[int | None, Query(ge=1, le=4096, description="世界高度（格）；与 width 同时给")] = None,
) -> ApiSuccess[WorldSummaryData]:
    world_size = {"width": width, "height": height} if width is not None and height is not None else None
    summary = world_summary(_log_of(request), world_size, None)
    return ApiSuccess(
        data=WorldSummaryData(
            world=summary,
            latest_event_id=_log_of(request).latest_id(),
            as_of=_now_iso(),
        ),
        meta=_meta_of(request),
    )


@router.get("/memory/entries", response_model=ApiSuccess[MemoryListData], summary="记忆目录")
def list_memory_entries(request: Request) -> ApiSuccess[MemoryListData]:
    entries = _writer_of(request).list_entries()
    return ApiSuccess(data=MemoryListData(entries=list(entries), count=len(entries)), meta=_meta_of(request))


@router.get("/memory/entry", response_model=ApiSuccess[dict[str, Any]], summary="读一条记忆全文")
def read_memory_entry(
    request: Request,
    path: str | None = None,
    section: str | None = None,
    at: float | None = None,
) -> ApiSuccess[dict[str, Any]]:
    try:
        entry = _writer_of(request).read_entry(path, section, at)
    except ValueError as exc:
        raise ApiV2Error(422, "memory_lookup_failed", str(exc)) from exc
    return ApiSuccess(data=dict(entry), meta=_meta_of(request))


@router.post("/world/intent", response_model=ApiSuccess[IntentData], summary="把一句话解释成白名单意图")
def interpret_intent_v2(request: Request, body: Any = Body(...)) -> ApiSuccess[IntentData]:
    problem = _check_request(body)
    if problem is not None:
        raise ApiV2Error(422, "invalid_request", problem)
    try:
        caller = _caller_of(request)
        result = orchestrator.interpret(
            body["utterance"],
            body["templates"],
            body.get("context"),
            caller,
            _world_summary(request, body),
        )
    except ModelUnavailable as exc:
        raise ApiV2Error(503, "model_unavailable", str(exc)) from exc
    envelope = _envelope(result, _model_name(request))
    data = IntentData(
        intent=envelope["intent"],
        model=envelope["model"],
        source=envelope["source"],
        narrative=envelope.get("narrative"),
    )
    return ApiSuccess(data=data, meta=_meta_of(request))


def mount_v2(app: FastAPI) -> None:
    """把 v2 路由与统一错误处理挂到 app 上（由 `events.api.create_app` 调用）。"""
    install_error_handlers(app)
    app.include_router(router)
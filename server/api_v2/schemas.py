"""API v2 的响应模型（Pydantic v2）。"""

from __future__ import annotations

from typing import Any, Generic, Literal, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiMeta(BaseModel):
    api_version: str = "2"
    server_version: str = "2.0.0"
    request_id: str


class ApiSuccess(BaseModel, Generic[T]):
    ok: Literal[True] = True
    data: T
    meta: ApiMeta


class ApiErrorBody(BaseModel):
    code: str
    message: str
    details: dict[str, Any] | None = None


class ApiFailure(BaseModel):
    ok: Literal[False] = False
    error: ApiErrorBody
    meta: ApiMeta


class EventItem(BaseModel):
    id: int
    at: float
    kind: str
    actor: str
    payload: dict[str, Any] = Field(default_factory=dict)


class EventsPage(BaseModel):
    events: list[EventItem]
    latest_id: int
    has_more: bool
    next_since: int


class ServerMetaData(BaseModel):
    api_version: str
    server_version: str
    event_count: int
    latest_event_id: int
    capabilities: list[str]
    limits: dict[str, int]


class WorldSummaryData(BaseModel):
    world: dict[str, Any]
    latest_event_id: int
    as_of: str


class MemoryEntryItem(BaseModel):
    model_config = {"extra": "allow"}


class MemoryListData(BaseModel):
    entries: list[dict[str, Any]]
    count: int


class MemoryEntryData(BaseModel):
    model_config = {"extra": "allow"}


class IntentData(BaseModel):
    intent: dict[str, Any]
    model: str
    source: str
    narrative: str | None = None
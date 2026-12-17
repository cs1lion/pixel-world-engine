"""API v2 错误类型与异常处理：把 v2 路径下的所有失败都装进统一信封。

非 v2 路径的校验失败仍按 FastAPI 默认形状返回（`{"detail": [...]}`），
保证 v1 契约不被这次升级改动。
"""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from api_v2.schemas import ApiErrorBody, ApiFailure, ApiMeta


class ApiV2Error(Exception):
    """v2 端点内部抛出的业务错误；由统一 handler 转成 ApiFailure 信封。"""

    def __init__(self, status_code: int, code: str, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


def request_id_of(request: Request) -> str:
    """读 `X-Request-Id`（≤64 字符）或现生成一个 16 位十六进制 id。"""
    raw = request.headers.get("x-request-id")
    if isinstance(raw, str) and 0 < len(raw) <= 64 and raw.isprintable():
        return raw
    import uuid

    return uuid.uuid4().hex[:16]


def _meta_of(request: Request) -> ApiMeta:
    return ApiMeta(api_version="2", server_version="2.0.0", request_id=request_id_of(request))


def _failure(status_code: int, code: str, message: str, request: Request, details: dict[str, Any] | None = None) -> JSONResponse:
    body = ApiFailure(
        error=ApiErrorBody(code=code, message=message, details=details),
        meta=_meta_of(request),
    )
    return JSONResponse(status_code=status_code, content=body.model_dump())


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiV2Error)
    async def _api_v2_error(request: Request, exc: ApiV2Error) -> JSONResponse:
        return _failure(exc.status_code, exc.code, exc.message, request, exc.details)

    @app.exception_handler(RequestValidationError)
    async def _validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
        if not request.url.path.startswith("/api/v2"):
            # v1 保持原样：FastAPI 默认形状。
            return JSONResponse(status_code=422, content={"detail": jsonable_encoder(exc.errors())})
        fields = [
            {
                "loc": list(error.get("loc", [])),
                "msg": error.get("msg", ""),
                "type": error.get("type", ""),
            }
            for error in exc.errors()
        ]
        return _failure(422, "invalid_request", "请求参数不合法", request, {"fields": fields})
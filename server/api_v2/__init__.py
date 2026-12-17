"""pixel-world-engine API v2。

v1（`/api/*`）继续保留为兼容面（frozen legacy）；v2 从 `/api/v2/*` 起提供：
- 统一响应信封：成功 `{ok: true, data, meta}`，失败 `{ok: false, error, meta}`；
- Pydantic 响应模型（OpenAPI 自动生成，字段 snake_case，不再混用 camelCase）；
- 每个响应带 `meta.request_id` / `meta.api_version` / `meta.server_version`；
- `GET /api/v2/meta` 作为能力发现入口（版本、游标上限、事件量、capabilities）。

装配入口：`mount_v2(app)`，由 `events.api.create_app` 调用。
"""

from api_v2.router import mount_v2, router

__all__ = ["router", "mount_v2"]
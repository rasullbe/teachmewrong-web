# Swagger integration

Frontend does not keep a manual endpoint list. Backend Swagger is the single
source of truth for routes, DTOs, status codes, and auth requirements.

## URLs

```text
Swagger UI:       http://localhost:5015/swagger
Swagger document: http://localhost:5015/swagger/v1/swagger.json
API base URL:     http://localhost:5015
```

Swagger is enabled in Development only.

After stack selection, generate client types from the Swagger document.
Do not duplicate endpoint contracts by hand.

## Auth in Swagger

1. `POST /api/Auth/login` with `{ "email": "...", "password": "..." }`.
2. Copy `data.token`.
3. Press **Authorize** in Swagger UI.
4. Paste `Bearer <token>` in the `Authorization` value.

`GET /api/Auth/me` returns the current user. Admin routes require `Admin` or
`Owner`. Old tokens stop working after password, role, or status changes.

## Response envelope

Success:

```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "timestamp": "2026-11-28T00:00:00Z"
}
```

Error:

```json
{
  "statusCode": 429,
  "message": "AI quota exceeded: Explanation daily limit is 15.",
  "code": "AI_QUOTA_EXCEEDED",
  "errors": [],
  "traceId": "...",
  "timestamp": "2026-11-28T00:00:00Z"
}
```

`Retry-After` is returned with `429` responses.

## CORS

Development allowlist:

```text
http://localhost:5015
https://localhost:7274
http://127.0.0.1:5015
https://127.0.0.1:7274
```

If the frontend uses another port, add it to `Cors:AllowedOrigins` in the API
config or through `Cors__AllowedOrigins__<index>` environment variables.

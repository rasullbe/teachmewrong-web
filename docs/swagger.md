# Swagger integration

Backend Swagger is the source of truth for routes, DTOs, status codes, and auth
requirements. The frontend client mirrors the wire format in `src/types/api.ts`
and `src/lib/api/services.ts`.

## URLs

```text
Swagger UI:       http://localhost:5015/swagger
Swagger document: http://localhost:5015/swagger/v1/swagger.json
API base URL:     http://localhost:5015
```

Swagger is enabled in Development only.

## Auth in Swagger

1. `POST /api/Auth/login` with `{ "Email": "...", "Password": "..." }`.
2. Copy `Data.Token`.
3. Press **Authorize** in Swagger UI.
4. Paste `Bearer <token>` in the `Authorization` value.

`GET /api/Auth/me` returns `Data` as the current user. Admin routes require
`Admin` or `Owner`. Old tokens stop working after password, role, or status
changes.

Recovery flows used by the frontend:

- `POST /api/AccountRecovery/password/forgot` with `{ "Email": "..." }`.
- `POST /api/AccountRecovery/password/reset` with
  `{ "Token": "...", "NewPassword": "..." }`.
- `POST /api/AccountRecovery/email/verify` with `{ "Token": "..." }`.
- Authenticated `POST /api/AccountRecovery/email/send-verification` with no body.

Tokens come from the `token` query parameter on email links. Passwords are
never stored or logged by the frontend. Missing SMTP or frontend URL settings
are reported as localized configuration errors.

## Response envelope

Success responses always use HTTP 200 and PascalCase JSON:

```json
{
  "Success": true,
  "Message": "Success",
  "Data": {},
  "Timestamp": "2026-11-28T00:00:00Z"
}
```

Errors use PascalCase except for the IP and auth rate limiter:

```json
{
  "StatusCode": 429,
  "Message": "AI quota exceeded. Explanation daily limit is 15.",
  "Code": "AI_QUOTA_EXCEEDED",
  "Errors": [],
  "TraceId": "...",
  "Timestamp": "2026-11-28T00:00:00Z"
}
```

`Retry-After` is returned with quota `429` responses and exposed through CORS,
so the browser can read it.

## Wire-format rules

- Request and response property names are PascalCase. JSON requests are
  case-insensitive, but responses are not converted.
- Enums serialize as numbers. Frontend numeric enum tables mirror backend
  values.
- Circular navigation properties are nulled by the backend. Use flat ids and
  explicitly included collections.
- AI calls are slow. The frontend uses longer per-endpoint timeouts for lesson
  generation, explanation, and assessment.

## CORS

Development allowlist includes the configured origins. Local frontend defaults
to `http://localhost:5173`, which must be present in `Cors:AllowedOrigins` or
supplied through `Cors__AllowedOrigins__<index>` environment variables.
`Authorization` and `Content-Type` are allowed request headers. `Retry-After`
is exposed to the browser. Credentials are not used.

## Endpoint groups used by the UI

- `Auth`: register, login, current user, and change password.
- `AccountRecovery`: forgot/reset password, verify email, and authenticated resend.
- `Users`: profile `GET/PUT /me/profile`, settings `GET/PUT /me/settings`,
  user updates `GET/PUT /{id}`, admin status `PATCH /{id}/status`.
- `Friends`: list `GET /`, requests `GET /requests`, add `POST /requests` with
  `{ "Email": "..." }`, accept/decline, and remove `DELETE /{id}`.
- `CodeExecution`: supported languages and isolated execution.
- `Curriculum`, `LearningPaths`, `Exercises`, `AiTeacher`, `AiExaminer`,
  `Projects`, `Gamification`, `Admin`: catalog, lessons, assessments, project
  submissions, progress, and diagnostics.

Production code execution runs inside an isolated Docker runner with time,
memory, process, and network restrictions. A local non-isolated runner is an
explicit opt-in development fallback only; it must never be enabled in
production. When an endpoint is missing or returns `501`/`503`, the UI shows a
localized error and never substitutes fake results.

Project submission persists a submission. A pending review with zero score and
`Passed = false` is not a verdict.

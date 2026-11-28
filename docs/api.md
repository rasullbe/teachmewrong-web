# API integration notes

## Base URL

```text
http://localhost:5015
```

Development only: Swagger UI is served at `/`.

## Auth

Login:

```http
POST /api/Auth/login
Content-Type: application/json

{ "email": "...", "password": "..." }
```

Use the returned token:

```http
Authorization: Bearer <token>
```

Protected endpoints reject anonymous calls with `401`. Admin endpoints require
role `Admin` or `Owner`.

Tokens are checked against the database on every request. After password,
role, or active-status changes, the old token stops working immediately.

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

## Main endpoints

### Auth

- `POST /api/Auth/register`
- `POST /api/Auth/login`
- `GET /api/Auth/me`
- `POST /api/Auth/change-password`

### Curriculum

- `GET /api/Curriculum/tracks?includeUnpublished=false`
- `GET /api/Curriculum/tracks/{id}`
- `GET /api/Curriculum/topics/{id}`
- `GET /api/Curriculum/my-progress`

### Learning paths

- `GET /api/LearningPaths`
- `GET /api/LearningPaths/{id}`
- `GET /api/LearningPaths/{id}/topics/{order}`

### Exercises

- `GET /api/Exercises/topic/{topicId}`
- `GET /api/Exercises/{id}`
- `POST /api/Exercises/{id}/attempt`
- `GET /api/Exercises/{id}/my-attempts`

### AI

- `POST /api/AiTeacher/generate-lesson`
- `POST /api/AiTeacher/explain?topicId={id}`
- `POST /api/AiExaminer/evaluate-attempt/{attemptId}`

AI calls consume daily quotas and may return `429 AI_QUOTA_EXCEEDED`.

### Projects and gamification

- `GET /api/Projects/module/{moduleId}`
- `GET /api/Projects/{id}`
- `POST /api/Projects/{id}/submit`
- `GET /api/Projects/submissions/{submissionId}`
- `GET /api/Gamification/achievements`
- `GET /api/Gamification/my-achievements`
- `GET /api/Gamification/leaderboard`

### Admin

Requires `Admin` or `Owner`.

- `GET /api/Admin/analytics`
- `GET /api/Admin/audit-logs`
- `POST /api/Admin/tracks/{id}/publish`
- `GET /api/Admin/prompts/{agentType}`
- `POST /api/Admin/prompts`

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

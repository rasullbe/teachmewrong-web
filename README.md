# TeachMeWrong Web

Frontend repository for TeachMeWrong.

## Status

Framework stack is not selected yet. This repository contains only neutral
base files: ignore rules, environment template, and Swagger integration notes.

## API

Backend repository: `D:\Coding\TeachMeWrong`

```text
API:        http://localhost:5015
Swagger UI: http://localhost:5015/swagger
```

Swagger is the single source of truth for endpoints, DTOs, errors, and auth.

See [docs/swagger.md](docs/swagger.md) for Swagger-based integration notes.

## Planned structure

```text
src/     application source, populated after stack selection
public/  static assets
docs/    project and Swagger notes
```

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `API_BASE_URL` and `SWAGGER_URL` to the running backend URLs.
3. Add framework-specific scripts after stack selection.

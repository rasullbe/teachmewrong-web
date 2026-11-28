# TeachMeWrong Web

Frontend repository for TeachMeWrong.

## Status

Framework stack is not selected yet. This repository contains only neutral
base files: ignore rules, environment template, and API integration notes.

## API

Backend repository: `D:\Coding\TeachMeWrong`  
Local API: `http://localhost:5015`  
Swagger UI: `http://localhost:5015/` in Development

See [docs/api.md](docs/api.md) for auth flow, response envelope, and endpoints.

## Planned structure

```text
src/     application source, populated after stack selection
public/  static assets
docs/    project and API notes
```

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `API_BASE_URL` to the running backend URL.
3. Add framework-specific scripts after stack selection.

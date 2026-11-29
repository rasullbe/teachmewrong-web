# TeachMeWrong Web

Frontend for TeachMeWrong: academic programming education with an AI Teacher,
an AI Examiner, staged lessons, a coding workspace with isolated server-side
execution, project submissions, friends, profile/settings, and progress
tracking. Features use the real backend API; unavailable flows surface a
localized error instead of simulated data.

## Stack

- Vite 8, React 19, TypeScript 7 (strict), Tailwind CSS 4
- React Router 7, TanStack Query 5, Zustand 5
- React Hook Form + Zod, Radix primitives, Lucide icons, Motion
- Monaco Editor, Recharts, Sonner

## Local setup

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

PowerShell may block `npm.ps1`; use:

```powershell
& 'C:\Program Files\nodejs\npm.cmd' run dev
```

Scripts:

- `npm run dev` - Vite dev server.
- `npm run typecheck` - strict TypeScript check.
- `npm run build` - curriculum validation, typecheck, production bundle in `dist/`.
- `npm run preview` - serve the production bundle locally.
- `npm run check:curriculum` - validate all 15 backend and 15 frontend locale files.
- `npm run check:visual` - route/state visual and contrast regression check.
- `npm run check:scenarios` - live lesson scenarios across paths and locales.

## Environment

```dotenv
VITE_API_BASE_URL=http://localhost:5015
VITE_SWAGGER_URL=http://localhost:5015/swagger
VITE_SWAGGER_DOCUMENT_URL=http://localhost:5015/swagger/v1/swagger.json
```

Leave `VITE_API_BASE_URL` empty only for static UI review: every server-backed
screen then shows a localized “unavailable” error. Swagger remains the source
of truth for endpoints, DTOs, errors, and auth.

In production the backend executes submitted code in an isolated Docker
container with CPU, memory, process, and time limits. A non-isolated local
runner exists only as an explicit opt-in development fallback; it must never be
enabled in production. Never point a production build at that fallback.

## API integration

`src/lib/api/client.ts` implements the typed fetch client:

- Bearer token from `localStorage`.
- `{ Success, Message, Data, Timestamp }` success envelope.
- PascalCase DTOs from `src/types/api.ts` and `src/lib/api/services.ts`; no camelCase conversion.
- Localized, user-safe error messages. Raw provider and stack details are never
  shown.
- `Retry-After` is exposed by backend CORS and read on quota errors.
- Persisted sessions are checked against `GET /api/Auth/me` on boot. Stored
  sessions without a valid token are rejected and cleared by the guard.

Backend capabilities used by this frontend:

- Auth: register, login, current user, and change password.
- Recovery: `POST /api/AccountRecovery/password/forgot|reset`,
  `POST /api/AccountRecovery/email/verify`, and authenticated
  `POST /api/AccountRecovery/email/send-verification`.
- Users: profile via `GET/PUT /api/Users/me/profile` and settings via
  `GET/PUT /api/Users/me/settings`; admin status via `PATCH /api/Users/{id}/status`.
- Curriculum and catalog: tracks, topics, learning paths, my progress.
- AI Teacher: lesson generation and topic explanation.
- Examiner: assessment of persisted exercise attempts.
- Code execution: supported languages and isolated execution via
  `GET/POST /api/CodeExecution`.
- Projects: listing, submission, and submission status.
- Gamification: achievements and leaderboard.
- Friends: `GET /api/Friends`, `GET /api/Friends/requests`, accept/decline,
  `POST /api/Friends/requests` with `{ Email }`, and `DELETE /api/Friends/{id}`.

Unavailable endpoints return localized errors. Local files in `src/mocks/` are
reference content for public examples only; they are not a data source for
server-backed screens.

## Internationalization

Russian is the default. Uzbek and English are complete. All user-facing UI copy
lives in `src/i18n/*.ts`; no UI text is hardcoded in components. Curriculum
titles and descriptions come from `src/mocks/roadmaps/{pathId}/{locale}.json`,
byte-identical snapshots of the backend catalog. Uzbek uses natural Uzbek Latin
grammar while keeping common software terms unchanged. Language is persisted
in `localStorage`, applied to `document.documentElement.lang`, sent as
`Accept-Language`, and switching it invalidates cached localized queries so
titles update immediately. Progress stays tied to stable topic IDs.

## Structure

```text
src/app/          router, providers, application entry
src/components/   UI primitives and layouts
src/features/     landing, auth, dashboard, paths, lesson, AI, IDE,
                  projects, gamification, account, admin, static pages
src/i18n/         dictionaries and locale provider
src/lib/api/      typed client and endpoint services
src/mocks/roadmaps/  per-path per-locale curriculum snapshots; other labelled examples
src/store/        auth, learning, and UI state
src/styles/       design tokens and global styles
public/brand/     official TMW monogram
docs/swagger.md   backend integration notes
```

## Design

Brand tokens (navy `#003049`, cream `#FDF0D5`, restrained semantic colors) are
centralized in `src/styles/globals.css`. The official monogram is in
`public/brand/tmw-monogram.png`. Layouts cover desktop through mobile, with
keyboard focus states, labels, semantic landmarks, and practical WCAG 2.2 AA
contrast.

## Deployment

Build with `npm run build`; serve `dist/` with any static host. The build runs
`npm run check:curriculum` first and fails on any missing/mismatched locale
file. Configure SPA fallback to `index.html` for client routes such as
`/app/leaderboard`. Set `VITE_API_BASE_URL` for the target backend and allow the
deployed origin in backend CORS. Keep frontend roadmap snapshots in sync with
the backend `LearningPath` catalog on every curriculum change.

For production, run the backend and isolated code runner as Docker services.
Do not enable the local non-isolated execution fallback in a production
environment.

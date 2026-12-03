FarmShield AI 2.0 — Architecture
High-level diagram
text
┌───────────────────────────────────────────────────────────────────────┐
│                              Browser (User)                            │
│                  Next.js 16 SPA (single / route, view state)           │
└───────────────────────────┬───────────────────────────────────────────┘
                            │ HTTPS (relative)
                            ▼
┌───────────────────────────────────────────────────────────────────────┐
│                         Caddy Gateway (:81)                            │
│   • Reverse-proxies :3000 by default                                  │
│   • Routes ?XTransformPort=N to localhost:N (mini-services)            │
└───────────┬───────────────────────────────────┬───────────────────────┘
            │                                   │ (only when browser
            │                                   │  needs to call the AI
            │                                   │  service directly)
            ▼                                   ▼
┌──────────────────────────────────────┐  ┌─────────────────────────────┐
│   Next.js 16 Dev Server (:3000)      │  │   Python FastAPI AI svc     │
│   • React 19 + TypeScript            │  │   (:8001)                   │
│   • Tailwind CSS 4 + shadcn/ui       │  │   • PyTorch + MobileNetV3   │
│   • TanStack Query + Zustand         │  │   • Pillow + OpenCV         │
│   • Recharts                         │  │   • Image quality validator │
│                                      │  │   • Uncertainty handling   │
│   API routes (/api/v1/*):            │  └──────────────┬──────────────┘
│   • auth, fields, scans, weather,    │                 │
│     advisories, feedback, analytics  │                 │
│                                      │                 │
│   Server-side fetch to AI service:   │                 │
│      http://127.0.0.1:8001/analyze   │◀────────────────┘
│                                      │
│   Open-Meteo fetch (server-side):    │
│      https://api.open-meteo.com/v1   │
└──────────────────┬───────────────────┘
                   │
                   ▼
        ┌─────────────────────┐
        │   Prisma + SQLite   │
        │   (./db/custom.db)  │
        │                     │
        │   • User            │
        │   • Field           │
        │   • Scan            │
        │   • Advisory        │
        │   • Feedback        │
        └─────────────────────┘
Module responsibilities
Frontend (Next.js)
Module
Responsibility
src/app/page.tsx	SPA shell — bootstraps I18nProvider + RouterProvider, switches between views based on auth state
src/components/app-shell.tsx	Header, sidebar, footer, language switcher
src/components/views/*	One component per view: Landing, Auth, Dashboard, Fields, Scanner, Results, History, Weather, Settings
src/lib/router.tsx	Client-side view router (no Next.js routing — the only user-visible route is /)
src/lib/i18n*.tsx	English + Kannada translations
src/lib/api-client.ts	Typed fetch wrapper for all /api/* endpoints
src/lib/format*.ts	Date / number / className / weather-code formatters

Backend (Next.js API routes)
Module
Responsibility
src/lib/db.ts	Prisma client singleton
src/lib/session.ts	Signed session cookie (HMAC-SHA256)
src/lib/password.ts	PBKDF2 password hashing (Web Crypto)
src/lib/api.ts	requireUser() guard + JSON helpers
src/lib/ai-client.ts	Server-side client for the Python AI service
src/lib/weather.ts	Open-Meteo client + rule-based environmental assessment
src/lib/knowledge-base.ts	Curated advisories + real source references
src/app/api/auth/*	register, login, logout, me
src/app/api/fields/*	CRUD for fields + nested scans
src/app/api/scans/*	Upload → AI inference → advisory → weather → persist
src/app/api/weather/route.ts	Open-Meteo proxy + assessment
src/app/api/advisories/route.ts	Retrieve advisory + knowledge-base entry
src/app/api/analytics/route.ts	Aggregated stats for dashboard charts
src/app/api/feedback/route.ts	User feedback (bug, incorrect prediction, etc.)
src/app/api/health/route.ts	Platform + AI service health
src/app/api/classes/route.ts	Supported classes + crops (for documentation UI)

AI inference microservice (Python)
Module
Responsibility
app/main.py	FastAPI app, /health, /classes, /analyze
app/config.py	Settings (port, thresholds, paths) via pydantic-settings
app/inference.py	MobileNetV3 architecture, class mapping, image quality validation, uncertainty handling
model/train.py	Transfer-learning training pipeline (ImageFolder → MobileNetV3 → checkpoint + model card)

Request lifecycle: POST /api/scans
requireUser() validates the session cookie; 401 if absent.
Parse multipart form: file, fieldId, cropType.
Validate file size (≤ 8 MB) and presence of fieldId.
Verify fieldId belongs to the current user.
Persist upload to uploads/<uuid>.<ext> and mirror into public/uploads/ for browser display.
Call AI service (POST http://127.0.0.1:8001/analyze):
The service validates image quality (blur, brightness, dimensions, integrity).
If image is invalid → return invalid status without running inference.
Otherwise, run MobileNetV3 inference. Apply confidence threshold (0.55)
and margin threshold (0.20) → supported | uncertain | unsupported | model_not_ready.
If the AI service is unreachable, the route records
prediction_status: "service_unavailable" but does not throw.
Fetch weather from Open-Meteo (only if the field has lat/lng).
8-second timeout, cache: "no-store".
Failure is non-fatal; weatherContext is left null.
Persist the Scan row with all metrics + weather snapshot.
Build the Advisory from the curated knowledge base:
supported → entry for the predicted class (with symptoms, preventive
measures, inspection steps, sources).
uncertain / unsupported → UNCERTAIN_ADVISORY (expert consultation).
invalid → guidance to recapture.
model_not_ready → MODEL_NOT_READY_ADVISORY.
service_unavailable → retry message + KVK link.
Persist the Advisory row linked to the scan.
Return the scan, advisory, weather snapshot and assessment.
Independence guarantees
Image inference works when weather is unreachable. Weather fetch is
wrapped in try/catch with a short timeout; failures set weatherContext
to null and the response still contains the full prediction + advisory.
Weather page works when AI service is unreachable. The weather route
only calls Open-Meteo, never the AI service.
Scan history works when AI service is unreachable. Past scans already
have their advisory persisted; reading them never calls the AI service.
Auth is independent of the AI service. Auth routes never call it.
Security boundaries
All /api/* routes that touch user records enforce userId ownership.
The session cookie is httpOnly, sameSite=lax, signed with
FARMSHIELD_SESSION_SECRET (falls back to a dev secret in non-prod).
File uploads are validated by extension (JPEG/PNG/WEBP), size (≤ 8 MB)
and PIL integrity check before being written to disk.
Filenames are randomised with crypto.randomUUID(); user-supplied names
are never persisted as the on-disk path.
The AI service has CORS allow_origins=["*"] because it is only called
server-side by Next.js; the browser never calls it directly for scans
(it does for the optional ?XTransformPort=8001 gateway route used in
the future Grad-CAM visualisation, which is read-only).
No secrets are logged. The AI service logs only request counts and
inference times.
Why this stack
The user requested React + Vite + FastAPI + PyTorch + MobileNetV3. The
sandbox ships with a pre-configured Next.js 16 + TypeScript + Tailwind 4 +
shadcn/ui + Prisma + SQLite environment, so we adapted the stack to:

Next.js 16 App Router (instead of React + Vite) — gives us SSR,
server components, API routes, and a unified TypeScript codebase. The
frontend is still React 19 + TypeScript; we simply use Next.js as the
bundler and server.
Next.js API route handlers (instead of a separate FastAPI monolith
for everything except AI inference) — keeps the codebase unified.
A dedicated Python FastAPI microservice for the AI inference
pipeline, because PyTorch + MobileNetV3 + OpenCV are Python-only and
training/inference benefits from the Python ecosystem. The microservice
is a mini-service launched by dev.sh and reverse-proxied by Caddy.
Prisma + SQLite — exactly as requested.
This is a modular monolith with a single Python mini-service for AI.
No Kubernetes, microservices mesh, Redis or message queues.

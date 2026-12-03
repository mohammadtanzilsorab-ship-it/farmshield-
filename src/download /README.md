FarmShield AI 2.0
Predict. Protect. Preserve.

FarmShield AI 2.0 is an intelligent crop health monitoring, decision-support
and voice-assisted agricultural platform. It helps farmers identify crop
diseases, understand environmental conditions, receive evidence-backed
recommendations — and now talk to a bilingual AI assistant in English or
ಕನ್ನಡ (Kannada).

This repository contains the production-grade reference implementation of
FarmShield AI 2.0 — a hackathon-ready platform with a real AI inference
pipeline, image quality validation, prediction uncertainty handling,
Open-Meteo weather integration, an LLM-powered agricultural advisor, a
bilingual voice chatbot, and a curated, source-backed advisory system — all
wrapped in a Nike-inspired 3D animated theme designed to be usable by
farmers with limited formal education.

What's inside
Layer
Tech
Frontend	Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, shadcn/ui, Recharts, Framer Motion (3D)
Backend	Next.js API route handlers (REST), Prisma ORM, SQLite
AI inference	Python FastAPI microservice, PyTorch 2.15, Torchvision 0.29, MobileNetV3-Small, Pillow, OpenCV
Smart Advisor	z-ai-web-dev-sdk LLM (server-side only) with curated knowledge base + live weather context
Voice (STT)	Browser SpeechRecognition API (primary) + z-ai-web-dev-sdk ASR (fallback)
Voice (TTS)	z-ai-web-dev-sdk TTS (English) + browser SpeechSynthesis (Kannada, better Indic voice coverage)
Weather	Open-Meteo (free, no API key required)
Languages	English + Kannada (i18n-ready for additional Indian languages)

Three major capabilities
1. AI crop disease detection
Upload leaf images (drag-drop or mobile camera).
MobileNetV3 transfer-learning pipeline in Python.
Image quality validation: format, size, integrity, blur, brightness, dimensions.
Uncertainty handling: supported | uncertain | unsupported | invalid | model_not_ready | service_unavailable.
Stores model version + prediction metadata with every scan.
2. Intelligent, weather-aware agricultural advisor
LLM-powered advisor grounded in the curated knowledge base + live Open-Meteo weather + field/scan context.
Strict system prompt forbids inventing pesticide dosages, sources, or treatment schedules.
Clearly distinguishes "general preventive advice" from "expert-approved treatment".
Recommends KVK consultation for high-stakes or uncertain cases.
Cites only real sources (ICAR, KVK, IIHR, TNAU, IRRI, EPPO, CABI, PlantVillage).
3. Bilingual voice-based AI chatbot (English + ಕನ್ನಡ)
Press the mic, speak your question, get a spoken answer.
Browser SpeechRecognition API for STT (supports kn-IN and en-US).
z-ai-web-dev-sdk ASR as a server-side fallback for browsers without Web Speech API.
z-ai-web-dev-sdk TTS for English playback.
Browser SpeechSynthesis API for Kannada playback (better OS-level Indic voice coverage).
Chat history persisted per field; suggested questions; expert-consultation badges; source links.
Quick start
1. Install dependencies
bash
# Frontend + backend (Next.js)
bun install

# AI microservice
cd mini-services/ai-service
pip install -r requirements.txt
2. Set up the database
bash
bun run db:push
3. Run the platform
The launcher (.zscripts/dev.sh) starts the Next.js dev server on port 3000
and any mini-service that has a package.json with a dev script. The AI
inference service under mini-services/ai-service is auto-started.

To run manually:

bash
# Terminal 1 — Next.js + Prisma
bun run dev

# Terminal 2 — AI inference service
cd mini-services/ai-service
PYTHONPATH=. uvicorn app.main:app --host 0.0.0.0 --port 8001
Open the preview — the Next.js app runs on port 3000 and is reverse-proxied
by Caddy on port 81.

4. (Optional) Train the MobileNetV3 model
Without a trained checkpoint, every /analyze request returns
prediction_status: "model_not_ready", image quality validation still runs,
and the advisor routes the farmer to expert consultation. No fake
predictions are ever produced.

To enable real predictions:

Download the PlantVillage dataset (Tomato/Potato/Corn subset) and the
Kaggle "Rice Leaf Diseases" dataset.
Arrange the images under mini-services/ai-service/data/raw/<CLASS_NAME>/
with folder names matching CLASS_NAMES in app/inference.py.
Run training:
bash
cd mini-services/ai-service
python -m model.train --epochs 12 --batch-size 32
The trained checkpoint is written to
mini-services/ai-service/model/farmshield_mobilenetv3.pt along with a
model_card.json describing validation accuracy and training history.

Demonstration workflow
A farmer can:

Open the app → landing page with Nike-style 3D hero, animated feature cards, voice spotlight.
Select language → English or ಕನ್ನಡ (persisted across reloads).
Sign in / register → PBKDF2-hashed passwords, signed session cookie.
Open the Voice Assistant → tap the big mic button, speak a question in English or Kannada.
Hear the answer → the assistant replies with grounded recommendations and reads it aloud.
Or upload a leaf image → drag-drop or camera → image quality validation → AI inference → advisory.
View analysis results → prediction status, confidence, image quality metrics, top-5 predictions, weather context, advisory with source links.
Track field health → every scan + conversation is persisted per field with timestamps.
Project structure
text
farmshield-ai/
├── prisma/
│   └── schema.prisma                # User, Field, Scan, Advisory, Feedback, Conversation
├── src/
│   ├── app/
│   │   ├── api/                     # All REST endpoints
│   │   │   ├── auth/{register,login,logout,me}
│   │   │   ├── fields/[fieldId]/scans
│   │   │   ├── scans/[scanId]
│   │   │   ├── advisor/chat         # LLM-powered advisor (NEW)
│   │   │   ├── voice/{transcribe,speak}  # STT + TTS (NEW)
│   │   │   ├── conversations        # Chat history (NEW)
│   │   │   ├── weather
│   │   │   ├── advisories
│   │   │   ├── feedback
│   │   │   ├── analytics
│   │   │   ├── classes
│   │   │   ├── health
│   │   │   └── uploads/[id]
│   │   ├── layout.tsx
│   │   └── page.tsx                 # SPA shell (single user-visible route)
│   ├── components/
│   │   ├── app-shell.tsx            # Header + sidebar + footer
│   │   ├── motion-3d.tsx            # Nike-style 3D motion primitives (NEW)
│   │   └── views/                   # Landing, Auth, Dashboard, Fields,
│   │                                 # Scanner, Results, History, Weather,
│   │                                 # Assistant (NEW), Settings
│   └── lib/
│       ├── advisor.ts               # Server-only LLM advisor (NEW)
│       ├── advisor-shared.ts        # Client-safe advisor constants (NEW)
│       ├── ai-client.ts             # Server-side client for Python service
│       ├── api-client.ts            # Browser API client
│       ├── api.ts                   # requireUser / error helpers
│       ├── db.ts                    # Prisma client
│       ├── format.ts                # Date / number / className formatters
│       ├── format-weather.ts        # Weather code descriptions
│       ├── i18n.ts                  # EN + KN translations (voice strings added)
│       ├── i18n-context.tsx         # React context for locale
│       ├── knowledge-base.ts        # Curated advisories + sources
│       ├── password.ts              # PBKDF2 hashing (Web Crypto)
│       ├── router.tsx               # SPA view router (client state)
│       ├── session.ts               # Signed session cookie (HMAC)
│       └── weather.ts               # Open-Meteo client + assessment
├── mini-services/
│   └── ai-service/                  # Python FastAPI + PyTorch service
│       ├── app/{main,config,inference}.py
│       ├── model/train.py           # Transfer-learning training pipeline
│       ├── start.sh                 # Launcher used by dev.sh
│       └── README.md
├── docs/
│   ├── architecture.md
│   ├── api-contract.md
│   ├── model-evaluation.md
│   ├── database-schema.md
│   └── sources.md
├── tests/
│   └── test_backend.py              # 32+ smoke tests
├── README.md (this file)
├── .env.example
└── .gitignore
API endpoints (versioned under /api/v1/*)
Method
Path
Purpose
GET	/api/health	Platform + AI service health
POST	/api/auth/register	Create account
POST	/api/auth/login	Sign in
POST	/api/auth/logout	Sign out
GET	/api/auth/me	Current user
GET	/api/fields	List user's fields
POST	/api/fields	Create field
GET	/api/fields/{id}	Get field
PATCH	/api/fields/{id}	Update field
DELETE	/api/fields/{id}	Delete field + scans
GET	/api/fields/{id}/scans	List scans for a field
GET	/api/scans	List current user's scans
POST	/api/scans	Upload image → inference + advisory + weather
GET	/api/scans/{id}	Get scan with advisory + weather
GET	/api/weather?lat=&lng=&crop=	Open-Meteo snapshot + assessment
POST	/api/advisories	Get advisory for a scan
POST	/api/advisor/chat	LLM-powered advisor (NEW)
POST	/api/voice/transcribe	Speech-to-text (NEW)
POST	/api/voice/speak	Text-to-speech (NEW)
GET	/api/conversations	Chat history (NEW)
POST	/api/feedback	Submit feedback
GET	/api/analytics	Aggregated analytics
GET	/api/classes	Supported classes + crops
GET	/api/uploads/{id}	Serve an uploaded image

See docs/api-contract.md for full request/response
schemas.

Nike-style 3D theme
The interface uses Framer Motion to give the platform a kinetic, athletic,
premium feel — inspired by Nike's marketing site. Reusable motion primitives
live in src/components/motion-3d.tsx:

<Tilt3D> — perspective + mouse-tracked rotateX/Y on cards.
<KineticHeading> — character-by-character entrance with depth.
<ParallaxLayer> — scroll-linked vertical parallax.
<MagneticButton> — button that follows the cursor slightly.
<RevealOnScroll> — fade + rise + 3D rotateX on enter.
<MarqueeStrip> — infinite horizontal scroller for stats.
<FloatingBadge> — continuous subtle 3D float.
The landing page uses these for:

A bold kinetic hero heading.
A floating 3D mock of the mic button with parallax gradient layers.
Stat cards with mouse-tracked tilt.
A marquee strip of tech tags.
A voice-assistant spotlight section with a pulsing mic.
A bold final CTA with the brand tagline.
The dashboard uses 3D tilt on stat cards and a prominent gradient voice
assistant promo card with a floating "NEW" badge.

Farmer-friendly UX
The interface is designed for farmers with limited formal education:

Voice-first: the mic button is the largest, most prominent control. No typing required.
Big touch targets: quick-action tiles are minimum 88px tall — easy to tap on a phone.
Bilingual sub-labels: each quick action has a short label + sub-label
(e.g. "Voice Assistant" / "Speak", "Quick scan" / "Scan") so the meaning
is clear even without reading the full label.
Plain language: the LLM system prompt forces short sentences and
everyday words, with bullet points for actionable items.
Visual cues: status badges, expert-consultation notices, source links
with external-link icons.
Mobile-first: the layout is responsive and tested at mobile widths.
Security and reliability
Passwords hashed with PBKDF2-SHA256, 120 000 iterations, 16-byte salt.
Session cookie is HMAC-signed with FARMSHIELD_SESSION_SECRET.
z-ai-web-dev-sdk is server-only — the LLM/ASR/TTS API keys never
reach the browser. The client calls /api/advisor/chat,
/api/voice/transcribe, /api/voice/speak which call the SDK server-side.
File uploads validated by format, size (8 MB max) and image integrity.
Every API route that touches user records enforces userId ownership.
Errors are handled explicitly — image inference still works when the
weather service is unreachable, the advisor returns a safe fallback
when the LLM is unreachable, and the voice UI falls back from server
ASR/TTS to browser APIs when needed.
Model limitations
The MobileNetV3-Small backbone is trained on PlantVillage-style images,
which are captured under controlled conditions. Real field images often
differ in lighting, angle and background. Therefore:

Softmax confidence is not a calibrated probability. The platform
applies confidence (0.55) and margin (0.20) thresholds to flag uncertain
predictions.
The platform never auto-applies a disease category to an image. If
the model is uncertain, the image is invalid, or the model is not trained,
the farmer is routed to expert consultation.
See docs/model-evaluation.md for the full
evaluation protocol and known limitations.

Demonstration credentials
For convenience, a demo account is auto-created the first time you sign up.
Use any email + password (≥8 chars) to register your own. There is no
seeded admin account.

License & sources
FarmShield AI 2.0 is a demonstration product. Agricultural advisories cite
real, publicly verifiable publications from ICAR-IARI, ICAR-IIHR,
ICAR-ATARI KVK, TNAU, IRRI, EPPO, CABI and PlantVillage (Penn State
Extension). See docs/sources.md for the full source
list with URLs.

Always confirm diagnoses with your nearest Krishi Vigyan Kendra (KVK)
before any treatment.

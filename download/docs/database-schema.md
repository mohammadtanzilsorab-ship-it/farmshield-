FarmShield AI 2.0 — Database Schema
Database: SQLite (file at db/custom.db), accessed via Prisma ORM.

Entity-relationship diagram
text
┌──────────────┐     ┌──────────────┐     ┌──────────────────┐     ┌──────────────┐
│     User     │     │    Field     │     │      Scan        │     │   Advisory   │
├──────────────┤     ├──────────────┤     ├──────────────────┤     ├──────────────┤
│ id (PK)      │◀────│ userId (FK)  │◀────│ fieldId (FK)     │◀──1─│ scanId (FK)  │
│ email UNIQUE │     │ id (PK)      │     │ userId (FK)      │     │ id (PK)      │
│ name         │     │ fieldName    │     │ id (PK)          │     │ advisoryStat │
│ passwordHash │     │ cropType     │     │ imagePath        │     │ recommendat. │
│ locale       │     │ plantingDate │     │ thumbnailPath    │     │ preventiveM. │
│ createdAt    │     │ growthStage  │     │ cropType         │     │ sourceRef.   │
│ updatedAt    │     │ location     │     │ predictedClass   │     │ createdAt    │
└──────┬───────┘     │ latitude     │     │ confidence       │     └──────────────┘
       │             │ longitude    │     │ predictionStatus │
       │             │ notes        │     │ imageQualityStat.│
       │             │ createdAt    │     │ qualityMetrics   │
       │             │ updatedAt    │     │ topPredictions   │
       │             └──────────────┘     │ modelVersion     │
       │                                  │ inferenceTimeMs  │
       │                                  │ weatherContext   │
       │                                  │ createdAt        │
       │                                  └──────────────────┘
       │
       │             ┌──────────────────┐
       └─────────────│    Feedback      │
                     ├──────────────────┤
                     │ id (PK)          │
                     │ userId (FK, opt) │
                     │ scanId (opt)     │
                     │ category         │
                     │ message          │
                     │ createdAt        │
                     └──────────────────┘
Prisma schema (canonical source: prisma/schema.prisma)
User
Field
Type
Constraints
id	String	PK, cuid()
email	String	UNIQUE
name	String	required
passwordHash	String	required
locale	String	default "en"
createdAt	DateTime	default(now())
updatedAt	DateTime	@updatedAt

Relations: fields Field[], scans Scan[], feedback Feedback[].

Field
Field
Type
Constraints
id	String	PK, cuid()
userId	String	FK → User.id (cascade delete)
fieldName	String	required
cropType	String	required (Tomato/Potato/Corn/Rice — app-validated)
plantingDate	DateTime	required (not in the future — app-validated)
growthStage	String	default "Vegetative"
location	String?	optional
latitude	Float?	optional, [-90, 90]
longitude	Float?	optional, [-180, 180]
notes	String?	optional
createdAt	DateTime	default(now())
updatedAt	DateTime	@updatedAt

Indexes: @@index([userId]).

Relations: user User, scans Scan[].

Scan
Field
Type
Constraints
id	String	PK, cuid()
fieldId	String	FK → Field.id (cascade delete)
userId	String	FK → User.id (cascade delete)
imagePath	String	required (relative path /uploads/...)
thumbnailPath	String?	optional
cropType	String	required
predictedClass	String?	null when status ≠ supported
confidence	Float?	null when no inference ran
predictionStatus	String	default "pending" — see API contract
imageQualityStatus	String	default "pending"
qualityMetrics	String?	JSON string of QualityResult
topPredictions	String?	JSON string of [{class_name, confidence}]
modelVersion	String?	null when AI service unreachable
inferenceTimeMs	Int?	null when AI service unreachable
weatherContext	String?	JSON string of WeatherSnapshot
createdAt	DateTime	default(now())

Indexes: @@index([fieldId]), @@index([userId]), @@index([createdAt]).

Relations: field Field, user User, advisory Advisory?.

Advisory
Field
Type
Constraints
id	String	PK, cuid()
scanId	String	UNIQUE, FK → Scan.id (cascade delete)
advisoryStatus	String	default "info" — info/watch/warning/expert/unsupported
recommendation	String	required
preventiveMeasures	String?	JSON string of string[]
sourceReferences	String	required — JSON string of AdvisorySource[]
createdAt	DateTime	default(now())

Indexes: @@index([scanId]).

Relations: scan Scan (1:1).

Feedback
Field
Type
Constraints
id	String	PK, cuid()
userId	String?	FK → User.id (set null on delete)
scanId	String?	optional (no FK constraint — kept as denormalised reference)
category	String	bug/suggestion/incorrect_prediction/other
message	String	required, ≤ 2000 chars
createdAt	DateTime	default(now())

Indexes: @@index([scanId]).

Relations: user User?.

Storage strategy
Image files are persisted to uploads/<uuid>.<ext> on the local
filesystem and mirrored into public/uploads/<uuid>.<ext> so the
browser can render them via <img src="/uploads/..."> without an
extra API call. Production deployments should replace this with an
S3 / GCS bucket and signed URLs.
JSON-shaped columns (qualityMetrics, topPredictions,
weatherContext, preventiveMeasures, sourceReferences) are stored
as TEXT and parsed at the API boundary. SQLite has no native JSON type;
Prisma does not support list-of-objects scalar fields. This is the
standard Prisma + SQLite pattern.
Migrations
This project uses prisma db push for development. For production
deployments, switch to prisma migrate dev to generate reviewable
migration SQL:

bash
bun run db:migrate -- --name init
Migrations will be created under prisma/migrations/.

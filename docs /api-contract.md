FarmShield AI 2.0 — API Contract
Base URL: https://<preview-host>/api (the sandbox preview). All requests
use relative paths. JSON in/out unless noted.

Conventions
All authenticated routes require a farmshield_session cookie (set by
/api/auth/login or /api/auth/register).
Errors follow { "error": "<code>", "message": "<human readable>" }.
HTTP status codes: 200 OK, 201 Created, 400 Bad Request, 401
Unauthorized, 404 Not Found, 409 Conflict, 500 Server Error.
GET /api/health
Public. Returns the platform status and the AI service status.

json
{
  "status": "ok",
  "service": "farmshield-ai-platform",
  "version": "2.0.0",
  "timestamp": "2026-12-03T09:35:42.196Z",
  "components": {
    "web": { "status": "ok" },
    "database": { "status": "ok" },
    "ai_inference": {
      "status": "ok",
      "model_ready": false,
      "model_version": "farmshield-mobilenetv3-v2.0.0"
    }
  },
  "responseTimeMs": 10
}
POST /api/auth/register
Body:

json
{ "name": "Test Farmer", "email": "demo@farmshield.ai", "password": "password123" }
Response 201:

json
{
  "user": {
    "id": "cmx7d0d1f0000ojyrzzm8ity9",
    "name": "Test Farmer",
    "email": "demo@farmshield.ai",
    "locale": "en",
    "createdAt": "2026-12-03T09:35:42.339Z"
  }
}
Errors: 400 invalid_name / invalid_email / invalid_password,
409 email_taken.

POST /api/auth/login
Body: { "email": "...", "password": "..." }

Response 200: same shape as register. Errors: 401 invalid_credentials.

POST /api/auth/logout
No body. Returns { "ok": true }.

GET /api/auth/me
Response: { "user": User | null }.

GET /api/fields
Returns the current user's fields, newest first, with scanCount and
lastScan summary.

json
{
  "fields": [
    {
      "id": "...",
      "fieldName": "North Plot",
      "cropType": "Tomato",
      "plantingDate": "2025-09-15T00:00:00.000Z",
      "growthStage": "Flowering",
      "location": "Bengaluru, KA",
      "latitude": 12.9716,
      "longitude": 77.5946,
      "notes": null,
      "createdAt": "...",
      "updatedAt": "...",
      "scanCount": 3,
      "lastScan": {
        "id": "...",
        "createdAt": "...",
        "predictedClass": "Tomato___Early_blight",
        "predictionStatus": "supported",
        "confidence": 0.9123
      }
    }
  ]
}
POST /api/fields
Body:

json
{
  "fieldName": "North Plot",
  "cropType": "Tomato",
  "plantingDate": "2025-09-15",
  "growthStage": "Flowering",
  "location": "Bengaluru, KA",
  "latitude": 12.9716,
  "longitude": 77.5946,
  "notes": "optional"
}
Validation:

cropType ∈ {Tomato, Potato, Corn, Rice}
growthStage ∈ {Seedling, Vegetative, Flowering, Fruiting, Maturity, Post-harvest}
plantingDate cannot be in the future
latitude ∈ [-90, 90], longitude ∈ [-180, 180]
Response 201: { "field": Field }.

GET /api/fields/{fieldId}
Returns the field (must belong to current user). Includes scanCount.

PATCH /api/fields/{fieldId}
Body: any subset of { fieldName, growthStage, location, notes, latitude, longitude }.

Response: { "field": Field }.

DELETE /api/fields/{fieldId}
Cascades to scans and advisories. Response: { "deleted": true }.

GET /api/fields/{fieldId}/scans
Returns { "scans": Scan[], "field": Field } newest first.

POST /api/scans
Multipart form:

file — image (JPEG / PNG / WEBP, ≤ 8 MB)
fieldId — required
cropType — optional (defaults to the field's crop)
Response 201:

json
{
  "scan": {
    "id": "...",
    "fieldId": "...",
    "userId": "...",
    "imagePath": "/uploads/<uuid>.jpg",
    "thumbnailPath": "/uploads/<uuid>.jpg",
    "cropType": "Tomato",
    "predictedClass": null,
    "confidence": null,
    "predictionStatus": "model_not_ready",
    "imageQualityStatus": "suitable",
    "qualityMetrics": {
      "status": "suitable",
      "blur_score": 2172.8,
      "brightness": 71.08,
      "width": 256,
      "height": 256,
      "message": "Image is suitable for analysis."
    },
    "topPredictions": [],
    "modelVersion": "farmshield-mobilenetv3-v2.0.0",
    "inferenceTimeMs": 84,
    "weatherContext": { ... Open-Meteo snapshot ... },
    "createdAt": "..."
  },
  "advisory": {
    "id": "...",
    "scanId": "...",
    "advisoryStatus": "expert",
    "recommendation": "Inference model not yet trained. ...",
    "preventiveMeasures": [
      "Run model/train.py with the PlantVillage + Rice Leaf Disease datasets to enable predictions.",
      "Until the model is trained, rely on field scouting and expert inspection."
    ],
    "sourceReferences": [
      { "title": "Krishi Vigyan Kendra — Extension Publications", "publisher": "ICAR-ATARI", "url": "https://kvk.icar.gov.in" },
      { "title": "Indian Agricultural Research Institute — Crop Protection", "publisher": "ICAR-IARI", "url": "https://www.iari.res.in/crop-protection" }
    ],
    "createdAt": "..."
  },
  "weather": {
    "snapshot": { ... WeatherSnapshot ... },
    "assessment": {
      "level": "moderate",
      "observations": [
        "Temperature is in the 22-30°C band ..."
      ],
      "summary": "Some weather factors favour fungal disease pressure. Increase field scouting frequency."
    }
  },
  "inferenceServiceReachable": true
}
Prediction status values
Status
Meaning
supported	Top-1 confidence ≥ 0.55 and margin ≥ 0.20 (or confidence ≥ 0.75)
uncertain	Confidence below threshold or low margin between top-1 and top-2
unsupported	Reserved for low-detail images flagged by quality validator
invalid	Image failed integrity / format / dimension checks
model_not_ready	No trained checkpoint available at the AI service
service_unavailable	AI service was unreachable (timeout or network error)
pending	Internal default before inference completes

GET /api/scans/{scanId}
Returns { "scan": Scan, "weather": { snapshot, assessment } | null }.

The scan object includes advisory, topPredictions, qualityMetrics,
weatherContext, and field.

GET /api/scans
Returns the current user's scans (most recent 50), with advisory and
field included.

GET /api/weather?lat=&lng=&crop=Tomato
Calls Open-Meteo server-side. Response:

json
{
  "available": true,
  "snapshot": {
    "latitude": 12.97,
    "longitude": 77.59,
    "timezone": "Asia/Kolkata",
    "observationTime": "2026-12-03T15:00",
    "forecastTime": "2026-12-03T16:00",
    "current": {
      "temperatureC": 27.9,
      "apparentTemperatureC": 27.6,
      "relativeHumidity": 47,
      "precipitationMm": 0.0,
      "windSpeedKmh": 15.0,
      "weatherCode": 1,
      "isDay": true
    },
    "hourly": [ { "time": "...", "temperatureC": ..., "precipitationProbabilityPct": ..., "relativeHumidity": ... }, ... 24 entries ],
    "daily": [ { "date": "...", "tempMaxC": ..., "tempMinC": ..., "precipitationSumMm": ..., "precipitationProbabilityMaxPct": ..., "weatherCode": ... }, ... 5 entries ],
    "retrievedAt": "..."
  },
  "assessment": {
    "level": "moderate",
    "observations": [ "..." ],
    "summary": "..."
  }
}
When Open-Meteo is unreachable:

json
{
  "available": false,
  "message": "Weather service (Open-Meteo) is currently unreachable. ..."
}
POST /api/advisories
Body: { "scanId": "..." }. Returns the persisted advisory, the matching
knowledge-base entry (when available), and a scan summary.

json
{
  "advisory": Advisory | null,
  "knowledgeEntry": KnowledgeEntry | null,
  "scan": { "id": "...", "predictedClass": "...", "predictionStatus": "..." }
}
POST /api/feedback
Body:

json
{ "category": "incorrect_prediction", "message": "The leaf was healthy but model said blight.", "scanId": "..." }
category ∈ {bug, suggestion, incorrect_prediction, other}.

Response 201: { "feedback": { id, userId, scanId, category, message, createdAt } }.

GET /api/analytics
Returns aggregated stats for the current user:

json
{
  "totalScans": 12,
  "supportedScans": 7,
  "uncertainScans": 3,
  "healthyScans": 2,
  "statusBreakdown": { "supported": 7, "uncertain": 3, "invalid": 1, "model_not_ready": 1 },
  "scansPerDay": [ { "date": "2026-12-01", "count": 2 }, ... ],
  "diseaseDistribution": [ { "className": "Tomato___Early_blight", "count": 4 }, ... ],
  "cropDistribution": [ { "crop": "Tomato", "count": 9 }, ... ]
}
GET /api/classes
Returns the 21 supported classes and the 4 supported crops.

GET /api/uploads/{id}
Serves an uploaded image (alternative to the /uploads/<file> mirror in
public/). Validates the filename against [\w.-]+.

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

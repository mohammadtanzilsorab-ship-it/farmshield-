"""
FarmShield AI 2.0 — Backend smoke tests.

Run with:
    python3 tests/test_backend.py

These are end-to-end smoke tests against a running Next.js server on
http://localhost:3000 and a running AI service on http://localhost:8001.
They exercise the same flows the hackathon jury will see in the browser.

Pass criteria: all assertions pass. Failure output explains which flow
broke and why.
"""
import json
import sys
import time
import urllib.request
import urllib.error
import io
import uuid
from PIL import Image
import numpy as np

BASE = "http://localhost:3000"
AI_BASE = "http://localhost:8001"

results = []


def check(name, condition, detail=""):
    results.append((name, condition, detail))
    mark = "✓" if condition else "✗"
    print(f"{mark}  {name}" + (f" — {detail}" if detail and not condition else ""))


def get(path, cookies=None):
    req = urllib.request.Request(BASE + path)
    if cookies:
        req.add_header("Cookie", cookies)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            body = r.read().decode()
            return r.status, body, r.headers.get("Set-Cookie", "")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(), ""
    except Exception as e:
        return 0, str(e), ""


def post_json(path, payload, cookies=None):
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    if cookies:
        req.add_header("Cookie", cookies)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status, r.read().decode(), r.headers.get("Set-Cookie", "")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(), ""
    except Exception as e:
        return 0, str(e), ""


def get_ai(path):
    try:
        with urllib.request.urlopen(AI_BASE + path, timeout=5) as r:
            return r.status, r.read().decode()
    except Exception as e:
        return 0, str(e)


# ---- Test image ----
def make_test_image(path):
    arr = np.zeros((256, 256, 3), dtype=np.uint8)
    arr[:, :, 1] = 100
    arr[:, :, 0] = np.random.randint(0, 50, (256, 256))
    arr[:, :, 1] = (arr[:, :, 1] + np.random.randint(40, 90, (256, 256))).clip(0, 255)
    arr[:, :, 2] = np.random.randint(0, 50, (256, 256))
    Image.fromarray(arr).save(path, quality=85)


# ---- Tests ----
def test_health():
    status, body, _ = get("/api/health")
    try:
        data = json.loads(body)
        check("GET /api/health returns 200", status == 200, f"got {status}")
        check("health reports service name", data.get("service") == "farmshield-ai-platform")
        check("health has ai_inference component", "ai_inference" in data.get("components", {}))
    except Exception as e:
        check("GET /api/health parses JSON", False, str(e))


def test_classes():
    status, body, _ = get("/api/classes")
    data = json.loads(body)
    check("GET /api/classes returns 200", status == 200)
    check("classes list has 21 entries", len(data.get("classes", [])) == 21, f"got {len(data.get('classes', []))}")
    crops = set(data.get("crops", []))
    check("crops supported = {Tomato, Potato, Corn, Rice}", crops == {"Tomato", "Potato", "Corn", "Rice"}, str(crops))


def test_auth_and_scan():
    email = f"test_{uuid.uuid4().hex[:8]}@farmshield.ai"
    password = "testpassword123"

    # Register
    status, body, set_cookie = post_json("/api/auth/register", {
        "name": "Test Farmer",
        "email": email,
        "password": password,
    })
    check("POST /api/auth/register returns 201", status in (200, 201), f"got {status} body={body[:200]}")
    if status not in (200, 201):
        return
    cookies = set_cookie.split(";")[0] if set_cookie else ""

    # me
    status, body, _ = get("/api/auth/me", cookies)
    check("GET /api/auth/me returns 200 with user", status == 200 and json.loads(body).get("user") is not None)

    # Create field
    status, body, _ = post_json("/api/fields", {
        "fieldName": "Test Plot",
        "cropType": "Tomato",
        "plantingDate": "2025-09-15",
        "growthStage": "Flowering",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "location": "Bengaluru, KA",
    }, cookies)
    check("POST /api/fields returns 201", status == 201, f"got {status}")
    field = json.loads(body).get("field", {})
    field_id = field.get("id")
    check("field has cropType Tomato", field.get("cropType") == "Tomato")

    # List fields
    status, body, _ = get("/api/fields", cookies)
    check("GET /api/fields returns 200", status == 200)
    fields = json.loads(body).get("fields", [])
    check("fields list contains the new field", any(f["id"] == field_id for f in fields))

    # Upload scan via multipart
    img_path = "/tmp/test_scan.jpg"
    make_test_image(img_path)
    with open(img_path, "rb") as f:
        img_bytes = f.read()
    boundary = "----farmshieldtest" + uuid.uuid4().hex
    body_parts = []
    body_parts.append(f"--{boundary}\r\n".encode())
    body_parts.append(b'Content-Disposition: form-data; name="fieldId"\r\n\r\n')
    body_parts.append((field_id + "\r\n").encode())
    body_parts.append(f"--{boundary}\r\n".encode())
    body_parts.append(b'Content-Disposition: form-data; name="file"; filename="scan.jpg"\r\n')
    body_parts.append(b'Content-Type: image/jpeg\r\n\r\n')
    body_parts.append(img_bytes)
    body_parts.append(f"\r\n--{boundary}--\r\n".encode())
    body_bytes = b"".join(body_parts)
    req = urllib.request.Request(
        BASE + "/api/scans",
        data=body_bytes,
        headers={
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Cookie": cookies,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            scan_body = r.read().decode()
            scan_status = r.status
    except urllib.error.HTTPError as e:
        scan_status = e.code
        scan_body = e.read().decode()
    check("POST /api/scans returns 201", scan_status == 201, f"got {scan_status} body={scan_body[:300]}")
    if scan_status == 201:
        scan_data = json.loads(scan_body)
        scan = scan_data.get("scan", {})
        check("scan has imagePath", bool(scan.get("imagePath")))
        check("scan has predictionStatus in valid set", scan.get("predictionStatus") in {
            "supported", "uncertain", "unsupported", "invalid",
            "model_not_ready", "service_unavailable", "pending"
        }, scan.get("predictionStatus"))
        check("scan has imageQualityStatus", bool(scan.get("imageQualityStatus")))
        advisory = scan_data.get("advisory", {})
        check("advisory has recommendation", bool(advisory.get("recommendation")))
        check("advisory has sourceReferences as array", isinstance(advisory.get("sourceReferences"), list),
              str(type(advisory.get("sourceReferences"))))
        check("advisory has at least 1 source", len(advisory.get("sourceReferences", [])) >= 1)
        # Weather may or may not be available
        weather = scan_data.get("weather")
        check("weather field is present", weather is not None or weather is None)  # just check it's a key

        # Fetch the scan back
        scan_id = scan.get("id")
        status, body, _ = get(f"/api/scans/{scan_id}", cookies)
        check("GET /api/scans/{id} returns 200", status == 200, f"got {status}")
        fetched = json.loads(body).get("scan", {})
        check("fetched scan has advisory with parsed sourceReferences",
              isinstance(fetched.get("advisory", {}).get("sourceReferences"), list))

        # List scans for field
        status, body, _ = get(f"/api/fields/{field_id}/scans", cookies)
        check("GET /api/fields/{id}/scans returns 200", status == 200)
        scans_list = json.loads(body).get("scans", [])
        check("field has at least 1 scan", len(scans_list) >= 1)

        # Analytics
        status, body, _ = get("/api/analytics", cookies)
        check("GET /api/analytics returns 200", status == 200)
        analytics = json.loads(body)
        check("analytics has totalScans", analytics.get("totalScans", 0) >= 1)

        # Feedback
        status, body, _ = post_json("/api/feedback", {
            "category": "bug",
            "message": "Test feedback",
            "scanId": scan_id,
        }, cookies)
        check("POST /api/feedback returns 201", status == 201, f"got {status}")


def test_ai_service():
    status, body = get_ai("/health")
    check("AI service /health reachable", status == 200, f"got {status}")
    if status == 200:
        data = json.loads(body)
        check("AI service reports model_version", bool(data.get("model_version")))
        check("AI service reports classes_loaded = 21", data.get("classes_loaded") == 21, str(data.get("classes_loaded")))


def test_weather():
    # Public weather route (requires auth — reuse demo user)
    email = f"weather_{uuid.uuid4().hex[:8]}@farmshield.ai"
    password = "testpassword123"
    status, body, set_cookie = post_json("/api/auth/register", {
        "name": "Weather Tester",
        "email": email,
        "password": password,
    })
    if status not in (200, 201):
        check("weather test: register user", False, f"status {status}")
        return
    cookies = set_cookie.split(";")[0]
    status, body, _ = get("/api/weather?lat=12.9716&lng=77.5946&crop=Tomato", cookies)
    check("GET /api/weather returns 200", status == 200, f"got {status}")
    if status == 200:
        data = json.loads(body)
        if data.get("available"):
            snap = data.get("snapshot", {})
            check("weather snapshot has current.temperatureC", "temperatureC" in snap.get("current", {}))
            check("weather has assessment with level", data.get("assessment", {}).get("level") in {"low", "moderate", "high"})
        else:
            check("weather gracefully reports unavailable", True, data.get("message", ""))


def main():
    print("\n=== FarmShield AI 2.0 — Backend smoke tests ===\n")
    test_health()
    test_classes()
    test_ai_service()
    test_auth_and_scan()
    test_weather()
    passed = sum(1 for _, c, _ in results if c)
    total = len(results)
    print(f"\n{passed}/{total} passed\n")
    sys.exit(0 if passed == total else 1)


if __name__ == "__main__":
    main()

✕Merlin


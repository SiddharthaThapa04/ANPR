import requests

base = "http://localhost:8000"

# Test various endpoints
endpoints = [
    "/health",
    "/search",
    "/export",
    "/detections",
    "/detections?page=1",
    "/users/",
    "/analyze/image",  # POST only
]

for ep in endpoints:
    try:
        r = requests.get(f"{base}{ep}", timeout=5)
        print(f"{ep}: {r.status_code} - {r.text[:100] if len(r.text) > 100 else r.text}")
    except Exception as e:
        print(f"{ep}: ERROR - {e}")

# Check OpenAPI
try:
    r = requests.get(f"{base}/openapi.json", timeout=5)
    if r.ok:
        data = r.json()
        print("\nRegistered paths:")
        for path in data.get("paths", {}).keys():
            print(f"  {path}")
except Exception as e:
    print(f"OpenAPI: ERROR - {e}")

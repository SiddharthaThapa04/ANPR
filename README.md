# ANPR / PlateWatch - Full Project Documentation

This repository contains a full-stack Automatic Number Plate Recognition (ANPR) system called **PlateWatch**:

- A **FastAPI backend** (`backend/`) for:
  - plate detection and OCR,
  - realtime WebSocket streaming,
  - SQLite persistence,
  - user/owner management.
- A **React + Vite frontend** (`license-plate-react/`) for:
  - dashboard and live scanning,
  - search and CRUD operations,
  - upload-based detection,
  - browser-based auth/profile/settings.

---

## AI/ML Stack, OCR, and How It Works

This project uses a **hybrid computer vision + OCR pipeline**:

- **Object Detection (AI model): `YOLO` via `ultralytics`**
  - Detects candidate license plate bounding boxes in each image/frame.
  - Model file used by backend: `backend/ml/nepalibest.pt`.
  - Inference runs in `backend/ml/inference.py`.
- **OCR (text recognition): `PaddleOCR` / `PaddlePaddle`**
  - Reads alphanumeric plate text from cropped plate regions.
  - Language mode is English/Latin (`lang='en'`) to match plate glyphs.
  - OCR is applied only when confidence passes configurable threshold.
- **Image Processing (OpenCV + NumPy)**
  - Preprocessing steps include resize, grayscale, denoise, CLAHE, thresholding,
    inversion, and morphology to improve OCR readability.
  - Bounding-box visualization and output rendering use OpenCV utilities.
- **Rule-based post-processing (Regex + validation)**
  - OCR output is cleaned and normalized into expected Nepal-like formats
    (examples: `B AE 3366`, `BA 1 PA 1234`).
  - Implemented in `backend/ml/plate_validator.py`.

### Detailed AI/ML Execution Flow

For an uploaded image (`POST /analyze/image`) or realtime frame (`/ws/stream`):

1. **Input acquisition**
   - Image arrives from frontend upload/camera/realtime stream.
2. **Detection stage (YOLO)**
   - YOLO predicts one or more plate bounding boxes with confidence scores.
3. **Confidence filtering**
   - Boxes below `CONFIDENCE_THRESHOLD` are discarded.
4. **Crop extraction**
   - Each selected bounding box is cropped (with safe boundary handling/padding).
5. **OCR stage (PaddleOCR)**
   - OCR is run on cropped region(s) to decode plate text.
   - OCR is gated by `MIN_CONFIDENCE_FOR_OCR`.
6. **Text normalization + validation**
   - Cleans OCR artifacts and validates against known plate patterns.
   - Falls back to `UNKNOWN` or cleaned text when full pattern is not matched.
7. **Optional visualization**
   - Annotated images with boxes/labels are generated if enabled.
8. **Persistence + response**
   - Detection records are stored in SQLite and returned to frontend.

### Realtime AI/ML Behavior

- Realtime frames are sent from frontend every ~500 ms.
- Backend decodes base64 frames and runs detection in executor threads.
- A cooldown memory map suppresses repeated plate inserts for a time window.
- Frontend receives all current detections for overlays, and only _new_ detections
  are saved/shown as fresh events.

### Configurable AI/ML knobs

From `.env` (see `backend/.env.example`):

- `CONFIDENCE_THRESHOLD` -> minimum YOLO score to keep detection
- `MIN_CONFIDENCE_FOR_OCR` -> minimum score required before OCR attempt
- `OCR_GPU_ENABLED` -> OCR acceleration toggle
- `SAVE_ANNOTATED_IMAGES` -> store visualized outputs
- `BBOX_COLOR`, `BBOX_THICKNESS` -> annotation style
- `VALIDATE_PLATE_FORMAT`, `STRICT_VALIDATION` -> post-OCR validation policy

### AI/ML Files You Should Know

- `backend/ml/inference.py` -> main detection + OCR orchestration
- `backend/ml/plate_validator.py` -> text cleaning, regex validation, normalization
- `backend/ml/visualizer.py` -> annotated image generation
- `backend/routers/detections.py` -> REST integration with ML inference
- `backend/routers/websocket_stream.py` -> realtime ML integration over WebSocket

---

## 1) Repository Structure

```text
ANPR/
├── backend/
│   ├── main.py                    # FastAPI app entrypoint
│   ├── database.py                # SQLModel engine/session/init
│   ├── models.py                  # User and Detection tables
│   ├── config.py                  # .env-driven runtime settings
│   ├── requirements.txt           # Backend dependencies
│   ├── .env.example               # Sample backend env config
│   ├── routers/
│   │   ├── users.py               # Owner create/list endpoints
│   │   ├── detections.py          # Analyze/search/export/CRUD endpoints
│   │   └── websocket_stream.py    # /ws/stream realtime endpoint
│   ├── ml/
│   │   ├── inference.py           # YOLO + PaddleOCR pipeline
│   │   ├── plate_validator.py     # Plate text cleaning/validation
│   │   ├── visualizer.py          # Annotated image generation
│   │   └── label_mapping.json
│   ├── media/                     # Runtime-generated images (created as needed)
│   ├── app.db                     # SQLite DB (created at runtime)
│   └── test_*.py                  # Utility/manual test scripts
├── license-plate-react/
│   ├── package.json               # Frontend scripts/deps
│   ├── vite.config.js             # Vite config
│   └── src/
│       ├── main.jsx               # React bootstrap
│       ├── App.jsx                # Routes + auth shell
│       ├── api/client.js          # API wrappers
│       ├── hooks/useWebSocket.js  # realtime WS client
│       ├── context/HistoryContext.jsx
│       ├── components/
│       ├── pages/
│       └── utils/timeFormat.js
├── requirements.txt               # Root-level requirements (legacy/supplementary)
└── sequence.png
```

---

## 2) System Overview

### High-level flow

1. User interacts with UI (camera/upload/search/CRUD/owners).
2. Frontend calls backend REST endpoints or WebSocket.
3. Backend runs detection/OCR through YOLO + PaddleOCR.
4. Backend stores records in SQLite (`Detection`, `User`).
5. Backend serves media files via `/media/*`.
6. Frontend renders results, tables, overlays, and detail panels.

### Runtime components

- **Frontend dev server**: Vite (default `http://localhost:5173`)
- **Backend API server**: Uvicorn/FastAPI (default `http://localhost:8000`)
- **Database**: SQLite file (`backend/app.db`)
- **ML model file**: expected at `backend/ml/nepalibest.pt`

---

## 3) Backend Deep Dive (`backend/`)

## 3.1 Startup lifecycle

`backend/main.py` does:

- Creates FastAPI app (`PlateWatch Backend`).
- Adds CORS for:
  - `http://localhost:5173`
  - `http://127.0.0.1:5173`
- Includes routers:
  - users
  - detections
  - websocket stream
- Mounts static media at `/media` -> local `media/` directory.
- On startup:
  1. Initializes DB tables via `init_db()`.
  2. Preloads YOLO model via `preload_model()`.

Health endpoint:

- `GET /health` -> `{"status":"ok"}`

## 3.2 Database model

Using SQLModel in `models.py`:

- `User` table:
  - `id`
  - `full_name`
  - `phone`
  - `id_image_path`
  - `plate_image_path`
  - `created_at`
- `Detection` table:
  - `id`
  - `plate`
  - `confidence`
  - `source` (`upload`, `manual`, `realtime`, etc.)
  - `timestamp`
  - `image_path` (full uploaded/source image)
  - `cropped_image_path` (cropped plate image)
  - `user_id` (FK to `User`)

DB config in `database.py`:

- URL: `sqlite:///app.db`
- Engine created once.
- Session provided through dependency injection.

## 3.3 Configuration (`config.py` + `.env`)

Settings read from env with defaults:

- `CONFIDENCE_THRESHOLD`
- `MIN_CONFIDENCE_FOR_OCR`
- `OCR_GPU_ENABLED`
- `SAVE_ANNOTATED_IMAGES`
- `ANNOTATED_IMAGE_DIR`
- `BBOX_COLOR`
- `BBOX_THICKNESS`
- `VALIDATE_PLATE_FORMAT`
- `STRICT_VALIDATION`

Use template:

1. Copy `.env.example` to `.env`
2. Tune thresholds/visualization/validation behavior

## 3.4 ML/OCR pipeline (`ml/inference.py`)

Core behavior:

- Lazy singleton loaders:
  - YOLO model (`get_yolo_model()`) from `ml/nepalibest.pt`
  - PaddleOCR reader (`get_paddleocr()`)
- For image detection (`detect_plates`):
  1. Run YOLO over image path.
  2. Filter boxes by confidence threshold.
  3. For each qualifying box, crop region and OCR text.
  4. Normalize plate text into expected Nepal-like formats when possible.
  5. Save cropped plate images to `media/plates/cropped/`.
  6. Optionally render annotated image via `ml/visualizer.py`.
- For realtime stream (`detect_plates_from_array`):
  - Runs same detection logic on numpy arrays,
  - returns normalized bounding boxes for frontend overlay,
  - avoids disk writes for speed.

Outputs per detection typically include:

- `plate`
- `confidence`
- `bbox`
- `bbox_normalized` (realtime mode)
- `cropped_plate_path` (upload/image mode)
- `annotated_image` (if enabled)

## 3.5 Validation logic (`ml/plate_validator.py`)

Provides:

- OCR cleanup (`clean_plate_text`)
- Regex-based validation for:
  - new format examples: `B AE 3366`
  - old format examples: `BA 1 PA 1234`
- Optional strict mode behavior.

## 3.6 API endpoints and behavior

### Detection routes (`routers/detections.py`)

- `POST /analyze/image`
  - multipart file upload (`file`)
  - optional query params:
    - `confidence_threshold`
    - `save_visualization`
  - stores original image in `media/plates/`
  - runs ML pipeline
  - inserts one DB row per detected plate
  - if none found, inserts `NO_PLATE_DETECTED`

- `GET /search`
  - filters:
    - plate text
    - date range
    - user
    - source
  - supports pagination
  - returns `items`, `total`, `page`, `page_size`, `pages`
  - includes joined owner details when available

- `GET /export`
  - CSV export with filters (`plate`, dates, min confidence, source)

- `GET /detections`
  - paginated list of detections (with user joins)

- `POST /detections`
  - create manual detection

- `GET /detections/{id}`
  - single record fetch

- `PUT /detections/{id}`
  - update record fields

- `DELETE /detections/{id}`
  - delete single detection

- `DELETE /detections`
  - clear all detections

### User/owner routes (`routers/users.py`)

- `POST /users/`
  - form fields:
    - `full_name`
    - optional `phone`
    - optional `id_image`
    - optional `plate_image`
  - uploaded files saved under `media/ids` and `media/plates`

- `GET /users/`
  - list all users ordered by newest

### Realtime WebSocket (`routers/websocket_stream.py`)

- Endpoint: `ws://localhost:8000/ws/stream`
- Query params:
  - `cooldown` (seconds)
  - `save_to_db` (`true|false`)
- Client sends:
  - `{"type":"frame","data":"<base64-jpeg>"}`
  - `{"type":"ping"}`
  - `{"type":"clear_cooldown","plate":"...optional..."}`
- Server returns:
  - `connected`
  - `detection` (all plates + new detections)
  - `error`
  - `pong`
  - `cooldown_cleared`

Cooldown prevents repeatedly storing same plate continuously.

---

## 4) Frontend Deep Dive (`license-plate-react/`)

## 4.1 Boot process

- `src/main.jsx`:
  - wraps app in `GoogleOAuthProvider`
  - wraps app in `BrowserRouter`
  - mounts `<App />`

## 4.2 Routing and auth shell (`src/App.jsx`)

Public pages:

- `/login`
- `/signup`
- `/forgot-password`

Protected pages:

- `/` dashboard
- `/search`
- `/crud`
- `/upload`
- `/history`
- `/owners`
- `/settings`

Auth is local-browser based:

- user stored in `localStorage` key `lp_user`
- account list stored in `lp_accounts`
- signup/login/reset are client-side localStorage workflows
- Google login supported via `@react-oauth/google`

The shared app shell renders:

- left `Sidebar`
- top `TopBar`
- main page content

## 4.3 API layer (`src/api/client.js`)

Base URL:

- `VITE_API_URL` or default `http://localhost:8000`

Exports:

- `DetectionAPI`: analyze/search/export/list/create/get/update/delete/deleteAll
- `UsersAPI`: create/list
- `API_BASE`: for image URL composition in UI

## 4.4 Realtime client (`src/hooks/useWebSocket.js`)

WebSocket base:

- `VITE_WS_URL` or default `ws://localhost:8000`

Features:

- connect/disconnect
- auto-reconnect on abnormal close
- frame send helper
- ping helper
- cooldown clear helper
- connection state enum

## 4.5 Key pages and execution workflow

- `DashboardPage`
  - loads recent detections and stats
  - toggles between:
    - manual camera capture (`CameraScanner`)
    - realtime continuous scanning (`RealtimeCameraScanner`)
  - displays last detection in `ResultPanel`

- `UploadPage`
  - uses `ImageUpload` to send file to `/analyze/image`
  - renders parsed result and image previews

- `SearchPage`
  - advanced filtered search over `/search`
  - pagination and row detail panel with images/owner info

- `CrudPage`
  - full manual CRUD for detections
  - CSV export
  - clear-all action

- `OwnersPage`
  - create/list owners via `/users/`
  - optional ID + plate image upload

- `HistoryPage`
  - browser-local detection history via context store
  - not the same as backend DB table

- `SettingsPage`
  - account display name changes
  - UI accent/theme/density
  - time format/timezone
  - local history export/clear

## 4.6 Important UI components

- `CameraScanner`: manual capture frame -> REST analyze
- `RealtimeCameraScanner`: periodic frame push -> WebSocket stream
- `DetectionOverlay`: renders bbox SVG overlays from websocket detections
- `ResultPanel`: shows plate/confidence + image previews + raw JSON
- `Sidebar`, `TopBar`: navigation and session actions

## 4.7 Browser storage keys used

- `lp_user`
- `lp_accounts`
- `plate_history_v1`
- `lp_theme`
- `lp_accent`
- `lp_density`
- `lp_timezone`
- `lp_time_format`
- `lp_camera_default_on`
- `lp_camera_remember_last`
- `lp_history_retention_days`

---

## 5) End-to-End Execution Workflow

## 5.1 Upload flow (REST)

1. User uploads image in frontend.
2. Frontend posts multipart to `POST /analyze/image`.
3. Backend saves raw file under `media/plates/`.
4. Backend runs YOLO + OCR.
5. Backend stores detections in SQLite.
6. Backend returns detection payload with image URLs.
7. Frontend displays:
   - annotated image (if generated),
   - cropped plate image,
   - detection metadata.

## 5.2 Realtime flow (WebSocket)

1. Frontend opens camera stream.
2. Frontend connects to `/ws/stream`.
3. Every ~500 ms frontend sends base64 JPEG frame.
4. Backend decodes frame, runs in executor thread.
5. Backend applies cooldown to avoid repeated inserts.
6. Backend sends all current detections + new detections.
7. Frontend overlays bboxes and appends only new events to history.

## 5.3 Search/reporting flow

1. User applies filters in `SearchPage` / `CrudPage`.
2. Frontend calls `/search` or `/detections`.
3. Backend joins `Detection` + `User`.
4. Frontend shows records, detail pane, and linked images.
5. Optional CSV export from `/export`.

---

## 6) Setup and Run (Local Development)

## 6.1 Prerequisites

- Python `3.10+`
- Node.js `18+` (recommended)
- npm
- (Optional) CUDA-capable NVIDIA GPU for torch CUDA wheels

## 6.2 Backend setup

From repository root:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # macOS/Linux
# .venv\Scripts\activate    # Windows
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
cp .env.example .env
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Notes:

- Ensure model file exists: `backend/ml/nepalibest.pt`
- API docs will be at `http://localhost:8000/docs`

## 6.3 Frontend setup

In a second terminal:

```bash
cd license-plate-react
npm install
npm run dev
```

Frontend runs on:

- `http://localhost:5173`

## 6.4 Optional frontend env vars

Create `license-plate-react/.env` if needed:

```bash
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
```

---

## 7) API Quick Reference

- `GET /health`
- `POST /analyze/image`
- `GET /search`
- `GET /export`
- `GET /detections`
- `POST /detections`
- `GET /detections/{id}`
- `PUT /detections/{id}`
- `DELETE /detections/{id}`
- `DELETE /detections`
- `POST /users/`
- `GET /users/`
- `WS /ws/stream`

Use Swagger:

- `http://localhost:8000/docs`

---

## 8) Data and Media

Runtime-created directories/files (backend):

- `app.db`
- `media/plates/`
- `media/plates/cropped/`
- `media/ids/`
- `media/annotated/` (if enabled)

These are working data and should generally not be committed.

---

## 9) Testing and Utility Scripts

Backend provides helper scripts:

- `test_model.py`
  - run model/OCR/load/benchmark checks
- `test_routes.py`
  - quick endpoint reachability checks
- `test_ocr.py`
  - OCR preprocessing experiments on recent crop
- `check_db.py`
  - quick SQLite table/row inspection

Example:

```bash
cd backend
python test_model.py --all-tests
python test_model.py path/to/image.jpg
python test_routes.py
python check_db.py
```

---

## 10) Known Implementation Notes

- Auth is currently localStorage-based (not backend-authenticated).
- CORS is limited to localhost Vite origins by default.
- SQLite is single-file local persistence (not distributed DB).
- Realtime scanner uses base64 frame transfer; this is simple but bandwidth-heavy.
- `node_modules` appears present in this repo; avoid committing generated dependency changes if not intentional.

---

## 11) Troubleshooting

- **Backend fails at startup with model error**
  - verify `backend/ml/nepalibest.pt` exists
- **CORS/network errors in frontend**
  - ensure frontend uses backend URL `http://localhost:8000`
  - ensure backend is running and CORS origin matches
- **Camera permission denied**
  - allow browser camera permissions
  - use HTTPS or localhost contexts where needed
- **No detections**
  - lower `CONFIDENCE_THRESHOLD`
  - inspect OCR quality and lighting
  - test via `python test_model.py <image>`
- **WebSocket disconnects**
  - verify backend route `/ws/stream`
  - inspect browser console and backend logs

---

## 12) Recommended Next Improvements

- Move auth to backend (JWT/session) for real security.
- Add Alembic migrations and production DB.
- Add background task queue for heavy inference workloads.
- Add request logging/metrics and structured observability.
- Containerize frontend + backend for reproducible deployment.

import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import init_db
from routers import users, detections, websocket_stream
from ml.inference import preload_model

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(title="PlateWatch Backend")

origins = ["http://localhost:5173","http://127.0.0.1:5173"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(detections.router)
app.include_router(websocket_stream.router)

app.mount("/media", StaticFiles(directory="media"), name="media")

@app.on_event("startup")
def on_startup():
    """Initialize database and preload ML model"""
    logger.info("Starting PlateWatch Backend...")

    # Initialize database
    logger.info("Initializing database...")
    init_db()
    logger.info("Database initialized successfully")

    # Preload YOLO model
    logger.info("Preloading YOLO model...")
    try:
        preload_model()
        logger.info("YOLO model preloaded successfully")
    except Exception as e:
        logger.error(f"Failed to preload YOLO model: {e}")
        logger.warning("Application will continue, but ML inference may fail")

    logger.info("PlateWatch Backend startup complete")

@app.get("/health")
def health():
    return {"status":"ok"}

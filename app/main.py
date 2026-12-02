
import os

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Use PostgreSQL database
from .database_postgres import init_db

from .routers import pond, disease, history, dashboard, auth, admin


# ==========================================
# PROJECT PATHS
# ==========================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DATA_DIR = os.path.join(BASE_DIR, "data")
UPLOADS_DIR = os.path.join(DATA_DIR, "uploads")

FRONTEND_DIST = os.path.join(
    os.path.dirname(BASE_DIR),
    "frontend",
    "dist"
)

os.makedirs(UPLOADS_DIR, exist_ok=True)


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="BlueNeuron Aquaculture Platform",
    description=(
        "Shrimp aquaculture monitoring platform "
        "providing pond water quality analysis, "
        "shrimp disease detection and platform administration."
    ),
    version="2.2.0"
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

FRONTEND_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# Add deployed frontend URL through Vercel environment variables.
configured_origins = os.getenv("FRONTEND_ORIGINS", "")
frontend_url = os.getenv("FRONTEND_URL", "")

if frontend_url:
    FRONTEND_ORIGINS.append(frontend_url.strip().rstrip("/"))

if configured_origins:
    FRONTEND_ORIGINS.extend(
        origin.strip().rstrip("/")
        for origin in configured_origins.split(",")
        if origin.strip()
    )

# Remove duplicate origins
FRONTEND_ORIGINS = list(set(FRONTEND_ORIGINS))

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# STATIC UPLOAD FILES
# ==========================================

app.mount(
    "/uploads",
    StaticFiles(directory=UPLOADS_DIR),
    name="uploads"
)


# ==========================================
# REGISTER ACTIVE ROUTERS
# ==========================================

app.include_router(auth.router)
app.include_router(pond.router)
app.include_router(disease.router)
app.include_router(history.router)
app.include_router(dashboard.router)
app.include_router(admin.router)


# ==========================================
# APPLICATION STARTUP
# ==========================================

@app.on_event("startup")
def startup_event():

    print("[Startup] Initializing BlueNeuron PostgreSQL database...")

    init_db()

    print("[Startup] PostgreSQL database initialized.")

    print("[Features] Farmer Authentication")
    print("[Features] Admin Authentication")
    print("[Features] Role-Based Access Control")
    print("[Features] Pond Management")
    print("[Features] Manual Water Quality Analysis")
    print("[Features] Shrimp Disease Detection")
    print("[Features] Analysis History")
    print("[Features] Farmer Dashboard")
    print("[Features] Admin Dashboard")
    print("[Features] Farmer Management")
    print("[Features] Platform Analytics")
    print("[Features] Admin Activity Logs")
    print("[Features] CSV Reports")

    print("[Startup] BlueNeuron backend startup completed.")


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/api/health")
def health_check():

    return {
        "service": "BlueNeuron",
        "status": "online",
        "version": "2.2.0"
    }


# ==========================================
# ROOT ENDPOINT
# ==========================================

@app.get("/")
def root():

    return {
        "service": "BlueNeuron Aquaculture Platform",
        "status": "online",
        "version": "2.2.0",
        "features": [
            "Farmer Authentication",
            "Admin Authentication",
            "Role-Based Access Control",
            "Pond Management",
            "Manual Water Quality Analysis",
            "Shrimp Disease Detection",
            "Analysis History",
            "Farmer Dashboard",
            "Admin Dashboard",
            "Farmer Management",
            "Platform Analytics",
            "Admin Activity Logs",
            "CSV Reports"
        ],
        "docs_url": "/docs"
    }


# ==========================================
# FRONTEND INTEGRATION
# ==========================================

if os.path.isdir(FRONTEND_DIST):

    assets_dir = os.path.join(FRONTEND_DIST, "assets")

    if os.path.isdir(assets_dir):
        app.mount(
            "/assets",
            StaticFiles(directory=assets_dir),
            name="frontend_assets"
        )

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):

        requested_path = os.path.abspath(
            os.path.join(FRONTEND_DIST, full_path)
        )

        if (
            os.path.commonpath([FRONTEND_DIST, requested_path])
            == os.path.abspath(FRONTEND_DIST)
            and os.path.isfile(requested_path)
        ):
            return FileResponse(requested_path)

        index_file = os.path.join(FRONTEND_DIST, "index.html")

        if os.path.isfile(index_file):
            return FileResponse(index_file)

        return {
            "detail": "Frontend build not found."
        }

import os
import sys

# Calculate project root and add packages to path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(os.path.dirname(CURRENT_DIR))

# Override default DATABASE_URL pointing to W: drive if not set by environment
if "DATABASE_URL" not in os.environ:
    db_path = os.path.join(PROJECT_ROOT, "timeslice_local.db")
    # Normalize path separator for sqlite URL
    db_path_normalized = db_path.replace("\\", "/")
    os.environ["DATABASE_URL"] = f"sqlite:///{db_path_normalized}"

sys.path.insert(0, os.path.join(PROJECT_ROOT, "packages", "database"))
sys.path.insert(0, os.path.join(PROJECT_ROOT, "packages", "scheduling-system"))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database.connection import engine, Base
# Ensure tables are created
Base.metadata.create_all(bind=engine)

from app.api.processes import router as processes_router
from app.api.scheduler import router as scheduler_router

app = FastAPI(
    title="TimeSlice AI - Core API",
    description="Backend services for process scheduling and time allocation",
    version="0.1.0"
)

# Enable CORS for Tauri desktop app local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, lock down to tauri://localhost or specific domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(processes_router, prefix="/api")
app.include_router(scheduler_router, prefix="/api")

@app.get("/")
def read_root():
    return {"status": "online", "service": "TimeSlice AI Core API"}

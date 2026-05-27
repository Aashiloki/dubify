import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from backend.config import settings
from backend.database.connection import engine, Base
from backend.routers import jobs
from backend.utils.logging import logger

# Initialize database tables on startup
logger.info("Initializing database schema...")
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Dubify AI API",
    description="Multi-Lingual Video Dubbing Pipeline API",
    version="1.0.0"
)

# CORS configurations
# Allowing Vite development port and standard local origins
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:5000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For demo purposes, open CORS. In prod, configure specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount outputs directory to serve dubbed videos if needed
outputs_path = Path(settings.OUTPUT_PATH)
outputs_path.mkdir(parents=True, exist_ok=True)
app.mount("/outputs", StaticFiles(directory=str(outputs_path)), name="outputs")

# Mount uploads directory for previewing original videos
uploads_path = Path(settings.UPLOAD_PATH)
uploads_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_path)), name="uploads")

# Include Routers
app.include_router(jobs.router)

@app.get("/")
def read_root():
    return {
        "app": "Dubify AI API",
        "status": "online",
        "docs_url": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    # Make sure required folders exist
    settings.UPLOAD_PATH.mkdir(parents=True, exist_ok=True)
    settings.OUTPUT_PATH.mkdir(parents=True, exist_ok=True)
    
    logger.info("Starting FastAPI server...")
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)

import sys
from pathlib import Path

# Add project root to sys.path
sys.path.append(str(Path(__file__).resolve().parent.parent))

print("Checking configurations...")
from backend.config import settings
print(f"DATABASE_URL: {settings.DATABASE_URL}")
print(f"WHISPER_MODEL: {settings.WHISPER_MODEL}")

print("\nChecking database models...")
from backend.database.connection import engine, Base
from backend.database.models import DubbingJob, Transcription, ProcessingLog
print("Schema creation test...")
Base.metadata.create_all(bind=engine)
print("Database schema successfully verified!")

print("\nChecking pipeline service...")
from backend.services import dubbing_pipeline
print("Pipeline modules loaded successfully!")

print("\nChecking routers...")
from backend.routers.jobs import router
print("Router configured successfully!")

print("\nChecking main entrypoint...")
from backend.main import app
print("FastAPI application instantiated successfully!")

print("\n[SUCCESS] All backend modules imported and validated successfully!")

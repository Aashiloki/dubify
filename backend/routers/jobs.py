import os
import uuid
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from backend.config import settings
from backend.database.connection import get_db
from backend.database.models import DubbingJob, Transcription, ProcessingLog
from backend.services.dubbing_pipeline import start_dubbing_task
from backend.utils.logging import logger

router = APIRouter(prefix="/api")

# Supported formats validation
SUPPORTED_EXTENSIONS = {".mp4", ".avi", ".mkv", ".mov"}

@router.post("/upload")
def upload_video(
    file: UploadFile = File(...),
    language: str = Form("Hindi"),
    voice_gender: str = Form("male"),
    keep_background: bool = Form(True),
    db: Session = Depends(get_db)
):
    # 1. Validate file extension
    filename = file.filename
    ext = os.path.splitext(filename)[1].lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported video format. Allowed formats: {', '.join(SUPPORTED_EXTENSIONS)}"
        )
    
    # 2. Generate unique Job ID
    job_id = str(uuid.uuid4())
    
    # 3. Create upload path and save uploaded file
    upload_filename = f"{job_id}{ext}"
    input_file_path = settings.UPLOAD_PATH / upload_filename
    
    try:
        with open(input_file_path, "wb") as buffer:
            shutil_size = 0
            while content := file.file.read(1024 * 1024):  # read in 1MB chunks
                shutil_size += len(content)
                if shutil_size > settings.MAX_CONTENT_LENGTH:
                    raise HTTPException(status_code=413, detail="File too large. Maximum size is 100MB.")
                buffer.write(content)
    except HTTPException:
        # Re-raise size limit exceptions
        if input_file_path.exists():
            os.remove(input_file_path)
        raise
    except Exception as e:
        logger.error(f"Error saving uploaded file: {str(e)}")
        if input_file_path.exists():
            os.remove(input_file_path)
        raise HTTPException(status_code=500, detail="Failed to save uploaded video file.")

    # 4. Insert Job into DB
    job_record = DubbingJob(
        job_id=job_id,
        filename=filename,
        language=language,
        status="pending",
        progress=0
    )
    db.add(job_record)
    db.commit()

    # 5. Launch the background thread pipeline
    try:
        start_dubbing_task(
            job_id=job_id,
            video_path=str(input_file_path),
            language=language,
            voice_gender=voice_gender,
            keep_background=keep_background
        )
    except Exception as e:
        logger.error(f"Failed to start dubbing task: {str(e)}")
        job_record.status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail="Failed to trigger dubbing processing.")

    return {
        "job_id": job_id,
        "filename": filename,
        "language": language,
        "status": "pending"
    }

@router.get("/progress/{job_id}")
def get_progress(job_id: str, db: Session = Depends(get_db)):
    job = db.query(DubbingJob).filter(DubbingJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
        
    logs = db.query(ProcessingLog).filter(ProcessingLog.job_id == job_id).order_by(ProcessingLog.timestamp.asc()).all()
    log_list = [{"stage": l.stage, "message": l.message, "timestamp": l.timestamp.isoformat()} for l in logs]
    
    return {
        "job_id": job.job_id,
        "status": job.status,
        "progress": job.progress,
        "logs": log_list
    }

@router.get("/transcript/{job_id}")
def get_transcript(job_id: str, db: Session = Depends(get_db)):
    transcript = db.query(Transcription).filter(Transcription.job_id == job_id).first()
    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found for this job")
        
    import json
    try:
        segments = json.loads(transcript.segments_json) if transcript.segments_json else []
    except Exception:
        segments = []
        
    return {
        "job_id": transcript.job_id,
        "transcript_text": transcript.transcript_text,
        "translated_text": transcript.translated_text,
        "segments": segments
    }

@router.get("/download/{job_id}")
def download_dubbed_video(job_id: str, db: Session = Depends(get_db)):
    job = db.query(DubbingJob).filter(DubbingJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status != "completed":
        raise HTTPException(status_code=400, detail="Dubbing has not finished yet")
        
    # Find dubbed file in outputs directory
    # Output file format: dubbed_{job_id}_{orig_filename}
    output_filename = f"dubbed_{job_id}_{job.filename}"
    output_path = settings.OUTPUT_PATH / output_filename
    
    # Check if file exists, if not check for other extensions or return error
    if not output_path.exists():
        # Let's search if any file starts with dubbed_{job_id}
        files = list(settings.OUTPUT_PATH.glob(f"dubbed_{job_id}_*"))
        if files:
            output_path = files[0]
        else:
            raise HTTPException(status_code=404, detail="Dubbed video file not found on disk")
            
    return FileResponse(
        path=str(output_path),
        media_type="video/mp4",
        filename=f"dubbed_{job.language}_{job.filename}"
    )

@router.get("/jobs", response_model=List[Dict[str, Any]])
def get_jobs_history(db: Session = Depends(get_db)):
    jobs = db.query(DubbingJob).order_by(DubbingJob.created_at.desc()).all()
    result = []
    for j in jobs:
        result.append({
            "job_id": j.job_id,
            "filename": j.filename,
            "language": j.language,
            "status": j.status,
            "progress": j.progress,
            "created_at": j.created_at.isoformat()
        })
    return result

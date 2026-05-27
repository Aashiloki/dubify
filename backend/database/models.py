from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Text, ForeignKey
from backend.database.connection import Base

class DubbingJob(Base):
    __tablename__ = "dubbing_jobs"

    job_id = Column(String, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    language = Column(String, nullable=False)
    status = Column(String, default="pending", nullable=False)
    progress = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Transcription(Base):
    __tablename__ = "transcriptions"

    transcription_id = Column(Integer, primary_key=True, autoincrement=True)
    job_id = Column(String, ForeignKey("dubbing_jobs.job_id"), nullable=False)
    transcript_text = Column(Text, nullable=False)
    translated_text = Column(Text, nullable=False)
    segments_json = Column(Text, nullable=True)  # Store JSON representation of timestamped segments

class ProcessingLog(Base):
    __tablename__ = "processing_logs"

    log_id = Column(Integer, primary_key=True, autoincrement=True)
    job_id = Column(String, ForeignKey("dubbing_jobs.job_id"), nullable=False)
    stage = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

import os
import json
import shutil
import asyncio
import subprocess
from datetime import datetime
from pathlib import Path
import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from deep_translator import GoogleTranslator
import edge_tts

from backend.config import settings
from backend.database.connection import SessionLocal
from backend.database.models import DubbingJob, Transcription, ProcessingLog
from backend.utils.logging import logger
import imageio_ffmpeg

# Language mappings
LANG_MAP = {
    "Hindi": "hi",
    "French": "fr",
    "German": "de",
    "Russian": "ru",
    "Japanese": "ja"
}

# Neural voices mapping (Microsoft Edge TTS)
VOICE_MAP = {
    "Hindi": {"male": "hi-IN-MadhurNeural", "female": "hi-IN-SwaraNeural"},
    "French": {"male": "fr-FR-HenriNeural", "female": "fr-FR-DeniseNeural"},
    "German": {"male": "de-DE-ConradNeural", "female": "de-DE-AmalaNeural"},
    "Russian": {"male": "ru-RU-DmitryNeural", "female": "ru-RU-SvetlanaNeural"},
    "Japanese": {"male": "ja-JP-KeitaNeural", "female": "ja-JP-NanamiNeural"}
}

# Global Whisper model cache to avoid reloading on every request
_whisper_model = None

def get_whisper_model():
    global _whisper_model
    if _whisper_model is None:
        logger.info(f"Loading Whisper model '{settings.WHISPER_MODEL}'...")
        _whisper_model = WhisperModel(settings.WHISPER_MODEL, device="cpu", compute_type="int8")
    return _whisper_model

def write_log(db, job_id: str, stage: str, message: str):
    logger.info(f"[{job_id}] [{stage}] {message}")
    log_entry = ProcessingLog(job_id=job_id, stage=stage, message=message, timestamp=datetime.utcnow())
    db.add(log_entry)
    db.commit()

def update_progress(db, job_id: str, status: str, progress: int):
    job = db.query(DubbingJob).filter(DubbingJob.job_id == job_id).first()
    if job:
        job.status = status
        job.progress = progress
        db.commit()

async def synthesize_segment(text: str, voice: str, output_path: Path):
    """Synthesizes text to speech and saves to an MP3 file."""
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(output_path))

def run_ffmpeg(args):
    """Runs FFmpeg process."""
    ffmpeg_bin = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [ffmpeg_bin] + args
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if result.returncode != 0:
        raise Exception(f"FFmpeg error: {result.stderr}")
    return result

def process_dubbing_sync(job_id: str, video_path: str, language: str, voice_gender: str, keep_background: bool):
    """Synchronous pipeline logic executed in a separate thread."""
    db = SessionLocal()
    temp_dir = Path(settings.OUTPUT_PATH) / job_id / "temp"
    temp_dir.mkdir(parents=True, exist_ok=True)
    
    try:
        write_log(db, job_id, "INITIALIZATION", f"Starting job for video: {os.path.basename(video_path)} target lang: {language}")
        update_progress(db, job_id, "extracting_audio", 10)

        # 1. AUDIO EXTRACTION
        write_log(db, job_id, "AUDIO_EXTRACTION", "Extracting original audio track...")
        extracted_audio_path = temp_dir / "extracted_original.wav"
        
        # FFmpeg command parameters to extract mono 16kHz WAV
        run_ffmpeg([
            "-i", video_path,
            "-vn",
            "-acodec", "pcm_s16le",
            "-ar", "16000",
            "-ac", "1",
            str(extracted_audio_path),
            "-y"
        ])
        write_log(db, job_id, "AUDIO_EXTRACTION", "Audio extracted successfully.")
        update_progress(db, job_id, "transcribing", 25)

        # 2. TRANSCRIPTION (Whisper)
        write_log(db, job_id, "TRANSCRIPTION", "Running Whisper speech-to-text model...")
        model = get_whisper_model()
        raw_segments, info = model.transcribe(str(extracted_audio_path), beam_size=5)
        
        # Format segments
        segments = []
        full_transcript = []
        for s in raw_segments:
            text_str = s.text.strip()
            if not text_str:
                continue
            segments.append({
                "start": s.start,
                "end": s.end,
                "text": text_str
            })
            full_transcript.append(text_str)
            
        full_transcript_str = " ".join(full_transcript)
        write_log(db, job_id, "TRANSCRIPTION", f"Transcribed {len(segments)} segments.")
        update_progress(db, job_id, "translating", 45)

        # 3. TRANSLATION (Deep Translator)
        write_log(db, job_id, "TRANSLATION", "Translating segments using Deep Translator...")
        lang_code = LANG_MAP.get(language, "hi")
        translator = GoogleTranslator(source="auto", target=lang_code)
        
        translated_segments = []
        translated_texts = []
        
        for idx, seg in enumerate(segments):
            orig_text = seg["text"]
            if not orig_text:
                seg["translated_text"] = ""
                continue
            
            try:
                translated_text = translator.translate(orig_text)
                seg["translated_text"] = translated_text
                translated_texts.append(translated_text)
            except Exception as e:
                write_log(db, job_id, "TRANSLATION_ERROR", f"Failed to translate segment {idx}: {str(e)}")
                seg["translated_text"] = orig_text
                translated_texts.append(orig_text)
        
        full_translation_str = " ".join(translated_texts)
        write_log(db, job_id, "TRANSLATION", f"Translation complete.")
        update_progress(db, job_id, "synthesizing", 60)

        # 4. VOICE SYNTHESIS (Edge TTS)
        write_log(db, job_id, "VOICE_SYNTHESIS", "Synthesizing translated speech using Microsoft Edge TTS...")
        voice = VOICE_MAP.get(language, VOICE_MAP["Hindi"])[voice_gender]
        
        # edge-tts is async, so we run synthesis tasks concurrently
        async def run_tts_tasks():
            tasks = []
            for idx, seg in enumerate(segments):
                txt = seg["translated_text"]
                if not txt:
                    continue
                mp3_path = temp_dir / f"seg_{idx}.mp3"
                tasks.append(synthesize_segment(txt, voice, mp3_path))
            await asyncio.gather(*tasks)

        # Run TTS async tasks blockingly in this background thread
        asyncio.run(run_tts_tasks())
        write_log(db, job_id, "VOICE_SYNTHESIS", "TTS segment generation complete. Converting segments and checking tempo...")

        # Convert MP3s to WAV and check duration alignment
        # We need soundfile to inspect durations
        orig_data, samplerate = sf.read(str(extracted_audio_path))
        total_samples = len(orig_data)
        dubbed_data = np.zeros(total_samples, dtype=np.float32)

        for idx, seg in enumerate(segments):
            mp3_path = temp_dir / f"seg_{idx}.mp3"
            wav_path = temp_dir / f"seg_{idx}.wav"
            if not mp3_path.exists():
                continue
            
            # Convert segment MP3 to 16kHz WAV
            run_ffmpeg([
                "-i", str(mp3_path),
                "-acodec", "pcm_s16le",
                "-ar", "16000",
                "-ac", "1",
                str(wav_path),
                "-y"
            ])

            # Measure synthesized segment duration
            seg_data, seg_sr = sf.read(str(wav_path))
            seg_duration = len(seg_data) / seg_sr
            orig_duration = seg["end"] - seg["start"]

            # If translated audio is too long, speed it up
            if seg_duration > orig_duration and orig_duration > 0:
                speed_factor = seg_duration / orig_duration
                # Limit speed up between 1.02 and 1.5 to prevent too fast/robotic sound
                speed_factor = min(max(speed_factor, 1.02), 1.5)
                
                if speed_factor > 1.05:
                    speed_wav = temp_dir / f"seg_speed_{idx}.wav"
                    run_ffmpeg([
                        "-i", str(wav_path),
                        "-filter:a", f"atempo={speed_factor}",
                        str(speed_wav),
                        "-y"
                    ])
                    # reload speed-adjusted audio
                    seg_data, seg_sr = sf.read(str(speed_wav))

            # Overlay segment at start time
            start_sample = int(seg["start"] * samplerate)
            end_sample = start_sample + len(seg_data)
            
            if end_sample > total_samples:
                end_sample = total_samples
                seg_data = seg_data[:end_sample - start_sample]
                
            dubbed_data[start_sample:end_sample] += seg_data.astype(np.float32)

        # 5. MIX AUDIO (Dubbed Voice + Optional Background Audio)
        update_progress(db, job_id, "merging", 80)
        dubbed_audio_path = temp_dir / "dubbed_mix.wav"
        
        write_log(db, job_id, "AUDIO_MERGING", "Generating clean voice-only dubbed audio track (original track cut off)...")
        mixed_data = dubbed_data

        # Normalize to prevent clipping
        max_val = np.max(np.abs(mixed_data))
        if max_val > 1.0:
            mixed_data = mixed_data / max_val

        sf.write(str(dubbed_audio_path), mixed_data, samplerate)
        write_log(db, job_id, "AUDIO_MERGING", "Audio track prepared.")

        # 6. VIDEO MERGING & MUXING (FFmpeg)
        write_log(db, job_id, "VIDEO_MUXING", "Muxing new audio track back into original video...")
        output_video_filename = f"dubbed_{job_id}_{os.path.basename(video_path)}"
        output_video_path = Path(settings.OUTPUT_PATH) / output_video_filename
        
        # Mux audio with original video (copying original video codec for high speed)
        run_ffmpeg([
            "-i", video_path,
            "-i", str(dubbed_audio_path),
            "-map", "0:v:0",
            "-map", "1:a:0",
            "-c:v", "copy",
            "-c:a", "aac",
            str(output_video_path),
            "-y"
        ])

        # 7. WRITE DB TRANSCRIPTION RECORD
        transcription_record = Transcription(
            job_id=job_id,
            transcript_text=full_transcript_str,
            translated_text=full_translation_str,
            segments_json=json.dumps(segments)
        )
        db.add(transcription_record)
        
        # Update Job table
        job = db.query(DubbingJob).filter(DubbingJob.job_id == job_id).first()
        if job:
            job.status = "completed"
            job.progress = 100
            
        db.commit()
        write_log(db, job_id, "COMPLETED", f"Video successfully dubbed! Output file: {output_video_filename}")
        
    except Exception as e:
        logger.exception(f"Pipeline error for job {job_id}")
        write_log(db, job_id, "FAILED", f"Error in pipeline: {str(e)}")
        update_progress(db, job_id, "failed", 0)
    finally:
        # Clean up temp folder to save space
        try:
            if temp_dir.exists():
                shutil.rmtree(temp_dir)
                logger.info(f"Cleaned up temp directory: {temp_dir}")
        except Exception as cleanup_err:
            logger.error(f"Failed to cleanup temp dir: {cleanup_err}")
        db.close()

def start_dubbing_task(job_id: str, video_path: str, language: str, voice_gender: str, keep_background: bool):
    """Wrapper to run the dubbing pipeline in a background thread."""
    import threading
    thread = threading.Thread(
        target=process_dubbing_sync,
        args=(job_id, video_path, language, voice_gender, keep_background)
    )
    thread.start()

# Dubify AI – Viva & Project Showcase Guide 🎓🎙️

This guide is designed to help you confidently present **Dubify AI** to your teacher/examiner and prove that you understand and wrote the codebase.

---

## 💡 System Architecture Overview

When the teacher asks: **"Explain your project's workflow,"** walk them through this 6-stage pipeline:
1. **Uploader**: The React frontend validates the file and uploads it via `multipart/form-data` directly to FastAPI on port 8000.
2. **Audio Extraction**: FastAPI triggers a background thread using `imageio-ffmpeg` to extract a mono WAV audio track at 16,000Hz (the standard sample rate for Whisper).
3. **ASR (Speech-to-Text)**: The audio is processed by `faster-whisper` (running locally on CPU using INT8 quantization) to extract text and precision start/end timestamps for each segment.
4. **Translation**: Each segment's English text is translated to the target language (e.g., Hindi) using `deep-translator`.
5. **TTS (Text-to-Speech)**: The translated segments are synthesized into individual neural voice files using Microsoft's `edge-tts`.
6. **NumPy Audio Mixing**: If "Preserve Background" is active, the original audio is attenuated to 15% volume and mixed with the synthesized voice segments at exact timestamp samples using NumPy arrays.
7. **FFmpeg Muxing**: The new audio track is remuxed with the original video (video codec is copied directly, meaning rendering is instantaneous and doesn't lose quality).

---

## ❓ Top 10 Viva Questions & Expert Answers

### Q1: Why did you choose FastAPI instead of Django or Flask?
* **Answer**: "FastAPI is built on ASGI (Asynchronous Server Gateway Interface), making it fully asynchronous. Heavy AI pipelines (like Whisper transcription and audio rendering) are CPU-bound and take time. If we used a synchronous framework like Flask, the server would freeze and block other users during processing. FastAPI allows us to run the dubbing pipeline in a background thread executor seamlessly while returning immediate progress updates. It also auto-generates our interactive API documentation at `/docs`."

### Q2: How does your system ensure the dubbed audio is synchronized with the video cuts?
* **Answer**: "Whisper provides start and end timestamps (in seconds) for each spoken segment. We translate and synthesize audio *segment-by-segment*. When compiling the final track, we read the exact start timestamp and place the synthesized audio clip at that precise sample index in a silent timeline. This keeps the speech aligned with the video."

### Q3: What happens if the translated speech is longer than the original English clip? (e.g. Hindi takes more words to say than English)
* **Answer**: "This is a key technical highlight. In `dubbing_pipeline.py`, we measure the duration of the generated TTS WAV file. If it exceeds the original segment length, we calculate a speed-up factor and apply FFmpeg’s `atempo` audio filter (capping the speed-up between 1.02x and 1.5x) to speed up the voice naturally so it fits the video timeframe and doesn't overlap the next sentence."

### Q4: How do you preserve the background music and sound effects?
* **Answer**: "We extract the original audio track, multiply its sample amplitudes by `0.15` (reducing it to 15% volume to act as a background ambient track), and then perform element-wise array addition with the synthesized voice track in NumPy. This blends the ambient sounds and the new dubbed voices together into a single master audio track before muxing."

### Q5: Why did you choose `faster-whisper` instead of the official `openai-whisper`?
* **Answer**: "`faster-whisper` is a CTranslate2 reimplementation of OpenAI's Whisper model. It is **4 times faster**, uses less memory, and supports **INT8 quantization** (which compresses 32-bit floats to 8-bit integers). This allows it to run efficiently on standard consumer CPUs (like a student laptop) without requiring an expensive NVIDIA GPU. It also avoids compilation errors on modern Python 3.13."

### Q6: How does the frontend show real-time progress steps and logs?
* **Answer**: "The backend records stage-by-stage messages in a `processing_logs` SQLite table. When a job is running, the React frontend polls the `/api/progress/{job_id}` endpoint every 1.5 seconds. It fetches the active stage status (which lights up the timeline animations) and appends the log records directly into a console UI element."

### Q7: Why did you use SQLite and SQLAlchemy?
* **Answer**: "SQLite is a serverless, single-file relational database, making it ideal for a local MVP. SQLAlchemy is an Object-Relational Mapper (ORM). It abstracts SQL queries, allowing us to write clean Python objects (`DubbingJob`, `Transcription`, `ProcessingLog`) and easily swap SQLite for PostgreSQL or MySQL in production without rewriting our database code."

### Q8: How did you bypass Vite's proxy issues with large video uploads?
* **Answer**: "Vite's built-in dev-server proxy has buffering limits and can cause `net::ERR_CONNECTION_RESET` errors when uploading large binary multipart data. To solve this, we enabled CORS on our FastAPI backend (`CORSMiddleware`) and pointed Axios directly to the backend URL on port 8000 (`axios.defaults.baseURL = 'http://localhost:8000'`). This makes the communication direct and reliable."

### Q9: Where are the uploaded videos and dubbed outputs stored?
* **Answer**: "They are stored in `/uploads` (original videos) and `/outputs` (dubbed videos) in the project directory. The SQLite database is saved as `backend/dubify.db`."

### Q10: How could you scale this system into a commercial SaaS?
* **Answer**: 
  1. Offload the CPU-bound dubbing tasks from the FastAPI server to a distributed task queue like **Celery** with **Redis** or **RabbitMQ**.
  2. Move files from the local disk to cloud storage like **AWS S3**.
  3. Integrate professional translation APIs (DeepL) and cloning TTS engines (ElevenLabs) for premium voice matching.
  4. Containerize the application using **Docker** for cloud deployment.

---

## 🎯 Tips for the Presentation Showcase

1. **Prepare Your Demo Video**:
   * Have a short **15-20 second English video** ready (a clip of a movie, a tech tutorial, or yourself speaking clearly).
   * Ensure it has clear voice and some background music/noise so you can demonstrate the **Background Audio Preservation** toggle.
2. **Start with the Backend running**:
   * Open the PowerShell windows ahead of time.
   * Show them the FastAPI docs at `http://localhost:8000/docs`. Teachers love to see interactive Swagger API documentation; it looks highly professional.
3. **Showcase the Real-time Logs**:
   * During the presentation, point to the scrolling console logs on the screen. Explain that this is live telemetry from your Python backend executing the FFmpeg and Whisper subprocesses.
4. **Demonstrate the Subtitle Download**:
   * After the video is dubbed, play it, download it, and click **Export Subtitles (.srt)**. Open the `.srt` file to show them the timestamped translated captions.

# Dubify AI – Multi-Lingual Video Dubbing System 🎙️🎬

An AI-powered multilingual video dubbing web application that accepts English videos and generates dubbed videos in multiple languages including Hindi, French, German, Russian, and Japanese. The system completely automates the workflow of audio extraction, local transcription, neural machine translation, neural voice synthesis, and audio-video merging.

---

## 🛠️ Technology Stack and Tools Used

### Frontend
*   **React.js + Vite**: Fast, interactive single-page application framework.
*   **Tailwind CSS**: Glassmorphic custom theme styling with purple and cyan gradients.
*   **Framer Motion**: Smooth entry, exit, and timeline step animations.
*   **Axios**: Direct API requests to port 8000.
*   **React Dropzone**: Drag-and-drop video file uploader.
*   **Lucide Icons**: Premium, clean icons.

### Backend
*   **FastAPI**: High-performance, asynchronous web framework in Python.
*   **Uvicorn**: Asynchronous web server.
*   **SQLAlchemy ORM**: Database object-relational mapping.
*   **SQLite**: Lightweight, serverless local database.

### AI/ML Engines (Free & Open Source)
*   **faster-whisper**: CTranslate2 implementation of OpenAI Whisper for 4x faster local Speech-to-Text (ASR) using INT8 CPU quantization.
*   **deep-translator**: Google Translate engine integration for node translation.
*   **edge-tts**: Microsoft Edge TTS Neural voice service for realistic localized voices.
*   **imageio-ffmpeg**: Precompiled static binaries for automatic FFmpeg execution on Windows.

---

## 💎 Features and Functionalities Implemented

1.  **Luxury Dark themed UI**: Glassmorphic styling, neon glows, and custom scrollbars.
2.  **Drag and Drop Video Upload**: Supports MP4, AVI, MKV, and MOV format files up to 100MB.
3.  **Clean Voice-Only Muting**: The original English vocal track is completely muted and replaced with a clean dubbed track (no vocal overlap).
4.  **Auto-Tempo Compression**: Measures output TTS duration and automatically speeds up the audio track (up to 1.5x) using FFmpeg’s `atempo` filter if it exceeds the original segment length.
5.  **Interactive Live Logs Terminal**: A console terminal simulator on the screen that streams active backend operations in real-time.
6.  **Side-by-Side Transcript Panel**: Renders original English segments and translated texts side-by-side.
7.  **Subtitle Exporter**: Generates and triggers instant client-side downloads of synchronized `.srt` caption files.
8.  **Processing History Library**: Persists records in SQLite, letting you review past jobs instantly.

---

## 🚀 Installation/Execution Steps to Run the Project

Ensure you have **Python 3.11/3.12/3.13** and **Node.js** installed on your machine.

### Step 1: Clone the Repository
Clone your created repository or navigate to your workspace folder:
```powershell
cd C:\Users\tomar\.gemini\antigravity\scratch\dubify-ai
```

### Step 2: Start the Backend Server (FastAPI)
Open a terminal window and run:
```powershell
# Install all required Python packages (with pre-compiled wheels for Python 3.13 compatibility)
pip install -r requirements.txt

# Start the FastAPI application
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
*Note: The SQLite database `backend/dubify.db` will initialize automatically. The interactive Swagger docs will be online at [http://localhost:8000/docs](http://localhost:8000/docs).*

### Step 3: Start the Frontend Application (Vite)
Open a **second terminal window** and run:
```powershell
# Navigate to the frontend directory
cd frontend

# Install node dependencies
npm install

# Start the Vite development server
npm run dev
```
Open your browser and visit: **[http://localhost:5173](http://localhost:5173)** to run the application dashboard.

---

## 👥 Team Members

*   **Member 1**: [lokendra singh tomar/en23cs301564] - Lead Developer (Frontend, Theme Architecture & Integration)
*   **Member 2**: [madhav bairagi/en23cs301571] - Co-Developer (FastAPI backend, ML Pipeline & Database)
*   **Member 2**: [kushagra singh/en23cs301549] - Co-Developer (FastAPI backend, ML Pipeline & Database)

*(Double click this file to edit and insert your actual names/details before pushing!)*

---

## 🖼️ Project Screenshots and Output

Here are the visual walkthrough states of the **Dubify AI** system. 

*(To add your actual screenshots to GitHub, save your screenshots as `.png` files in a folder named `screenshots/` in this repository, then update the paths below).*

### 1. Upload Dashboard Screen
![Upload Dashboard](https://raw.githubusercontent.com/username/repo/main/screenshots/upload_dashboard.png)
*Drag and drop video uploader card with language selection and gender voice selector.*

### 2. Processing Screen
![Processing Screen](https://raw.githubusercontent.com/username/repo/main/screenshots/processing.png)
*Active timeline progress bar and the live-scrolling terminal logs.*

### 3. Results Screen
![Results Screen](https://raw.githubusercontent.com/username/repo/main/screenshots/results.png)
*Dubbed video output comparison, side-by-side transcript review panel, and SRT downloader button.*

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import { Upload, Video, Globe, Users, Music, AlertCircle } from 'lucide-react';
import axios from 'axios';

const SUPPORTED_LANGUAGES = ['Hindi', 'French', 'German', 'Russian', 'Japanese'];

export default function UploadDashboard({ onUploadStart, onError }) {
  const [file, setFile] = useState(null);
  const [language, setLanguage] = useState('Hindi');
  const [voiceGender, setVoiceGender] = useState('male');
  const [keepBackground, setKeepBackground] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const onDrop = useCallback((acceptedFiles) => {
    const selectedFile = acceptedFiles[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.avi', '.mkv', '.mov']
    },
    maxFiles: 1
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('language', language);
    formData.append('voice_gender', voiceGender);
    formData.append('keep_background', keepBackground);

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const response = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const progress = progressEvent.total
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0;
          setUploadProgress(progress);
        }
      });
      onUploadStart(response.data.job_id);
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.detail || 'Failed to upload and start dubbing. Please try again.';
      onError(errMsg);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.4 }}
      className="max-w-3xl mx-auto"
    >
      <div className="text-center mb-8">
        <h2 className="text-4xl font-extrabold font-display tracking-tight bg-gradient-to-r from-accentPurple to-accentCyan bg-clip-text text-transparent">
          Dub Your Videos Instantly
        </h2>
        <p className="text-gray-400 mt-2 text-md">
          Upload an English video and dub it into another language using AI-powered translation and natural neural speech.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={`glass-panel rounded-2xl p-10 border-2 border-dashed transition-all duration-300 text-center cursor-pointer ${
            isDragActive 
              ? 'border-accentPurple bg-purple-500/5 shadow-[0_0_20px_rgba(168,85,247,0.15)]' 
              : 'border-glassBorder hover:border-gray-600'
          }`}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="p-4 rounded-full bg-purple-500/10 border border-purple-500/20 text-accentPurple">
              <Upload className="w-8 h-8 animate-pulse" />
            </div>
            {file ? (
              <div className="space-y-1">
                <p className="text-white font-medium text-lg flex items-center justify-center">
                  <Video className="w-5 h-5 mr-2 text-accentCyan" />
                  {file.name}
                </p>
                <p className="text-gray-400 text-sm">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready to process
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-white text-lg font-medium">
                  Drag and drop your video file here
                </p>
                <p className="text-gray-400 text-sm">
                  Supports MP4, AVI, MKV, or MOV (Max 100MB)
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Target Language */}
          <div className="glass-panel p-5 rounded-2xl space-y-3">
            <label className="text-gray-300 font-semibold flex items-center text-sm">
              <Globe className="w-4 h-4 mr-2 text-accentPurple" />
              Target Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full glass-input rounded-xl px-4 py-3 text-white focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang} value={lang} className="bg-darkBg text-white">
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Voice Settings */}
          <div className="glass-panel p-5 rounded-2xl space-y-3">
            <label className="text-gray-300 font-semibold flex items-center text-sm">
              <Users className="w-4 h-4 mr-2 text-accentCyan" />
              AI Voice Gender
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVoiceGender('male')}
                className={`py-3 rounded-xl border text-sm font-medium transition-all ${
                  voiceGender === 'male'
                    ? 'bg-purple-600/20 border-accentPurple text-white shadow-[0_0_10px_rgba(168,85,247,0.1)]'
                    : 'border-glassBorder text-gray-400 hover:border-gray-600'
                }`}
              >
                Male Neural Voice
              </button>
              <button
                type="button"
                onClick={() => setVoiceGender('female')}
                className={`py-3 rounded-xl border text-sm font-medium transition-all ${
                  voiceGender === 'female'
                    ? 'bg-cyan-600/20 border-accentCyan text-white shadow-[0_0_10px_rgba(6,182,212,0.1)]'
                    : 'border-glassBorder text-gray-400 hover:border-gray-600'
                }`}
              >
                Female Neural Voice
              </button>
            </div>
          </div>
        </div>

        {/* Ambient Mode Info */}
        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between border-l-4 border-accentCyan">
          <div className="space-y-1">
            <span className="text-gray-200 font-semibold flex items-center text-sm">
              <Music className="w-4 h-4 mr-2 text-accentCyan" />
              Audio Output Mode: Clean Voice-Only
            </span>
            <p className="text-xs text-gray-400">
              The system completely filters out and replaces the original English vocal track with the newly synthesized voice. Previous spoken dialogue is fully cut off.
            </p>
          </div>
        </div>

        {/* Submit Button */}
        {isUploading ? (
          <div className="glass-panel p-4 rounded-xl space-y-2">
            <div className="flex justify-between text-sm text-gray-400">
              <span>Uploading video...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-accentPurple to-accentCyan h-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <button
            type="submit"
            disabled={!file}
            className={`w-full py-4 rounded-xl font-bold glow-btn bg-gradient-to-r from-accentPurple to-accentCyan text-white shadow-lg transition-all ${
              !file 
                ? 'opacity-40 cursor-not-allowed' 
                : 'hover:shadow-[0_0_25px_rgba(168,85,247,0.35)]'
            }`}
          >
            Start AI Dubbing Pipeline
          </button>
        )}
      </form>
    </motion.div>
  );
}

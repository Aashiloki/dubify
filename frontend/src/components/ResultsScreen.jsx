import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Film, Languages, FileText, ArrowLeft, RotateCcw } from 'lucide-react';
import axios from 'axios';

export default function ResultsScreen({ jobId, onBackToDashboard }) {
  const [transcript, setTranscript] = useState(null);
  const [segments, setSegments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTranscript = async () => {
      try {
        const response = await axios.get(`/api/transcript/${jobId}`);
        setTranscript(response.data);
        setSegments(response.data.segments || []);
      } catch (err) {
        console.error(err);
        setError('Could not load transcription details, but the dubbed video is ready.');
      } finally {
        setLoading(false);
      }
    };
    fetchTranscript();
  }, [jobId]);

  // Exporter for SRT subtitle format
  const exportSRT = () => {
    if (!segments.length) return;

    const formatTime = (seconds) => {
      const date = new Date(0);
      date.setSeconds(seconds);
      const ms = Math.floor((seconds % 1) * 1000).toString().padStart(3, '0');
      const timeStr = date.toISOString().substr(11, 8);
      return `${timeStr},${ms}`;
    };

    let srtContent = '';
    segments.forEach((seg, idx) => {
      srtContent += `${idx + 1}\n`;
      srtContent += `${formatTime(seg.start)} --> ${formatTime(seg.end)}\n`;
      srtContent += `${seg.translated_text || seg.text}\n\n`;
    });

    const blob = new Blob([srtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `subtitles_${jobId}.srt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="max-w-5xl mx-auto space-y-6"
    >
      {/* Header Nav */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToDashboard}
          className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>
        <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-medium">
          Processing Complete
        </span>
      </div>

      {/* Grid: Player on left, transcript on right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dubbed Video Player */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <h4 className="text-lg font-bold flex items-center">
              <Film className="w-5 h-5 mr-2 text-accentCyan" />
              Dubbed Video Output
            </h4>
            <p className="text-xs text-gray-400">
              Your dubbed video is ready. Play it below or download it directly.
            </p>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-glassBorder">
            <video
              src={`http://localhost:8000/api/download/${jobId}`}
              controls
              className="w-full h-full object-contain"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <a
              href={`http://localhost:8000/api/download/${jobId}`}
              download
              className="flex items-center justify-center space-x-2 py-3 rounded-xl bg-gradient-to-r from-accentPurple to-accentCyan hover:shadow-[0_0_15px_rgba(168,85,247,0.25)] text-white font-bold text-sm transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Download Video</span>
            </a>
            <button
              onClick={exportSRT}
              disabled={!segments.length}
              className={`flex items-center justify-center space-x-2 py-3 rounded-xl border border-glassBorder hover:border-gray-600 text-gray-300 font-semibold text-sm transition-all ${
                !segments.length ? 'opacity-40 cursor-not-allowed' : ''
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Export Subtitles (.srt)</span>
            </button>
          </div>
        </div>

        {/* Transcript Panel */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col space-y-4 max-h-[500px]">
          <div className="space-y-2">
            <h4 className="text-lg font-bold flex items-center">
              <Languages className="w-5 h-5 mr-2 text-accentPurple" />
              Side-by-Side Transcript
            </h4>
            <p className="text-xs text-gray-400">
              Aligning English transcription segments with neural voice translation.
            </p>
          </div>

          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center space-y-2 text-gray-500">
              <RotateCcw className="w-6 h-6 animate-spin text-accentPurple" />
              <span className="text-sm font-medium">Extracting transcriptions...</span>
            </div>
          ) : error ? (
            <div className="flex-1 flex flex-col items-center justify-center p-4 border border-yellow-500/10 rounded-xl bg-yellow-500/5 text-yellow-500 text-sm">
              <span>{error}</span>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {segments.length === 0 ? (
                <p className="text-gray-500 italic text-center py-8">No vocal transcription segments found.</p>
              ) : (
                segments.map((seg, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/40 space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-mono text-zinc-500">
                      <span>Segment #{idx + 1}</span>
                      <span>
                        {seg.start.toFixed(2)}s – {seg.end.toFixed(2)}s
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs leading-normal">
                      <div className="text-zinc-400 border-r border-zinc-800 pr-2">
                        <span className="text-[10px] text-zinc-600 block uppercase font-bold mb-0.5">Original</span>
                        {seg.text}
                      </div>
                      <div className="text-zinc-200">
                        <span className="text-[10px] text-purple-400/70 block uppercase font-bold mb-0.5">Translated</span>
                        {seg.translated_text || seg.text}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

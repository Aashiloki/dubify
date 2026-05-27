import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, CheckCircle2, AlertTriangle, Terminal, Cpu } from 'lucide-react';
import axios from 'axios';

const STAGES = [
  { key: 'pending', label: 'Initialization', description: 'Queuing job and setting up environment' },
  { key: 'extracting_audio', label: 'Audio Extraction', description: 'Running FFmpeg to split audio track' },
  { key: 'transcribing', label: 'ASR Transcription', description: 'Running Whisper local speech-to-text' },
  { key: 'translating', label: 'Machine Translation', description: 'Translating segments using Deep Translator' },
  { key: 'synthesizing', label: 'Voice Synthesis', description: 'Generating Edge TTS neural voices' },
  { key: 'merging', label: 'Video Muxing', description: 'Merging audio track and rendering video' },
];

export default function ProcessingScreen({ jobId, onComplete, onCancel }) {
  const [status, setStatus] = useState('pending');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState(null);
  
  const logTerminalEndRef = useRef(null);

  // Auto-scroll logs
  useEffect(() => {
    logTerminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Polling loop
  useEffect(() => {
    let intervalId = null;

    const checkProgress = async () => {
      try {
        const response = await axios.get(`/api/progress/${jobId}`);
        const data = response.data;

        setStatus(data.status);
        setProgress(data.progress);
        setLogs(data.logs || []);

        if (data.status === 'completed') {
          clearInterval(intervalId);
          setTimeout(() => onComplete(jobId), 1000);
        } else if (data.status === 'failed') {
          clearInterval(intervalId);
          setError('The pipeline encountered an error during processing. Review the log details below.');
        }
      } catch (err) {
        console.error(err);
        setError('Network error: Unable to retrieve progress update.');
      }
    };

    // Run first check immediately
    checkProgress();

    // Poll every 1.5 seconds
    intervalId = setInterval(checkProgress, 1500);

    return () => clearInterval(intervalId);
  }, [jobId, onComplete]);

  // Determine stage status
  const getStageStatus = (stageKey, index) => {
    const statusIndices = {
      'pending': 0,
      'extracting_audio': 1,
      'transcribing': 2,
      'translating': 3,
      'synthesizing': 4,
      'merging': 5,
      'completed': 6,
      'failed': -1
    };

    const currentIdx = statusIndices[status] || 0;
    
    if (status === 'failed') {
      // Find where we crashed
      if (currentIdx === index) return 'failed';
      return index < Math.abs(currentIdx) ? 'completed' : 'pending';
    }

    if (currentIdx > index) return 'completed';
    if (currentIdx === index) return 'processing';
    return 'pending';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      {/* Header */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-accentPurple animate-spin-slow" />
            <h3 className="text-xl font-bold font-display">Processing Dubbing Pipeline</h3>
          </div>
          <p className="text-gray-400 text-xs font-mono">Job ID: {jobId}</p>
        </div>
        
        {/* Progress Bar Circle/Percentage */}
        <div className="flex items-center space-x-4">
          <div className="text-right">
            <span className="text-3xl font-extrabold text-white">{progress}%</span>
            <p className="text-xs text-gray-400">Total Complete</p>
          </div>
          <div className="w-12 h-12 rounded-full border-4 border-zinc-800 border-t-accentPurple animate-spin" style={{ borderWidth: '3px' }} />
        </div>
      </div>

      {/* Grid: Stages on left, logs on right */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Stages Timeline */}
        <div className="md:col-span-2 glass-panel p-6 rounded-2xl space-y-6">
          <h4 className="text-sm font-semibold tracking-wide uppercase text-gray-400">Pipeline Stages</h4>
          <div className="space-y-6 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-[2px] before:bg-zinc-800">
            {STAGES.map((stage, idx) => {
              const stageStatus = getStageStatus(stage.key, idx);
              return (
                <div key={stage.key} className="flex items-start space-x-4 relative">
                  {/* Status Indicator Dot */}
                  <div className="z-10 bg-darkBg rounded-full p-1 border">
                    {stageStatus === 'completed' && (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 fill-emerald-500/10" />
                    )}
                    {stageStatus === 'processing' && (
                      <div className="w-6 h-6 rounded-full bg-purple-500/20 border border-accentPurple flex items-center justify-center">
                        <Loader2 className="w-4 h-4 text-accentPurple animate-spin" />
                      </div>
                    )}
                    {stageStatus === 'pending' && (
                      <div className="w-6 h-6 rounded-full bg-zinc-900 border border-zinc-800" />
                    )}
                    {stageStatus === 'failed' && (
                      <AlertTriangle className="w-6 h-6 text-red-500" />
                    )}
                  </div>

                  {/* Stage Label */}
                  <div className="space-y-0.5">
                    <p className={`font-semibold text-sm transition-colors ${
                      stageStatus === 'completed' ? 'text-gray-300' :
                      stageStatus === 'processing' ? 'text-accentPurple' : 'text-gray-600'
                    }`}>
                      {stage.label}
                    </p>
                    <p className="text-xs text-gray-500 leading-normal">{stage.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Logs Terminal */}
        <div className="md:col-span-3 flex flex-col glass-panel rounded-2xl overflow-hidden border border-glassBorder">
          <div className="bg-zinc-950 px-4 py-3 flex items-center justify-between border-b border-glassBorder">
            <span className="text-xs font-mono text-gray-400 flex items-center">
              <Terminal className="w-3.5 h-3.5 mr-2 text-accentCyan" />
              live_logs_stream.sh
            </span>
            <div className="flex space-x-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-800" />
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-800" />
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-800" />
            </div>
          </div>

          <div className="flex-1 bg-black/60 p-4 font-mono text-xs text-zinc-400 space-y-2 overflow-y-auto max-h-[340px] min-h-[300px]">
            {logs.length === 0 ? (
              <p className="text-zinc-600 italic">Initializing stream pipeline connection...</p>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="flex items-start space-x-2">
                  <span className="text-accentPurple shrink-0">[{log.stage}]</span>
                  <span className="text-zinc-300">{log.message}</span>
                </div>
              ))
            )}
            <div ref={logTerminalEndRef} />
          </div>
        </div>
      </div>

      {/* Error alert or cancel button */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 rounded-xl bg-red-950/20 border border-red-900/40 text-red-400 text-sm flex items-start space-x-2"
          >
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div>
              <span className="font-bold">Error encountered: </span>
              {error}
              <button
                onClick={onCancel}
                className="mt-3 block px-4 py-2 bg-red-900/30 hover:bg-red-900/50 text-red-200 border border-red-800/40 rounded-lg font-medium transition-colors"
              >
                Return to Dashboard
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!error && (
        <div className="text-center">
          <button
            onClick={onCancel}
            className="px-6 py-2.5 rounded-xl border border-glassBorder text-gray-400 hover:text-white hover:border-gray-600 transition-colors text-sm font-medium"
          >
            Cancel Pipeline
          </button>
        </div>
      )}
    </motion.div>
  );
}

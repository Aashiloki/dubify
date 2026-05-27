import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Mic, History, AlertCircle, X } from 'lucide-react';

import UploadDashboard from './components/UploadDashboard';
import ProcessingScreen from './components/ProcessingScreen';
import ResultsScreen from './components/ResultsScreen';
import HistoryList from './components/HistoryList';

export default function App() {
  const [activeTab, setActiveTab] = useState('dubber'); // 'dubber' | 'history'
  const [view, setView] = useState('dashboard'); // 'dashboard' | 'processing' | 'results'
  const [activeJobId, setActiveJobId] = useState(null);
  const [errorToast, setErrorToast] = useState(null);

  // Trigger error toast
  const triggerError = (msg) => {
    setErrorToast(msg);
    setTimeout(() => {
      setErrorToast(null);
    }, 6000);
  };

  const handleUploadStart = (jobId) => {
    setActiveJobId(jobId);
    setView('processing');
  };

  const handleProcessingComplete = (jobId) => {
    setActiveJobId(jobId);
    setView('results');
  };

  const handleSelectJobFromHistory = (jobId) => {
    // We determine if we should show results or processing based on status
    // For simplicity, we just set the view to results if it's done, or processing if running
    setActiveJobId(jobId);
    setView('results'); // The results component will fetch details or processing will handle it
  };

  return (
    <div className="min-h-screen flex flex-col font-sans relative">
      
      {/* Decorative Neon Orbs (Background Glows) */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-purple-600/10 blur-[120px] pointer-events-none z-0 animate-pulse-slow" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-cyan-600/10 blur-[120px] pointer-events-none z-0 animate-pulse-slow" />

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-darkBg/60 backdrop-blur-xl border-b border-glassBorder py-4 px-6 md:px-12 flex items-center justify-between">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => { setView('dashboard'); setActiveTab('dubber'); }}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-accentPurple to-accentCyan flex items-center justify-center shadow-[0_0_15px_rgba(168,85,247,0.3)]">
            <Mic className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold font-display leading-none bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent flex items-center">
              Dubify AI
              <Sparkles className="w-3.5 h-3.5 ml-1.5 text-accentCyan fill-accentCyan/10" />
            </h1>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mt-0.5">Local Translation Engine</p>
          </div>
        </div>

        {/* Action Tabs - only visible if not actively processing */}
        {view === 'dashboard' && (
          <nav className="flex space-x-1 bg-zinc-950 border border-glassBorder p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('dubber')}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'dubber'
                  ? 'bg-purple-500/10 text-accentPurple border border-purple-500/20'
                  : 'text-gray-400 hover:text-white border border-transparent'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>AI Dubber</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'history'
                  ? 'bg-purple-500/10 text-accentPurple border border-purple-500/20'
                  : 'text-gray-400 hover:text-white border border-transparent'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Library</span>
            </button>
          </nav>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 md:px-12 z-10 relative">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && activeTab === 'dubber' && (
            <UploadDashboard key="upload" onUploadStart={handleUploadStart} onError={triggerError} />
          )}

          {view === 'dashboard' && activeTab === 'history' && (
            <HistoryList
              key="history"
              onSelectJob={(id) => handleSelectJobFromHistory(id)}
            />
          )}

          {view === 'processing' && (
            <ProcessingScreen
              key="processing"
              jobId={activeJobId}
              onComplete={handleProcessingComplete}
              onCancel={() => setView('dashboard')}
            />
          )}

          {view === 'results' && (
            <ResultsScreen
              key="results"
              jobId={activeJobId}
              onBackToDashboard={() => setView('dashboard')}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-6 border-t border-glassBorder text-center text-xs text-gray-500 z-10">
        <p>© 2026 Dubify AI. Powered by Whisper, Edge TTS, & Google Translate.</p>
      </footer>

      {/* Error Toast Notification */}
      <AnimatePresence>
        {errorToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm glass-panel p-4 rounded-xl shadow-[0_10px_30px_rgba(239,68,68,0.15)] border-red-500/30 flex items-start space-x-3 bg-zinc-950/95"
          >
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <h5 className="font-bold text-sm text-red-400">Operation Error</h5>
              <p className="text-xs text-gray-400 leading-normal">{errorToast}</p>
            </div>
            <button
              onClick={() => setErrorToast(null)}
              className="text-gray-500 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

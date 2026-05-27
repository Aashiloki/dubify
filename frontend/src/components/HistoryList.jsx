import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { History, Eye, Play, Film, Clock, AlertCircle } from 'lucide-react';
import axios from 'axios';

export default function HistoryList({ onSelectJob }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchJobs = async () => {
    try {
      const response = await axios.get('/api/jobs');
      setJobs(response.data);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve processing history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
      case 'failed':
        return 'bg-red-500/10 border-red-500/30 text-red-400';
      case 'pending':
      default:
        return 'bg-amber-500/10 border-amber-500/30 text-amber-400 animate-pulse';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      <div className="flex items-center justify-between border-b border-glassBorder pb-4">
        <h3 className="text-xl font-bold flex items-center">
          <History className="w-5 h-5 mr-2 text-accentPurple" />
          Processing History Library
        </h3>
        <button
          onClick={fetchJobs}
          className="text-xs text-accentCyan hover:underline font-semibold"
        >
          Refresh Library
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-16 text-gray-500">
          <div className="w-8 h-8 rounded-full border-2 border-zinc-800 border-t-accentCyan animate-spin mr-3" />
          <span>Retrieving history archive...</span>
        </div>
      ) : error ? (
        <div className="glass-panel p-6 rounded-2xl text-center text-red-400">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-red-500" />
          <p>{error}</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="glass-panel p-10 rounded-2xl text-center space-y-3 text-gray-500">
          <Film className="w-10 h-10 mx-auto text-zinc-700" />
          <p className="font-semibold text-zinc-400">Your dubbing archive is currently empty</p>
          <p className="text-xs">Navigate back to the Dubber tool to process your first video file.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {jobs.map((job) => (
            <div
              key={job.job_id}
              className="glass-panel p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-glassBorder hover:bg-white/[0.02] transition-all duration-300"
            >
              <div className="space-y-1.5">
                <div className="flex items-center space-x-2">
                  <span className="text-white font-medium text-sm md:text-base max-w-[250px] md:max-w-[400px] truncate">
                    {job.filename}
                  </span>
                  <span className={`text-[10px] px-2.5 py-0.5 rounded-full border font-semibold ${getStatusBadge(job.status)}`}>
                    {job.status}
                  </span>
                </div>
                <div className="flex items-center space-x-4 text-xs text-gray-400">
                  <span className="flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1" />
                    {new Date(job.created_at).toLocaleString()}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-300">
                    Language: {job.language}
                  </span>
                </div>
              </div>

              <div>
                {job.status === 'completed' ? (
                  <button
                    onClick={() => onSelectJob(job.job_id)}
                    className="flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-300 font-semibold text-xs transition-colors w-full md:w-auto"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Output</span>
                  </button>
                ) : job.status === 'pending' || job.status.endsWith('_audio') || job.status === 'transcribing' || job.status === 'translating' || job.status === 'synthesizing' || job.status === 'merging' ? (
                  <button
                    onClick={() => onSelectJob(job.job_id)}
                    className="flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-semibold text-xs transition-colors w-full md:w-auto"
                  >
                    <Play className="w-3.5 h-3.5 animate-pulse" />
                    <span>Track Progress</span>
                  </button>
                ) : (
                  <span className="text-xs text-red-500 font-semibold italic">Unresolvable crash</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

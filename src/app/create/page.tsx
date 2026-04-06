'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import {
  Link2,
  Upload,
  Wand2,
  Loader2,
  Download,
  RefreshCw,
  Check,
  X,
  Sparkles,
  Video,
  Image as ImageIcon,
  ChevronDown,
  Play
} from 'lucide-react';

type CloneStatus = 'idle' | 'submitting' | 'processing' | 'complete' | 'error';

interface JobStatus {
  status: string;
  progress?: number;
  step?: string;
  videoUrl?: string;
  error?: string;
}

export default function CreatePage() {
  const [url, setUrl] = useState('');
  const [prompt, setPrompt] = useState('');
  const [overlay, setOverlay] = useState('');
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [status, setStatus] = useState<CloneStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [externalJobId, setExternalJobId] = useState<string | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Advanced options
  const [model, setModel] = useState<'full' | 'fast'>('full');
  const [resolution, setResolution] = useState<'480p' | '720p'>('720p');

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReferenceImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setReferencePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const removeImage = useCallback(() => {
    setReferenceImage(null);
    setReferencePreview(null);
  }, []);

  const pollJobStatus = useCallback(async (jobId: string) => {
    try {
      const response = await fetch(`/api/clone?externalJobId=${jobId}`);
      const data: JobStatus = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to check status');
      }

      // Update progress
      setProgress(data.progress || 0);
      setProgressMessage(data.step || 'Processing...');

      if (data.status === 'completed' && data.videoUrl) {
        // Success!
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
        setVideoUrl(data.videoUrl);
        setStatus('complete');
        setProgress(100);
        setProgressMessage('Complete!');
      } else if (data.status === 'failed') {
        // Failed
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
        setError(data.error || 'Clone job failed');
        setStatus('error');
      }
      // Otherwise keep polling (status is 'queued' or 'processing')
    } catch (err) {
      console.error('Poll error:', err);
      // Don't stop polling on transient errors
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setVideoUrl(null);

    if (!url) {
      setError('Please enter a video URL');
      return;
    }

    setStatus('submitting');
    setProgress(5);
    setProgressMessage('Submitting clone job...');

    try {
      // Submit the clone job
      const formData = new FormData();
      formData.append('url', url);
      if (prompt) formData.append('prompt', prompt);
      if (overlay) formData.append('overlay', overlay);
      formData.append('model', model);
      formData.append('resolution', resolution);
      if (referenceImage) formData.append('referenceImage', referenceImage);

      const response = await fetch('/api/clone', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit clone job');
      }

      // Job submitted successfully
      setExternalJobId(data.externalJobId);
      setStatus('processing');
      setProgress(10);
      setProgressMessage('Job queued, starting processing...');

      // Start polling for status
      pollIntervalRef.current = setInterval(() => {
        pollJobStatus(data.externalJobId);
      }, 5000); // Poll every 5 seconds

      // Also poll immediately
      pollJobStatus(data.externalJobId);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStatus('error');
    }
  };

  const handleReset = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    setUrl('');
    setPrompt('');
    setOverlay('');
    setReferenceImage(null);
    setReferencePreview(null);
    setStatus('idle');
    setProgress(0);
    setProgressMessage('');
    setVideoUrl(null);
    setError('');
    setExternalJobId(null);
  };

  const handleRegenerate = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    setStatus('idle');
    setVideoUrl(null);
    setProgress(0);
    setExternalJobId(null);
  };

  const handleDownload = async () => {
    if (!videoUrl) return;

    try {
      // Fetch the video with API key
      const response = await fetch(videoUrl, {
        headers: {
          'X-API-Key': process.env.NEXT_PUBLIC_VIDEO_API_KEY || '',
        },
      });

      if (!response.ok) throw new Error('Download failed');

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `clone-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    } catch (err) {
      // Fallback: open in new tab
      window.open(videoUrl, '_blank');
    }
  };

  return (
    <DashboardLayout title="Create" subtitle="Clone viral videos with AI in seconds">
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        {status === 'idle' || status === 'error' ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* URL Input */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <label className="block text-sm font-medium text-zinc-300 mb-3">
                <Link2 className="inline w-4 h-4 mr-2 -mt-0.5" />
                Video URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.tiktok.com/@user/video/123..."
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all font-mono text-sm"
              />
              <p className="text-xs text-zinc-500 mt-2">
                Supports TikTok, Instagram, YouTube, Twitter, and Facebook
              </p>
            </div>

            {/* Modification Prompt */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <label className="block text-sm font-medium text-zinc-300 mb-3">
                <Sparkles className="inline w-4 h-4 mr-2 -mt-0.5" />
                Modifications (optional)
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe visual or motion changes... e.g., 'change background to office setting' or 'slow pan across the scene'"
                rows={3}
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all resize-none"
              />
              <p className="text-xs text-zinc-500 mt-2">
                Text/watermark removal is automatic - no need to mention it
              </p>
            </div>

            {/* Text Overlay */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <label className="block text-sm font-medium text-zinc-300 mb-3">
                <Video className="inline w-4 h-4 mr-2 -mt-0.5" />
                Text Overlay (optional)
              </label>
              <input
                type="text"
                value={overlay}
                onChange={(e) => setOverlay(e.target.value)}
                placeholder="POV: You just found the best app"
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
              />
            </div>

            {/* Reference Image */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <label className="block text-sm font-medium text-zinc-300 mb-3">
                <ImageIcon className="inline w-4 h-4 mr-2 -mt-0.5" />
                Face Reference (optional)
              </label>

              {referencePreview ? (
                <div className="relative inline-block">
                  <img
                    src={referencePreview}
                    alt="Reference"
                    className="w-32 h-32 object-cover rounded-lg border border-zinc-700"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-zinc-700 rounded-lg cursor-pointer hover:border-zinc-600 transition-colors">
                  <Upload className="w-8 h-8 text-zinc-500 mb-2" />
                  <span className="text-sm text-zinc-500">Upload a face reference</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
              <p className="text-xs text-zinc-500 mt-2">
                Upload an image to use as face reference for the AI character
              </p>
            </div>

            {/* Advanced Options */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="w-full flex items-center justify-between p-4 text-sm font-medium text-zinc-300 hover:bg-zinc-800/50 transition-colors cursor-pointer"
              >
                <span>Advanced Options</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </button>

              {showAdvanced && (
                <div className="p-6 pt-2 space-y-4 border-t border-zinc-800">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-2">Model</label>
                      <select
                        value={model}
                        onChange={(e) => setModel(e.target.value as 'full' | 'fast')}
                        className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      >
                        <option value="full">Full (Best quality)</option>
                        <option value="fast">Fast (Quicker)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-2">Resolution</label>
                      <select
                        value={resolution}
                        onChange={(e) => setResolution(e.target.value as '480p' | '720p')}
                        className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      >
                        <option value="720p">720p (HD)</option>
                        <option value="480p">480p (Faster)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-red-400 text-sm flex items-center gap-2">
                <X className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-500 to-blue-500 text-white font-semibold py-4 px-6 rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
            >
              <Wand2 className="w-5 h-5" />
              Clone Video
            </button>
          </form>
        ) : status === 'submitting' || status === 'processing' ? (
          /* Processing State */
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-8 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-6 pulse-glow">
              <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
            </div>

            <h2 className="text-xl font-semibold text-zinc-50 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
              Creating your video
            </h2>
            <p className="text-zinc-400 mb-6">{progressMessage}</p>

            {/* Progress Bar */}
            <div className="w-full max-w-md mx-auto mb-4">
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all duration-500 ease-out"
                  style={{ width: `${Math.max(progress, 5)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-zinc-500 mt-2">
                <span>{progress}%</span>
                <span>~3-6 min</span>
              </div>
            </div>

            <p className="text-xs text-zinc-600">
              Pipeline: download → analysis → conditioning → generation → mux
            </p>
          </div>
        ) : status === 'complete' && videoUrl ? (
          /* Complete State */
          <div className="space-y-6">
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <div className="flex items-center gap-2 text-emerald-400 mb-4">
                <Check className="w-5 h-5" />
                <span className="font-medium">Video created successfully!</span>
              </div>

              {/* Video Preview */}
              <div className="aspect-[9/16] max-w-sm mx-auto bg-zinc-800 rounded-xl overflow-hidden relative mb-6">
                <video
                  src={videoUrl}
                  className="w-full h-full object-contain"
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                />
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleDownload}
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-blue-500 text-white font-medium py-3 px-4 rounded-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Video
                </button>
                <button
                  onClick={handleRegenerate}
                  className="flex-1 bg-zinc-800 text-zinc-50 font-medium py-3 px-4 rounded-lg hover:bg-zinc-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  Regenerate
                </button>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="w-full bg-zinc-900/50 border border-zinc-800 text-zinc-400 font-medium py-3 px-4 rounded-lg hover:border-zinc-700 hover:text-zinc-300 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Video className="w-4 h-4" />
              Create Another Video
            </button>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}

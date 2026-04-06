'use client';

import { useState, useCallback } from 'react';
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

type CloneStatus = 'idle' | 'validating' | 'processing' | 'complete' | 'error';

interface CloneResult {
  videoUrl: string;
  thumbnailUrl: string;
  duration: string;
}

export default function CreatePage() {
  const [url, setUrl] = useState('');
  const [prompt, setPrompt] = useState('');
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [status, setStatus] = useState<CloneStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [result, setResult] = useState<CloneResult | null>(null);
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Advanced options
  const [style, setStyle] = useState('realistic');
  const [gender, setGender] = useState('female');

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

  const validateUrl = (input: string): boolean => {
    const tiktokRegex = /^https?:\/\/(www\.)?(tiktok\.com|vm\.tiktok\.com)/;
    const instagramRegex = /^https?:\/\/(www\.)?instagram\.com/;
    return tiktokRegex.test(input) || instagramRegex.test(input);
  };

  const simulateProgress = () => {
    const stages = [
      { progress: 10, message: 'Downloading source video...' },
      { progress: 25, message: 'Analyzing video frames...' },
      { progress: 40, message: 'Generating AI character...' },
      { progress: 60, message: 'Creating video segments...' },
      { progress: 80, message: 'Stitching final video...' },
      { progress: 95, message: 'Finalizing...' },
    ];

    let currentStage = 0;
    const interval = setInterval(() => {
      if (currentStage < stages.length) {
        setProgress(stages[currentStage].progress);
        setProgressMessage(stages[currentStage].message);
        currentStage++;
      } else {
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!url) {
      setError('Please enter a video URL');
      return;
    }

    if (!validateUrl(url)) {
      setError('Please enter a valid TikTok or Instagram URL');
      return;
    }

    setStatus('validating');
    setProgress(5);
    setProgressMessage('Validating URL...');

    // Simulate validation delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    setStatus('processing');
    const cleanup = simulateProgress();

    try {
      // Call the clone API
      const formData = new FormData();
      formData.append('url', url);
      if (prompt) formData.append('prompt', prompt);
      if (referenceImage) formData.append('referenceImage', referenceImage);
      formData.append('style', style);
      formData.append('gender', gender);

      const response = await fetch('/api/clone', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to clone video');
      }

      // Simulate completion
      setProgress(100);
      setProgressMessage('Complete!');
      await new Promise(resolve => setTimeout(resolve, 500));

      setResult({
        videoUrl: data.videoUrl || '/sample-video.mp4',
        thumbnailUrl: data.thumbnailUrl || '/sample-thumb.jpg',
        duration: data.duration || '0:15',
      });
      setStatus('complete');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStatus('error');
    } finally {
      cleanup();
    }
  };

  const handleReset = () => {
    setUrl('');
    setPrompt('');
    setReferenceImage(null);
    setReferencePreview(null);
    setStatus('idle');
    setProgress(0);
    setProgressMessage('');
    setResult(null);
    setError('');
  };

  const handleRegenerate = () => {
    setStatus('idle');
    setResult(null);
    setProgress(0);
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
                Paste a TikTok or Instagram video URL to clone
              </p>
            </div>

            {/* Customization Prompt */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <label className="block text-sm font-medium text-zinc-300 mb-3">
                <Sparkles className="inline w-4 h-4 mr-2 -mt-0.5" />
                Customization (optional)
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe any changes you want... e.g., 'Make the person wear a blue hoodie' or 'Add text overlay saying Get Started'"
                rows={3}
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all resize-none"
              />
            </div>

            {/* Reference Image */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <label className="block text-sm font-medium text-zinc-300 mb-3">
                <ImageIcon className="inline w-4 h-4 mr-2 -mt-0.5" />
                Reference Image (optional)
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
                  <span className="text-sm text-zinc-500">Upload a reference image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
              <p className="text-xs text-zinc-500 mt-2">
                Upload an image to guide the AI character generation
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
                      <label className="block text-xs font-medium text-zinc-400 mb-2">Style</label>
                      <select
                        value={style}
                        onChange={(e) => setStyle(e.target.value)}
                        className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      >
                        <option value="realistic">Realistic</option>
                        <option value="stylized">Stylized</option>
                        <option value="anime">Anime</option>
                        <option value="cartoon">Cartoon</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-2">Character</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      >
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="neutral">Neutral</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-red-400 text-sm flex items-center gap-2">
                <X className="w-4 h-4" />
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
        ) : status === 'validating' || status === 'processing' ? (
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
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-zinc-500 mt-2">
                <span>{progress}%</span>
                <span>~2-3 min</span>
              </div>
            </div>

            <p className="text-xs text-zinc-600">
              This might take a couple minutes. Feel free to grab a coffee.
            </p>
          </div>
        ) : status === 'complete' && result ? (
          /* Complete State */
          <div className="space-y-6">
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
              <div className="flex items-center gap-2 text-emerald-400 mb-4">
                <Check className="w-5 h-5" />
                <span className="font-medium">Video created successfully!</span>
              </div>

              {/* Video Preview */}
              <div className="aspect-[9/16] max-w-sm mx-auto bg-zinc-800 rounded-xl overflow-hidden relative mb-6">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-black/50 flex items-center justify-center backdrop-blur-sm cursor-pointer hover:scale-110 transition-transform">
                    <Play className="w-7 h-7 text-white ml-1" />
                  </div>
                </div>
                <div className="absolute bottom-4 right-4 bg-black/50 text-white text-xs font-mono px-2 py-1 rounded backdrop-blur-sm">
                  {result.duration}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => window.open(result.videoUrl, '_blank')}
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

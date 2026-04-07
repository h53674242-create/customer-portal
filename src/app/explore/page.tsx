'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import {
  Link2,
  Wand2,
  Loader2,
  Play,
  Heart,
  TrendingUp,
  Clock,
  Filter,
  X,
  ChevronDown,
  Sparkles,
  Download
} from 'lucide-react';

type CloneStatus = 'idle' | 'submitting' | 'processing' | 'complete' | 'error';

interface JobStatus {
  status: string;
  progress?: number;
  step?: string;
  videoUrl?: string;
  error?: string;
}

// Mock trending videos for inspiration
const trendingVideos = [
  { id: '1', thumbnail: 'https://picsum.photos/seed/v1/400/600', views: '2.4M', platform: 'TikTok', category: 'Food' },
  { id: '2', thumbnail: 'https://picsum.photos/seed/v2/400/500', views: '1.8M', platform: 'Instagram', category: 'Fitness' },
  { id: '3', thumbnail: 'https://picsum.photos/seed/v3/400/700', views: '3.1M', platform: 'TikTok', category: 'Comedy' },
  { id: '4', thumbnail: 'https://picsum.photos/seed/v4/400/550', views: '892K', platform: 'TikTok', category: 'Beauty' },
  { id: '5', thumbnail: 'https://picsum.photos/seed/v5/400/650', views: '1.2M', platform: 'YouTube', category: 'Tech' },
  { id: '6', thumbnail: 'https://picsum.photos/seed/v6/400/480', views: '567K', platform: 'TikTok', category: 'Fashion' },
  { id: '7', thumbnail: 'https://picsum.photos/seed/v7/400/720', views: '4.5M', platform: 'TikTok', category: 'Dance' },
  { id: '8', thumbnail: 'https://picsum.photos/seed/v8/400/580', views: '789K', platform: 'Instagram', category: 'Travel' },
  { id: '9', thumbnail: 'https://picsum.photos/seed/v9/400/520', views: '1.5M', platform: 'TikTok', category: 'DIY' },
  { id: '10', thumbnail: 'https://picsum.photos/seed/v10/400/680', views: '2.1M', platform: 'TikTok', category: 'Pets' },
  { id: '11', thumbnail: 'https://picsum.photos/seed/v11/400/540', views: '934K', platform: 'YouTube', category: 'Gaming' },
  { id: '12', thumbnail: 'https://picsum.photos/seed/v12/400/620', views: '1.7M', platform: 'TikTok', category: 'Music' },
];

const filterTabs = [
  { id: 'trending', label: 'Trending', icon: TrendingUp },
  { id: 'recent', label: 'Recent', icon: Clock },
  { id: 'saved', label: 'Saved', icon: Heart },
];

export default function ExplorePage() {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<CloneStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [externalJobId, setExternalJobId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('trending');
  const [showCloneModal, setShowCloneModal] = useState(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  const pollJobStatus = useCallback(async (jobId: string) => {
    try {
      const response = await fetch(`/api/clone?externalJobId=${jobId}`);
      const data: JobStatus = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to check status');
      }

      setProgress(data.progress || 0);
      setProgressMessage(data.step || 'Processing...');

      if (data.status === 'completed' && data.videoUrl) {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
        setVideoUrl(data.videoUrl);
        setStatus('complete');
        setProgress(100);
        setProgressMessage('Complete!');
      } else if (data.status === 'failed') {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
        setError(data.error || 'Clone job failed');
        setStatus('error');
      }
    } catch (err) {
      console.error('Poll error:', err);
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
    setShowCloneModal(true);

    try {
      const formData = new FormData();
      formData.append('url', url);
      formData.append('model', 'full');
      formData.append('resolution', '720p');

      const response = await fetch('/api/clone', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit clone job');
      }

      setExternalJobId(data.externalJobId);
      setStatus('processing');
      setProgress(10);
      setProgressMessage('Job queued, starting processing...');

      pollIntervalRef.current = setInterval(() => {
        pollJobStatus(data.externalJobId);
      }, 5000);

      pollJobStatus(data.externalJobId);

    } catch (err) {
      console.error('Submit error:', err);
      setError(err instanceof Error ? err.message : 'Failed to clone video');
      setStatus('error');
    }
  };

  const resetClone = () => {
    setStatus('idle');
    setProgress(0);
    setProgressMessage('');
    setVideoUrl(null);
    setError('');
    setExternalJobId(null);
    setShowCloneModal(false);
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 md:p-8">
        {/* Create Section */}
        <div className="max-w-3xl mx-auto mb-8">
          <form onSubmit={handleSubmit}>
            <div className="bg-white rounded-2xl border border-[#E5E4E0] shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 p-4">
                <div className="w-10 h-10 rounded-xl bg-[#E8F5ED] flex items-center justify-center shrink-0">
                  <Wand2 className="w-5 h-5 text-[#1A7F44]" />
                </div>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Paste a TikTok, Instagram, or YouTube URL to clone..."
                  className="flex-1 bg-transparent text-[#1A1A1A] placeholder-[#999999] text-base focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === 'submitting' || status === 'processing'}
                  className="px-5 py-2.5 bg-[#1A7F44] text-white font-semibold rounded-xl hover:bg-[#166639] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
                >
                  {status === 'submitting' || status === 'processing' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Clone
                    </>
                  )}
                </button>
              </div>
              {error && (
                <div className="px-4 pb-4">
                  <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
                </div>
              )}
            </div>
          </form>
          <p className="text-center text-sm text-[#999999] mt-3">
            Supports TikTok, Instagram, YouTube, Twitter, and Facebook videos
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-1 bg-white rounded-xl p-1 border border-[#E5E4E0]">
            {filterTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#1A1A1A] text-white'
                      : 'text-[#555555] hover:text-[#1A1A1A]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#555555] hover:text-[#1A1A1A] bg-white rounded-xl border border-[#E5E4E0] cursor-pointer">
            <Filter className="w-4 h-4" />
            Filter
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* Video Grid */}
        <div className="masonry-grid">
          {trendingVideos.map((video) => (
            <div
              key={video.id}
              className="masonry-item video-card bg-white rounded-2xl overflow-hidden border border-[#E5E4E0] cursor-pointer group"
              onClick={() => {
                // In a real app, this would open the video or set the URL
                setUrl(`https://www.tiktok.com/@example/video/${video.id}`);
              }}
            >
              <div className="relative">
                <img
                  src={video.thumbnail}
                  alt=""
                  className="w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-5 h-5 text-[#1A1A1A] ml-0.5" />
                  </div>
                </div>
                <div className="absolute top-3 left-3">
                  <span className="px-2 py-1 text-xs font-semibold bg-white/90 rounded-lg text-[#1A1A1A]">
                    {video.platform}
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <span className="px-2 py-1 text-xs font-medium bg-black/60 rounded-lg text-white">
                    {video.views} views
                  </span>
                  <button
                    className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      // Save/like functionality
                    }}
                  >
                    <Heart className="w-4 h-4 text-[#1A1A1A]" />
                  </button>
                </div>
              </div>
              <div className="p-3">
                <span className="text-xs font-medium text-[#1A7F44] bg-[#E8F5ED] px-2 py-1 rounded-full">
                  {video.category}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Clone Progress Modal */}
      {showCloneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => status !== 'processing' && resetClone()} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <button
              onClick={resetClone}
              disabled={status === 'processing'}
              className="absolute top-4 right-4 text-[#999999] hover:text-[#1A1A1A] disabled:opacity-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {status === 'complete' && videoUrl ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-[#E8F5ED] flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-8 h-8 text-[#1A7F44]" />
                </div>
                <h3 className="text-xl font-bold text-[#1A1A1A] mb-2">Clone Complete!</h3>
                <p className="text-[#555555] mb-6">Your video has been cloned successfully.</p>

                <video
                  src={videoUrl}
                  controls
                  className="w-full rounded-xl mb-4 bg-black"
                  style={{ maxHeight: '300px' }}
                />

                <div className="flex gap-3">
                  <a
                    href={videoUrl}
                    download
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-[#1A7F44] text-white font-semibold rounded-xl hover:bg-[#166639] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </a>
                  <button
                    onClick={resetClone}
                    className="flex-1 px-4 py-3 border border-[#E5E4E0] text-[#1A1A1A] font-semibold rounded-xl hover:bg-[#F3F2EE] transition-colors cursor-pointer"
                  >
                    Clone Another
                  </button>
                </div>
              </div>
            ) : status === 'error' ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                  <X className="w-8 h-8 text-red-500" />
                </div>
                <h3 className="text-xl font-bold text-[#1A1A1A] mb-2">Clone Failed</h3>
                <p className="text-[#555555] mb-6">{error || 'Something went wrong. Please try again.'}</p>
                <button
                  onClick={resetClone}
                  className="w-full px-4 py-3 bg-[#1A7F44] text-white font-semibold rounded-xl hover:bg-[#166639] transition-colors cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-[#E8F5ED] flex items-center justify-center mx-auto mb-4">
                  <Loader2 className="w-8 h-8 text-[#1A7F44] animate-spin" />
                </div>
                <h3 className="text-xl font-bold text-[#1A1A1A] mb-2">Cloning Video...</h3>
                <p className="text-[#555555] mb-6">{progressMessage || 'This usually takes 3-5 minutes'}</p>

                {/* Progress bar */}
                <div className="w-full h-2 bg-[#F3F2EE] rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-[#1A7F44] transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-sm text-[#999999]">{progress}% complete</p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

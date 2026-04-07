'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import VideoModal from '@/components/video-modal';
import {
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
  Download,
  Tag
} from 'lucide-react';

type CloneStatus = 'idle' | 'submitting' | 'processing' | 'complete' | 'error';

type NicheFilter = 'all' | 'fitness' | 'food' | 'comedy' | 'beauty' | 'tech' | 'dance' | 'pets' | 'lifestyle';

const nicheFilters: { id: NicheFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'fitness', label: 'Fitness' },
  { id: 'food', label: 'Food' },
  { id: 'comedy', label: 'Comedy' },
  { id: 'beauty', label: 'Beauty' },
  { id: 'tech', label: 'Tech' },
  { id: 'dance', label: 'Dance' },
  { id: 'pets', label: 'Pets' },
  { id: 'lifestyle', label: 'Lifestyle' },
];

interface JobStatus {
  status: string;
  progress?: number;
  step?: string;
  videoUrl?: string;
  error?: string;
}

interface TrendingVideo {
  id: string;
  tiktok_url: string;
  video_url?: string;
  thumbnail_url: string;
  creator: {
    username: string;
    display_name: string;
    avatar_url?: string | null;
  };
  stats: {
    likes: number;
    comments: number;
    shares: number;
    views: number;
  };
  tags: string[];
  gender: 'male' | 'female' | null;
  niche?: string;
  duration: number;
  caption: string;
  created_at: string;
}

const filterTabs = [
  { id: 'trending', label: 'Trending', icon: TrendingUp },
  { id: 'recent', label: 'Recent', icon: Clock },
  { id: 'saved', label: 'Saved', icon: Heart },
];

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
  return num.toString();
}

export default function ExplorePage() {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<CloneStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('trending');
  const [selectedNiche, setSelectedNiche] = useState<NicheFilter>('all');
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<TrendingVideo | null>(null);
  const [trendingVideos, setTrendingVideos] = useState<TrendingVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const nicheScrollRef = useRef<HTMLDivElement | null>(null);

  // Fetch trending videos based on selected niche
  useEffect(() => {
    async function fetchTrending() {
      setLoading(true);
      try {
        const nicheParam = selectedNiche === 'all' ? '' : selectedNiche;
        const res = await fetch(`/api/trending?niche=${nicheParam}&limit=20`);
        const data = await res.json();
        setTrendingVideos(data.videos || []);
      } catch (err) {
        console.error('Failed to fetch trending videos:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchTrending();
  }, [selectedNiche]);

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

  const startClone = async (videoUrl: string) => {
    setUrl(videoUrl);
    setError('');
    setVideoUrl(null);
    setStatus('submitting');
    setProgress(5);
    setProgressMessage('Submitting clone job...');
    setShowCloneModal(true);

    try {
      const formData = new FormData();
      formData.append('url', videoUrl);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) {
      setError('Please enter a video URL');
      return;
    }
    startClone(url);
  };

  const resetClone = () => {
    setStatus('idle');
    setProgress(0);
    setProgressMessage('');
    setVideoUrl(null);
    setError('');
    setShowCloneModal(false);
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
  };

  const handleVideoClick = (video: TrendingVideo) => {
    setSelectedVideo(video);
  };

  const handleCloneFromModal = (tiktokUrl: string) => {
    setSelectedVideo(null);
    startClone(tiktokUrl);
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
              {error && !showCloneModal && (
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
        <div className="flex items-center justify-between mb-4">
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

        {/* Niche Filter Chips */}
        <div className="mb-6 -mx-4 md:mx-0">
          <div
            ref={nicheScrollRef}
            className="flex gap-2 overflow-x-auto px-4 md:px-0 pb-2 scrollbar-hide"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {nicheFilters.map((niche) => (
              <button
                key={niche.id}
                onClick={() => setSelectedNiche(niche.id)}
                className={`flex-shrink-0 px-4 py-2 text-sm font-medium rounded-full transition-all cursor-pointer ${
                  selectedNiche === niche.id
                    ? 'bg-[#1A7F44] text-white'
                    : 'bg-[#F3F2EE] text-[#555555] hover:bg-[#E5E4E0] hover:text-[#1A1A1A]'
                }`}
              >
                {niche.label}
              </button>
            ))}
          </div>
        </div>

        {/* Video Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-[#1A7F44] animate-spin" />
          </div>
        ) : (
          <div className="masonry-grid">
            {trendingVideos.map((video) => (
              <div
                key={video.id}
                className="masonry-item video-card bg-white rounded-2xl overflow-hidden border border-[#E5E4E0] cursor-pointer group"
                onClick={() => handleVideoClick(video)}
              >
                <div className="relative">
                  <img
                    src={video.thumbnail_url}
                    alt=""
                    className="w-full object-cover"
                    style={{ minHeight: '200px' }}
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                      <Play className="w-5 h-5 text-[#1A1A1A] ml-0.5" />
                    </div>
                  </div>
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2 py-1 text-xs font-semibold bg-white/90 rounded-lg text-[#1A1A1A]">
                      TikTok
                    </span>
                    {video.gender && (
                      <span className={`px-2 py-1 text-xs font-semibold rounded-lg ${
                        video.gender === 'female'
                          ? 'bg-[#1A7F44] text-white'
                          : 'bg-blue-500 text-white'
                      }`}>
                        {video.gender === 'female' ? '♀' : '♂'}
                      </span>
                    )}
                    {video.niche && (
                      <span className="px-2 py-1 text-xs font-semibold bg-purple-500 text-white rounded-lg flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        {video.niche.charAt(0).toUpperCase() + video.niche.slice(1)}
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="px-2 py-1 text-xs font-medium bg-black/60 rounded-lg text-white flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      {formatNumber(video.stats.likes)}
                    </span>
                    <span className="px-2 py-1 text-xs font-medium bg-black/60 rounded-lg text-white">
                      {video.duration}s
                    </span>
                  </div>
                </div>
                <div className="p-3">
                  <p className="text-sm text-[#1A1A1A] font-medium truncate mb-2">
                    {video.creator.display_name}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {video.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-medium text-[#1A7F44] bg-[#E8F5ED] px-2 py-0.5 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Video Detail Modal */}
      {selectedVideo && (
        <VideoModal
          video={selectedVideo}
          onClose={() => setSelectedVideo(null)}
          onClone={handleCloneFromModal}
        />
      )}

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

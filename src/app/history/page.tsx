'use client';

import { useState } from 'react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import {
  Play,
  Download,
  RefreshCw,
  Trash2,
  ExternalLink,
  Clock,
  Check,
  Loader2,
  Search,
  Filter
} from 'lucide-react';

interface VideoItem {
  id: string;
  sourceUrl: string;
  sourcePlatform: 'tiktok' | 'instagram' | 'youtube';
  status: 'completed' | 'processing' | 'failed';
  createdAt: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  duration?: string;
  prompt?: string;
}

// Mock data - will be replaced with real API calls
const mockVideos: VideoItem[] = [
  {
    id: '1',
    sourceUrl: 'https://www.tiktok.com/@user/video/123',
    sourcePlatform: 'tiktok',
    status: 'completed',
    createdAt: '2024-01-15T10:30:00Z',
    videoUrl: '/sample.mp4',
    duration: '0:15',
    prompt: 'Make the background more vibrant',
  },
  {
    id: '2',
    sourceUrl: 'https://www.instagram.com/reel/abc123',
    sourcePlatform: 'instagram',
    status: 'completed',
    createdAt: '2024-01-15T09:15:00Z',
    videoUrl: '/sample.mp4',
    duration: '0:22',
  },
  {
    id: '3',
    sourceUrl: 'https://www.tiktok.com/@creator/video/456',
    sourcePlatform: 'tiktok',
    status: 'processing',
    createdAt: '2024-01-15T08:00:00Z',
  },
];

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function StatusBadge({ status }: { status: VideoItem['status'] }) {
  switch (status) {
    case 'completed':
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1A7F44] bg-[#E8F5ED] px-2.5 py-1 rounded-full">
          <Check className="w-3 h-3" />
          Completed
        </span>
      );
    case 'processing':
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
          <Loader2 className="w-3 h-3 animate-spin" />
          Processing
        </span>
      );
    case 'failed':
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 px-2.5 py-1 rounded-full">
          Failed
        </span>
      );
  }
}

export default function HistoryPage() {
  const [videos] = useState<VideoItem[]>(mockVideos);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'completed' | 'processing' | 'failed'>('all');

  const filteredVideos = videos.filter((video) => {
    if (filter !== 'all' && video.status !== filter) return false;
    if (search && !video.sourceUrl.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <DashboardLayout title="History" subtitle="View all your cloned videos">
      <div className="p-4 md:p-8">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by URL..."
              className="w-full bg-white border border-[#E5E4E0] rounded-xl pl-10 pr-4 py-2.5 text-[#1A1A1A] placeholder-[#999999] focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 focus:border-[#1A7F44] transition-all text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#999999]" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
              className="bg-white border border-[#E5E4E0] rounded-xl px-3 py-2.5 text-[#1A1A1A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 focus:border-[#1A7F44] cursor-pointer"
            >
              <option value="all">All</option>
              <option value="completed">Completed</option>
              <option value="processing">Processing</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        {/* Video List */}
        {filteredVideos.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-[#F3F2EE] flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-[#999999]" />
            </div>
            <h3 className="text-lg font-semibold text-[#1A1A1A] mb-2">No videos found</h3>
            <p className="text-[#555555] text-sm">
              {search || filter !== 'all'
                ? 'Try adjusting your search or filter'
                : 'Create your first clone to see it here'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVideos.map((video) => (
              <div
                key={video.id}
                className="bg-white border border-[#E5E4E0] rounded-2xl p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  {/* Thumbnail */}
                  <div className="w-full sm:w-28 aspect-[9/16] sm:aspect-square bg-[#F3F2EE] rounded-xl overflow-hidden relative shrink-0">
                    {video.status === 'completed' ? (
                      <>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform shadow-sm">
                            <Play className="w-4 h-4 text-[#1A1A1A] ml-0.5" />
                          </div>
                        </div>
                        {video.duration && (
                          <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] font-mono px-1.5 py-0.5 rounded">
                            {video.duration}
                          </div>
                        )}
                      </>
                    ) : video.status === 'processing' ? (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 text-[#999999] animate-spin" />
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-xs text-[#999999]">Failed</span>
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <StatusBadge status={video.status} />
                          <span className="text-xs text-[#999999] capitalize font-medium">{video.sourcePlatform}</span>
                        </div>
                        <a
                          href={video.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-[#555555] hover:text-[#1A7F44] transition-colors font-mono truncate block max-w-md"
                        >
                          {video.sourceUrl}
                          <ExternalLink className="inline w-3 h-3 ml-1 -mt-0.5" />
                        </a>
                      </div>
                      <span className="text-xs text-[#999999] shrink-0">
                        {formatDate(video.createdAt)}
                      </span>
                    </div>

                    {video.prompt && (
                      <p className="text-xs text-[#555555] mb-3 line-clamp-2">
                        <span className="text-[#1A1A1A] font-medium">Prompt:</span> {video.prompt}
                      </p>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      {video.status === 'completed' && (
                        <>
                          <button className="flex items-center gap-1.5 text-xs font-semibold text-[#1A7F44] hover:text-[#166639] bg-[#E8F5ED] hover:bg-[#d4eddc] px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </button>
                          <button className="flex items-center gap-1.5 text-xs font-medium text-[#555555] hover:text-[#1A1A1A] bg-[#F3F2EE] hover:bg-[#E5E4E0] px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
                            <RefreshCw className="w-3.5 h-3.5" />
                            Regenerate
                          </button>
                        </>
                      )}
                      {video.status === 'failed' && (
                        <button className="flex items-center gap-1.5 text-xs font-medium text-[#555555] hover:text-[#1A1A1A] bg-[#F3F2EE] hover:bg-[#E5E4E0] px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
                          <RefreshCw className="w-3.5 h-3.5" />
                          Retry
                        </button>
                      )}
                      <button className="flex items-center gap-1.5 text-xs font-medium text-[#999999] hover:text-red-500 bg-[#F3F2EE] hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ml-auto">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

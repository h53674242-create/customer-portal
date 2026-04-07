'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/dashboard-layout';
import {
  ArrowLeft,
  RefreshCw,
  Loader2,
  ExternalLink,
  Eye,
  Heart,
  TrendingUp,
  Calendar,
  Filter,
  Clock,
  Users,
  Video,
  Star
} from 'lucide-react';
import Link from 'next/link';

interface Competitor {
  id: string;
  tiktok_handle: string;
  display_name: string;
  avatar_url: string | null;
  follower_count: number;
  following_count: number;
  video_count: number;
  niche: string | null;
  notes: string | null;
  last_synced_at: string | null;
  created_at: string;
}

interface CompetitorVideo {
  id: string;
  external_id: string;
  competitor_id: string;
  tiktok_url: string;
  thumbnail_url: string | null;
  caption: string | null;
  view_count: number;
  like_count: number;
  comment_count: number;
  share_count: number;
  engagement_rate: number;
  is_top_performer: boolean;
  duration: number | null;
  posted_at: string;
  created_at: string;
}

type SortOption = 'engagement' | 'views' | 'recent';
type FilterOption = 'all' | 'top';

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
  return num.toString();
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return 'Never';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export default function CompetitorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const competitorId = params.id as string;

  const [competitor, setCompetitor] = useState<Competitor | null>(null);
  const [videos, setVideos] = useState<CompetitorVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [videosLoading, setVideosLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterOption, setFilterOption] = useState<FilterOption>('all');
  const [sortOption, setSortOption] = useState<SortOption>('engagement');
  const [totalVideos, setTotalVideos] = useState(0);

  // Fetch competitor details
  const fetchCompetitor = useCallback(async () => {
    try {
      const res = await fetch('/api/competitors');
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch competitors');
      }

      const found = data.competitors?.find((c: Competitor) => c.id === competitorId);
      if (!found) {
        setError('Competitor not found');
        return;
      }

      setCompetitor(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load competitor');
    } finally {
      setLoading(false);
    }
  }, [competitorId]);

  // Fetch competitor videos
  const fetchVideos = useCallback(async () => {
    setVideosLoading(true);
    try {
      const topOnly = filterOption === 'top';
      const res = await fetch(`/api/competitors/${competitorId}/videos?top_only=${topOnly}&limit=50`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch videos');
      }

      let sortedVideos = [...(data.videos || [])];

      // Sort videos
      switch (sortOption) {
        case 'views':
          sortedVideos.sort((a, b) => b.view_count - a.view_count);
          break;
        case 'recent':
          sortedVideos.sort((a, b) => new Date(b.posted_at).getTime() - new Date(a.posted_at).getTime());
          break;
        case 'engagement':
        default:
          sortedVideos.sort((a, b) => b.engagement_rate - a.engagement_rate);
          break;
      }

      setVideos(sortedVideos);
      setTotalVideos(data.total || 0);
    } catch (err) {
      console.error('Failed to fetch videos:', err);
    } finally {
      setVideosLoading(false);
    }
  }, [competitorId, filterOption, sortOption]);

  // Sync competitor videos
  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`/api/competitors/${competitorId}/sync`, {
        method: 'POST'
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to sync');
      }

      // Refresh data after sync
      await fetchCompetitor();
      await fetchVideos();
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchCompetitor();
  }, [fetchCompetitor]);

  useEffect(() => {
    if (competitor) {
      fetchVideos();
    }
  }, [competitor, fetchVideos]);

  // Loading state
  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-8">
          <div className="animate-pulse">
            {/* Back button skeleton */}
            <div className="h-10 w-32 bg-[#E5E4E0] rounded-xl mb-6" />

            {/* Header skeleton */}
            <div className="bg-white rounded-2xl border border-[#E5E4E0] p-6 mb-6">
              <div className="flex items-start gap-5">
                <div className="w-20 h-20 rounded-full bg-[#E5E4E0]" />
                <div className="flex-1">
                  <div className="h-7 w-48 bg-[#E5E4E0] rounded mb-2" />
                  <div className="h-5 w-32 bg-[#E5E4E0] rounded mb-4" />
                  <div className="flex gap-6">
                    <div className="h-5 w-24 bg-[#E5E4E0] rounded" />
                    <div className="h-5 w-24 bg-[#E5E4E0] rounded" />
                    <div className="h-5 w-24 bg-[#E5E4E0] rounded" />
                  </div>
                </div>
              </div>
            </div>

            {/* Grid skeleton */}
            <div className="masonry-grid">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="masonry-item bg-white rounded-2xl border border-[#E5E4E0] overflow-hidden">
                  <div className="h-48 bg-[#E5E4E0]" />
                  <div className="p-3">
                    <div className="h-4 w-full bg-[#E5E4E0] rounded mb-2" />
                    <div className="h-4 w-2/3 bg-[#E5E4E0] rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Error state
  if (error || !competitor) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-8">
          <Link
            href="/competitors"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#555555] hover:text-[#1A1A1A] bg-white rounded-xl border border-[#E5E4E0] hover:bg-[#F3F2EE] transition-all mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Competitors
          </Link>
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">
              {error || 'Competitor not found'}
            </h2>
            <p className="text-[#555555] mb-6">
              This competitor may have been removed or you don&apos;t have access.
            </p>
            <Link
              href="/competitors"
              className="px-5 py-2.5 bg-[#1A7F44] text-white font-semibold rounded-xl hover:bg-[#166639] transition-colors"
            >
              Go to Competitors
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-4 md:p-8">
        {/* Back button */}
        <Link
          href="/competitors"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#555555] hover:text-[#1A1A1A] bg-white rounded-xl border border-[#E5E4E0] hover:bg-[#F3F2EE] transition-all mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Competitors
        </Link>

        {/* Header */}
        <div className="bg-white rounded-2xl border border-[#E5E4E0] p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-start gap-5">
            {/* Avatar */}
            <div className="shrink-0">
              {competitor.avatar_url ? (
                <img
                  src={competitor.avatar_url}
                  alt={competitor.display_name}
                  className="w-20 h-20 md:w-24 md:h-24 rounded-full object-cover border-2 border-[#E5E4E0]"
                />
              ) : (
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-[#E8F5ED] flex items-center justify-center border-2 border-[#E5E4E0]">
                  <Users className="w-8 h-8 md:w-10 md:h-10 text-[#1A7F44]" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 mb-2">
                <h1 className="text-xl md:text-2xl font-bold text-[#1A1A1A] truncate">
                  {competitor.display_name}
                </h1>
                {competitor.niche && (
                  <span className="inline-flex w-fit px-3 py-1 text-xs font-semibold bg-[#E8F5ED] text-[#1A7F44] rounded-full">
                    {competitor.niche}
                  </span>
                )}
              </div>

              <p className="text-[#555555] mb-4">@{competitor.tiktok_handle}</p>

              {/* Stats */}
              <div className="flex flex-wrap gap-4 md:gap-6 mb-4">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#999999]" />
                  <span className="text-sm">
                    <strong className="text-[#1A1A1A]">{formatNumber(competitor.follower_count)}</strong>
                    <span className="text-[#999999] ml-1">followers</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#999999]" />
                  <span className="text-sm">
                    <strong className="text-[#1A1A1A]">{formatNumber(competitor.following_count)}</strong>
                    <span className="text-[#999999] ml-1">following</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-[#999999]" />
                  <span className="text-sm">
                    <strong className="text-[#1A1A1A]">{competitor.video_count || 0}</strong>
                    <span className="text-[#999999] ml-1">videos</span>
                  </span>
                </div>
              </div>

              {/* Last synced and sync button */}
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="flex items-center gap-2 text-sm text-[#999999]">
                  <Clock className="w-4 h-4" />
                  Last synced: {formatRelativeTime(competitor.last_synced_at)}
                </div>
                <button
                  onClick={handleSync}
                  disabled={syncing}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#1A7F44] text-white rounded-xl hover:bg-[#166639] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {syncing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  {syncing ? 'Syncing...' : 'Sync Now'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Filter and Sort */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          {/* Filter tabs */}
          <div className="flex items-center gap-1 bg-white rounded-xl p-1 border border-[#E5E4E0]">
            <button
              onClick={() => setFilterOption('all')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                filterOption === 'all'
                  ? 'bg-[#1A1A1A] text-white'
                  : 'text-[#555555] hover:text-[#1A1A1A]'
              }`}
            >
              <Video className="w-4 h-4" />
              All Videos
            </button>
            <button
              onClick={() => setFilterOption('top')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                filterOption === 'top'
                  ? 'bg-[#1A1A1A] text-white'
                  : 'text-[#555555] hover:text-[#1A1A1A]'
              }`}
            >
              <Star className="w-4 h-4" />
              Top Performers
            </button>
          </div>

          {/* Sort dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-[#999999]">Sort by:</span>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOption)}
              className="px-4 py-2 text-sm font-medium bg-white rounded-xl border border-[#E5E4E0] text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 cursor-pointer"
            >
              <option value="engagement">Engagement</option>
              <option value="views">Views</option>
              <option value="recent">Recent</option>
            </select>
          </div>
        </div>

        {/* Videos Grid */}
        {videosLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-[#1A7F44] animate-spin" />
          </div>
        ) : videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-[#E5E4E0]">
            <div className="w-16 h-16 rounded-full bg-[#F3F2EE] flex items-center justify-center mb-4">
              <Video className="w-8 h-8 text-[#999999]" />
            </div>
            <h2 className="text-lg font-bold text-[#1A1A1A] mb-2">
              {filterOption === 'top' ? 'No top performers yet' : 'No videos synced yet'}
            </h2>
            <p className="text-[#555555] text-center max-w-md mb-6">
              {filterOption === 'top'
                ? 'Videos with engagement rate above 5% will appear here.'
                : 'Click "Sync Now" to fetch the latest videos from this competitor.'}
            </p>
            {filterOption === 'all' && (
              <button
                onClick={handleSync}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1A7F44] text-white font-semibold rounded-xl hover:bg-[#166639] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {syncing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {syncing ? 'Syncing...' : 'Sync Videos'}
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="text-sm text-[#999999] mb-4">
              Showing {videos.length} of {totalVideos} videos
            </p>
            <div className="masonry-grid">
              {videos.map((video) => (
                <a
                  key={video.id}
                  href={video.tiktok_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="masonry-item video-card bg-white rounded-2xl overflow-hidden border border-[#E5E4E0] cursor-pointer group block"
                >
                  <div className="relative">
                    {video.thumbnail_url ? (
                      <img
                        src={video.thumbnail_url}
                        alt=""
                        className="w-full object-cover"
                        style={{ minHeight: '200px' }}
                      />
                    ) : (
                      <div className="w-full h-48 bg-[#F3F2EE] flex items-center justify-center">
                        <Video className="w-8 h-8 text-[#999999]" />
                      </div>
                    )}

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                        <ExternalLink className="w-5 h-5 text-[#1A1A1A]" />
                      </div>
                    </div>

                    {/* Top performer badge */}
                    {video.is_top_performer && (
                      <div className="absolute top-3 left-3">
                        <span className="flex items-center gap-1 px-2 py-1 text-xs font-semibold bg-[#1A7F44] text-white rounded-lg">
                          <Star className="w-3 h-3" />
                          Top
                        </span>
                      </div>
                    )}

                    {/* Engagement rate badge */}
                    <div className="absolute top-3 right-3">
                      <span className={`flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg ${
                        video.engagement_rate > 5
                          ? 'bg-[#1A7F44] text-white'
                          : 'bg-white/90 text-[#1A1A1A]'
                      }`}>
                        <TrendingUp className="w-3 h-3" />
                        {video.engagement_rate.toFixed(1)}%
                      </span>
                    </div>

                    {/* Stats overlay */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-black/60 rounded-lg text-white">
                          <Eye className="w-3 h-3" />
                          {formatNumber(video.view_count)}
                        </span>
                        <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-black/60 rounded-lg text-white">
                          <Heart className="w-3 h-3" />
                          {formatNumber(video.like_count)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3">
                    {video.caption && (
                      <p className="text-sm text-[#1A1A1A] font-medium line-clamp-2 mb-2">
                        {video.caption}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-xs text-[#999999]">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(video.posted_at)}
                      </span>
                      {video.duration && (
                        <span>{video.duration}s</span>
                      )}
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { Video, TrendingUp, Users, Star, RefreshCw, Play, CheckCircle, XCircle, Clock, Loader2 } from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
  trending_videos: number;
  niche_content: number;
  competitors_tracked: number;
  top_performers: number;
}

interface SyncLog {
  id: string;
  sync_type: string;
  videos_synced: number;
  status: 'success' | 'failed';
  duration_ms: number;
  created_at: string;
  error_message?: string;
  niche?: string;
}

const colorMap: Record<string, { bg: string; text: string }> = {
  emerald: { bg: 'bg-[#E8F5ED]', text: 'text-[#1A7F44]' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-600' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-600' },
  purple: { bg: 'bg-purple-50', text: 'text-purple-600' },
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function getSyncTypeLabel(syncType: string, niche?: string): string {
  switch (syncType) {
    case 'trending':
      return 'Trending Videos';
    case 'niche':
      return niche ? `Niche: ${niche}` : 'Niche Content';
    case 'competitor':
      return 'Competitors';
    default:
      return syncType;
  }
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [syncingTrending, setSyncingTrending] = useState(false);
  const [syncingNiches, setSyncingNiches] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, logsRes] = await Promise.all([
        fetch('/api/dashboard-stats'),
        fetch('/api/sync-logs?limit=5')
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setSyncLogs(logsData.logs || []);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleSyncTrending = async () => {
    setSyncingTrending(true);
    try {
      const res = await fetch('/api/cron/sync-trending', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_CRON_SECRET || ''}`
        }
      });
      if (res.ok) {
        // Refresh data after sync
        await fetchDashboardData();
      }
    } catch (error) {
      console.error('Sync trending failed:', error);
    } finally {
      setSyncingTrending(false);
    }
  };

  const handleSyncNiches = async () => {
    setSyncingNiches(true);
    try {
      const res = await fetch('/api/cron/sync-niches', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_CRON_SECRET || ''}`
        }
      });
      if (res.ok) {
        // Refresh data after sync
        await fetchDashboardData();
      }
    } catch (error) {
      console.error('Sync niches failed:', error);
    } finally {
      setSyncingNiches(false);
    }
  };

  const statsConfig = [
    {
      label: 'Trending Videos',
      value: stats?.trending_videos ?? '-',
      change: 'From TikTok',
      icon: TrendingUp,
      color: 'emerald'
    },
    {
      label: 'Niche Content',
      value: stats?.niche_content ?? '-',
      change: '8 niches tracked',
      icon: Video,
      color: 'blue'
    },
    {
      label: 'Competitors Tracked',
      value: stats?.competitors_tracked ?? '-',
      change: 'Active accounts',
      icon: Users,
      color: 'amber'
    },
    {
      label: 'Top Performers',
      value: stats?.top_performers ?? '-',
      change: 'Engagement > 5%',
      icon: Star,
      color: 'purple'
    },
  ];

  return (
    <DashboardLayout title="Dashboard" subtitle="Overview of your content sync and performance">
      <div className="p-4 md:p-8 space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsConfig.map((stat) => {
            const Icon = stat.icon;
            const colors = colorMap[stat.color] || colorMap.emerald;
            return (
              <div
                key={stat.label}
                className="bg-white border border-[#E5E4E0] rounded-2xl p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[#555555] text-sm font-medium">{stat.label}</span>
                  <div className={`w-9 h-9 rounded-xl ${colors.bg} flex items-center justify-center`}>
                    <Icon className={`w-4 h-4 ${colors.text}`} />
                  </div>
                </div>
                <div className="text-2xl font-bold text-[#1A1A1A] mb-1">
                  {isLoading ? (
                    <span className="inline-block w-12 h-7 bg-gray-100 rounded animate-pulse" />
                  ) : (
                    stat.value
                  )}
                </div>
                <div className="text-xs text-[#999999]">{stat.change}</div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold text-[#1A1A1A] mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={handleSyncTrending}
              disabled={syncingTrending || syncingNiches}
              className="bg-white border border-[#E5E4E0] rounded-2xl p-5 hover:shadow-md transition-all text-left group disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  syncingTrending ? 'bg-[#E8F5ED]' : 'bg-[#F3F2EE] group-hover:bg-[#E8F5ED]'
                }`}>
                  {syncingTrending ? (
                    <Loader2 className="w-5 h-5 text-[#1A7F44] animate-spin" />
                  ) : (
                    <RefreshCw className="w-5 h-5 text-[#555555] group-hover:text-[#1A7F44] transition-colors" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-[#1A1A1A]">
                    {syncingTrending ? 'Syncing...' : 'Sync Trending Now'}
                  </h3>
                  <p className="text-sm text-[#999999]">Fetch latest trending videos</p>
                </div>
              </div>
            </button>

            <button
              onClick={handleSyncNiches}
              disabled={syncingTrending || syncingNiches}
              className="bg-white border border-[#E5E4E0] rounded-2xl p-5 hover:shadow-md transition-all text-left group disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  syncingNiches ? 'bg-blue-50' : 'bg-[#F3F2EE] group-hover:bg-blue-50'
                }`}>
                  {syncingNiches ? (
                    <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                  ) : (
                    <Video className="w-5 h-5 text-[#555555] group-hover:text-blue-600 transition-colors" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-[#1A1A1A]">
                    {syncingNiches ? 'Syncing...' : 'Sync All Niches'}
                  </h3>
                  <p className="text-sm text-[#999999]">Update content for all niches</p>
                </div>
              </div>
            </button>

            <Link
              href="/competitors"
              className="bg-white border border-[#E5E4E0] rounded-2xl p-5 hover:shadow-md transition-all text-left group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F3F2EE] group-hover:bg-amber-50 flex items-center justify-center transition-colors">
                  <Users className="w-5 h-5 text-[#555555] group-hover:text-amber-600 transition-colors" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#1A1A1A]">View Competitors</h3>
                  <p className="text-sm text-[#999999]">Manage tracked accounts</p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Syncs */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#1A1A1A]">Recent Syncs</h2>
            <button
              onClick={fetchDashboardData}
              className="text-sm text-[#1A7F44] font-medium hover:underline flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              Refresh
            </button>
          </div>
          <div className="bg-white border border-[#E5E4E0] rounded-2xl overflow-hidden">
            {isLoading ? (
              <div className="p-8 text-center text-[#999999]">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                Loading sync history...
              </div>
            ) : syncLogs.length === 0 ? (
              <div className="p-8 text-center text-[#999999]">
                <Clock className="w-8 h-8 mx-auto mb-2 text-[#CCCCCC]" />
                <p>No sync history yet</p>
                <p className="text-sm mt-1">Run a sync to see activity here</p>
              </div>
            ) : (
              syncLogs.map((log, idx) => (
                <div
                  key={log.id}
                  className={`flex items-center gap-4 p-4 ${idx !== syncLogs.length - 1 ? 'border-b border-[#E5E4E0]' : ''}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    log.status === 'success' ? 'bg-[#E8F5ED]' : 'bg-red-50'
                  }`}>
                    {log.status === 'success' ? (
                      <CheckCircle className="w-5 h-5 text-[#1A7F44]" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-[#1A1A1A]">
                      {getSyncTypeLabel(log.sync_type, log.niche)}
                    </h4>
                    <p className="text-sm text-[#999999]">
                      {log.videos_synced} videos synced in {formatDuration(log.duration_ms)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      log.status === 'success'
                        ? 'bg-[#E8F5ED] text-[#1A7F44]'
                        : 'bg-red-50 text-red-600'
                    }`}>
                      {log.status === 'success' ? 'Success' : 'Failed'}
                    </span>
                    <p className="text-xs text-[#999999] mt-1">{formatTimeAgo(log.created_at)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/explore"
            className="bg-white border border-[#E5E4E0] rounded-2xl p-6 hover:shadow-md transition-shadow group"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#1A1A1A] mb-1">Clone a Video</h3>
                <p className="text-sm text-[#555555]">Transform viral content into your own</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-[#E8F5ED] flex items-center justify-center group-hover:bg-[#1A7F44] transition-colors">
                <Play className="w-5 h-5 text-[#1A7F44] group-hover:text-white transition-colors" />
              </div>
            </div>
          </Link>

          <Link
            href="/history"
            className="bg-white border border-[#E5E4E0] rounded-2xl p-6 hover:shadow-md transition-shadow group"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#1A1A1A] mb-1">View History</h3>
                <p className="text-sm text-[#555555]">See all your created videos</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-[#F3F2EE] flex items-center justify-center group-hover:bg-[#1A1A1A] transition-colors">
                <Video className="w-5 h-5 text-[#555555] group-hover:text-white transition-colors" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}

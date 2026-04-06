'use client';

import DashboardLayout from '@/components/layout/dashboard-layout';
import { Video, TrendingUp, Clock, Zap, ArrowRight, Play } from 'lucide-react';
import Link from 'next/link';

// Mock data - will be replaced with real API calls
const stats = [
  { label: 'Videos Created', value: '12', change: '+3 this week', icon: Video, color: 'emerald' },
  { label: 'Total Views', value: '45.2K', change: '+12% vs last week', icon: TrendingUp, color: 'blue' },
  { label: 'Avg. Processing', value: '2.3m', change: 'Per video', icon: Clock, color: 'amber' },
  { label: 'Credits Used', value: '∞', change: 'Unlimited plan', icon: Zap, color: 'purple' },
];

const recentVideos = [
  { id: 1, thumbnail: '/placeholder.jpg', title: 'Product demo remix', status: 'completed', created: '2 hours ago' },
  { id: 2, thumbnail: '/placeholder.jpg', title: 'Trending dance clone', status: 'completed', created: '5 hours ago' },
  { id: 3, thumbnail: '/placeholder.jpg', title: 'Tutorial format', status: 'processing', created: '1 day ago' },
];

export default function DashboardPage() {
  return (
    <DashboardLayout title="Dashboard" subtitle="Welcome back! Here's what's happening with your content.">
      <div className="p-4 md:p-8 space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-zinc-500 text-sm">{stat.label}</span>
                  <div className={`w-8 h-8 rounded-lg bg-${stat.color}-500/10 flex items-center justify-center`}>
                    <Icon className={`w-4 h-4 text-${stat.color}-400`} />
                  </div>
                </div>
                <div className="text-2xl font-bold text-zinc-50 mb-1" style={{ fontFamily: 'var(--font-display)' }}>
                  {stat.value}
                </div>
                <div className="text-xs text-zinc-500">{stat.change}</div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/create"
            className="group gradient-border p-6 flex items-center justify-between hover:scale-[1.01] transition-transform"
          >
            <div>
              <h3 className="text-lg font-semibold text-zinc-50 mb-1" style={{ fontFamily: 'var(--font-display)' }}>
                Clone a Video
              </h3>
              <p className="text-zinc-400 text-sm">
                Paste a TikTok or Instagram URL and create your own version
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ArrowRight className="w-5 h-5 text-white" />
            </div>
          </Link>

          <Link
            href="/library"
            className="group bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 flex items-center justify-between hover:border-zinc-700 transition-colors"
          >
            <div>
              <h3 className="text-lg font-semibold text-zinc-50 mb-1" style={{ fontFamily: 'var(--font-display)' }}>
                Browse Inspiration
              </h3>
              <p className="text-zinc-400 text-sm">
                Discover trending formats curated by our AI
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
              <Play className="w-5 h-5 text-zinc-400" />
            </div>
          </Link>
        </div>

        {/* Recent Videos */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-zinc-50" style={{ fontFamily: 'var(--font-display)' }}>
              Recent Creations
            </h2>
            <Link href="/history" className="text-sm text-emerald-400 hover:underline">
              View all
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentVideos.map((video) => (
              <div
                key={video.id}
                className="video-card bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden cursor-pointer"
              >
                <div className="aspect-[9/16] bg-zinc-800 relative">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-black/50 flex items-center justify-center backdrop-blur-sm">
                      <Play className="w-5 h-5 text-white ml-0.5" />
                    </div>
                  </div>
                  {video.status === 'processing' && (
                    <div className="absolute top-2 right-2 bg-amber-500/20 text-amber-400 text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Processing
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-medium text-zinc-50 truncate">{video.title}</h3>
                  <p className="text-xs text-zinc-500 mt-1">{video.created}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

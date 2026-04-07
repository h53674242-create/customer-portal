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
  { id: 1, title: 'Product demo remix', status: 'completed', created: '2 hours ago' },
  { id: 2, title: 'Trending dance clone', status: 'completed', created: '5 hours ago' },
  { id: 3, title: 'Tutorial format', status: 'processing', created: '1 day ago' },
];

const colorMap: Record<string, { bg: string; text: string }> = {
  emerald: { bg: 'bg-[#E8F5ED]', text: 'text-[#1A7F44]' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-600' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-600' },
  purple: { bg: 'bg-purple-50', text: 'text-purple-600' },
};

export default function DashboardPage() {
  return (
    <DashboardLayout title="Dashboard" subtitle="Overview of your content performance">
      <div className="p-4 md:p-8 space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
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
                  {stat.value}
                </div>
                <div className="text-xs text-[#999999]">{stat.change}</div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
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
                <ArrowRight className="w-5 h-5 text-[#1A7F44] group-hover:text-white transition-colors" />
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

        {/* Recent Videos */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#1A1A1A]">Recent Videos</h2>
            <Link href="/history" className="text-sm text-[#1A7F44] font-medium hover:underline">
              View all
            </Link>
          </div>
          <div className="bg-white border border-[#E5E4E0] rounded-2xl overflow-hidden">
            {recentVideos.map((video, idx) => (
              <div
                key={video.id}
                className={`flex items-center gap-4 p-4 ${idx !== recentVideos.length - 1 ? 'border-b border-[#E5E4E0]' : ''}`}
              >
                <div className="w-16 h-16 bg-[#F3F2EE] rounded-xl flex items-center justify-center">
                  <Play className="w-6 h-6 text-[#999999]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-[#1A1A1A] truncate">{video.title}</h4>
                  <p className="text-sm text-[#999999]">{video.created}</p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  video.status === 'completed'
                    ? 'bg-[#E8F5ED] text-[#1A7F44]'
                    : 'bg-amber-50 text-amber-600'
                }`}>
                  {video.status === 'completed' ? 'Completed' : 'Processing'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

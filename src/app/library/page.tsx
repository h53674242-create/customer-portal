'use client';

import { useState } from 'react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import {
  Play,
  TrendingUp,
  Eye,
  Heart,
  MessageCircle,
  ExternalLink,
  Wand2,
  Search,
  Sparkles,
  Filter
} from 'lucide-react';
import Link from 'next/link';

interface TrendingVideo {
  id: string;
  platform: 'tiktok' | 'instagram';
  url: string;
  thumbnailUrl: string;
  title: string;
  creator: string;
  views: number;
  likes: number;
  comments: number;
  duration: string;
  category: string;
  trendScore: number;
}

// Mock data - will be replaced with trendfinder API
const mockTrendingVideos: TrendingVideo[] = [
  {
    id: '1',
    platform: 'tiktok',
    url: 'https://www.tiktok.com/@creator/video/123',
    thumbnailUrl: '/thumb1.jpg',
    title: 'POV: You just discovered this app',
    creator: '@techcreator',
    views: 2500000,
    likes: 450000,
    comments: 12000,
    duration: '0:15',
    category: 'Product Demo',
    trendScore: 98,
  },
  {
    id: '2',
    platform: 'tiktok',
    url: 'https://www.tiktok.com/@viral/video/456',
    thumbnailUrl: '/thumb2.jpg',
    title: 'This hack changed everything',
    creator: '@lifehacker',
    views: 1800000,
    likes: 320000,
    comments: 8500,
    duration: '0:22',
    category: 'Tutorial',
    trendScore: 95,
  },
  {
    id: '3',
    platform: 'instagram',
    url: 'https://www.instagram.com/reel/abc123',
    thumbnailUrl: '/thumb3.jpg',
    title: 'Before vs After using our tool',
    creator: '@productdemo',
    views: 950000,
    likes: 180000,
    comments: 4200,
    duration: '0:18',
    category: 'Transformation',
    trendScore: 92,
  },
  {
    id: '4',
    platform: 'tiktok',
    url: 'https://www.tiktok.com/@founder/video/789',
    thumbnailUrl: '/thumb4.jpg',
    title: 'How I built this in 24 hours',
    creator: '@indiehacker',
    views: 1200000,
    likes: 280000,
    comments: 6800,
    duration: '0:30',
    category: 'Behind the Scenes',
    trendScore: 90,
  },
  {
    id: '5',
    platform: 'tiktok',
    url: 'https://www.tiktok.com/@growth/video/101',
    thumbnailUrl: '/thumb5.jpg',
    title: 'The feature nobody talks about',
    creator: '@growthguru',
    views: 780000,
    likes: 150000,
    comments: 3500,
    duration: '0:12',
    category: 'Feature Highlight',
    trendScore: 88,
  },
  {
    id: '6',
    platform: 'instagram',
    url: 'https://www.instagram.com/reel/xyz789',
    thumbnailUrl: '/thumb6.jpg',
    title: 'Day in my life using AI tools',
    creator: '@aiexplorer',
    views: 620000,
    likes: 98000,
    comments: 2100,
    duration: '0:45',
    category: 'Day in Life',
    trendScore: 85,
  },
];

const categories = ['All', 'Product Demo', 'Tutorial', 'Transformation', 'Behind the Scenes', 'Feature Highlight', 'Day in Life'];

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

export default function LibraryPage() {
  const [videos] = useState<TrendingVideo[]>(mockTrendingVideos);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredVideos = videos.filter((video) => {
    if (selectedCategory !== 'All' && video.category !== selectedCategory) return false;
    if (search && !video.title.toLowerCase().includes(search.toLowerCase()) &&
        !video.creator.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <DashboardLayout title="Inspiration" subtitle="Trending formats curated by our AI trendfinder">
      <div className="p-4 md:p-8">
        {/* Header Stats */}
        <div className="bg-gradient-to-r from-emerald-500/10 to-blue-500/10 border border-emerald-500/20 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-zinc-50">AI-Curated Trends</h3>
              <p className="text-xs text-zinc-400">Updated hourly based on viral performance signals</p>
            </div>
            <div className="ml-auto text-right">
              <div className="text-lg font-bold text-emerald-400">{videos.length}</div>
              <div className="text-xs text-zinc-500">trending formats</div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trends..."
              className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-zinc-500" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-zinc-900/50 border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Video Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVideos.map((video) => (
            <div
              key={video.id}
              className="video-card bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden group"
            >
              {/* Thumbnail */}
              <div className="aspect-[9/16] bg-zinc-800 relative">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-black/50 flex items-center justify-center backdrop-blur-sm">
                    <Play className="w-6 h-6 text-white ml-0.5" />
                  </div>
                </div>

                {/* Trend Score */}
                <div className="absolute top-3 left-3 bg-gradient-to-r from-emerald-500 to-blue-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  {video.trendScore}
                </div>

                {/* Platform Badge */}
                <div className="absolute top-3 right-3 bg-black/50 text-white text-xs font-medium px-2 py-1 rounded-full backdrop-blur-sm capitalize">
                  {video.platform}
                </div>

                {/* Duration */}
                <div className="absolute bottom-3 right-3 bg-black/50 text-white text-xs font-mono px-2 py-1 rounded backdrop-blur-sm">
                  {video.duration}
                </div>

                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center hover:bg-zinc-700 transition-colors cursor-pointer"
                    title="View original"
                  >
                    <ExternalLink className="w-4 h-4 text-white" />
                  </a>
                  <Link
                    href={`/create?url=${encodeURIComponent(video.url)}`}
                    className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center hover:bg-emerald-600 transition-colors cursor-pointer"
                    title="Clone this video"
                  >
                    <Wand2 className="w-4 h-4 text-white" />
                  </Link>
                </div>
              </div>

              {/* Info */}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-medium text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded">
                    {video.category}
                  </span>
                </div>
                <h3 className="text-sm font-medium text-zinc-50 mb-1 line-clamp-2">
                  {video.title}
                </h3>
                <p className="text-xs text-zinc-500 mb-3">{video.creator}</p>

                {/* Stats */}
                <div className="flex items-center gap-4 text-xs text-zinc-400">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    {formatNumber(video.views)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5" />
                    {formatNumber(video.likes)}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5" />
                    {formatNumber(video.comments)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredVideos.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-zinc-600" />
            </div>
            <h3 className="text-lg font-medium text-zinc-400 mb-2">No trends found</h3>
            <p className="text-zinc-500 text-sm">Try adjusting your search or filter</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

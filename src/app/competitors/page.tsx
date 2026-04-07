'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/dashboard-layout';
import {
  Users,
  Plus,
  Trash2,
  Loader2,
  Search,
  RefreshCw,
  Video,
  UserCircle,
  Clock,
  ChevronDown,
} from 'lucide-react';

interface CompetitorAccount {
  id: string;
  tiktok_handle: string;
  display_name: string;
  avatar_url?: string;
  follower_count: number;
  video_count: number;
  niche: string;
  notes?: string;
  last_synced_at: string;
  created_at: string;
}

const NICHE_OPTIONS = [
  'fitness',
  'food',
  'comedy',
  'beauty',
  'tech',
  'dance',
  'pets',
  'lifestyle',
];

const NICHE_COLORS: Record<string, { bg: string; text: string }> = {
  fitness: { bg: 'bg-orange-50', text: 'text-orange-600' },
  food: { bg: 'bg-amber-50', text: 'text-amber-600' },
  comedy: { bg: 'bg-purple-50', text: 'text-purple-600' },
  beauty: { bg: 'bg-pink-50', text: 'text-pink-600' },
  tech: { bg: 'bg-blue-50', text: 'text-blue-600' },
  dance: { bg: 'bg-red-50', text: 'text-red-600' },
  pets: { bg: 'bg-green-50', text: 'text-green-600' },
  lifestyle: { bg: 'bg-teal-50', text: 'text-teal-600' },
};

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function NicheBadge({ niche }: { niche: string }) {
  const colors = NICHE_COLORS[niche] || { bg: 'bg-gray-50', text: 'text-gray-600' };
  return (
    <span className={`text-xs font-semibold ${colors.bg} ${colors.text} px-2.5 py-1 rounded-full capitalize`}>
      {niche}
    </span>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="bg-white border border-[#E5E4E0] rounded-2xl p-5 animate-pulse"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-[#F3F2EE]" />
            <div className="flex-1">
              <div className="h-4 w-24 bg-[#F3F2EE] rounded mb-2" />
              <div className="h-3 w-16 bg-[#F3F2EE] rounded" />
            </div>
          </div>
          <div className="flex gap-4 mb-3">
            <div className="h-3 w-16 bg-[#F3F2EE] rounded" />
            <div className="h-3 w-16 bg-[#F3F2EE] rounded" />
          </div>
          <div className="h-6 w-16 bg-[#F3F2EE] rounded-full" />
        </div>
      ))}
    </div>
  );
}

export default function CompetitorsPage() {
  const router = useRouter();
  const [competitors, setCompetitors] = useState<CompetitorAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [nicheFilter, setNicheFilter] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form state
  const [handle, setHandle] = useState('');
  const [niche, setNiche] = useState(NICHE_OPTIONS[0]);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Fetch competitors
  useEffect(() => {
    async function fetchCompetitors() {
      try {
        const res = await fetch('/api/competitors');
        const data = await res.json();
        setCompetitors(data.competitors || []);
      } catch (err) {
        console.error('Failed to fetch competitors:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchCompetitors();
  }, []);

  // Filter competitors
  const filteredCompetitors = competitors.filter((c) => {
    if (nicheFilter !== 'all' && c.niche !== nicheFilter) return false;
    if (search) {
      const searchLower = search.toLowerCase();
      return (
        c.tiktok_handle.toLowerCase().includes(searchLower) ||
        c.display_name.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  // Add competitor
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!handle.trim()) {
      setFormError('Please enter a TikTok handle');
      return;
    }

    // Clean up handle (remove @ if present)
    const cleanHandle = handle.trim().replace(/^@/, '');

    setSubmitting(true);
    try {
      const res = await fetch('/api/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tiktok_handle: cleanHandle,
          niche,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to add competitor');
      }

      setCompetitors((prev) => [data.competitor, ...prev]);
      setHandle('');
      setNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add competitor');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete competitor
  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(id);

    try {
      const res = await fetch(`/api/competitors/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        throw new Error('Failed to delete competitor');
      }

      setCompetitors((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      console.error('Failed to delete competitor:', err);
    } finally {
      setDeletingId(null);
    }
  };

  // Navigate to competitor detail
  const handleCardClick = (id: string) => {
    router.push(`/competitors/${id}`);
  };

  return (
    <DashboardLayout title="Competitors" subtitle="Track and analyze TikTok competitor accounts">
      <div className="p-4 md:p-8">
        {/* Add Competitor Form */}
        <div className="bg-white border border-[#E5E4E0] rounded-2xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-[#E8F5ED] flex items-center justify-center">
              <Plus className="w-4 h-4 text-[#1A7F44]" />
            </div>
            <h2 className="text-base font-semibold text-[#1A1A1A]">Add Competitor</h2>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-1">
                <label className="block text-xs font-medium text-[#555555] mb-1.5">
                  TikTok Handle
                </label>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@username"
                  className="w-full bg-[#FAFAF8] border border-[#E5E4E0] rounded-xl px-3 py-2.5 text-[#1A1A1A] placeholder-[#999999] focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 focus:border-[#1A7F44] transition-all text-sm"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-xs font-medium text-[#555555] mb-1.5">
                  Niche
                </label>
                <div className="relative">
                  <select
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full bg-[#FAFAF8] border border-[#E5E4E0] rounded-xl px-3 py-2.5 text-[#1A1A1A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 focus:border-[#1A7F44] cursor-pointer appearance-none capitalize"
                  >
                    {NICHE_OPTIONS.map((n) => (
                      <option key={n} value={n} className="capitalize">
                        {n}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999] pointer-events-none" />
                </div>
              </div>

              <div className="md:col-span-1">
                <label className="block text-xs font-medium text-[#555555] mb-1.5">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes..."
                  className="w-full bg-[#FAFAF8] border border-[#E5E4E0] rounded-xl px-3 py-2.5 text-[#1A1A1A] placeholder-[#999999] focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 focus:border-[#1A7F44] transition-all text-sm"
                />
              </div>

              <div className="md:col-span-1 flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full px-4 py-2.5 bg-[#1A7F44] text-white font-semibold rounded-xl hover:bg-[#166639] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Add
                    </>
                  )}
                </button>
              </div>
            </div>

            {formError && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg mt-3">
                {formError}
              </p>
            )}
          </form>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search competitors..."
              className="w-full bg-white border border-[#E5E4E0] rounded-xl pl-10 pr-4 py-2.5 text-[#1A1A1A] placeholder-[#999999] focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 focus:border-[#1A7F44] transition-all text-sm"
            />
          </div>
          <div className="relative">
            <select
              value={nicheFilter}
              onChange={(e) => setNicheFilter(e.target.value)}
              className="bg-white border border-[#E5E4E0] rounded-xl px-4 py-2.5 text-[#1A1A1A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 focus:border-[#1A7F44] cursor-pointer appearance-none pr-10 capitalize"
            >
              <option value="all">All Niches</option>
              {NICHE_OPTIONS.map((n) => (
                <option key={n} value={n} className="capitalize">
                  {n}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999] pointer-events-none" />
          </div>
        </div>

        {/* Competitors Grid */}
        {loading ? (
          <LoadingSkeleton />
        ) : filteredCompetitors.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-[#F3F2EE] flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-[#999999]" />
            </div>
            <h3 className="text-lg font-semibold text-[#1A1A1A] mb-2">
              {search || nicheFilter !== 'all' ? 'No competitors found' : 'No competitors tracked yet'}
            </h3>
            <p className="text-[#555555] text-sm max-w-sm mx-auto">
              {search || nicheFilter !== 'all'
                ? 'Try adjusting your search or filter'
                : 'Add your first competitor above to start tracking their TikTok content'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredCompetitors.map((competitor) => (
              <div
                key={competitor.id}
                onClick={() => handleCardClick(competitor.id)}
                className="bg-white border border-[#E5E4E0] rounded-2xl p-5 hover:shadow-md hover:border-[#1A7F44]/30 transition-all cursor-pointer group"
              >
                {/* Avatar and Handle */}
                <div className="flex items-center gap-3 mb-4">
                  {competitor.avatar_url ? (
                    <img
                      src={competitor.avatar_url}
                      alt={competitor.display_name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-[#E5E4E0] group-hover:border-[#1A7F44]/30 transition-colors"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#F3F2EE] flex items-center justify-center border-2 border-[#E5E4E0] group-hover:border-[#1A7F44]/30 transition-colors">
                      <UserCircle className="w-6 h-6 text-[#999999]" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#1A1A1A] truncate">
                      {competitor.display_name}
                    </p>
                    <p className="text-xs text-[#1A7F44] font-medium truncate">
                      @{competitor.tiktok_handle}
                    </p>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 mb-3 text-xs text-[#555555]">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {formatNumber(competitor.follower_count)} followers
                  </span>
                  <span className="flex items-center gap-1">
                    <Video className="w-3.5 h-3.5" />
                    {formatNumber(competitor.video_count)} videos
                  </span>
                </div>

                {/* Niche and Actions */}
                <div className="flex items-center justify-between">
                  <NicheBadge niche={competitor.niche} />
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#999999] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(competitor.last_synced_at)}
                    </span>
                    <button
                      onClick={(e) => handleDelete(competitor.id, e)}
                      disabled={deletingId === competitor.id}
                      className="p-1.5 text-[#999999] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {deletingId === competitor.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Notes (if present) */}
                {competitor.notes && (
                  <p className="text-[10px] text-[#999999] mt-3 pt-3 border-t border-[#E5E4E0] truncate">
                    {competitor.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

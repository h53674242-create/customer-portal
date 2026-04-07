'use client';

import { useState } from 'react';
import { X, ExternalLink, Sparkles, Heart, Play, AlertCircle } from 'lucide-react';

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
  duration: number;
  caption: string;
  created_at: string;
}

interface VideoModalProps {
  video: TrendingVideo;
  onClose: () => void;
  onClone: (url: string) => void;
}

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
  return num.toString();
}

export default function VideoModal({ video, onClose, onClone }: VideoModalProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [liked, setLiked] = useState(false);

  const handleClone = () => {
    onClone(video.tiktok_url);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-[#1A1A1A] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-white font-semibold text-lg">
                {video.creator.display_name}
              </h3>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                {video.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 text-xs font-medium bg-white/10 text-white/80 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
                {video.gender && (
                  <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                    video.gender === 'female'
                      ? 'bg-[#1A7F44] text-white'
                      : 'bg-blue-500 text-white'
                  }`}>
                    {video.gender === 'female' ? '♀ Female' : '♂ Male'}
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs text-white/60">
                  <Heart className="w-3 h-3" />
                  {formatNumber(video.stats.likes)} likes
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Video Player */}
        <div className="relative bg-black w-full" style={{ maxHeight: '50vh' }}>
          {video.video_url ? (
            <video
              src={video.video_url}
              poster={video.thumbnail_url}
              controls
              autoPlay
              muted
              playsInline
              loop
              className="w-full max-h-[50vh] object-cover"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />
          ) : (
            <div className="relative w-full">
              <img
                src={video.thumbnail_url}
                alt=""
                className="w-full max-h-[50vh] object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <a
                  href={video.tiktok_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-full hover:bg-white/30 transition-colors"
                >
                  <Play className="w-5 h-5" />
                  Watch on TikTok
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Caption */}
        {video.caption && (
          <div className="px-4 py-3 border-t border-white/10">
            <p className="text-white/80 text-sm line-clamp-2">{video.caption}</p>
          </div>
        )}

        {/* Tips */}
        <div className="mx-4 mb-4 p-3 bg-white/5 rounded-xl border border-white/10">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-white/60 mt-0.5 shrink-0" />
            <div>
              <p className="text-white/80 text-sm font-medium">Before you clone</p>
              <ul className="text-white/60 text-xs mt-1 space-y-1">
                <li>• Use 3s+ clips with the face and shoulders visible.</li>
                <li>• One-to-one cloning is not guaranteed. Rejected or no-output runs are refunded.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-white/10 flex items-center gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-white/80 hover:text-white font-medium rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            Close
          </button>
          <a
            href={video.tiktok_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 text-white/80 hover:text-white font-medium rounded-xl border border-white/20 hover:bg-white/10 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Open TikTok
          </a>
          <button
            onClick={handleClone}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-[#1A1A1A] font-semibold rounded-xl hover:bg-white/90 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Clone
          </button>
        </div>
      </div>
    </div>
  );
}

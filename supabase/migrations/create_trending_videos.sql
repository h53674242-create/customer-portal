-- Create trending_videos table
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS trending_videos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tiktok_url TEXT NOT NULL,
  video_url TEXT, -- Direct video file URL (hosted)
  thumbnail_url TEXT NOT NULL,
  creator_username TEXT NOT NULL,
  creator_display_name TEXT NOT NULL,
  creator_avatar_url TEXT,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  views INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  gender TEXT CHECK (gender IN ('male', 'female')),
  duration INTEGER DEFAULT 0,
  caption TEXT,
  platform TEXT DEFAULT 'tiktok',
  engagement_rate FLOAT DEFAULT 0,
  posted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast queries
CREATE INDEX IF NOT EXISTS idx_trending_videos_platform ON trending_videos(platform);
CREATE INDEX IF NOT EXISTS idx_trending_videos_engagement ON trending_videos(engagement_rate DESC);
CREATE INDEX IF NOT EXISTS idx_trending_videos_views ON trending_videos(views DESC);

-- Enable Row Level Security
ALTER TABLE trending_videos ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read
CREATE POLICY "Allow authenticated read" ON trending_videos
  FOR SELECT TO authenticated USING (true);

-- Allow service role to manage
CREATE POLICY "Allow service role all" ON trending_videos
  FOR ALL TO service_role USING (true);

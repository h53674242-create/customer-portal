-- GrowthMaxxing Customer Portal Schema

-- Clone Jobs Table
-- Stores all video clone requests and their results
CREATE TABLE IF NOT EXISTS clone_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_url TEXT NOT NULL,
  source_platform TEXT GENERATED ALWAYS AS (
    CASE
      WHEN source_url LIKE '%tiktok%' THEN 'tiktok'
      WHEN source_url LIKE '%instagram%' THEN 'instagram'
      ELSE 'unknown'
    END
  ) STORED,
  prompt TEXT,
  style TEXT DEFAULT 'realistic',
  gender TEXT DEFAULT 'female',
  reference_image_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  video_url TEXT,
  thumbnail_url TEXT,
  duration TEXT,
  error_message TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Index for fast user queries
CREATE INDEX IF NOT EXISTS idx_clone_jobs_user_id ON clone_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_clone_jobs_status ON clone_jobs(status);
CREATE INDEX IF NOT EXISTS idx_clone_jobs_created_at ON clone_jobs(created_at DESC);

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_clone_jobs_updated_at
  BEFORE UPDATE ON clone_jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security
ALTER TABLE clone_jobs ENABLE ROW LEVEL SECURITY;

-- Users can only see their own jobs
CREATE POLICY "Users can view own clone jobs"
  ON clone_jobs FOR SELECT
  USING (auth.uid() = user_id);

-- Users can create their own jobs
CREATE POLICY "Users can create own clone jobs"
  ON clone_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own jobs
CREATE POLICY "Users can update own clone jobs"
  ON clone_jobs FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own jobs
CREATE POLICY "Users can delete own clone jobs"
  ON clone_jobs FOR DELETE
  USING (auth.uid() = user_id);


-- User Profiles Table (optional - for plan/subscription info)
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  company_name TEXT,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  credits_remaining INTEGER DEFAULT 10,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for user profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- Trending Videos Table (for the inspiration library)
CREATE TABLE IF NOT EXISTS trending_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL CHECK (platform IN ('tiktok', 'instagram', 'youtube')),
  url TEXT NOT NULL UNIQUE,
  thumbnail_url TEXT,
  title TEXT,
  creator TEXT,
  views BIGINT DEFAULT 0,
  likes BIGINT DEFAULT 0,
  comments BIGINT DEFAULT 0,
  shares BIGINT DEFAULT 0,
  duration TEXT,
  category TEXT,
  trend_score INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  discovered_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true
);

-- Index for trending queries
CREATE INDEX IF NOT EXISTS idx_trending_videos_score ON trending_videos(trend_score DESC);
CREATE INDEX IF NOT EXISTS idx_trending_videos_category ON trending_videos(category);
CREATE INDEX IF NOT EXISTS idx_trending_videos_platform ON trending_videos(platform);

-- RLS for trending videos (public read)
ALTER TABLE trending_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trending videos are publicly readable"
  ON trending_videos FOR SELECT
  USING (is_active = true);

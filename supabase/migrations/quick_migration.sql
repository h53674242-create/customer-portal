-- Quick Migration for ScrapeCreators Integration
-- Run this in Supabase Dashboard SQL Editor

-- 1. Create competitor_accounts table
CREATE TABLE IF NOT EXISTS competitor_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tiktok_handle TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  follower_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  video_count INTEGER DEFAULT 0,
  niche TEXT,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, tiktok_handle)
);

-- 2. Create competitor_videos table
CREATE TABLE IF NOT EXISTS competitor_videos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  competitor_id UUID NOT NULL REFERENCES competitor_accounts(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL UNIQUE,
  tiktok_url TEXT NOT NULL,
  thumbnail_url TEXT,
  caption TEXT,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  views INTEGER DEFAULT 0,
  duration INTEGER,
  engagement_rate FLOAT,
  hashtags TEXT[] DEFAULT '{}',
  posted_at TIMESTAMPTZ,
  discovered_at TIMESTAMPTZ DEFAULT NOW(),
  is_top_performer BOOLEAN DEFAULT false
);

-- 3. Create niche_content table
CREATE TABLE IF NOT EXISTS niche_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  niche TEXT NOT NULL,
  external_id TEXT NOT NULL,
  tiktok_url TEXT NOT NULL,
  thumbnail_url TEXT,
  creator_username TEXT,
  creator_display_name TEXT,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  views INTEGER DEFAULT 0,
  engagement_rate FLOAT,
  caption TEXT,
  hashtags TEXT[] DEFAULT '{}',
  posted_at TIMESTAMPTZ,
  synced_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(niche, external_id)
);

-- 4. Create sync_logs table
CREATE TABLE IF NOT EXISTS sync_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sync_type TEXT NOT NULL,
  niche TEXT,
  competitor_id UUID,
  videos_synced INTEGER DEFAULT 0,
  api_credits_used INTEGER DEFAULT 1,
  status TEXT NOT NULL,
  error_message TEXT,
  duration_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Add columns to trending_videos (run each separately if one fails)
ALTER TABLE trending_videos ADD COLUMN IF NOT EXISTS niche TEXT;
ALTER TABLE trending_videos ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'scrapecreators';
ALTER TABLE trending_videos ADD COLUMN IF NOT EXISTS external_id TEXT;
ALTER TABLE trending_videos ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMPTZ;
ALTER TABLE trending_videos ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- 6. Create indexes
CREATE INDEX IF NOT EXISTS idx_competitor_accounts_user_id ON competitor_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_competitor_videos_competitor_id ON competitor_videos(competitor_id);
CREATE INDEX IF NOT EXISTS idx_niche_content_niche ON niche_content(niche);
CREATE INDEX IF NOT EXISTS idx_sync_logs_created_at ON sync_logs(created_at DESC);

-- 7. Enable RLS
ALTER TABLE competitor_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitor_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE niche_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_logs ENABLE ROW LEVEL SECURITY;

-- 8. RLS Policies for competitor_accounts
CREATE POLICY "Users manage own competitors" ON competitor_accounts FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role full access competitors" ON competitor_accounts FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- 9. RLS Policies for competitor_videos
CREATE POLICY "Users view own competitor videos" ON competitor_videos FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM competitor_accounts WHERE competitor_accounts.id = competitor_videos.competitor_id AND competitor_accounts.user_id = auth.uid()));

CREATE POLICY "Service role full access competitor_videos" ON competitor_videos FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- 10. RLS Policies for niche_content
CREATE POLICY "Authenticated read niche_content" ON niche_content FOR SELECT TO authenticated USING (true);
CREATE POLICY "Service role full access niche_content" ON niche_content FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 11. RLS Policies for sync_logs
CREATE POLICY "Service role only sync_logs" ON sync_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

SELECT 'Migration complete!' as status;

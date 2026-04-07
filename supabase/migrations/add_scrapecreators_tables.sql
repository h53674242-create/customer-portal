-- =============================================================================
-- ScrapeCreators Integration Migration
-- =============================================================================
-- This migration adds support for the ScrapeCreators API integration including:
--   - Updates to trending_videos table
--   - Competitor tracking (accounts and videos)
--   - Niche-based content discovery
--   - Sync logging and monitoring
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Define valid niches as a reusable check
-- -----------------------------------------------------------------------------
-- Valid niches: fitness, food, comedy, beauty, tech, dance, pets, lifestyle

-- -----------------------------------------------------------------------------
-- 1. UPDATE trending_videos TABLE
-- -----------------------------------------------------------------------------
-- Add new columns for ScrapeCreators integration

-- Add niche column with constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trending_videos' AND column_name = 'niche'
  ) THEN
    ALTER TABLE trending_videos
    ADD COLUMN niche TEXT CHECK (niche IN ('fitness', 'food', 'comedy', 'beauty', 'tech', 'dance', 'pets', 'lifestyle'));
  END IF;
END $$;

-- Add source column (default to scrapecreators for new entries)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trending_videos' AND column_name = 'source'
  ) THEN
    ALTER TABLE trending_videos
    ADD COLUMN source TEXT DEFAULT 'scrapecreators';
  END IF;
END $$;

-- Add external_id column for TikTok video ID
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trending_videos' AND column_name = 'external_id'
  ) THEN
    ALTER TABLE trending_videos
    ADD COLUMN external_id TEXT;
  END IF;
END $$;

-- Add last_synced_at timestamp
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trending_videos' AND column_name = 'last_synced_at'
  ) THEN
    ALTER TABLE trending_videos
    ADD COLUMN last_synced_at TIMESTAMPTZ;
  END IF;
END $$;

-- Add is_active flag for soft deletes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trending_videos' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE trending_videos
    ADD COLUMN is_active BOOLEAN DEFAULT true;
  END IF;
END $$;

-- Add unique constraint on external_id (only if not null)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'trending_videos_external_id_unique'
  ) THEN
    CREATE UNIQUE INDEX trending_videos_external_id_unique
    ON trending_videos(external_id)
    WHERE external_id IS NOT NULL;
  END IF;
END $$;

-- Add index on niche for filtering
CREATE INDEX IF NOT EXISTS idx_trending_videos_niche ON trending_videos(niche);

-- Add index on source
CREATE INDEX IF NOT EXISTS idx_trending_videos_source ON trending_videos(source);

-- Add index on is_active for filtering active content
CREATE INDEX IF NOT EXISTS idx_trending_videos_is_active ON trending_videos(is_active) WHERE is_active = true;


-- -----------------------------------------------------------------------------
-- 2. CREATE competitor_accounts TABLE
-- -----------------------------------------------------------------------------
-- Tracks TikTok accounts that users want to monitor

CREATE TABLE IF NOT EXISTS competitor_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tiktok_handle TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  follower_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  video_count INTEGER DEFAULT 0,
  niche TEXT CHECK (niche IN ('fitness', 'food', 'comedy', 'beauty', 'tech', 'dance', 'pets', 'lifestyle')),
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Each user can only track a handle once
  CONSTRAINT competitor_accounts_user_handle_unique UNIQUE(user_id, tiktok_handle)
);

-- Indexes for competitor_accounts
CREATE INDEX IF NOT EXISTS idx_competitor_accounts_user_id ON competitor_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_competitor_accounts_niche ON competitor_accounts(niche);
CREATE INDEX IF NOT EXISTS idx_competitor_accounts_is_active ON competitor_accounts(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_competitor_accounts_handle ON competitor_accounts(tiktok_handle);

COMMENT ON TABLE competitor_accounts IS 'TikTok accounts tracked by users for competitive analysis';
COMMENT ON COLUMN competitor_accounts.tiktok_handle IS 'TikTok username without @ symbol';
COMMENT ON COLUMN competitor_accounts.notes IS 'User notes about why they are tracking this account';


-- -----------------------------------------------------------------------------
-- 3. CREATE competitor_videos TABLE
-- -----------------------------------------------------------------------------
-- Videos from tracked competitor accounts

CREATE TABLE IF NOT EXISTS competitor_videos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  competitor_id UUID NOT NULL REFERENCES competitor_accounts(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL,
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
  is_top_performer BOOLEAN DEFAULT false,

  -- Each TikTok video should only exist once
  CONSTRAINT competitor_videos_external_id_unique UNIQUE(external_id)
);

-- Indexes for competitor_videos
CREATE INDEX IF NOT EXISTS idx_competitor_videos_competitor_id ON competitor_videos(competitor_id);
CREATE INDEX IF NOT EXISTS idx_competitor_videos_external_id ON competitor_videos(external_id);
CREATE INDEX IF NOT EXISTS idx_competitor_videos_engagement_rate ON competitor_videos(engagement_rate DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_competitor_videos_views ON competitor_videos(views DESC);
CREATE INDEX IF NOT EXISTS idx_competitor_videos_posted_at ON competitor_videos(posted_at DESC);
CREATE INDEX IF NOT EXISTS idx_competitor_videos_is_top_performer ON competitor_videos(is_top_performer) WHERE is_top_performer = true;
CREATE INDEX IF NOT EXISTS idx_competitor_videos_hashtags ON competitor_videos USING GIN(hashtags);

COMMENT ON TABLE competitor_videos IS 'Videos from competitor TikTok accounts';
COMMENT ON COLUMN competitor_videos.external_id IS 'TikTok video ID';
COMMENT ON COLUMN competitor_videos.engagement_rate IS 'Calculated as (likes + comments + shares) / views';
COMMENT ON COLUMN competitor_videos.is_top_performer IS 'Flag for videos with exceptional engagement';


-- -----------------------------------------------------------------------------
-- 4. CREATE niche_content TABLE
-- -----------------------------------------------------------------------------
-- Trending content organized by niche from ScrapeCreators

CREATE TABLE IF NOT EXISTS niche_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  niche TEXT NOT NULL CHECK (niche IN ('fitness', 'food', 'comedy', 'beauty', 'tech', 'dance', 'pets', 'lifestyle')),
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

  -- Each video should only appear once per niche
  CONSTRAINT niche_content_niche_external_id_unique UNIQUE(niche, external_id)
);

-- Indexes for niche_content
CREATE INDEX IF NOT EXISTS idx_niche_content_niche ON niche_content(niche);
CREATE INDEX IF NOT EXISTS idx_niche_content_external_id ON niche_content(external_id);
CREATE INDEX IF NOT EXISTS idx_niche_content_engagement_rate ON niche_content(engagement_rate DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_niche_content_views ON niche_content(views DESC);
CREATE INDEX IF NOT EXISTS idx_niche_content_synced_at ON niche_content(synced_at DESC);
CREATE INDEX IF NOT EXISTS idx_niche_content_posted_at ON niche_content(posted_at DESC);
CREATE INDEX IF NOT EXISTS idx_niche_content_niche_engagement ON niche_content(niche, engagement_rate DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_niche_content_hashtags ON niche_content USING GIN(hashtags);

COMMENT ON TABLE niche_content IS 'Trending TikTok content organized by niche category';
COMMENT ON COLUMN niche_content.niche IS 'Content category: fitness, food, comedy, beauty, tech, dance, pets, lifestyle';


-- -----------------------------------------------------------------------------
-- 5. CREATE sync_logs TABLE
-- -----------------------------------------------------------------------------
-- Tracks all sync operations for monitoring and debugging

CREATE TABLE IF NOT EXISTS sync_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sync_type TEXT NOT NULL CHECK (sync_type IN ('trending', 'niche', 'competitor', 'video_details')),
  niche TEXT,
  competitor_id UUID REFERENCES competitor_accounts(id) ON DELETE SET NULL,
  videos_synced INTEGER DEFAULT 0,
  api_credits_used INTEGER DEFAULT 1,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'partial')),
  error_message TEXT,
  duration_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for sync_logs
CREATE INDEX IF NOT EXISTS idx_sync_logs_sync_type ON sync_logs(sync_type);
CREATE INDEX IF NOT EXISTS idx_sync_logs_status ON sync_logs(status);
CREATE INDEX IF NOT EXISTS idx_sync_logs_created_at ON sync_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sync_logs_niche ON sync_logs(niche) WHERE niche IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sync_logs_competitor_id ON sync_logs(competitor_id) WHERE competitor_id IS NOT NULL;

COMMENT ON TABLE sync_logs IS 'Audit log for all ScrapeCreators API sync operations';
COMMENT ON COLUMN sync_logs.api_credits_used IS 'Number of API credits consumed by this sync';
COMMENT ON COLUMN sync_logs.duration_ms IS 'Time taken for the sync operation in milliseconds';
COMMENT ON COLUMN sync_logs.metadata IS 'Additional context about the sync (e.g., request params, response summary)';


-- -----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY POLICIES
-- -----------------------------------------------------------------------------

-- Enable RLS on all new tables
ALTER TABLE competitor_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitor_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE niche_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- competitor_accounts policies: Users can only manage their own
-- -----------------------------------------------------------------------------

-- Users can view their own competitor accounts
CREATE POLICY "Users can view own competitor accounts"
  ON competitor_accounts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert their own competitor accounts
CREATE POLICY "Users can insert own competitor accounts"
  ON competitor_accounts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own competitor accounts
CREATE POLICY "Users can update own competitor accounts"
  ON competitor_accounts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own competitor accounts
CREATE POLICY "Users can delete own competitor accounts"
  ON competitor_accounts
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Service role has full access
CREATE POLICY "Service role full access to competitor accounts"
  ON competitor_accounts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- competitor_videos policies: Users can view videos from their tracked competitors
-- -----------------------------------------------------------------------------

-- Users can view videos from their tracked competitors
CREATE POLICY "Users can view videos from tracked competitors"
  ON competitor_videos
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM competitor_accounts
      WHERE competitor_accounts.id = competitor_videos.competitor_id
      AND competitor_accounts.user_id = auth.uid()
    )
  );

-- Service role has full access
CREATE POLICY "Service role full access to competitor videos"
  ON competitor_videos
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- niche_content policies: All authenticated users can read
-- -----------------------------------------------------------------------------

-- Authenticated users can read all niche content
CREATE POLICY "Authenticated users can read niche content"
  ON niche_content
  FOR SELECT
  TO authenticated
  USING (true);

-- Service role has full access
CREATE POLICY "Service role full access to niche content"
  ON niche_content
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- sync_logs policies: Service role only
-- -----------------------------------------------------------------------------

-- Only service role can access sync logs
CREATE POLICY "Service role only access to sync logs"
  ON sync_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);


-- -----------------------------------------------------------------------------
-- 7. TRIGGERS FOR updated_at TIMESTAMPS
-- -----------------------------------------------------------------------------

-- Create the trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to competitor_accounts
DROP TRIGGER IF EXISTS update_competitor_accounts_updated_at ON competitor_accounts;
CREATE TRIGGER update_competitor_accounts_updated_at
  BEFORE UPDATE ON competitor_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add trigger to trending_videos (if not already exists)
DROP TRIGGER IF EXISTS update_trending_videos_updated_at ON trending_videos;
CREATE TRIGGER update_trending_videos_updated_at
  BEFORE UPDATE ON trending_videos
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


-- -----------------------------------------------------------------------------
-- 8. HELPER FUNCTIONS
-- -----------------------------------------------------------------------------

-- Function to calculate engagement rate
CREATE OR REPLACE FUNCTION calculate_engagement_rate(
  p_likes INTEGER,
  p_comments INTEGER,
  p_shares INTEGER,
  p_views INTEGER
) RETURNS FLOAT AS $$
BEGIN
  IF p_views IS NULL OR p_views = 0 THEN
    RETURN 0;
  END IF;
  RETURN ROUND(
    ((COALESCE(p_likes, 0) + COALESCE(p_comments, 0) + COALESCE(p_shares, 0))::FLOAT / p_views) * 100,
    4
  );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION calculate_engagement_rate IS 'Calculate engagement rate as percentage: (likes + comments + shares) / views * 100';


-- Function to get top performing videos for a competitor
CREATE OR REPLACE FUNCTION get_top_competitor_videos(
  p_competitor_id UUID,
  p_limit INTEGER DEFAULT 10
) RETURNS TABLE (
  id UUID,
  external_id TEXT,
  tiktok_url TEXT,
  thumbnail_url TEXT,
  caption TEXT,
  likes INTEGER,
  comments INTEGER,
  shares INTEGER,
  views INTEGER,
  engagement_rate FLOAT,
  posted_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cv.id,
    cv.external_id,
    cv.tiktok_url,
    cv.thumbnail_url,
    cv.caption,
    cv.likes,
    cv.comments,
    cv.shares,
    cv.views,
    cv.engagement_rate,
    cv.posted_at
  FROM competitor_videos cv
  WHERE cv.competitor_id = p_competitor_id
  ORDER BY cv.engagement_rate DESC NULLS LAST
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_top_competitor_videos IS 'Get top performing videos for a competitor sorted by engagement rate';


-- Function to get niche stats summary
CREATE OR REPLACE FUNCTION get_niche_stats(p_niche TEXT)
RETURNS TABLE (
  total_videos BIGINT,
  avg_likes NUMERIC,
  avg_views NUMERIC,
  avg_engagement_rate NUMERIC,
  top_hashtags TEXT[]
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT as total_videos,
    ROUND(AVG(nc.likes)::NUMERIC, 2) as avg_likes,
    ROUND(AVG(nc.views)::NUMERIC, 2) as avg_views,
    ROUND(AVG(nc.engagement_rate)::NUMERIC, 4) as avg_engagement_rate,
    (
      SELECT ARRAY_AGG(hashtag ORDER BY cnt DESC)
      FROM (
        SELECT unnest(nc2.hashtags) as hashtag, COUNT(*) as cnt
        FROM niche_content nc2
        WHERE nc2.niche = p_niche
        GROUP BY hashtag
        ORDER BY cnt DESC
        LIMIT 10
      ) top_tags
    ) as top_hashtags
  FROM niche_content nc
  WHERE nc.niche = p_niche;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_niche_stats IS 'Get aggregate statistics for a specific niche';


-- =============================================================================
-- Migration Complete
-- =============================================================================
--
-- Summary of changes:
--   - Updated trending_videos with niche, source, external_id, last_synced_at, is_active
--   - Created competitor_accounts table for tracking competitor TikTok accounts
--   - Created competitor_videos table for storing competitor video data
--   - Created niche_content table for niche-based content discovery
--   - Created sync_logs table for monitoring API usage and sync operations
--   - Added comprehensive indexes for query performance
--   - Implemented RLS policies for secure data access
--   - Added triggers for automatic timestamp updates
--   - Created helper functions for common operations
--
-- =============================================================================

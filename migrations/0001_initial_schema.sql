-- WARDRO D1 Initial Schema (SQLite-compatible)
-- Covers Better Auth tables + core WARDRO domain tables + no-card chunked media storage.

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- Better Auth core tables
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  emailVerified INTEGER NOT NULL DEFAULT 0,
  image TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY NOT NULL,
  expiresAt INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  ipAddress TEXT,
  userAgent TEXT,
  userId TEXT NOT NULL,
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_session_user_id ON session(userId);
CREATE INDEX IF NOT EXISTS idx_session_token ON session(token);

CREATE TABLE IF NOT EXISTS account (
  id TEXT PRIMARY KEY NOT NULL,
  accountId TEXT NOT NULL,
  providerId TEXT NOT NULL,
  userId TEXT NOT NULL,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  accessTokenExpiresAt INTEGER,
  refreshTokenExpiresAt INTEGER,
  scope TEXT,
  password TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_account_user_id ON account(userId);

CREATE TABLE IF NOT EXISTS verification (
  id TEXT PRIMARY KEY NOT NULL,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expiresAt INTEGER NOT NULL,
  createdAt INTEGER,
  updatedAt INTEGER
);
CREATE INDEX IF NOT EXISTS idx_verification_identifier ON verification(identifier);

-- ---------------------------------------------------------------------------
-- User Profiles & Consents
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY NOT NULL,
  display_name TEXT,
  style_preferences_json TEXT NOT NULL DEFAULT '[]',
  favourite_colours_json TEXT NOT NULL DEFAULT '[]',
  preferred_occasions_json TEXT NOT NULL DEFAULT '[]',
  style_presentation TEXT,
  location_city TEXT,
  weather_enabled INTEGER NOT NULL DEFAULT 0,
  budget_preference REAL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  wear_tracking_enabled INTEGER NOT NULL DEFAULT 1,
  ai_analysis_opt_in INTEGER NOT NULL DEFAULT 0,
  onboarding_completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_consents (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  consent_type TEXT NOT NULL,
  version TEXT NOT NULL,
  granted_at TEXT NOT NULL,
  revoked_at TEXT,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_user_consents_user_type ON user_consents(user_id, consent_type);

-- ---------------------------------------------------------------------------
-- No-card Chunked Private Media Storage (D1 Free: 500MB/DB, 2MB max row/BLOB)
-- Listing queries only read media_objects metadata, never media_chunks.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS media_objects (
  object_key TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('garment_original', 'garment_enhanced', 'try_on_person', 'try_on_result', 'inspiration')),
  content_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 2097152),
  chunk_count INTEGER NOT NULL CHECK (chunk_count >= 1 AND chunk_count <= 16),
  width INTEGER,
  height INTEGER,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_media_objects_user ON media_objects(user_id, purpose);

CREATE TABLE IF NOT EXISTS media_chunks (
  object_key TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  data BLOB NOT NULL,
  PRIMARY KEY (object_key, chunk_index),
  FOREIGN KEY (object_key) REFERENCES media_objects(object_key) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Digital Wardrobe
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS wardrobe_items (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT NOT NULL,
  primary_colour TEXT NOT NULL,
  secondary_colours_json TEXT NOT NULL DEFAULT '[]',
  pattern TEXT NOT NULL DEFAULT 'solid',
  fit TEXT NOT NULL DEFAULT 'regular',
  style TEXT NOT NULL DEFAULT 'minimal',
  material TEXT,
  seasons_json TEXT NOT NULL DEFAULT '["all_season"]',
  occasions_json TEXT NOT NULL DEFAULT '["everyday"]',
  formality TEXT NOT NULL DEFAULT 'casual',
  warmth TEXT NOT NULL DEFAULT 'medium',
  brand TEXT,
  purchase_price REAL,
  purchase_date TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'favourite', 'laundry')),
  notes TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  original_object_key TEXT,
  enhanced_object_key TEXT,
  enhancement_accepted INTEGER NOT NULL DEFAULT 0,
  enhancement_is_illustrative INTEGER NOT NULL DEFAULT 0,
  ai_attributes_json TEXT,
  user_confirmed_fields_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_wardrobe_user_created ON wardrobe_items(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wardrobe_user_category ON wardrobe_items(user_id, category);
CREATE INDEX IF NOT EXISTS idx_wardrobe_user_colour ON wardrobe_items(user_id, primary_colour);
CREATE INDEX IF NOT EXISTS idx_wardrobe_user_status ON wardrobe_items(user_id, status);

-- ---------------------------------------------------------------------------
-- Outfits
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS outfits (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  occasion TEXT NOT NULL,
  style TEXT NOT NULL,
  explanation TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('wardrobe_only', 'trend_inspired', 'manual')),
  is_favourite INTEGER NOT NULL DEFAULT 0,
  rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  disliked INTEGER NOT NULL DEFAULT 0,
  missing_items_json TEXT NOT NULL DEFAULT '[]',
  share_token TEXT UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_outfits_user_created ON outfits(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS outfit_items (
  outfit_id TEXT NOT NULL,
  wardrobe_item_id TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  role TEXT NOT NULL,
  PRIMARY KEY (outfit_id, wardrobe_item_id),
  FOREIGN KEY (outfit_id) REFERENCES outfits(id) ON DELETE CASCADE,
  FOREIGN KEY (wardrobe_item_id) REFERENCES wardrobe_items(id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Inspiration References
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inspiration_items (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  image_object_key TEXT,
  attribution TEXT NOT NULL,
  extracted_attributes_json TEXT NOT NULL DEFAULT '{}',
  is_saved INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_inspiration_user_created ON inspiration_items(user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Virtual Try-On Jobs (UNUSED — virtual try-on was removed from WARDRO.
-- Table left in place intentionally so existing databases need no new migration.)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS try_on_jobs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_job_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('queued', 'processing', 'succeeded', 'failed', 'cancelled')),
  person_image_object_key TEXT,
  result_object_key TEXT,
  selected_item_ids_json TEXT NOT NULL DEFAULT '[]',
  consent_id TEXT,
  safe_error_code TEXT,
  safe_error_message TEXT,
  created_at TEXT NOT NULL,
  completed_at TEXT,
  expires_at TEXT,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_try_on_user_created ON try_on_jobs(user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Shopping Wishlist
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shopping_wishlist (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  suggested_colours_json TEXT NOT NULL DEFAULT '[]',
  reason TEXT NOT NULL,
  budget REAL,
  preferred_shops TEXT,
  status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'dismissed', 'purchased')),
  source_url TEXT,
  compatible_item_ids_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_wishlist_user_status ON shopping_wishlist(user_id, status);

-- ---------------------------------------------------------------------------
-- Planner & Wear History
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planner_entries (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  outfit_id TEXT,
  planned_date TEXT NOT NULL,
  occasion TEXT NOT NULL DEFAULT 'everyday',
  notes TEXT,
  worn INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
  FOREIGN KEY (outfit_id) REFERENCES outfits(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_planner_user_date ON planner_entries(user_id, planned_date);

CREATE TABLE IF NOT EXISTS wear_history (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  outfit_id TEXT,
  worn_on TEXT NOT NULL,
  item_ids_json TEXT NOT NULL DEFAULT '[]',
  notes TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
  FOREIGN KEY (outfit_id) REFERENCES outfits(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_wear_history_user_date ON wear_history(user_id, worn_on DESC);

-- ---------------------------------------------------------------------------
-- Lightweight Abuse / Rate Limiting Buckets
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);

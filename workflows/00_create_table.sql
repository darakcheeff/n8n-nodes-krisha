CREATE TABLE IF NOT EXISTS krisha_watchlist (
    watch_key   TEXT PRIMARY KEY,
    item_type   TEXT NOT NULL,          -- 'advert' | 'search'
    channel_id  TEXT NOT NULL,          -- Mattermost channel ID
    label       TEXT NOT NULL,
    advert_id   TEXT DEFAULT '',
    last_price  BIGINT DEFAULT 0,
    filter_json JSONB DEFAULT '{}'::jsonb,
    seen_ids    JSONB DEFAULT '[]'::jsonb,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 收藏清單，由 library:sync 排程從 Notion 同步
CREATE TABLE IF NOT EXISTS library_items (
  notion_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('tv', 'movie', 'book')),
  rating INTEGER NOT NULL,
  image_url TEXT,
  release_date TEXT,
  external_url TEXT,
  -- 同步當下 Notion 頁面的 last_edited_time；空字串代表上次沒同步完整，下次排程會重抓
  notion_edited_at TEXT NOT NULL,
  synced_at TEXT NOT NULL
);

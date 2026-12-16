import type { LibraryItem } from '#shared/types/library'
import type { D1Database, D1PreparedStatement } from '#server/lib/cloudflare'

type LibraryItemRow = {
  notion_id: string
  title: string
  type: LibraryItem['type']
  rating: number
  image_url: string | null
  release_date: string | null
  external_url: string | null
}

export async function listLibraryItems(db: D1Database): Promise<LibraryItem[]> {
  const { results } = await db.prepare(`
    SELECT notion_id, title, type, rating, image_url, release_date, external_url
    FROM library_items
    ORDER BY release_date DESC, title ASC
  `).all<LibraryItemRow>()

  return results.map(row => ({
    notionId: row.notion_id,
    title: row.title,
    type: row.type,
    rating: row.rating,
    imageUrl: row.image_url,
    releaseDate: row.release_date,
    externalUrl: row.external_url,
  }))
}

/** notionId -> 上次同步時的 Notion last_edited_time */
export async function getSyncedEditTimes(db: D1Database): Promise<Map<string, string>> {
  const { results } = await db.prepare('SELECT notion_id, notion_edited_at FROM library_items')
    .all<{ notion_id: string, notion_edited_at: string }>()
  return new Map(results.map(row => [row.notion_id, row.notion_edited_at]))
}

export function upsertLibraryItem(db: D1Database, item: LibraryItem, notionEditedAt: string): D1PreparedStatement {
  return db.prepare(`
    INSERT INTO library_items
      (notion_id, title, type, rating, image_url, release_date, external_url, notion_edited_at, synced_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (notion_id) DO UPDATE SET
      title = excluded.title,
      type = excluded.type,
      rating = excluded.rating,
      image_url = excluded.image_url,
      release_date = excluded.release_date,
      external_url = excluded.external_url,
      notion_edited_at = excluded.notion_edited_at,
      synced_at = excluded.synced_at
  `).bind(
    item.notionId,
    item.title,
    item.type,
    item.rating,
    item.imageUrl,
    item.releaseDate,
    item.externalUrl,
    notionEditedAt,
    new Date().toISOString(),
  )
}

export function deleteLibraryItem(db: D1Database, notionId: string): D1PreparedStatement {
  return db.prepare('DELETE FROM library_items WHERE notion_id = ?').bind(notionId)
}

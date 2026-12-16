import { defineTask } from 'nitropack/runtime'
import type { LibraryItem } from '#shared/types/library'
import { LIBRARY_TYPE_VALUES } from '#shared/utils/constants'
import type { LibraryType } from '#shared/utils/constants'
import { getCloudflareEnv } from '#server/lib/cloudflare'
import type { CloudflareEnv, D1PreparedStatement } from '#server/lib/cloudflare'
import { deleteLibraryItem, getSyncedEditTimes, upsertLibraryItem } from '#server/lib/library/repository'
import {
  fetchNotionPages,
  getDetailsLoader,
  mirrorCover,
  readNumber,
  readSelect,
  readTitle,
  readUrl,
} from '#server/lib/library/sources'
import type { NotionPage } from '#server/lib/library/sources'

/** 免費方案每次最多 50 個對外請求（Notion 約 3 個、每筆最多 2 個），剩下的留給下次排程 */
const MAX_ITEMS_PER_RUN = 15

type SyncSummary = {
  notionPages: number
  pending: number
  synced: number
  incomplete: number
  deleted: number
  skipped: number
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

function isLibraryType(value: string): value is LibraryType {
  return LIBRARY_TYPE_VALUES.includes(value as LibraryType)
}

/** 失敗時 notionEditedAt 為空字串讓下次重試；已在 D1 的項目失敗則回傳 null，保留舊資料 */
async function syncPage(
  page: NotionPage,
  type: LibraryType,
  env: CloudflareEnv,
  isExisting: boolean,
): Promise<{ item: LibraryItem, notionEditedAt: string } | null> {
  const { properties: props } = page
  const sourceUrl = readUrl(props.url)

  const item: LibraryItem = {
    notionId: page.id,
    title: readTitle(props.title) || 'Untitled',
    type,
    rating: readNumber(props.rating) ?? 0,
    imageUrl: null,
    releaseDate: null,
    // 不支援的網址至少保留原連結，讓卡片還能點
    externalUrl: sourceUrl || null,
  }

  const loadDetails = getDetailsLoader(type, sourceUrl, env.TMDB_ACCESS_TOKEN)
  if (!loadDetails) return { item, notionEditedAt: page.last_edited_time }

  try {
    const details = await loadDetails()
    Object.assign(item, details, { title: details.title || item.title })
  }
  catch (error) {
    console.warn(`[library:sync] Failed to load details for ${item.title} (${item.notionId}):`, getErrorMessage(error))
    return isExisting ? null : { item, notionEditedAt: '' }
  }

  if (!item.imageUrl) return { item, notionEditedAt: page.last_edited_time }

  try {
    item.imageUrl = await mirrorCover(env.R2_ASSETS, item.imageUrl)
    return { item, notionEditedAt: page.last_edited_time }
  }
  catch (error) {
    console.warn(`[library:sync] Failed to mirror cover for ${item.title} (${item.notionId}):`, getErrorMessage(error))
    return { item, notionEditedAt: '' }
  }
}

export default defineTask({
  meta: {
    name: 'library:sync',
    description: '從 Notion 同步收藏清單到 D1，封面圖複製到 R2',
  },
  async run({ context }) {
    const env = getCloudflareEnv(context)
    const { NOTION_API_KEY, NOTION_DATABASE_ID } = env
    if (!NOTION_API_KEY || !NOTION_DATABASE_ID) {
      throw new Error('[library:sync] Missing NOTION_API_KEY or NOTION_DATABASE_ID')
    }

    const [pages, syncedEditTimes] = await Promise.all([
      fetchNotionPages(NOTION_API_KEY, NOTION_DATABASE_ID),
      getSyncedEditTimes(env.DB),
    ])

    // Notion 是唯一的資料來源，回傳空清單多半是設定錯誤，不能把 D1 清空
    if (pages.length === 0 && syncedEditTimes.size > 0) {
      throw new Error(`[library:sync] Notion returned 0 items but ${syncedEditTimes.size} exist in D1, refusing to sync`)
    }

    const validPages: Array<{ page: NotionPage, type: LibraryType }> = []
    for (const page of pages) {
      const type = readSelect(page.properties.type).toLowerCase()
      if (isLibraryType(type)) validPages.push({ page, type })
    }

    const validIds = new Set(validPages.map(({ page }) => page.id))
    const deletedIds = [...syncedEditTimes.keys()].filter(id => !validIds.has(id))

    // ISO 8601 時間字串可以直接比大小；空字串代表上次沒同步完整
    const pending = validPages.filter(({ page }) => {
      const syncedAt = syncedEditTimes.get(page.id)
      return syncedAt === undefined || page.last_edited_time > syncedAt
    })

    const statements: D1PreparedStatement[] = deletedIds.map(id => deleteLibraryItem(env.DB, id))
    let incomplete = 0

    // 依序處理，避免同時發太多請求被外部 API 限流
    for (const { page, type } of pending.slice(0, MAX_ITEMS_PER_RUN)) {
      const result = await syncPage(page, type, env, syncedEditTimes.has(page.id))
      if (!result || !result.notionEditedAt) incomplete++
      if (result) statements.push(upsertLibraryItem(env.DB, result.item, result.notionEditedAt))
    }

    if (statements.length > 0) await env.DB.batch(statements)

    const summary: SyncSummary = {
      notionPages: pages.length,
      pending: pending.length,
      synced: Math.min(pending.length, MAX_ITEMS_PER_RUN) - incomplete,
      incomplete,
      deleted: deletedIds.length,
      skipped: pages.length - validPages.length,
    }
    console.log('[library:sync] Done:', JSON.stringify(summary))
    return { result: summary }
  },
})

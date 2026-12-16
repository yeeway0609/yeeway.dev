import { createError, defineEventHandler, setResponseHeader } from 'h3'
import type { LibraryItem } from '#shared/types/library'
import { getCloudflareEnv } from '#server/lib/cloudflare'
import { listLibraryItems } from '#server/lib/library/repository'

export default defineEventHandler(async (event): Promise<LibraryItem[]> => {
  try {
    const items = await listLibraryItems(getCloudflareEnv(event.context).DB)
    // 排程每小時同步一次，瀏覽器快取 5 分鐘就夠新
    setResponseHeader(event, 'Cache-Control', 'public, max-age=300')
    return items
  }
  catch (err) {
    console.error('[library] Failed to read library items from D1:', err)
    throw createError({ statusCode: 500, statusMessage: 'Failed to read library items' })
  }
})

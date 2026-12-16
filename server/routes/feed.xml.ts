import { queryCollection } from '@nuxt/content/server'
import { createError, defineEventHandler, setResponseHeader } from 'h3'
import type { MinimarkBody } from '#server/lib/feed'

// feed.xml 只在建置時預渲染，正式環境由靜態資源回應；動態載入 ../lib/feed，Worker bundle 才不會打包 HTML 轉換的套件
export default defineEventHandler(async (event) => {
  if (!import.meta.prerender && !import.meta.dev) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  try {
    const { buildRssXml } = await import('../lib/feed')

    const posts = await queryCollection(event, 'blog')
      .order('publishedOn', 'DESC')
      .select('path', 'title', 'description', 'publishedOn', 'tags', 'coverImageUrl', 'body')
      .all()

    setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
    return buildRssXml(posts.map(post => ({ ...post, body: post.body as MinimarkBody })))
  }
  catch (error) {
    console.error('[RSS feed] Failed to build feed.xml:', error)
    throw createError({ statusCode: 500, statusMessage: 'RSS feed error occurred' })
  }
})

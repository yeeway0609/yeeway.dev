import type { Element, ElementContent, Properties } from 'hast'
import { toHtml } from 'hast-util-to-html'
import { SITE } from '#shared/utils/constants'

type MinimarkNode = string | [tag: string, props: Record<string, unknown>, ...children: MinimarkNode[]]

export type MinimarkBody = {
  value: MinimarkNode[]
}

export type FeedPost = {
  path: string
  title: string
  description: string
  publishedOn: string | Date
  tags: string[]
  coverImageUrl?: string | null
  body: MinimarkBody
}

/** RSS 閱讀器沒有 base URL，站內路徑要轉成絕對網址 */
function toAbsoluteUrl(value: unknown): unknown {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? `${SITE.url}${value}` : value
}

function element(tagName: string, properties: Properties, children: ElementContent[] = []): Element {
  return { type: 'element', tagName, properties, children }
}

function toHastChildren(nodes: MinimarkNode[]): ElementContent[] {
  return nodes.map(toHastNode)
}

/** 自訂的 MDC 元件換成閱讀器看得懂的標籤 */
function toHastNode(node: MinimarkNode): ElementContent {
  if (typeof node === 'string') return { type: 'text', value: node }

  const [tag, props, ...children] = node

  switch (tag) {
    case 'pre': {
      const language = typeof props.language === 'string' ? props.language : undefined
      const code = element('code', language ? { className: [`language-${language}`] } : {}, [
        { type: 'text', value: String(props.code ?? '') },
      ])
      return element('pre', {}, [code])
    }
    case 'image-gallery':
      return element('div', {}, toHastChildren(children))
    case 'rich-link':
      return element('a', { href: toAbsoluteUrl(props.href) as string }, toHastChildren(children))
    default: {
      const properties = Object.fromEntries(
        Object.entries(props).map(([key, value]) => [key, key === 'src' || key === 'href' ? toAbsoluteUrl(value) : value]),
      ) as Properties
      return element(tag, properties, toHastChildren(children))
    }
  }
}

function renderContent(body: MinimarkBody): string {
  return toHtml({ type: 'root', children: toHastChildren(body.value) })
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&apos;')
}

/** 避免內容中出現 `]]>` 提早結束 CDATA */
function cdata(value: string): string {
  return `<![CDATA[ ${value.replaceAll(']]>', ']]]]><![CDATA[>')} ]]>`
}

function getImageMimeType(url: string): string {
  const extension = new URL(url, SITE.url).pathname.split('.').pop()?.toLowerCase()
  switch (extension) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'webp':
      return 'image/webp'
    case 'gif':
      return 'image/gif'
    case 'avif':
      return 'image/avif'
    default:
      return 'image/png'
  }
}

export function buildRssXml(posts: FeedPost[]): string {
  const blogPostsXml = posts
    .map((post) => {
      const url = `${SITE.url}${post.path}`
      const imageUrl = post.coverImageUrl ?? SITE.ogImage
      return `
        <item>
          <title>${escapeXml(post.title)}</title>
          <link>${url}</link>
          <guid isPermaLink="true">${url}</guid>
          <pubDate>${new Date(post.publishedOn).toUTCString()}</pubDate>
          <enclosure url="${escapeXml(imageUrl)}" type="${getImageMimeType(imageUrl)}" />
          ${post.tags.map(tag => `<category>${escapeXml(tag)}</category>`).join('')}
          <description>${cdata(post.description)}</description>
          <content:encoded>${cdata(renderContent(post.body))}</content:encoded>
        </item>
      `
    })
    .join('')

  // follow_challenge 是 Folo 認領 feed 用的
  return `<?xml version="1.0" encoding="UTF-8" ?>
    <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
      <channel>
        <title>${escapeXml(SITE.title)}</title>
        <link>${SITE.url}</link>
        <description>${escapeXml(SITE.description)}</description>
        <language>zh-TW</language>
        ${blogPostsXml}
        <follow_challenge>
          <feedId>148037044311473152</feedId>
          <userId>132393965393202176</userId>
        </follow_challenge>
      </channel>
    </rss>
  `
}

import type { LibraryItem } from '#shared/types/library'
import type { R2Bucket } from '#server/lib/cloudflare'

const NOTION_URL = 'https://api.notion.com/v1'
const NOTION_VERSION = '2025-09-03'
const TMDB_URL = 'https://api.themoviedb.org/3'
const TMDB_POSTER_URL = 'https://image.tmdb.org/t/p/w342' // 卡片顯示寬度約 120px，w342 足以應付 2x 螢幕，又比 w500 省流量
const MANGADEX_URL = 'https://api.mangadex.org'
const MANGADEX_COVER_URL = 'https://uploads.mangadex.org/covers'

// 封面圖複製到 R2 的位置；檔名已含雜湊，內容不會變，可以長期快取
const ASSETS_URL = 'https://assets.yeeway.dev'
const COVER_CACHE_CONTROL = 'public, max-age=31536000, immutable'
/** 外部封面圖的網域 -> R2 上的路徑前綴；不在表內的網址（含已在 R2 的）不處理 */
const COVER_KEY_PREFIXES: Readonly<Record<string, string>> = {
  'image.tmdb.org': 'library/tmdb',
  'uploads.mangadex.org': 'library/mangadex',
}

// Workers 每次執行的對外請求數有上限，重試次數壓低
const MAX_ATTEMPTS = 2
const RETRY_DELAY_MS = 1000
const REQUEST_TIMEOUT_MS = 15_000
// Workers 的 fetch 預設不帶 User-Agent，MangaDex 會直接回 400
const USER_AGENT = 'yeeway.dev library-sync'

export type ExternalDetails = Pick<LibraryItem, 'title' | 'imageUrl' | 'releaseDate' | 'externalUrl'>

/** 非 2xx 回應；429 與 5xx 視為暫時性錯誤，可以重試 */
export class HttpError extends Error {
  readonly status: number

  constructor(status: number, url: string) {
    super(`HTTP ${status} ${new URL(url).pathname}`)
    this.name = 'HttpError'
    this.status = status
  }

  get isRetryable() {
    return this.status === 429 || this.status >= 500
  }
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/** 發出請求，遇到 429 / 5xx / 網路錯誤時重試一次；其他錯誤（如 404）直接拋出 */
async function fetchWithRetry(url: string, init: RequestInit = {}): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      const headers = new Headers(init.headers)
      headers.set('User-Agent', USER_AGENT)
      const res = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      if (res.ok) return res
      throw new HttpError(res.status, url)
    }
    catch (error) {
      const isRetryable = !(error instanceof HttpError) || error.isRetryable
      if (!isRetryable || attempt >= MAX_ATTEMPTS) throw error
    }
    await sleep(RETRY_DELAY_MS)
  }
}

async function fetchJson(url: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetchWithRetry(url, init)
  return res.json()
}

// #region Notion

type NotionProperty
  = | { type: 'title', title: Array<{ plain_text: string }> }
    | { type: 'select', select: { name: string } | null }
    | { type: 'number', number: number | null }
    | { type: 'url', url: string | null }
    | { type: string }

export type NotionPage = {
  id: string
  created_time: string
  last_edited_time: string
  properties: Record<string, NotionProperty>
}

type NotionQueryResponse = {
  results: Array<NotionPage | { object: string }>
  has_more: boolean
  next_cursor: string | null
}

function isFullPage(result: NotionQueryResponse['results'][number]): result is NotionPage {
  return 'properties' in result
}

/** 依建立時間排序，同步順序固定 */
export async function fetchNotionPages(apiKey: string, dataSourceId: string): Promise<NotionPage[]> {
  const pages: NotionPage[] = []
  let cursor: string | null = null

  do {
    const data = await fetchJson(`${NOTION_URL}/data_sources/${dataSourceId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Notion-Version': NOTION_VERSION,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ page_size: 100, ...(cursor && { start_cursor: cursor }) }),
    }) as NotionQueryResponse
    pages.push(...data.results.filter(isFullPage))
    cursor = data.has_more ? data.next_cursor : null
  } while (cursor)

  return pages.toSorted((a, b) => a.created_time.localeCompare(b.created_time) || a.id.localeCompare(b.id))
}

export function readTitle(prop: NotionProperty | undefined) {
  // 標題含不同格式（粗體、連結等）時會被拆成多段 rich text，要全部串起來才是完整標題
  return prop && 'title' in prop ? prop.title.map(t => t.plain_text).join('').trim() : ''
}

export function readSelect(prop: NotionProperty | undefined) {
  return prop && 'select' in prop ? (prop.select?.name ?? '') : ''
}

export function readNumber(prop: NotionProperty | undefined) {
  return prop && 'number' in prop ? prop.number : null
}

export function readUrl(prop: NotionProperty | undefined) {
  return prop && 'url' in prop ? (prop.url ?? '') : ''
}

// #endregion

// #region TMDB

/** https://www.themoviedb.org/movie/1084242-zootopia-2 -> { type: 'movie', id: 1084242 } */
function parseTmdbUrl(url: string): { type: 'tv' | 'movie', id: number } | null {
  const [, type, id] = url.match(/themoviedb\.org\/(tv|movie)\/(\d+)/i) ?? []
  if (!type || !id) return null
  return { type: type.toLowerCase() as 'tv' | 'movie', id: Number(id) }
}

async function getTmdbDetails(type: 'tv' | 'movie', id: number, accessToken: string): Promise<ExternalDetails> {
  const data = await fetchJson(`${TMDB_URL}/${type}/${id}?language=zh-TW`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      accept: 'application/json',
    },
  }) as { name?: string, title?: string, poster_path?: string | null, first_air_date?: string, release_date?: string }

  return {
    title: (type === 'tv' ? data.name : data.title) ?? '',
    imageUrl: data.poster_path ? `${TMDB_POSTER_URL}${data.poster_path}` : null,
    releaseDate: (type === 'tv' ? data.first_air_date : data.release_date) || null,
    externalUrl: `https://www.themoviedb.org/${type}/${id}`,
  }
}

// #endregion

// #region MangaDex

/** https://mangadex.org/title/801513ba-a712-498c-8f57-cae55b38cc92/berserk -> '801513ba-...' */
function parseMangaDexUrl(url: string): string | null {
  return url.match(/mangadex\.org\/title\/([0-9a-f-]{36})/i)?.[1] ?? null
}

function pickMangaDexTitle(title: Record<string, string>, altTitles: Record<string, string>[]): string {
  const merged: Record<string, string> = Object.assign({}, title, ...altTitles)
  return merged['zh-hk'] ?? merged['zh'] ?? merged['en'] ?? Object.values(merged)[0] ?? ''
}

type MangaDexResponse = {
  data?: {
    attributes: {
      title?: Record<string, string>
      altTitles?: Record<string, string>[]
      year?: number | null
    }
    relationships: Array<{ type: string, attributes?: { fileName?: string } }>
  }
}

async function getMangaDexDetails(id: string): Promise<ExternalDetails> {
  const { data } = await fetchJson(`${MANGADEX_URL}/manga/${id}?includes[]=cover_art`) as MangaDexResponse
  if (!data) throw new Error('MangaDex response has no data')

  const { attributes: attrs } = data
  const fileName = data.relationships.find(r => r.type === 'cover_art')?.attributes?.fileName

  return {
    title: pickMangaDexTitle(attrs.title ?? {}, attrs.altTitles ?? []),
    imageUrl: fileName ? `${MANGADEX_COVER_URL}/${id}/${fileName}.256.jpg` : null,
    releaseDate: attrs.year ? `${attrs.year}-01-01` : null,
    externalUrl: `https://mangadex.org/title/${id}`,
  }
}

// #endregion

/** 依類型與網址決定要打哪個外部 API；網址不支援時回傳 null */
export function getDetailsLoader(
  type: LibraryItem['type'],
  sourceUrl: string,
  tmdbAccessToken: string | undefined,
): (() => Promise<ExternalDetails>) | null {
  if (type === 'book') {
    const mangaDexId = parseMangaDexUrl(sourceUrl)
    return mangaDexId ? () => getMangaDexDetails(mangaDexId) : null
  }

  const tmdb = parseTmdbUrl(sourceUrl)
  if (!tmdb) return null

  return async () => {
    if (!tmdbAccessToken) throw new Error('Missing TMDB_ACCESS_TOKEN')
    return getTmdbDetails(tmdb.type, tmdb.id, tmdbAccessToken)
  }
}

/** 外部封面圖複製到 R2 並回傳 assets.yeeway.dev 網址（MangaDex 擋外站直連）；其他網址原樣回傳 */
export async function mirrorCover(bucket: R2Bucket, imageUrl: string): Promise<string> {
  const { hostname, pathname } = new URL(imageUrl)
  const prefix = COVER_KEY_PREFIXES[hostname]
  if (!prefix) return imageUrl

  // https://image.tmdb.org/t/p/w342/abc.jpg -> 'library/tmdb/t/p/w342/abc.jpg'
  const key = `${prefix}${pathname}`
  if (!(await bucket.head(key))) {
    const res = await fetchWithRetry(imageUrl)
    // R2 收 stream 時要知道長度，chunked 回應會失敗；封面圖很小，直接讀進記憶體
    await bucket.put(key, await res.arrayBuffer(), {
      httpMetadata: {
        contentType: res.headers.get('content-type') ?? 'image/jpeg',
        cacheControl: COVER_CACHE_CONTROL,
      },
    })
  }
  return `${ASSETS_URL}/${key}`
}

/**
 * 從 Notion 收藏清單資料庫抓取資料，再透過 TMDB（影視）與 MangaDex（書籍）補齊標題、封面與上映日期，
 * 輸出成 content/library.csv 給 Nuxt Content 的 library collection 使用。
 *
 * 用法：pnpm sync-library
 * 需要的環境變數：NOTION_API_KEY、NOTION_DATABASE_ID、TMDB_ACCESS_TOKEN
 */
import { readFile, rename, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { Client, collectPaginatedAPI, isFullPage } from '@notionhq/client'
import type { PageObjectResponse } from '@notionhq/client'
import { LIBRARY_TYPE_VALUES } from '../shared/utils/constants.ts'
import type { LibraryType } from '../shared/utils/constants.ts'

const CSV_PATH = fileURLToPath(new URL('../content/library.csv', import.meta.url))
const CSV_COLUMNS = ['notionId', 'title', 'type', 'rating', 'imageUrl', 'releaseDate', 'externalUrl'] as const

const TMDB_URL = 'https://api.themoviedb.org/3'
const TMDB_POSTER_URL = 'https://image.tmdb.org/t/p/w342' // 卡片顯示寬度約 120px，w342 足以應付 2x 螢幕，又比 w500 省流量
const MANGADEX_URL = 'https://api.mangadex.org'
const MANGADEX_COVER_URL = 'https://uploads.mangadex.org/covers'

const CONCURRENCY = 5
const MAX_ATTEMPTS = 4
const BASE_RETRY_DELAY_MS = 1000
const MAX_RETRY_DELAY_MS = 15_000
const REQUEST_TIMEOUT_MS = 15_000

type CsvColumn = typeof CSV_COLUMNS[number]
type CsvRecord = Record<CsvColumn, string>

type LibraryRow = {
  notionId: string
  title: string
  type: LibraryType
  rating: number
  imageUrl: string | null
  /** ISO 日曆日期字串（如 TMDB `2011-04-17`） */
  releaseDate: string | null
  externalUrl: string | null
}

type ExternalDetails = Pick<LibraryRow, 'title' | 'imageUrl' | 'releaseDate' | 'externalUrl'>

type SyncStatus = 'enriched' | 'kept' | 'failed' | 'notionOnly'

type SyncResult = {
  row: LibraryRow
  status: SyncStatus
  error?: string
}

type NotionProperty = PageObjectResponse['properties'][string]

/** 非 2xx 回應；429 與 5xx 視為暫時性錯誤，可以重試 */
class HttpError extends Error {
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

// #region 工具函式

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/** 指數退避加上隨機抖動；有 Retry-After 標頭時以它為準 */
function getRetryDelay(attempt: number, retryAfter: string | null) {
  const retryAfterSeconds = Number(retryAfter)
  if (retryAfter && Number.isFinite(retryAfterSeconds)) {
    return Math.min(retryAfterSeconds * 1000, MAX_RETRY_DELAY_MS)
  }
  const backoff = BASE_RETRY_DELAY_MS * 2 ** (attempt - 1)
  return Math.min(backoff + Math.random() * 250, MAX_RETRY_DELAY_MS)
}

/** 抓取 JSON，遇到 429 / 5xx / 網路錯誤時重試；其他錯誤（如 404）直接拋出 */
async function fetchJson(url: string, init: RequestInit = {}): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    let retryAfter: string | null = null

    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      if (res.ok) return await res.json()

      retryAfter = res.headers.get('retry-after')
      throw new HttpError(res.status, url)
    }
    catch (error) {
      const isRetryable = !(error instanceof HttpError) || error.isRetryable
      if (!isRetryable || attempt >= MAX_ATTEMPTS) throw error
    }

    await sleep(getRetryDelay(attempt, retryAfter))
  }
}

/** 以固定數量的 worker 依序處理，避免一次打爆外部 API 的速率限制；結果順序與輸入相同 */
async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = Array.from({ length: items.length })
  let nextIndex = 0

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex++
      // index 一定小於 items.length，非 null 斷言只是為了滿足 noUncheckedIndexedAccess
      results[index] = await mapper(items[index]!)
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

// #endregion

// #region CSV

/**
 * Nuxt Content 會以「行」切分 CSV（每行一筆），且把反斜線當跳脫字元，
 * 所以先把換行換成空白、反斜線換成全形，避免一筆資料被拆成多行或欄位錯位
 */
function sanitizeCell(value: string) {
  return value.replace(/\r\n|[\r\n]/g, ' ').replaceAll('\\', '＼').trim()
}

/** RFC 4180：含逗號、雙引號的欄位以雙引號包起來，內部的雙引號重複一次 */
function escapeCsvCell(value: string | number | null) {
  const text = sanitizeCell(String(value ?? ''))
  return /[",]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function toCsv(rows: readonly LibraryRow[]) {
  const lines = rows.map(row => CSV_COLUMNS.map(column => escapeCsvCell(row[column])).join(','))
  return `${[CSV_COLUMNS.join(','), ...lines].join('\n')}\n`
}

/** 簡易的 RFC 4180 解析器，只用來讀回上一次輸出的 CSV */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let isQuoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]

    if (isQuoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      }
      else if (char === '"') {
        isQuoted = false
      }
      else {
        cell += char
      }
    }
    else if (char === '"') {
      isQuoted = true
    }
    else if (char === ',') {
      row.push(cell)
      cell = ''
    }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    }
    else {
      cell += char
    }
  }

  if (cell || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  return rows
}

/** 讀取上一次的 CSV，以 notionId 為 key；檔案不存在時回傳空 Map */
async function readPreviousRows(): Promise<Map<string, CsvRecord>> {
  let text: string
  try {
    text = await readFile(CSV_PATH, 'utf8')
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Map()
    throw error
  }

  const [header = [], ...records] = parseCsv(text)
  const previousRows = new Map<string, CsvRecord>()

  for (const record of records) {
    const entry = Object.fromEntries(
      CSV_COLUMNS.map(column => [column, record[header.indexOf(column)] ?? '']),
    ) as CsvRecord
    if (entry.notionId) previousRows.set(entry.notionId, entry)
  }

  return previousRows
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

// #region Notion

function readTitle(prop: NotionProperty | undefined) {
  // 標題含不同格式（粗體、連結等）時會被拆成多段 rich text，要全部串起來才是完整標題
  return prop?.type === 'title' ? prop.title.map(t => t.plain_text).join('').trim() : ''
}

function readSelect(prop: NotionProperty | undefined) {
  return prop?.type === 'select' ? (prop.select?.name ?? '') : ''
}

function readNumber(prop: NotionProperty | undefined) {
  return prop?.type === 'number' ? prop.number : null
}

function readUrl(prop: NotionProperty | undefined) {
  return prop?.type === 'url' ? (prop.url ?? '') : ''
}

function isLibraryType(value: string): value is LibraryType {
  return LIBRARY_TYPE_VALUES.includes(value as LibraryType)
}

async function fetchNotionPages(apiKey: string, dataSourceId: string) {
  const notion = new Client({ auth: apiKey })
  const results = await collectPaginatedAPI(notion.dataSources.query, {
    data_source_id: dataSourceId,
    page_size: 100,
  })

  // 依建立時間排序，新項目會加在 CSV 最後面，git diff 比較乾淨
  return results
    .filter(isFullPage)
    .toSorted((a, b) => a.created_time.localeCompare(b.created_time) || a.id.localeCompare(b.id))
}

// #endregion

type SyncContext = {
  tmdbAccessToken: string | undefined
  previousRows: Map<string, CsvRecord>
}

/** 外部 API 無法使用時，沿用上一次 CSV 的值，避免把封面、日期等資料洗成空的 */
function fallbackToPrevious(row: LibraryRow, previous: CsvRecord | undefined, error: unknown): SyncResult {
  const message = getErrorMessage(error)
  if (!previous) return { row, status: 'failed', error: message }

  return {
    row: {
      ...row,
      title: previous.title || row.title,
      imageUrl: previous.imageUrl || null,
      releaseDate: previous.releaseDate || null,
      externalUrl: previous.externalUrl || null,
    },
    status: 'kept',
    error: message,
  }
}

/** 依類型與網址決定要打哪個外部 API；網址不支援時回傳 null */
function getDetailsLoader(
  type: LibraryType,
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

async function syncPage(page: PageObjectResponse, type: LibraryType, context: SyncContext): Promise<SyncResult> {
  const { properties: props } = page
  const sourceUrl = readUrl(props.url)

  const row: LibraryRow = {
    notionId: page.id,
    title: readTitle(props.title) || 'Untitled',
    type,
    rating: readNumber(props.rating) ?? 0,
    imageUrl: null,
    releaseDate: null,
    // 不支援的網址至少保留原連結，讓卡片還能點
    externalUrl: sourceUrl || null,
  }

  const loadDetails = getDetailsLoader(type, sourceUrl, context.tmdbAccessToken)
  if (!loadDetails) return { row, status: 'notionOnly' }

  try {
    const details = await loadDetails()
    return {
      row: { ...row, ...details, title: details.title || row.title },
      status: 'enriched',
    }
  }
  catch (error) {
    return fallbackToPrevious(row, context.previousRows.get(page.id), error)
  }
}

async function main() {
  const { NOTION_API_KEY, NOTION_DATABASE_ID, TMDB_ACCESS_TOKEN } = process.env
  if (!NOTION_API_KEY || !NOTION_DATABASE_ID) {
    throw new Error('Missing NOTION_API_KEY or NOTION_DATABASE_ID (did you create .env?)')
  }
  if (!TMDB_ACCESS_TOKEN) {
    console.warn('[sync-library] TMDB_ACCESS_TOKEN is not set, tv/movie items will keep their previous values')
  }

  const previousRows = await readPreviousRows()

  let pages: PageObjectResponse[]
  try {
    pages = await fetchNotionPages(NOTION_API_KEY, NOTION_DATABASE_ID)
  }
  catch (error) {
    // Notion 是唯一的資料來源，失敗就整個中止，不覆寫既有的 CSV
    throw new Error(`[Notion] Failed to query data source: ${getErrorMessage(error)}`, { cause: error })
  }

  if (pages.length === 0 && previousRows.size > 0) {
    throw new Error(`[Notion] Returned 0 items but ${previousRows.size} exist in library.csv, refusing to overwrite`)
  }

  const skipped: string[] = []
  const validPages = pages.flatMap((page) => {
    const type = readSelect(page.properties.type).toLowerCase()
    if (isLibraryType(type)) return [{ page, type }]
    skipped.push(`${readTitle(page.properties.title) || page.id} (type: "${type}")`)
    return []
  })

  const context: SyncContext = { tmdbAccessToken: TMDB_ACCESS_TOKEN, previousRows }
  const results = await mapWithConcurrency(validPages, CONCURRENCY, ({ page, type }) => syncPage(page, type, context))

  // 先寫到暫存檔再 rename，避免中途失敗留下寫一半的檔案
  const tempPath = `${CSV_PATH}.tmp`
  await writeFile(tempPath, toCsv(results.map(r => r.row)), 'utf8')
  await rename(tempPath, CSV_PATH)

  function countOf(status: SyncStatus) {
    return results.filter(r => r.status === status).length
  }
  const problems = results.filter(r => r.error)

  console.log(`[sync-library] Wrote ${results.length} items to content/library.csv`)
  const summary: Array<[string, string]> = [
    ['Notion pages', `${pages.length}`],
    ['Enriched', `${countOf('enriched')}`],
    ['Kept from previous', `${countOf('kept')}`],
    ['Failed (no previous)', `${countOf('failed')}`],
    ['Notion data only', `${countOf('notionOnly')} (missing or unsupported URL)`],
    ['Skipped', `${skipped.length} (invalid type)`],
  ]
  for (const [label, value] of summary) console.log(`  ${`${label}:`.padEnd(22)}${value}`)

  for (const label of skipped) console.warn(`  - skipped ${label}`)
  for (const { row, status, error } of problems) console.warn(`  - [${status}] ${row.title} (${row.notionId}): ${error}`)
}

try {
  await main()
}
catch (error) {
  // 只印訊息，不印整個 error 物件，避免把 request 細節（含金鑰）帶進 log
  console.error(`[sync-library] Sync failed, content/library.csv was not modified: ${getErrorMessage(error)}`)
  process.exitCode = 1
}

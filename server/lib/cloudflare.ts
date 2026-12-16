// 專案沒有裝 @cloudflare/workers-types，只宣告用得到的 D1 / R2 API

export type D1PreparedStatement = {
  bind: (...values: unknown[]) => D1PreparedStatement
  all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>
  run: () => Promise<unknown>
}

export type D1Database = {
  prepare: (query: string) => D1PreparedStatement
  batch: (statements: D1PreparedStatement[]) => Promise<unknown[]>
}

export type R2Bucket = {
  head: (key: string) => Promise<object | null>
  put: (
    key: string,
    value: ReadableStream | ArrayBuffer,
    options?: { httpMetadata?: { contentType?: string, cacheControl?: string } },
  ) => Promise<unknown>
}

export type CloudflareEnv = {
  DB: D1Database
  R2_ASSETS: R2Bucket
  NOTION_API_KEY?: string
  NOTION_DATABASE_ID?: string
  TMDB_ACCESS_TOKEN?: string
}

type CloudflareContext = { cloudflare?: { env?: unknown } }

/** 從 event / task context 取 env，取不到（如 SSR 內部呼叫）時退回 Nitro 放在 globalThis 的 env */
export function getCloudflareEnv(context?: CloudflareContext): CloudflareEnv {
  const env = context?.cloudflare?.env ?? (globalThis as { __env__?: unknown }).__env__
  if (!env) throw new Error('Cloudflare env is not available')
  return env as CloudflareEnv
}

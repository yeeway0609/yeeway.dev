import { defineEventHandler, setResponseHeader } from 'h3'
import { useRuntimeConfig } from 'nitropack/runtime'

const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'
const SPOTIFY_CURRENTLY_PLAYING_URL = 'https://api.spotify.com/v1/me/player/currently-playing'
const TOKEN_EXPIRY_BUFFER_MS = 5 * 60 * 1000
const TOKEN_RETRY_COOLDOWN_MS = 60 * 1000 // refresh 失敗後冷卻 1 分鐘，避免每次輪詢都去打 Spotify
const RESULT_CACHE_MS = 5 * 1000 // 對齊前端 5 秒輪詢，同時開著首頁的訪客共用同一次 Spotify 查詢

export interface NowPlaying {
  isPlaying: boolean
  title?: string
  artist?: string
  url?: string
}

type SpotifyTokenResponse = {
  access_token: string
  expires_in?: number
}

type SpotifyCurrentlyPlaying = {
  is_playing: boolean
  item: {
    name: string
    artists?: { name: string }[]
    external_urls?: { spotify?: string }
  } | null
}

type SpotifyCredentials = {
  clientId: string
  clientSecret: string
  refreshToken: string
}

const NOT_PLAYING: Readonly<NowPlaying> = { isPlaying: false }

// EXPLAIN: 只快取結果、不共用進行中的 Promise，Workers 上跨請求 await 別人發起的 I/O 可能會卡住
let tokenCache: { accessToken: string, expiresAt: number } | null = null
let resultCache: { value: NowPlaying, expiresAt: number } | null = null
let retryAfter = 0

export default defineEventHandler(async (event): Promise<NowPlaying> => {
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const { spotifyClientId, spotifyClientSecret, spotifyRefreshToken } = useRuntimeConfig(event)
  if (!spotifyClientId || !spotifyClientSecret || !spotifyRefreshToken) return NOT_PLAYING

  if (resultCache && Date.now() < resultCache.expiresAt) return resultCache.value

  try {
    const value = await getNowPlaying({
      clientId: spotifyClientId,
      clientSecret: spotifyClientSecret,
      refreshToken: spotifyRefreshToken,
    })
    resultCache = { value, expiresAt: Date.now() + RESULT_CACHE_MS }
    return value
  }
  catch (err) {
    console.error('[Spotify now-playing] request error:', err)
    return NOT_PLAYING
  }
})

async function getNowPlaying(credentials: SpotifyCredentials): Promise<NowPlaying> {
  const accessToken = await getValidAccessToken(credentials)
  if (!accessToken) return NOT_PLAYING

  const res = await fetch(SPOTIFY_CURRENTLY_PLAYING_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  // 204：目前沒有任何播放中的裝置
  if (res.status === 204) return NOT_PLAYING

  if (!res.ok) {
    // token 被撤銷或提早失效時清掉快取，下一次輪詢會重新換一組
    if (res.status === 401) tokenCache = null
    console.error('[Spotify now-playing] currently-playing failed:', res.status, await res.text())
    return NOT_PLAYING
  }

  const playback = (await res.json()) as SpotifyCurrentlyPlaying
  const item = playback.item
  // podcast episode 沒有 artists，視為沒在聽歌
  if (!item?.artists?.length) return NOT_PLAYING

  return {
    isPlaying: playback.is_playing,
    title: item.name,
    artist: item.artists[0]?.name,
    url: item.external_urls?.spotify,
  }
}

async function getValidAccessToken(credentials: SpotifyCredentials): Promise<string | null> {
  const now = Date.now()
  if (tokenCache && now < tokenCache.expiresAt - TOKEN_EXPIRY_BUFFER_MS) {
    return tokenCache.accessToken
  }
  if (now < retryAfter) return null

  return refreshAccessToken(credentials)
}

async function refreshAccessToken(credentials: SpotifyCredentials): Promise<string | null> {
  const { clientId, clientSecret, refreshToken } = credentials
  try {
    const res = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    })
    if (!res.ok) {
      retryAfter = Date.now() + TOKEN_RETRY_COOLDOWN_MS
      console.error('[Spotify now-playing] refresh failed:', res.status, await res.text())
      return null
    }

    const data = (await res.json()) as SpotifyTokenResponse
    tokenCache = {
      accessToken: data.access_token,
      expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    }
    return tokenCache.accessToken
  }
  catch (err) {
    retryAfter = Date.now() + TOKEN_RETRY_COOLDOWN_MS
    console.error('[Spotify now-playing] refresh error:', err)
    return null
  }
}

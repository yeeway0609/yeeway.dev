import type { LibraryType } from '#shared/utils/constants'

export type LibraryItem = {
  notionId: string
  title: string
  type: LibraryType
  rating: number
  imageUrl: string | null
  /** ISO 日曆日期字串（如 TMDB `2011-04-17`） */
  releaseDate: string | null
  externalUrl: string | null
}

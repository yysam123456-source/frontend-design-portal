import { FALLBACK_CATEGORIES, type AstraCategory } from './data'

export const CATEGORY_META_MAP: Record<string, AstraCategory> = Object.fromEntries(
  FALLBACK_CATEGORIES.map((c) => [c.id, c])
)
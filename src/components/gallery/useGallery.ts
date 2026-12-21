import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  enrichWorks,
  hasPreviewImage,
  loadGalleryData,
  selectWeeklyPicks,
  type GalleryData,
  type Work,
} from './data'
import { buildLiveWork, LIVE_SHOWCASES } from './LiveShowcases'

/* ───────────────────────────────────────────── persisted preferences */

function readStored<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeStored(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage can be disabled — preferences are a progressive enhancement */
  }
}

export function usePersistentState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => readStored(key, fallback))
  useEffect(() => {
    writeStored(key, value)
  }, [key, value])
  return [value, setValue] as const
}

/* ───────────────────────────────────────────── curated thematic collections */

export interface ThematicCollection {
  id: string
  title: string
  blurb: string
  color: string
  match: (work: Work) => boolean
}

export const THEMATIC_COLLECTIONS: ThematicCollection[] = [
  {
    id: 'spatial-worlds',
    title: 'Spatial Worlds',
    blurb: 'Browser-native 3D scenes, architecture and real-time renderers.',
    color: '#34d399',
    match: (w) => w.cat8 === '3d',
  },
  {
    id: 'playable',
    title: 'Playable & Interactive',
    blurb: 'Games, toys and experiments made to be played with.',
    color: '#fb7185',
    match: (w) => w.cat8 === 'games',
  },
  {
    id: 'motion-studies',
    title: 'Motion Studies',
    blurb: 'Animation, film and kinetic type — moving work with rhythm.',
    color: '#f59e0b',
    match: (w) => w.cat8 === 'motion' || w.cat8 === 'audio' || w.cat8 === 'visuals',
  },
  {
    id: 'ai-builders',
    title: "AI Builders' Playground",
    blurb: 'Prompts, recipes and agent workflows you can reproduce.',
    color: '#a78bfa',
    match: (w) => Boolean(w.lenses?.includes('builder')),
  },
  {
    id: 'generative-ui',
    title: 'Generative UI & Agents',
    blurb: 'Interfaces, design systems and tools that ship a real idea.',
    color: '#38bdf8',
    match: (w) => w.cat8 === 'web' || w.cat8 === 'agents',
  },
  {
    id: 'data-and-systems',
    title: 'Data & Systems',
    blurb: 'Maps, archives and information spaces made spatial.',
    color: '#818cf8',
    match: (w) => w.cat8 === 'dataviz' || Boolean(w.themes?.includes('Science & Tech')),
  },
  {
    id: 'type-and-ascii',
    title: 'Type, Print & ASCII',
    blurb: 'Typography-first craft, ASCII sculpture and editorial layout.',
    color: '#22d3ee',
    match: (w) => Boolean(w.themes?.includes('Editorial & Type')) || /ascii/i.test(w.title),
  },
  {
    id: 'runnable',
    title: 'Runnable LIVE',
    blurb: 'Original FXLab demos running natively inside the gallery.',
    color: '#ff6a3d',
    match: (w) => w.kind === 'live',
  },
]

/* ───────────────────────────────────────────── shared gallery data hook */

export const LENS_IDS = ['explore', 'designer', 'builder', 'code'] as const
export type LensId = (typeof LENS_IDS)[number]

const WINDOW_START = '2026-12-10'

export function useGallery() {
  const [data, setData] = useState<GalleryData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    setError(null)
    ;(async () => {
      try {
        const result = await loadGalleryData()
        if (alive) setData(result)
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : String(err))
      }
    })()
    return () => {
      alive = false
    }
  }, [tick])

  const works = useMemo<Work[]>(() => {
    if (!data) return []
    const stackLabels = new Map(data.astraMeta.stacks.map((s) => [s.id, s.label]))
    const live = LIVE_SHOWCASES.map((entry, i) => buildLiveWork(entry, i, stackLabels))
    const all = [...live, ...data.curated, ...data.astraWorks]
    return enrichWorks(all, data)
  }, [data])

  const byKey = useMemo(() => new Map(works.map((w) => [w.key, w])), [works])

  const weeklyPicks = useMemo(() => {
    if (!data || works.length === 0) return []
    const picks = selectWeeklyPicks(data.editorial, byKey, 12)
    // Mark picks so cards and lists remain consistent everywhere.
    for (const p of picks) p.editorPick = true
    return picks
  }, [data, works, byKey])

  const pickKeys = useMemo(() => new Set(weeklyPicks.map((p) => p.key)), [weeklyPicks])

  /** New & Rising: recent work with real previews and strong community traction. */
  const newRising = useMemo(() => {
    if (works.length === 0) return []
    const scored = works
      .filter(
        (w) =>
          w.kind === 'work' &&
          hasPreviewImage(w) &&
          !pickKeys.has(w.key) &&
          (w.posted ?? '') >= WINDOW_START
      )
      .map((w) => {
        const likes = w.likes ?? 0
        const score =
          (w.qualityScore ?? 0) * 0.55 + Math.log10(likes + 1) * 18 + (w.animated ? 8 : 0)
        return { w, score }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 24)
    const set = new Set(scored.map((x) => x.w.key))
    for (const w of works) w.rising = set.has(w.key)
    return scored.slice(0, 10).map((x) => x.w)
  }, [works, pickKeys])

  /** Deep Cuts: high-quality preview-ready works tucked below the top ranks. */
  const deepCuts = useMemo(() => {
    if (works.length === 0) return []
    const pool = works.filter((w) => {
      if (w.kind !== 'work' || !hasPreviewImage(w) || pickKeys.has(w.key)) return false
      const isHiddenGem =
        w.collection === 'astra' ? w.rank > 120 : w.rank > 12
      return isHiddenGem && (w.qualityScore ?? 0) >= 50
    })
    const seenCat = new Map<string, number>()
    const out: Work[] = []
    for (const w of pool.sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0))) {
      const cat = w.cat8 ?? 'visuals'
      if ((seenCat.get(cat) ?? 0) >= 2) continue
      out.push(w)
      seenCat.set(cat, (seenCat.get(cat) ?? 0) + 1)
      if (out.length >= 10) break
    }
    return out
  }, [works, pickKeys])

  /** Medium cards for the home page and /collections. */
  const mediumStats = useMemo(() => {
    if (!data) return []
    const stats = data.taxonomy.categories.map((cat) => {
      const list = works.filter((w) => w.cat8 === cat.id)
      const covers = list
        .filter((w) => hasPreviewImage(w))
        .sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0))
        .slice(0, 3)
      return { ...cat, count: list.length, covers }
    })
    return stats
  }, [data, works])

  const liveWorks = useMemo(() => works.filter((w) => w.kind === 'live'), [works])
  const totalCount = works.length
  const loading = !data && !error
  const collections = data?.index.collections ?? []

  const retry = useCallback(() => {
    setError(null)
    setTick((t) => t + 1)
  }, [])

  return {
    data,
    error,
    loading,
    retry,
    works,
    byKey,
    weeklyPicks,
    pickKeys,
    newRising,
    deepCuts,
    mediumStats,
    liveWorks,
    totalCount,
    collections,
  }
}

/* ───────────────────────────────────────────── personalisation */

export function usePersonalization(works: Work[], weeklyPicks: Work[]) {
  const [lens, setLens] = usePersistentState<LensId>('fxlab:lens', 'explore')
  const [favoriteKeys, setFavoriteKeys] = usePersistentState<string[]>('fxlab:favorites', [])
  const [recentKeys, setRecentKeys] = usePersistentState<string[]>('fxlab:recent', [])

  const favorites = useMemo(
    () => favoriteKeys.map((k) => works.find((w) => w.key === k)).filter((w): w is Work => Boolean(w)),
    [favoriteKeys, works]
  )

  const toggleFavorite = useCallback(
    (key: string) => {
      setFavoriteKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [key, ...prev].slice(0, 200)))
    },
    [setFavoriteKeys]
  )

  const recordRecent = useCallback(
    (key: string) => {
      setRecentKeys((prev) => [key, ...prev.filter((k) => k !== key)].slice(0, 24))
    },
    [setRecentKeys]
  )

  /** Based entirely on local signals: saved + recently viewed categories, themes and lenses. */
  const forYou = useMemo(() => {
    if (works.length === 0) return []
    const signalKeys = Array.from(new Set([...favoriteKeys, ...recentKeys]))
    const pickSetAll = new Set(weeklyPicks.map((p) => p.key))
    if (signalKeys.length === 0) {
      // Starter feed for the active lens — never a copy of the editor picks.
      return works
        .filter((w) => hasPreviewImage(w) && !pickSetAll.has(w.key))
        .map((w) => ({
          w,
          s:
            (lens !== 'explore' && w.lenses?.includes(lens) ? 30 : 0) +
            (w.qualityScore ?? 0) * 0.6 +
            (w.animated ? 6 : 0),
        }))
        .sort((a, b) => b.s - a.s)
        .slice(0, 8)
        .map((x) => x.w)
    }
    const seeds = signalKeys
      .map((k) => works.find((w) => w.key === k))
      .filter((w): w is Work => Boolean(w))
    const catWeight = new Map<string, number>()
    const themeWeight = new Map<string, number>()
    const lensWeight = new Map<string, number>()
    seeds.forEach((s, i) => {
      const weight = i < 4 ? 3 : 1.5
      catWeight.set(s.cat8 ?? '', (catWeight.get(s.cat8 ?? '') ?? 0) + weight)
      for (const t of s.themes ?? []) themeWeight.set(t, (themeWeight.get(t) ?? 0) + weight)
      for (const l of s.lenses ?? []) lensWeight.set(l, (lensWeight.get(l) ?? 0) + weight * 0.4)
    })
    const signalSet = new Set(signalKeys)
    const pickSet = pickSetAll
    return works
      .filter((w) => hasPreviewImage(w) && !signalSet.has(w.key) && !pickSet.has(w.key))
      .map((w) => {
        let s = 0
        s += (catWeight.get(w.cat8 ?? '') ?? 0) * 9
        for (const t of w.themes ?? []) s += (themeWeight.get(t) ?? 0) * 4
        for (const l of w.lenses ?? []) s += lensWeight.get(l) ?? 0
        if (lens !== 'explore' && w.lenses?.includes(lens)) s += 4
        s += (w.qualityScore ?? 0) * 0.35
        return { w, s }
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, 8)
      .map((x) => x.w)
  }, [works, favoriteKeys, recentKeys, weeklyPicks, lens])

  return {
    lens,
    setLens,
    favoriteKeys,
    favorites,
    toggleFavorite,
    recentKeys,
    recordRecent,
    forYou,
  }
}

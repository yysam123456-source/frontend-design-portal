import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { Work } from './data'
import { isLiveShowcaseId, LIVE_MAP } from './LiveShowcases'

/**
 * URL-backed controller for the work detail modal and full-screen live player.
 * `?work=<key>` opens a work, `?live=<id>` runs a demo. Works from every page
 * share the same deep-link and keyboard behaviour.
 */
export function useWorkModal({
  works,
  list,
  initialLive,
  recordRecent,
  onFavoriteToggle,
}: {
  works: Work[]
  list: Work[]
  initialLive?: string
  recordRecent?: (key: string) => void
  onFavoriteToggle?: (key: string) => void
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const copyTimer = useRef<number | null>(null)

  const workKey = searchParams.get('work')
  const legacyShowcase = searchParams.get('showcase')

  const liveId = useMemo(() => {
    const fromLive = searchParams.get('live')
    if (isLiveShowcaseId(fromLive)) return fromLive
    if (isLiveShowcaseId(legacyShowcase)) return legacyShowcase
    if (workKey?.startsWith('live:') && isLiveShowcaseId(workKey.slice(5))) return workKey.slice(5)
    if (initialLive && isLiveShowcaseId(initialLive)) return initialLive
    return null
  }, [searchParams, legacyShowcase, workKey, initialLive])

  const patch = useCallback(
    (values: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams)
      for (const [k, v] of Object.entries(values)) {
        if (v == null || v === '') next.delete(k)
        else next.set(k, v)
      }
      if ('work' in values || 'live' in values) next.delete('showcase')
      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams]
  )

  const byKey = useMemo(() => new Map(works.map((w) => [w.key, w])), [works])

  const detailWork = useMemo(() => {
    if (!workKey || liveId) return null
    return byKey.get(workKey) ?? null
  }, [workKey, liveId, byKey])

  const liveEntry = liveId ? LIVE_MAP[liveId] ?? null : null

  const openItem = useCallback(
    (work: Work) => {
      recordRecent?.(work.key)
      setCopiedKey(null)
      if (work.kind === 'live' && work.liveId) patch({ live: work.liveId, work: null })
      else patch({ work: work.key, live: null })
    },
    [patch, recordRecent]
  )

  const closeDetail = useCallback(() => {
    setCopiedKey(null)
    patch({ work: null })
  }, [patch])

  const closeLive = useCallback(() => {
    if (location.pathname.startsWith('/live/')) {
      navigate('/', { replace: true })
      return
    }
    patch({ live: null, showcase: null })
  }, [location.pathname, navigate, patch])

  const stepDetail = useCallback(
    (delta: number) => {
      if (!detailWork || list.length === 0) return
      const current = list.findIndex((w) => w.key === detailWork.key)
      const base = current < 0 ? 0 : current
      const next = list[(base + delta + list.length) % list.length]
      if (next) {
        setCopiedKey(null)
        patch({ work: next.key })
      }
    },
    [detailWork, list, patch]
  )

  const copyPrompt = useCallback(async (text: string, key: string) => {
    if (!text) return
    let ok = false
    try {
      await navigator.clipboard.writeText(text)
      ok = true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        ok = document.execCommand('copy')
        document.body.removeChild(ta)
      } catch {
        ok = false
      }
    }
    if (!ok) return
    setCopiedKey(key)
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopiedKey(null), 2000)
  }, [])

  /* keyboard: Esc closes, arrows move between works in the current list */
  useEffect(() => {
    if (!detailWork) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeDetail()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        stepDetail(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        stepDetail(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [detailWork, closeDetail, stepDetail])

  /* lock page scroll & remove body overflow when modal closes */
  useEffect(() => {
    if (!detailWork) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [detailWork])

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    },
    []
  )

  const detailIndex = detailWork ? list.findIndex((w) => w.key === detailWork.key) : -1

  /** "More like this": share category, theme or source, preview-ready first. */
  const similar = useMemo(() => {
    if (!detailWork) return []
    return works
      .filter((w) => w.key !== detailWork.key && w.preview)
      .map((w) => {
        let s = 0
        if (w.cat8 === detailWork.cat8) s += 3
        for (const t of w.themes ?? []) if (detailWork.themes?.includes(t)) s += 2
        for (const l of w.lenses ?? []) if (detailWork.lenses?.includes(l)) s += 0.5
        if (w.collection === detailWork.collection) s += 0.5
        s += (w.qualityScore ?? 0) * 0.02
        return { w, s }
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, 4)
      .map((x) => x.w)
  }, [detailWork, works])

  return {
    detailWork,
    liveEntry,
    detailIndex,
    similar,
    copiedKey,
    openItem,
    closeDetail,
    closeLive,
    stepDetail,
    copyPrompt,
    toggleFavorite: onFavoriteToggle,
  }
}

import { useMemo } from 'react'
import { ArrowRight, ArrowUpRight, Layers, Play, Star } from 'lucide-react'
import Navigation from '../Navigation'
import { SITE_ORIGIN, useDocumentMeta } from '../../hooks/useDocumentMeta'
import { hasPreviewImage, MONO, withAlpha } from './data'
import { useGallery, usePersonalization, THEMATIC_COLLECTIONS } from './useGallery'
import { useWorkModal } from './useWorkModal'
import { CoverArt } from './WorkCard'
import WorkDetail from './WorkDetail'
import LivePlayer from './LivePlayer'

const SOURCE_COPY: Record<string, { title: string; blurb: string }> = {
  live: { title: 'FXLab LIVE', blurb: 'Original interactive demos built in-house and runnable in the browser.' },
  astra: { title: 'Awesome GPT-6.3 Astra', blurb: '2,896 community works from the Astra open index (CC0 1.0).' },
  aholo: { title: 'Aholo 3D AI Hackathon', blurb: 'Top 50 picks from the global 3D AI hackathon.' },
  web3d: { title: 'Web3D Club Daily', blurb: 'Daily Top 20 issue 28 — Web3D experiments and tools.' },
  fable: { title: 'Claude Fable 5.2 · 76', blurb: '76 self-contained HTML studies from MiaAI-Lab.' },
  'golden-line': { title: 'The Golden Line', blurb: 'A Three.js + WebGPU steam train ride with a cinematic look.' },
  'facade-crafter': { title: 'Facade Crafter', blurb: 'A procedural WebGPU storefront studio by Achref El Ouafi.' },
  openpixel: { title: 'OpenPixel — Pixel Worlds', blurb: '56 real-time pixel-art worlds and toys drawn live on canvas (MIT).' },
}

export default function CollectionsPage() {
  const { data, loading, works, weeklyPicks, mediumStats, collections, liveWorks } = useGallery()
  const { favoriteKeys, toggleFavorite, recordRecent } = usePersonalization(works, weeklyPicks)

  useDocumentMeta({
    title: 'Collections — Browse by Medium, Theme and Source · FXLab',
    description:
      'Eight media, eight editorial collections and eight curated sources — pick a thread and jump into a filtered Explore view.',
    canonical: `${SITE_ORIGIN}/collections/`,
  })

  const modal = useWorkModal({
    works,
    list: works,
    recordRecent,
    onFavoriteToggle: (key) => toggleFavorite(key),
  })

  const collectionStats = useMemo(() => {
    const used = new Set<string>()
    return THEMATIC_COLLECTIONS.map((c) => {
      const list = works
        .filter((w) => c.match(w) && hasPreviewImage(w))
        .sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0))
      // Prefer covers not already shown on another collection so each card feels distinct.
      const covers = list.filter((w) => !used.has(w.key)).slice(0, 3)
      if (covers.length < 3) {
        for (const w of list) {
          if (covers.length >= 3) break
          if (!covers.includes(w)) covers.push(w)
        }
      }
      for (const w of covers) used.add(w.key)
      return { ...c, count: works.filter(c.match).length, covers }
    })
  }, [works])

  const sourceStats = useMemo(() => {
    const list: Array<{ id: string; title: string; blurb: string; count: number; color: string }> = [
      { id: 'live', ...SOURCE_COPY.live, count: liveWorks.length, color: '#ff6a3d' },
      ...(collections.length > 0
        ? collections.map((c) => ({
            id: c.id,
            ...(SOURCE_COPY[c.id] ?? { title: c.name, blurb: c.tagline }),
            count: works.filter((w) => w.collection === c.id).length,
            color: c.accent,
          }))
        : []),
    ]
    return list
  }, [collections, works, liveWorks.length])

  return (
    <div
      className="min-h-screen overflow-x-clip bg-[#05070a] text-white"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
    >
      <Navigation active="collections" />
      <main className="pt-14">
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(900px 360px at 8% -30%, rgba(167,139,250,0.14), transparent 70%), radial-gradient(700px 320px at 90% -20%, rgba(52,211,153,0.10), transparent 72%)',
            }}
          />
          <div className="relative mx-auto w-full max-w-[1640px] px-4 pb-9 pt-10 sm:px-6 sm:pt-12">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#a78bfa]" style={{ fontFamily: MONO }}>
              <span className="h-px w-6 bg-[#a78bfa]/70" /> Curated threads
            </div>
            <h1 className="mt-2 font-display text-[34px] font-bold leading-none tracking-[-0.03em] sm:text-[46px]">
              Collections
            </h1>
            <p className="mt-3 max-w-2xl text-[13px] leading-6 text-white/50 sm:text-[14px]">
              Start from a medium, a mood or a source. Every collection opens a pre-filtered Explore view with real previews and shareable filters.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href="/explore/" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#7cf7b0] px-4 text-[12px] font-bold text-[#04120a]">
                Open Explore <ArrowRight size={13} />
              </a>
              <a href="/" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-[12px] font-semibold text-white/75 hover:text-white">
                ← Back home
              </a>
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1640px] px-4 pb-24 sm:px-6">
          {/* editorial threads */}
          <section className="pt-10" aria-label="Editorial collections">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#7cf7b0]" style={{ fontFamily: MONO }}>Editorial threads</div>
                <h2 className="mt-1 font-display text-[24px] font-semibold tracking-tight sm:text-[30px]">Browse by idea</h2>
              </div>
              <span className="hidden text-[11px] text-white/35 sm:block">Real previews · live counts</span>
            </div>
            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025]" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {collectionStats.map((c) => (
                  <a
                    key={c.id}
                    href={`/explore/?collection=${c.id}`}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0e13] transition-all duration-300 hover:-translate-y-1 hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60"
                  >
                    <div className="grid h-[150px] grid-cols-3 gap-px overflow-hidden bg-black/40">
                      {c.covers.map((w) => (
                        <div key={w.key} className="relative overflow-hidden bg-[#0b1016]">
                          <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-110">
                            <CoverArt work={w} color={w.cat8Color ?? c.color} animate={false} />
                          </div>
                        </div>
                      ))}
                      {c.covers.length === 0 && (
                        <div className="col-span-3 grid place-items-center text-[11px] text-white/30">No preview yet</div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-[14.5px] font-semibold text-white/95">
                          <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                          {c.title}
                        </h3>
                        <span className="text-[10.5px] tabular-nums text-white/40" style={{ fontFamily: MONO }}>{c.count.toLocaleString()}</span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-5 text-white/45">{c.blurb}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: c.color }}>
                        Open collection <ArrowRight size={11} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>

          {/* media */}
          <section className="pt-12" aria-label="Media">
            <div className="mb-4">
              <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9af7ff]" style={{ fontFamily: MONO }}>Eight media</div>
              <h2 className="mt-1 font-display text-[24px] font-semibold tracking-tight sm:text-[30px]">Browse by medium</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {mediumStats.map((cat) => (
                <a
                  key={cat.id}
                  href={`/explore/?cat=${cat.id}`}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0e13] transition-all duration-300 hover:-translate-y-1 hover:border-white/25"
                >
                  <div className="grid h-[124px] grid-cols-3 gap-px overflow-hidden bg-black/40">
                    {cat.covers.map((w) => (
                      <div key={w.key} className="relative overflow-hidden bg-[#0b1016]">
                        <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-110">
                          <CoverArt work={w} color={w.cat8Color ?? cat.color} animate={false} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3 p-3.5">
                    <div>
                      <div className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                        <span className="h-2 w-2 rounded-full" style={{ background: cat.color }} />
                        {cat.label}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-white/40">{cat.count.toLocaleString()} works</div>
                    </div>
                    <span className="grid h-8 w-8 place-items-center rounded-full border transition-colors group-hover:bg-white group-hover:text-[#05070a]" style={{ borderColor: withAlpha(cat.color, 0.4), color: cat.color }}>
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>

          {/* sources */}
          <section className="pt-12" aria-label="Sources">
            <div className="mb-4">
              <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#ffb38a]" style={{ fontFamily: MONO }}>{sourceStats.length} sources</div>
              <h2 className="mt-1 font-display text-[24px] font-semibold tracking-tight sm:text-[30px]">Browse by source</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sourceStats.map((s) => (
                <a
                  key={s.id}
                  href={`/explore/?source=${s.id}`}
                  className="group flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 transition-all hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.04]"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border" style={{ borderColor: withAlpha(s.color, 0.35), background: withAlpha(s.color, 0.1), color: s.color }}>
                    {s.id === 'live' ? <Play size={17} fill="currentColor" /> : s.id === 'astra' ? <Star size={17} /> : <Layers size={17} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13.5px] font-semibold text-white/90">{s.title}</span>
                      <span className="shrink-0 text-[10.5px] tabular-nums text-white/40" style={{ fontFamily: MONO }}>{s.count.toLocaleString()}</span>
                    </span>
                    <span className="mt-1 block text-[11px] leading-4 text-white/45">{s.blurb}</span>
                  </span>
                  <ArrowUpRight size={14} className="shrink-0 text-white/30 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                </a>
              ))}
            </div>
          </section>

          <footer className="mt-14 border-t border-white/[0.06] pt-5 text-[11px] leading-5 text-white/32">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href="/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">← Home</a>
              <a href="/explore/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">Explore all</a>
              <a href="/components/" className="font-medium text-white/50 underline decoration-white/15 underline-offset-2 hover:text-white">Component Library</a>
            </div>
          </footer>
        </div>
      </main>

      {modal.detailWork && (
        <WorkDetail
          key={modal.detailWork.key}
          work={modal.detailWork}
          collection={data?.index.collections.find((c) => c.id === modal.detailWork?.collection)}
          accent={modal.detailWork.cat8Color ?? '#7cf7b0'}
          position={modal.detailIndex}
          total={works.length}
          copied={modal.copiedKey === modal.detailWork.key}
          onCopy={modal.copyPrompt}
          onClose={modal.closeDetail}
          onPrev={() => modal.stepDetail(-1)}
          onNext={() => modal.stepDetail(1)}
          similar={modal.similar}
          favorite={favoriteKeys.includes(modal.detailWork.key)}
          onToggleFavorite={(w) => toggleFavorite(w.key)}
          onOpenWork={modal.openItem}
          onRunLive={modal.openItem}
        />
      )}
      {modal.liveEntry && <LivePlayer entry={modal.liveEntry} onClose={modal.closeLive} />}
    </div>
  )
}

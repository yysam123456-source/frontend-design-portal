import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Heart,
  X as XIcon,
} from 'lucide-react'
import {
  formatCompact,
  formatDate,
  hostHint,
  MONO,
  withAlpha,
  type CollectionMeta,
  type RawLink,
  type Work,
} from './data'
import { CoverArt, FORM_ORDER, FormBadge, LinkIcon } from './WorkCard'

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-[11.5px]">
      <span className="shrink-0 text-white/35">{label}</span>
      <span className="min-w-0 text-right text-white/70">{children}</span>
    </div>
  )
}

export default function WorkDetail({
  work,
  collection,
  accent,
  position,
  total,
  copied,
  onCopy,
  onClose,
  onPrev,
  onNext,
}: {
  work: Work
  collection: CollectionMeta | undefined
  accent: string
  position: number
  total: number
  copied: boolean
  onCopy: (text: string, key: string) => void
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}) {
  const [videoFailed, setVideoFailed] = useState(false)
  const color = work.categoryColor ?? accent
  const showVideo = Boolean(work.video) && !videoFailed
  const badges = [...work.forms].sort((a, b) => FORM_ORDER.indexOf(a) - FORM_ORDER.indexOf(b))

  // external links: dedupe by URL, keep label order; add Astra's post + recipe
  const orderedLinks = useMemo(() => {
    const list: RawLink[] = [...work.links]
    if (work.recipe) list.push({ label: 'Recipe', url: work.recipe })
    if (work.post) list.push({ label: 'Original post · X', url: work.post })
    const seen = new Set<string>()
    return list.filter((l) => {
      if (!l.url || seen.has(l.url)) return false
      seen.add(l.url)
      return true
    })
  }, [work])

  const duplicateLabels = useMemo(() => {
    const counts = new Map<string, number>()
    for (const l of orderedLinks) counts.set(l.label, (counts.get(l.label) ?? 0) + 1)
    return counts
  }, [orderedLinks])

  const primaryIdx = orderedLinks.findIndex((l) => l.label === 'Demo')

  return (
    <div
      className="fixed inset-0 z-[160] overflow-y-auto overscroll-contain bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={work.title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flex min-h-full items-start justify-center p-0 sm:p-6">
        <div
          className="relative my-0 w-full max-w-5xl overflow-hidden border border-white/10 bg-[#070a0f] shadow-[0_30px_120px_rgba(0,0,0,0.7)] sm:my-2 sm:rounded-3xl"
          onMouseDown={(event) => event.stopPropagation()}
        >
          {/* media */}
          <div className="relative aspect-video max-h-[58vh] w-full overflow-hidden bg-black">
            {showVideo ? (
              <video
                key={work.key}
                src={work.video}
                poster={work.cover}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-contain"
                onError={() => setVideoFailed(true)}
              />
            ) : (
              <CoverArt work={work} color={color} large />
            )}

            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/70 to-transparent" />

            <div className="absolute left-4 top-4 flex flex-wrap items-center gap-1.5">
              <span
                className="rounded-md border border-white/15 bg-black/60 px-2 py-1 text-[10px] font-semibold tracking-[0.12em] text-white/85 backdrop-blur-md"
                style={{ fontFamily: MONO }}
              >
                #{work.rank}
              </span>
              {collection && (
                <span
                  className="rounded-md border px-2 py-1 text-[10px] font-semibold tracking-[0.08em] backdrop-blur-md"
                  style={{
                    borderColor: withAlpha(accent, 0.4),
                    background: withAlpha(accent, 0.16),
                    color: accent,
                  }}
                >
                  {collection.short}
                </span>
              )}
              {work.editorPick && (
                <span className="rounded-md border border-amber-200/40 bg-amber-300/20 px-2 py-1 text-[10px] font-semibold text-amber-100 backdrop-blur-md">
                  Editor's Pick
                </span>
              )}
            </div>

            <div className="absolute right-3 top-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous work"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/60 text-white/75 backdrop-blur-md transition-colors hover:bg-white/15 hover:text-white"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next work"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/60 text-white/75 backdrop-blur-md transition-colors hover:bg-white/15 hover:text-white"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/60 text-white/80 backdrop-blur-md transition-colors hover:bg-white/15 hover:text-white"
              >
                <XIcon size={16} />
              </button>
            </div>

            {position >= 0 && (
              <div
                className="pointer-events-none absolute bottom-3 right-3 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[10px] tracking-[0.12em] text-white/55 backdrop-blur-md"
                style={{ fontFamily: MONO }}
              >
                {position + 1} / {total}
              </div>
            )}
          </div>

          {/* body */}
          <div className="grid gap-7 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
            <div className="min-w-0">
              {badges.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {badges.map((badge) => (
                    <FormBadge key={badge} form={badge} />
                  ))}
                </div>
              )}
              <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white sm:text-[26px]">
                {work.title}
              </h2>
              {work.titleAlt && (
                <p className="mt-1.5 text-[12.5px] text-white/[0.42]">{work.titleAlt}</p>
              )}

              <div className="mt-4 space-y-2.5">
                <p className="text-[13.5px] leading-7 text-white/[0.76]">{work.summary}</p>
                {work.summaryAlt && (
                  <p className="text-[12px] leading-6 text-white/[0.38]">{work.summaryAlt}</p>
                )}
              </div>

              {work.authorSays.length > 0 && (
                <section className="mt-6">
                  <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                    Author says
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {work.authorSays.map((said, index) => (
                      <li
                        key={index}
                        className="rounded-r-lg border-l-2 py-1.5 pl-3 pr-3 text-[12.5px] leading-5 text-white/70"
                        style={{
                          borderColor: withAlpha(color, 0.7),
                          background: withAlpha(color, 0.06),
                        }}
                      >
                        {said}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {work.note && (
                <section className="mt-6">
                  <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                    Editor's Note
                  </h3>
                  <p className="mt-2 text-[12.5px] leading-6 text-white/60">{work.note}</p>
                </section>
              )}

              {work.prompt && (
                <section className="mt-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                      Original Prompt
                    </h3>
                    <button
                      type="button"
                      onClick={() => onCopy(work.prompt ?? '', work.key)}
                      className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-white/70 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
                    >
                      {copied ? (
                        <>
                          <Check size={12} className="text-[#7cf7b0]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={12} /> Copy prompt
                        </>
                      )}
                    </button>
                  </div>
                  <pre
                    className="mt-2.5 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-black/45 p-4 text-[12px] leading-relaxed text-[#d9ffe8]/85"
                    style={{ fontFamily: MONO }}
                  >
                    {work.prompt}
                  </pre>
                </section>
              )}

              {(work.stacks.length > 0 || work.tools.length > 0 || (work.members && work.members.length > 0)) && (
                <section className="mt-6 flex flex-wrap gap-1.5">
                  {work.team && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/65">
                      Team · {work.team}
                    </span>
                  )}
                  {work.members?.map((member) => (
                    <span
                      key={member}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/55"
                    >
                      {member}
                    </span>
                  ))}
                  {work.stacks.map((stack) => (
                    <span
                      key={stack}
                      className="rounded-full border px-2.5 py-1 text-[11px]"
                      style={{
                        borderColor: withAlpha(color, 0.28),
                        background: withAlpha(color, 0.08),
                        color: withAlpha(color, 0.95),
                      }}
                    >
                      {stack}
                    </span>
                  ))}
                  {work.tools.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/50"
                    >
                      {tool}
                    </span>
                  ))}
                </section>
              )}
            </div>

            {/* sidebar */}
            <aside className="min-w-0 space-y-5">
              <section>
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                  Links
                </h3>
                <div className="mt-2.5 space-y-2">
                  {orderedLinks.map((link, index) => {
                    const primary = index === primaryIdx
                    return (
                      <a
                        key={`${link.label}-${link.url}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-[12.5px] font-medium transition-colors ${
                          primary
                            ? 'border-transparent'
                            : 'border-white/12 bg-white/[0.03] text-white/80 hover:border-white/30 hover:bg-white/[0.08] hover:text-white'
                        }`}
                        style={primary ? { background: accent, color: '#05100a' } : undefined}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <LinkIcon label={link.label} size={14} />
                          <span className="truncate">
                            {link.label}
                            {(duplicateLabels.get(link.label) ?? 0) > 1 ? ` · ${hostHint(link.url)}` : ''}
                          </span>
                        </span>
                        <ArrowUpRight
                          size={14}
                          className="shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                      </a>
                    )
                  })}
                  {orderedLinks.length === 0 && (
                    <p className="rounded-xl border border-dashed border-white/10 px-3.5 py-3 text-[11.5px] leading-5 text-white/40">
                      This work has no public link yet; only the original post and metadata are kept.
                    </p>
                  )}
                </div>
              </section>

              {(work.views != null || work.likes != null || work.posted) && (
                <section className="grid grid-cols-3 gap-2">
                  {work.views != null && (
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                      <div className="flex items-center gap-1 text-[10px] text-white/35">
                        <Eye size={11} /> Views
                      </div>
                      <div className="mt-1 text-[15px] font-semibold text-white/85" style={{ fontFamily: MONO }}>
                        {formatCompact(work.views)}
                      </div>
                    </div>
                  )}
                  {work.likes != null && (
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                      <div className="flex items-center gap-1 text-[10px] text-white/35">
                        <Heart size={11} /> Likes
                      </div>
                      <div className="mt-1 text-[15px] font-semibold text-white/85" style={{ fontFamily: MONO }}>
                        {formatCompact(work.likes)}
                      </div>
                    </div>
                  )}
                  {work.posted && (
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                      <div className="text-[10px] text-white/35">Posted</div>
                      <div className="mt-1 text-[13px] font-semibold text-white/85" style={{ fontFamily: MONO }}>
                        {formatDate(work.posted)}
                      </div>
                    </div>
                  )}
                </section>
              )}

              <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
                <div className="flex items-center gap-3">
                  <div
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[14px] font-bold text-black"
                    style={{ background: accent }}
                  >
                    {(work.author || '?').replace(/^@/, '').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-white/90">
                      {work.author || 'Anonymous'}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-white/40">
                      {work.authorUrl ? (
                        <a
                          href={work.authorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-white/75 hover:underline"
                        >
                          {work.handle || work.authorUrl}
                        </a>
                      ) : (
                        work.handle || collection?.source || ''
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 divide-y divide-white/[0.06] border-t border-white/[0.06] pt-1">
                  {collection && (
                    <MetaRow label="Collection">{collection.name}</MetaRow>
                  )}
                  {work.categoryLabel && (
                    <MetaRow label="Category">{work.categoryLabel}</MetaRow>
                  )}
                  <MetaRow label="Rank">#{work.rank}</MetaRow>
                  {work.posted && <MetaRow label="Posted">{formatDate(work.posted)}</MetaRow>}
                  {collection?.articleUrl && (
                    <MetaRow label="Source article">
                      <a
                        href={collection.articleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
                      >
                        Original WeChat article ↗
                      </a>
                    </MetaRow>
                  )}
                  {collection && (
                    <MetaRow label="Original source">
                      <a
                        href={collection.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
                      >
                        {collection.source} ↗
                      </a>
                    </MetaRow>
                  )}
                </div>
              </section>

              <p className="text-[10.5px] leading-5 text-white/30">
                Preview images are cached locally for reliable browsing; works, videos, prompts and other media remain the property of their original authors.
                {work.collection === 'astra' && ' Data from Awesome GPT-6.3 Astra (CC0 1.0).'}
              </p>
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}

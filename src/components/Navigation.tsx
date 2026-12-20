import { Code2, Layers, Search } from 'lucide-react'

export type NavPage = 'gallery' | 'components'

interface NavigationProps {
  active: NavPage
  /** Passed on the gallery page only: shows the search shortcut, clicking focuses the filter-bar search input */
  onSearch?: () => void
}

const navItems: Array<{ id: NavPage; href: string; label: string; sub: string }> = [
  { id: 'gallery', href: '/', label: 'GALLERY', sub: 'Works & Live' },
  { id: 'components', href: '/components/', label: 'COMPONENTS', sub: '6,425 UI' },
]

/**
 * Site-wide dark top bar shared by the gallery and the component library.
 * Fixed at the top (h-14 / 56px); page content offsets it with pt-14.
 */
export default function Navigation({ active, onSearch }: NavigationProps) {
  return (
    <nav className="fixed inset-x-0 top-0 z-[80] h-14 border-b border-white/[0.07] bg-[#05070a]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full w-full max-w-[1640px] items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href="/"
          aria-label="Frontend Gallery home"
          className="flex shrink-0 items-center gap-2 rounded-lg text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60"
        >
          <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#7cf7b0]/30 bg-[#7cf7b0]/10">
            <Layers className="h-4 w-4 text-[#7cf7b0]" />
          </span>
          <span className="font-display text-[13.5px] font-semibold tracking-tight sm:text-sm">
            Frontend Gallery
          </span>
          <span
            className="hidden rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] tracking-[0.16em] text-white/45 min-[420px]:inline"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }}
          >
            FXLAB
          </span>
        </a>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div
            className="flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.035] p-1"
            role="tablist"
            aria-label="Site navigation"
          >
            {navItems.map((item) => {
              const isActive = active === item.id
              return (
                <a
                  key={item.id}
                  href={item.href}
                  role="tab"
                  aria-selected={isActive}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10.5px] font-semibold tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 sm:px-3 sm:text-[11px] ${
                    isActive
                      ? 'bg-white text-[#05070a]'
                      : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`hidden text-[10px] font-medium tracking-normal sm:inline ${
                      isActive ? 'text-[#05070a]/60' : 'text-white/35'
                    }`}
                  >
                    {item.sub}
                  </span>
                </a>
              )
            })}
          </div>

          {onSearch && (
            <button
              type="button"
              onClick={onSearch}
              aria-label="Search the gallery (/ or Ctrl K)"
              className="flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-2.5 text-[11.5px] text-white/50 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 sm:px-3"
            >
              <Search size={14} />
              <span className="hidden lg:inline">Search 3,000+ works & demos</span>
              <kbd
                className="hidden rounded border border-white/15 bg-black/40 px-1.5 py-0.5 text-[9.5px] text-white/50 sm:inline"
                style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }}
              >
                /
              </kbd>
            </button>
          )}

          <a
            href="https://github.com/yysam123456-source/frontend-design-portal"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub repository"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60"
          >
            <Code2 className="h-4 w-4" />
          </a>
        </div>
      </div>
    </nav>
  )
}
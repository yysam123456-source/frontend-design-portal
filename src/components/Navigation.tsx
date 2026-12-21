import { Code2, Layers, Search } from 'lucide-react'

export type NavPage = 'gallery' | 'explore' | 'collections' | 'components'

interface NavigationProps {
  active: NavPage
  /** Passed on pages that own a search box: shows the shortcut and focuses it */
  onSearch?: () => void
}

const navItems: Array<{ id: NavPage; href: string; label: string; sub: string }> = [
  { id: 'gallery', href: '/', label: 'GALLERY', sub: 'Home' },
  { id: 'explore', href: '/explore/', label: 'EXPLORE', sub: '3,071 works' },
  { id: 'collections', href: '/collections/', label: 'COLLECTIONS', sub: '8 media' },
  { id: 'components', href: '/components/', label: 'COMPONENTS', sub: '6,425 UI' },
]

/**
 * Site-wide dark top bar shared by all top-level views.
 * Fixed at the top (h-14 / 56px); page content offsets it with pt-14.
 */
export default function Navigation({ active, onSearch }: NavigationProps) {
  return (
    <nav className="fixed inset-x-0 top-0 z-[80] h-14 border-b border-white/[0.07] bg-[#05070a]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-full w-full max-w-[1640px] items-center justify-between gap-1.5 px-2 min-[420px]:gap-2 sm:gap-3 sm:px-6">
        <a
          href="/"
          aria-label="Frontend Gallery home"
          className="flex shrink-0 items-center gap-2 rounded-lg text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60"
        >
          <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#7cf7b0]/30 bg-[#7cf7b0]/10">
            <Layers className="h-4 w-4 text-[#7cf7b0]" />
          </span>
          <span className="hidden font-display text-[13.5px] font-semibold tracking-tight min-[480px]:inline sm:text-sm">
            Frontend Gallery
          </span>
          <span
            className="hidden rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] tracking-[0.16em] text-white/45 min-[720px]:inline"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }}
          >
            FXLAB
          </span>
        </a>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div
            className="nav-scroll flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-full border border-white/10 bg-white/[0.035] p-1"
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
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-1.5 py-1.5 text-[9.5px] font-semibold tracking-[0.06em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 min-[420px]:px-2 min-[420px]:text-[10px] min-[420px]:tracking-[0.08em] sm:px-3 sm:text-[11px] ${
                    isActive
                      ? 'bg-white text-[#05070a]'
                      : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`hidden text-[10px] font-medium tracking-normal min-[1180px]:inline ${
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
              className="hidden h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-2.5 text-[11.5px] text-white/50 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 sm:flex sm:px-3 lg:hidden"
            >
              <Search size={14} />
              <kbd
                className="rounded border border-white/15 bg-black/40 px-1.5 py-0.5 text-[9.5px] text-white/50"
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
            className="hidden h-8 w-8 shrink-0 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cf7b0]/60 min-[420px]:grid sm:h-9 sm:w-9"
          >
            <Code2 className="h-4 w-4" />
          </a>
        </div>
      </div>
    </nav>
  )
}

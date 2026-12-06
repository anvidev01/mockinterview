import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { cn } from '@/shared/ui/cn';

const NAV_ITEMS = [
  { to: '/', label: 'Overview' },
  { to: '/workbench', label: 'Workbench' },
  { to: '/session', label: 'Session' },
  { to: '/debrief', label: 'Debrief' },
  { to: '/charter', label: 'Charter' },
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="font-display text-2xl tracking-tight text-ink hover:text-terracotta transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            Mocklingo
          </Link>
          <span className="hidden md:inline-flex items-center border border-hairline-strong bg-surface px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted rounded-sm">
            Interactive Studio
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'px-3 py-1.5 text-sm rounded-sm transition-colors duration-100',
                  isActive
                    ? 'bg-surface text-ink font-medium border border-hairline-strong'
                    : 'text-muted hover:text-ink hover:bg-surface/60 border border-transparent'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/workbench"
            className="hidden sm:inline-flex items-center justify-center h-9 px-3.5 rounded-sm bg-terracotta text-paper text-xs font-medium hover:bg-terracotta-hover transition-colors"
          >
            Open Gap Studio
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center h-9 w-9 border border-hairline-strong bg-surface text-ink rounded-sm cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="md:hidden border-t border-hairline bg-paper px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'block px-3 py-2 text-sm rounded-sm',
                  isActive
                    ? 'bg-surface text-ink font-medium border border-hairline-strong'
                    : 'text-muted hover:text-ink hover:bg-surface/50'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-2">
            <Link
              to="/workbench"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center py-2 rounded-sm bg-terracotta text-paper text-sm font-medium"
            >
              Open Gap Studio
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}

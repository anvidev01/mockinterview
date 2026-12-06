import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { cn } from '@/shared/ui/cn';

const NAV_ITEMS = [
  { to: '/', label: 'Overview' },
  { to: '/workbench', label: 'Workbench' },
  { to: '/session', label: 'Session' },
  { to: '/debrief', label: 'Debrief' },
  { to: '/roadmap', label: 'Roadmap' },
  { to: '/tracker', label: 'Tracker' },
  { to: '/placement', label: 'Placement' },
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="font-display font-bold text-xl tracking-[-0.03em] text-ink hover:text-terracotta transition-colors"
          onClick={() => setMobileOpen(false)}
        >
          Mocklingo
        </Link>

        <nav className="hidden lg:flex items-center gap-5 h-full" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'inline-flex h-full items-center border-b-2 px-0.5 text-[13px] whitespace-nowrap transition-colors duration-100',
                  isActive
                    ? 'border-terracotta text-ink font-medium'
                    : 'border-transparent text-muted hover:text-ink'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/privacy"
            className="hidden sm:inline-flex items-center text-xs text-muted hover:text-ink transition-colors"
          >
            Privacy
          </Link>
          <Link
            to="/workbench"
            className="hidden sm:inline-flex items-center justify-center h-9 px-3.5 rounded-[4px] bg-terracotta text-paper text-xs font-medium hover:bg-terracotta-hover transition-colors whitespace-nowrap"
          >
            Open Workbench
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center h-9 w-9 border border-hairline-strong bg-surface text-ink rounded-[4px] cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="lg:hidden border-t border-hairline bg-paper px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'block border-l-2 px-3 py-2 text-sm',
                  isActive
                    ? 'border-terracotta bg-surface text-ink font-medium'
                    : 'border-transparent text-muted hover:text-ink hover:bg-surface'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/privacy"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'block border-l-2 px-3 py-2 text-sm',
                isActive
                  ? 'border-terracotta bg-surface text-ink font-medium'
                  : 'border-transparent text-muted hover:text-ink hover:bg-surface'
              )
            }
          >
            Privacy Vault
          </NavLink>
          <NavLink
            to="/charter"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'block border-l-2 px-3 py-2 text-sm',
                isActive
                  ? 'border-terracotta bg-surface text-ink font-medium'
                  : 'border-transparent text-muted hover:text-ink hover:bg-surface'
              )
            }
          >
            Rubric Charter
          </NavLink>
          <div className="pt-2">
            <Link
              to="/workbench"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center py-2 rounded-[4px] bg-terracotta text-paper text-sm font-medium hover:bg-terracotta-hover transition-colors"
            >
              Open Workbench
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}

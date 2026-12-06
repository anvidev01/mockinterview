import { Link } from 'react-router-dom';

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-surface/55 mt-20">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-2xl text-ink">Mocklingo</span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Editorial Rehearsal &amp; Gap Studio
              </span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted">
              Pre-interview deliberate practice grounded in your own resume and target job
              description. No live-call cheating copilots, no auto-renew billing traps, and no
              opaque scores.
            </p>
            <p className="font-mono text-xs text-muted">
              Mode: Client-side simulation studio (browser storage only; Phase 2 API boundary active).
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted">Studio</h2>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link to="/" className="text-ink hover:text-terracotta transition-colors">
                  Overview &amp; Micro-Probe
                </Link>
              </li>
              <li>
                <Link to="/workbench" className="text-ink hover:text-terracotta transition-colors">
                  Resume + JD Workbench
                </Link>
              </li>
              <li>
                <Link to="/session" className="text-ink hover:text-terracotta transition-colors">
                  Adaptive Session Room
                </Link>
              </li>
              <li>
                <Link to="/debrief" className="text-ink hover:text-terracotta transition-colors">
                  Cited Rubric &amp; Retakes
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Methodology &amp; Trust
            </h2>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link to="/charter" className="text-ink hover:text-terracotta transition-colors">
                  Rubric Calibration Charter
                </Link>
              </li>
              <li>
                <Link to="/charter#privacy" className="text-ink hover:text-terracotta transition-colors">
                  Local Data &amp; Privacy Guarantees
                </Link>
              </li>
              <li>
                <Link to="/charter#ethics" className="text-ink hover:text-terracotta transition-colors">
                  Ethical Rehearsal Commitment
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-hairline pt-6 text-xs text-muted">
          <span>Mocklingo Studio — Deliberate Interview Practice</span>
          <span className="font-mono">WCAG AA Warm Paper Palette • Zero-Login Tryout</span>
        </div>
      </div>
    </footer>
  );
}

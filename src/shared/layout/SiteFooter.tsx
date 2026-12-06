import { Link } from 'react-router-dom';
import { BackendStatusBadge } from '@/shared/ui/BackendStatusBadge';

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-surface mt-20">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-baseline gap-3">
              <span className="font-display font-bold text-xl tracking-[-0.03em] text-ink">
                Mocklingo
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                Resume &amp; JD Interview Studio
              </span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted">
              Pre-interview deliberate practice grounded in your own resume and target job
              description. No live-call cheating copilots, no auto-renew billing traps, and no
              opaque scores.
            </p>
            <p className="font-mono text-xs text-subtle">
              Runs locally in your browser with zero login wall. Practice notes remain on your
              device.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-subtle">Platform</h2>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link to="/workbench" className="text-ink hover:text-terracotta transition-colors">
                  Resume &amp; JD Workbench
                </Link>
              </li>
              <li>
                <Link to="/session" className="text-ink hover:text-terracotta transition-colors">
                  Adaptive Interview Studio
                </Link>
              </li>
              <li>
                <Link to="/debrief" className="text-ink hover:text-terracotta transition-colors">
                  Cited Debrief &amp; Retakes
                </Link>
              </li>
              <li>
                <Link to="/roadmap" className="text-ink hover:text-terracotta transition-colors">
                  Knowledge-Gap Roadmap
                </Link>
              </li>
              <li>
                <Link to="/tracker" className="text-ink hover:text-terracotta transition-colors">
                  Job Application Tracker
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-subtle">
              Campus &amp; Trust
            </h2>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link to="/placement" className="text-ink hover:text-terracotta transition-colors">
                  College Placement Dashboard
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-ink hover:text-terracotta transition-colors">
                  Privacy &amp; Data Vault
                </Link>
              </li>
              <li>
                <Link to="/charter" className="text-ink hover:text-terracotta transition-colors">
                  Rubric Calibration Charter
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

        <div className="mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-hairline pt-6 text-xs text-subtle">
          <span>Mocklingo Studio: Deliberate Interview Practice</span>
          <BackendStatusBadge compact />
          <span className="font-mono">Zero-login rehearsal • Cited 5-axis calibration</span>
        </div>
      </div>
    </footer>
  );
}

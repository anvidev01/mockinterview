import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageShell } from '@/shared/layout/PageShell';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { Button } from '@/shared/ui/Button';

const CHARTER_SECTIONS = [
  { id: 'calibration', code: '01', title: 'Hiring-Manager Rubric Calibration' },
  { id: 'ethics', code: '02', title: 'Why Live-Call Cheating Copilots Are Rejected' },
  { id: 'stt-fairness', code: '03', title: 'STT & Accent Fairness Safeguards' },
  { id: 'privacy', code: '04', title: 'Local-First Privacy vs. Phase 2 Opt-In Sync' },
] as const;

const RUBRIC_WEIGHT_TABLE = [
  {
    axis: 'Relevance',
    signal: 'Direct alignment to the prompt and extracted JD requirement',
    failureMode: 'Pivoting to a rehearsed story that ignores the constraint asked',
  },
  {
    axis: 'STAR Structure',
    signal: 'Clear Situation/Task framing, personal Action ("I"), concrete Result',
    failureMode: 'Hiding behind "we" without clarifying your own technical or leadership decision',
  },
  {
    axis: 'Evidence & Metrics',
    signal: 'Quantified deltas (latency, revenue, error rate, cycle time, sample size)',
    failureMode: 'Omitting numbers already written on your own resume bullets',
  },
  {
    axis: 'Technical / Role Trade-offs',
    signal: 'Explicit alternatives weighed, failure modes accepted, and why',
    failureMode: 'Presenting a single tool choice as inevitable without constraints',
  },
  {
    axis: 'Conciseness',
    signal: 'Signal density within a 60–120 second spoken or 110–190 word window',
    failureMode: 'Over-explaining background context before reaching the core decision',
  },
] as const;

export function CharterPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Editorial Masthead */}
        <header className="border-b border-hairline pb-10">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-wider text-muted">
            <span className="border border-hairline-strong bg-surface px-2 py-0.5 rounded-sm text-ink">
              Editorial Charter
            </span>
            <span>•</span>
            <span>Practice Governance &amp; Scoring Transparency</span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] leading-[1.06] tracking-tight text-ink">
                How Mocklingo grades an answer—and what we refuse to build.
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="font-editorial text-lg leading-relaxed text-muted">
                Every score is tied to a sentence you wrote, every follow-up stems from a visible
                gap between your resume and the job description, and every rehearsal stays strictly
                outside live interviews.
              </p>
            </div>
          </div>
        </header>

        {/* Asymmetric 4/8 Charter Body */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Sticky Index Column */}
          <aside className="lg:col-span-4">
            <div className="lg:sticky lg:top-24 space-y-6">
              <HairlinePanel tone="surface" className="space-y-4">
                <div className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Charter Index
                </div>
                <nav aria-label="Charter sections" className="space-y-1">
                  {CHARTER_SECTIONS.map((sec) => (
                    <a
                      key={sec.id}
                      href={`#${sec.id}`}
                      className="group flex items-baseline gap-3 rounded-sm px-2.5 py-2 text-sm text-ink hover:bg-paper transition-colors border border-transparent hover:border-hairline"
                    >
                      <span className="font-mono text-xs text-terracotta tabular-nums">
                        {sec.code}
                      </span>
                      <span className="group-hover:text-terracotta transition-colors">
                        {sec.title}
                      </span>
                    </a>
                  ))}
                </nav>
              </HairlinePanel>

              <HairlinePanel tone="raised" className="space-y-3">
                <div className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Current Runtime Disclosure
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  You are viewing the <strong className="text-ink font-medium">Phase 1 Local Simulation Studio</strong>.
                  Gap parsing, adaptive probing, and cited scoring execute deterministically in your
                  browser with zero third-party data transfer.
                </p>
                <div className="pt-1 flex flex-wrap gap-2">
                  <Link to="/workbench">
                    <Button size="sm" variant="primary">
                      Open Gap Studio
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <Link to="/session">
                    <Button size="sm" variant="outline">
                      Try Session Room
                    </Button>
                  </Link>
                </div>
              </HairlinePanel>
            </div>
          </aside>

          {/* Main Publication Columns */}
          <div className="lg:col-span-8 space-y-14">
            {/* Section 01: Rubric Calibration */}
            <section id="calibration" className="scroll-mt-24 space-y-6">
              <div className="flex items-baseline gap-3 border-b border-hairline pb-3">
                <span className="font-mono text-xs text-terracotta tabular-nums">01</span>
                <h2 className="font-display text-3xl text-ink">
                  Hiring-Manager Rubric Calibration
                </h2>
              </div>

              <div className="space-y-4 font-editorial text-[17px] leading-relaxed text-ink/90">
                <p>
                  Opaque percentage scores teach candidates nothing useful. When an interview tool
                  prints <span className="font-mono text-sm bg-surface px-1.5 py-0.5 rounded-sm border border-hairline">74/100</span>{' '}
                  without pointing to the sentence that lost points, the candidate either guesses
                  blindly on the next take or memorizes generic phrasing that collapses under
                  follow-up questioning.
                </p>
                <p>
                  Mocklingo calibrates feedback around five distinct hiring-bar axes. Whenever a
                  point is deducted—or awarded—the evaluator attaches a clickable citation pill
                  directly to the sentence in your transcript and cross-checks whether a stronger
                  metric already existed on your resume.
                </p>
              </div>

              <HairlinePanel tone="raised" padded={false} className="overflow-hidden">
                <div className="border-b border-hairline bg-surface px-4 py-2.5 flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                    Five-Axis Scoring Reference
                  </span>
                  <span className="font-mono text-[11px] text-muted tabular-nums">0–100 / axis</span>
                </div>
                <div className="divide-y divide-hairline">
                  {RUBRIC_WEIGHT_TABLE.map((row) => (
                    <div
                      key={row.axis}
                      className="grid grid-cols-1 gap-2 px-4 py-3.5 sm:grid-cols-12 sm:gap-4"
                    >
                      <div className="sm:col-span-3 font-medium text-sm text-ink">{row.axis}</div>
                      <div className="sm:col-span-5 text-xs leading-relaxed text-ink/85">
                        {row.signal}
                      </div>
                      <div className="sm:col-span-4 text-xs leading-relaxed text-muted">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-crimson mr-1.5">
                          Watch:
                        </span>
                        {row.failureMode}
                      </div>
                    </div>
                  ))}
                </div>
              </HairlinePanel>
            </section>

            {/* Section 02: Ethics */}
            <section id="ethics" className="scroll-mt-24 space-y-6">
              <div className="flex items-baseline gap-3 border-b border-hairline pb-3">
                <span className="font-mono text-xs text-terracotta tabular-nums">02</span>
                <h2 className="font-display text-3xl text-ink">
                  Why Live-Call Cheating Copilots Are Rejected
                </h2>
              </div>

              <div className="space-y-4 font-editorial text-[17px] leading-relaxed text-ink/90">
                <p>
                  A growing wave of interview tools sell stealth browser overlays, hidden audio
                  intercepts, and real-time answer teleprompters designed to be read during live
                  Zoom or Meet calls. We reject that category completely.
                </p>
                <p>
                  Live-call copilots create three concrete harms: they induce uncanny eye-tracking
                  and latency pauses that experienced interviewers spot immediately; they expose
                  candidates to offer rescissions and permanent hiring bans; and they leave people
                  unprepared for the actual engineering, product, or analytical judgment the job
                  requires on day one.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <HairlinePanel tone="surface" className="space-y-2">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-forest">
                    What Mocklingo Builds
                  </div>
                  <ul className="space-y-2 text-sm text-ink/90 leading-relaxed">
                    <li>• Pre-interview gap mapping between your real resume and the role JD.</li>
                    <li>• Unforgiving adaptive follow-ups when an answer omits ownership or metrics.</li>
                    <li>• 90-second single-constraint retakes so clarity becomes muscle memory.</li>
                  </ul>
                </HairlinePanel>

                <HairlinePanel tone="paper" className="space-y-2 border-crimson/35">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-crimson">
                    What We Explicitly Refuse
                  </div>
                  <ul className="space-y-2 text-sm text-ink/90 leading-relaxed">
                    <li>• No stealth desktop overlays or live-interview audio interception.</li>
                    <li>• No fabricated resume claims—rewrites only surface evidence you wrote.</li>
                    <li>• No surprise auto-renew subscriptions or paywalled score reveals.</li>
                  </ul>
                </HairlinePanel>
              </div>
            </section>

            {/* Section 03: STT & Accent Fairness */}
            <section id="stt-fairness" className="scroll-mt-24 space-y-6">
              <div className="flex items-baseline gap-3 border-b border-hairline pb-3">
                <span className="font-mono text-xs text-terracotta tabular-nums">03</span>
                <h2 className="font-display text-3xl text-ink">
                  STT &amp; Accent Fairness Safeguards
                </h2>
              </div>

              <div className="space-y-4 font-editorial text-[17px] leading-relaxed text-ink/90">
                <p>
                  Browser speech recognition and automated transcription remain uneven across
                  regional accents, technical vocabulary (like{' '}
                  <span className="font-mono text-sm">pgbouncer</span>,{' '}
                  <span className="font-mono text-sm">p99</span>, or{' '}
                  <span className="font-mono text-sm">dbt</span>), and noisy laptop microphones.
                  Penalizing a candidate because a speech engine mangled a proper noun is a tooling
                  failure, not an interview signal.
                </p>
              </div>

              <HairlinePanel tone="raised" className="space-y-3">
                <div className="font-mono text-[11px] uppercase tracking-wider text-ochre">
                  Safeguards Built Into the Session Room
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs leading-relaxed text-ink/85">
                  <div className="space-y-1">
                    <div className="font-semibold text-ink">Editable Transcript Before Scoring</div>
                    <p className="text-muted">
                      Dictated speech streams into an editable composer. Correct misheard acronyms or
                      metrics before submitting for grading.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="font-semibold text-ink">Zero Accent or Pitch Grading</div>
                    <p className="text-muted">
                      Rubric axes evaluate structure, ownership, trade-offs, and evidence—never
                      acoustic accent, vocal cadence, or filler-word shaming.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="font-semibold text-ink">Keyboard-First Parity</div>
                    <p className="text-muted">
                      If your browser lacks Web Speech API support or you prefer quiet typing, full
                      rehearsal and 90-second retakes work identically via keyboard.
                    </p>
                  </div>
                </div>
              </HairlinePanel>
            </section>

            {/* Section 04: Privacy */}
            <section id="privacy" className="scroll-mt-24 space-y-6">
              <div className="flex items-baseline gap-3 border-b border-hairline pb-3">
                <span className="font-mono text-xs text-terracotta tabular-nums">04</span>
                <h2 className="font-display text-3xl text-ink">
                  Local-First Privacy vs. Phase 2 Opt-In Sync
                </h2>
              </div>

              <div className="space-y-4 font-editorial text-[17px] leading-relaxed text-ink/90">
                <p>
                  Resumes contain personal work history, compensation context, and internal project
                  details; practice transcripts capture candid mistakes. Candidates should know
                  immediately whether that text stays on their laptop or crosses a network boundary.
                </p>
              </div>

              <HairlinePanel tone="surface" padded={false} className="overflow-hidden">
                <div className="grid grid-cols-1 divide-y divide-hairline sm:grid-cols-2 sm:divide-y-0 sm:divide-x">
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-forest">
                        Phase 1 — Active Now
                      </span>
                      <span className="font-mono text-[11px] text-muted">Browser Only</span>
                    </div>
                    <h3 className="font-semibold text-sm text-ink">
                      Client-Side Local Simulation Studio
                    </h3>
                    <ul className="space-y-1.5 text-xs leading-relaxed text-muted">
                      <li>• Resume, target JD, answers, and retakes stay in browser <span className="font-mono text-ink">localStorage</span>.</li>
                      <li>• Zero account creation, zero video capture, zero external API calls.</li>
                      <li>• Clearing your session wipes active practice state immediately.</li>
                    </ul>
                  </div>

                  <div className="p-5 space-y-3 bg-surface-raised">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-ochre">
                        Phase 2 — Opt-In Boundary
                      </span>
                      <span className="font-mono text-[11px] text-muted">Contract-Isolated</span>
                    </div>
                    <h3 className="font-semibold text-sm text-ink">
                      Explicit Server Sync &amp; Live LLM Probing
                    </h3>
                    <ul className="space-y-1.5 text-xs leading-relaxed text-muted">
                      <li>• Future account sync and PDF/DOCX parsing sit behind explicit opt-in consent.</li>
                      <li>• Service contracts decouple local storage from remote repositories cleanly.</li>
                      <li>• Anonymous local tryouts remain available with zero training-on-your-resume defaults.</li>
                    </ul>
                  </div>
                </div>
              </HairlinePanel>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-8">
                <p className="text-sm text-muted">
                  Ready to inspect how your own resume maps against a target role?
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link to="/workbench">
                    <Button variant="primary">
                      Open Resume + JD Workbench
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/debrief">
                    <Button variant="outline">View Sample Cited Debrief</Button>
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

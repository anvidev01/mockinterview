import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { CitationTagKind } from '@/domains/interview/types/interview.types';
import { HeroMicroSimulator } from '@/features/hero-preview/HeroMicroSimulator';
import { PageShell } from '@/shared/layout/PageShell';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { TranscriptTag } from '@/shared/ui/TranscriptTag';
import { cn } from '@/shared/ui/cn';

const SPEC_RAIL_ITEMS = [
  {
    code: '01',
    title: 'Gap Extraction',
    detail: 'Compares resume bullets against JD requirements before round one begins.',
  },
  {
    code: '02',
    title: 'Adaptive Probing',
    detail: 'Pushes back immediately on vague "we" framing, missing metrics, and unverified claims.',
  },
  {
    code: '03',
    title: 'Cited 5-Axis Rubric',
    detail: 'Binds every score deduction to a transcript sentence and your resume evidence.',
  },
  {
    code: '04',
    title: '90s Micro-Retake',
    detail: 'Isolates your weakest dimension under one constraint and logs Attempt 1 vs. 2 deltas.',
  },
] as const;

interface GapAnatomyExample {
  id: string;
  label: string;
  classification: string;
  classificationTone: string;
  jdLine: string;
  resumeLine: string | null;
  resultingProbe: string;
  whySelected: string;
}

const GAP_ANATOMY_EXAMPLES: GapAnatomyExample[] = [
  {
    id: 'missing-jd',
    label: 'Missing JD Proof',
    classification: 'Missing JD Proof',
    classificationTone: 'border-crimson/35 bg-crimson-soft text-crimson',
    jdLine:
      'Architect multi-region active-active failover across AWS regions to maintain availability during regional outages.',
    resumeLine: null,
    resultingProbe:
      'The target role calls for multi-region active-active failover, which does not appear directly on your resume. How would you extend your current single-region ledger architecture to handle regional failover without risking split-brain writes?',
    whySelected:
      'Hiring teams probe unverified JD requirements early to see whether you reason from first principles or bluff.',
  },
  {
    id: 'under-leveraged',
    label: 'Under-Leveraged Metric',
    classification: 'Under-Leveraged Metric',
    classificationTone: 'border-amber/35 bg-amber-soft text-amber',
    jdLine:
      'Design fault-tolerant, idempotent payment APIs handling >15,000 req/s with strict p99 latency budgets under 120ms.',
    resumeLine:
      'Redesigned the checkout idempotency layer using Redis Lua scripts and PostgreSQL advisory locks, cutting p99 API latency from 420ms to 85ms at 18,000 req/s.',
    resultingProbe:
      'Walk me through the architecture behind your 420ms to 85ms p99 latency drop at 18,000 req/s, and what failure mode you accepted when pairing Redis Lua checks with PostgreSQL advisory locks.',
    whySelected:
      'Candidates frequently summarize strong resume lines into vague generalities ("we added caching") and leave their best proof unstated.',
  },
];

interface RubricExplorerItem {
  id: string;
  tag: CitationTagKind;
  label: string;
  sentence: string;
  axisName: string;
  axisScore: number;
  coachingNote: string;
  rewriteSuggestion: string;
}

const RUBRIC_EXPLORER_ITEMS: RubricExplorerItem[] = [
  {
    id: 'cite-we',
    tag: 'unverified-claim',
    label: 'Unverified Claim',
    sentence:
      'At my last company we had latency issues in our checkout API because traffic was growing fast.',
    axisName: 'Technical / Role Trade-offs',
    axisScore: 48,
    coachingNote:
      'Attributed the problem to "traffic growing fast" without naming the contention mechanism (PostgreSQL row-lock queuing) or your personal engineering boundary.',
    rewriteSuggestion:
      'When checkout traffic hit 18,000 req/s, synchronous PostgreSQL row locks queued retries and pushed p99 latency to 420ms.',
  },
  {
    id: 'cite-metric',
    tag: 'missing-result-metric',
    label: 'Missing Result Metric',
    sentence:
      'We basically refactored the database queries and added caching with Redis, which made things much faster and more reliable for merchants.',
    axisName: 'Evidence & Metrics',
    axisScore: 42,
    coachingNote:
      'Used vague phrasing ("much faster and more reliable") instead of stating a verifiable before/after latency or SLA metric.',
    rewriteSuggestion:
      'I paired atomic Redis Lua state checks with PostgreSQL advisory locks, cutting p99 latency from 420ms to 85ms and database CPU saturation by 62%.',
  },
  {
    id: 'cite-forgot',
    tag: 'forgot-resume-metric',
    label: 'Forgot Resume Metric',
    sentence: 'Our team also monitored the queues closely so nothing got stuck.',
    axisName: 'Relevance to Resume & JD',
    axisScore: 56,
    coachingNote:
      'Your resume documents $2.4M/day settlement volume at 99.98% SLA and zero double-charges, yet this answer omitted both scale anchors.',
    rewriteSuggestion:
      'On our SQS reconciliation pipeline processing $2.4M/day, I enforced idempotent ledger commits that held a 99.98% SLA with zero double-charges.',
  },
  {
    id: 'cite-strong',
    tag: 'strong-ownership',
    label: 'Strong Ownership',
    sentence:
      'I chose bounded Redis TTLs over distributed 2PC to avoid cross-node lock stalls, falling back to the PostgreSQL unique constraint during Redis failover.',
    axisName: 'STAR Structure & Ownership',
    axisScore: 89,
    coachingNote:
      'Demonstrates clear personal decision-making ("I chose"), names a rejected alternative (2PC), and explicitly covers the failure fallback.',
    rewriteSuggestion:
      'Keep this exact trade-off framing as your anchor when interviewers ask follow-ups on consistency vs. latency.',
  },
];

const RETAKE_AXIS_DELTAS = [
  { label: 'Evidence & Metrics', before: 42, after: 91, delta: 49 },
  { label: 'Technical / Role Trade-offs', before: 48, after: 84, delta: 36 },
  { label: 'STAR Structure', before: 58, after: 88, delta: 30 },
  { label: 'Relevance to Resume & JD', before: 61, after: 87, delta: 26 },
  { label: 'Conciseness', before: 64, after: 80, delta: 16 },
];

const CALIBRATION_SPEC_ROWS = [
  {
    dimension: 'Question Sourcing',
    mocklingo: 'Extracts discrepancies directly between your resume bullets and target JD lines.',
    generic: 'Pulls static, uncalibrated prompts from generic role question banks.',
  },
  {
    dimension: 'Follow-Up Depth',
    mocklingo: 'Detects missing metrics, passive "we" ownership, and omitted trade-offs in real time.',
    generic: 'Moves linearly to the next canned question regardless of answer quality.',
  },
  {
    dimension: 'Rubric & Verdict',
    mocklingo: '5-axis cited scores mapped to Strong Hire through No Hire committee calibration.',
    generic: 'Black-box numeric percentages with generic encouragement and zero sentence links.',
  },
  {
    dimension: 'Practice Ethics & Privacy',
    mocklingo: 'Pre-interview browser-local studio. Zero live-call copilot overlays or card traps.',
    generic: 'Stealth meeting overlays, silent recording retention, or rigid auto-renew billing.',
  },
];

export function HomePage() {
  const [selectedGapExampleId, setSelectedGapExampleId] = useState<string>(
    GAP_ANATOMY_EXAMPLES[0]!.id
  );
  const [selectedCiteId, setSelectedCiteId] = useState<string>(
    RUBRIC_EXPLORER_ITEMS[1]!.id
  );

  const activeGapExample =
    GAP_ANATOMY_EXAMPLES.find((ex) => ex.id === selectedGapExampleId) ??
    GAP_ANATOMY_EXAMPLES[0]!;

  const activeCite =
    RUBRIC_EXPLORER_ITEMS.find((item) => item.id === selectedCiteId) ??
    RUBRIC_EXPLORER_ITEMS[1]!;

  return (
    <PageShell>
      {/* Band 1: Product-First 5/7 Hero */}
      <section className="bg-paper pt-8 pb-12 sm:pt-10 sm:pb-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-start">
            <div className="lg:col-span-5 space-y-6 pt-1">
              <div className="space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
                  Resume + Target JD Interview Studio
                </p>

                <h1 className="font-display font-bold text-[2.25rem] sm:text-[2.75rem] lg:text-[3.1rem] tracking-[-0.035em] text-ink leading-[1.03]">
                  Rehearse the exact follow-ups your resume and job description invite.
                </h1>

                <p className="text-[15px] sm:text-base leading-relaxed text-muted">
                  Mocklingo compares your resume against your target role to isolate missing proof
                  and omitted metrics before the interview. Practice your answers against pointed
                  follow-ups with sentence-level rubric citations.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/workbench"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[4px] bg-terracotta px-5 text-sm font-medium text-paper hover:bg-terracotta-hover transition-colors"
                >
                  <span>Open Resume + JD Workbench</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/session?autostart=1"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[4px] border border-hairline-strong bg-surface-raised px-5 text-sm font-medium text-ink hover:bg-surface transition-colors"
                >
                  <span>Start 3-question session</span>
                </Link>
              </div>

              <p className="font-mono text-[11px] text-subtle border-t border-hairline pt-3">
                Pre-interview rehearsal only • Zero login wall • Local browser storage
              </p>
            </div>

            <div className="lg:col-span-7">
              <HeroMicroSimulator />
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Full-Bleed 4-Column Architectural Spec Rail */}
      <section
        aria-label="Interview rehearsal workflow stages"
        className="bg-surface border-y border-hairline py-6"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-hairline">
            {SPEC_RAIL_ITEMS.map((item, index) => (
              <div
                key={item.code}
                className={cn(
                  'space-y-1.5',
                  index > 0 && 'lg:pl-6',
                  index < SPEC_RAIL_ITEMS.length - 1 && 'lg:pr-6'
                )}
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-terracotta font-medium">
                    {item.code}
                  </span>
                  <h2 className="font-display font-semibold text-[15px] tracking-[-0.015em] text-ink">
                    {item.title}
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-muted">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3: Gap-to-Probe Anatomy (5/7 Split, Single Flat Frame) */}
      <section className="bg-paper py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-start">
            <div className="lg:col-span-5 space-y-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
                Gap-to-Probe Anatomy
              </span>
              <h2 className="font-display font-semibold text-3xl sm:text-[2.15rem] tracking-[-0.025em] text-ink leading-[1.1]">
                Every question traces back to a real line in your material.
              </h2>
              <p className="text-sm sm:text-[15px] leading-relaxed text-muted">
                Interviewers compare two documents side by side: where your resume stops short of
                the job description, and where your strongest metrics require cross-examination.
              </p>

              <div className="flex flex-wrap gap-2 pt-2" role="tablist" aria-label="Gap probe examples">
                {GAP_ANATOMY_EXAMPLES.map((example) => {
                  const active = example.id === activeGapExample.id;
                  return (
                    <button
                      key={example.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedGapExampleId(example.id)}
                      className={cn(
                        'rounded-[4px] border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer',
                        active
                          ? 'border-ink bg-ink text-paper'
                          : 'border-hairline-strong bg-surface-raised text-ink hover:bg-surface'
                      )}
                    >
                      {example.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-surface px-4 py-3 sm:px-5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider',
                      activeGapExample.classificationTone
                    )}
                  >
                    {activeGapExample.classification}
                  </span>
                  <span className="font-mono text-[11px] text-subtle">
                    Senior Backend Engineer preset
                  </span>
                </div>

                <div className="grid grid-cols-1 divide-y divide-hairline sm:grid-cols-2 sm:divide-y-0 sm:divide-x">
                  <div className="p-4 sm:p-5 space-y-1.5">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                      Target Job Description Line
                    </span>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-ink">
                      {activeGapExample.jdLine}
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 space-y-1.5">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                      Resume Evidence Matched
                    </span>
                    {activeGapExample.resumeLine ? (
                      <p className="text-xs sm:text-[13px] leading-relaxed text-ink">
                        &ldquo;{activeGapExample.resumeLine}&rdquo;
                      </p>
                    ) : (
                      <p className="text-xs sm:text-[13px] text-crimson">
                        No multi-region failover or active-active architecture found in resume text.
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-l-2 border-l-terracotta bg-accent-soft px-4 py-4 sm:px-5 space-y-1.5">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-terracotta">
                    Generated Adaptive Follow-Up
                  </span>
                  <p className="font-editorial text-[17px] leading-snug text-ink">
                    &ldquo;{activeGapExample.resultingProbe}&rdquo;
                  </p>
                  <p className="text-xs text-muted pt-1">{activeGapExample.whySelected}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 4: Cited Transcript & Retake Delta Matrix (7/5 Split) */}
      <section className="bg-surface border-y border-hairline py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
              Cited Rubric &amp; Retake Calibration
            </span>
            <h2 className="font-display font-semibold text-3xl sm:text-[2.15rem] tracking-[-0.025em] text-ink leading-[1.1]">
              Inspect the exact sentence that moved the grade.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-8 lg:items-start">
            {/* Left 7 Cols: Clickable Cited Transcript Table + Coaching Lens */}
            <div className="lg:col-span-7 border border-hairline bg-surface-raised rounded-[4px] overflow-hidden divide-y divide-hairline">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-paper px-4 py-3 sm:px-5">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                  Click a transcript sentence or tag
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RUBRIC_EXPLORER_ITEMS.map((item) => (
                    <TranscriptTag
                      key={item.id}
                      tag={item.tag}
                      label={item.label}
                      active={activeCite.id === item.id}
                      onClick={() => setSelectedCiteId(item.id)}
                    />
                  ))}
                </div>
              </div>

              <div className="divide-y divide-hairline">
                {RUBRIC_EXPLORER_ITEMS.map((item, idx) => {
                  const isActive = item.id === activeCite.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedCiteId(item.id)}
                      className={cn(
                        'w-full text-left px-4 py-3 sm:px-5 transition-colors cursor-pointer block',
                        isActive
                          ? 'bg-accent-soft border-l-2 border-l-terracotta'
                          : 'bg-surface-raised hover:bg-surface'
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="font-mono text-[10px] tabular-nums text-subtle">
                          Sentence {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-mono text-[10px] text-muted">
                          [{item.label}]
                        </span>
                      </div>
                      <p className="font-editorial text-[16px] leading-relaxed text-ink">
                        &ldquo;{item.sentence}&rdquo;
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="bg-paper px-4 py-4 sm:px-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink font-medium">
                    {activeCite.axisName}
                  </span>
                  <ScoreBadge score={activeCite.axisScore} showVerdict />
                </div>
                <p className="text-xs sm:text-[13px] leading-relaxed text-muted">
                  {activeCite.coachingNote}
                </p>
                <div className="border-t border-hairline pt-3 space-y-1">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-forest">
                    Resume-Grounded Stronger Phrasing
                  </span>
                  <p className="font-editorial text-[15px] leading-relaxed text-ink">
                    &ldquo;{activeCite.rewriteSuggestion}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Dense Tabular Attempt 1 -> Attempt 2 Retake Delta Matrix */}
            <div className="lg:col-span-5 border border-hairline bg-surface-raised rounded-[4px] overflow-hidden divide-y divide-hairline">
              <div className="bg-paper px-4 py-3 sm:px-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                    90-Second Micro-Retake Delta
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-forest font-medium">
                    +32 overall
                  </span>
                </div>
                <p className="text-sm font-semibold text-ink">
                  Checkout Idempotency &amp; Latency Probe
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <ScoreBadge score={54} label="Attempt 1" showVerdict />
                  <span className="font-mono text-xs text-subtle">-&gt;</span>
                  <ScoreBadge score={86} label="Attempt 2" delta={32} showVerdict />
                </div>
              </div>

              <div className="bg-surface px-4 py-2 sm:px-5 grid grid-cols-12 font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                <span className="col-span-6">Rubric Axis</span>
                <span className="col-span-2 text-right">A1</span>
                <span className="col-span-2 text-right">A2</span>
                <span className="col-span-2 text-right">Delta</span>
              </div>

              <div className="divide-y divide-hairline">
                {RETAKE_AXIS_DELTAS.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-12 items-center px-4 py-2.5 sm:px-5 text-xs"
                  >
                    <span className="col-span-6 font-medium text-ink pr-2 truncate">
                      {row.label}
                    </span>
                    <span className="col-span-2 text-right font-mono tabular-nums text-muted">
                      {row.before}
                    </span>
                    <span className="col-span-2 text-right font-mono tabular-nums font-medium text-ink">
                      {row.after}
                    </span>
                    <span className="col-span-2 text-right font-mono tabular-nums font-medium text-forest">
                      +{row.delta}
                    </span>
                  </div>
                ))}
              </div>

              <div className="bg-paper px-4 py-3.5 sm:px-5 space-y-2">
                <p className="font-mono text-[11px] text-forest">
                  Resolved: [Missing Result Metric], [Forgot Resume Metric]
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Link
                    to="/debrief"
                    className="text-xs font-medium text-ink hover:text-terracotta transition-colors"
                  >
                    Inspect sample Debrief
                  </Link>
                  <Link
                    to="/session"
                    className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:underline"
                  >
                    <span>Try live round &amp; retake</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 5: Calibration Spec Table & Launch Strip */}
      <section className="bg-paper py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
                Calibration Specification
              </span>
              <h2 className="font-display font-semibold text-3xl sm:text-[2.15rem] tracking-[-0.025em] text-ink leading-[1.1]">
                Deliberate rehearsal without live-call gimmicks or billing traps.
              </h2>
            </div>

            <Link
              to="/charter"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline shrink-0"
            >
              <span>Read the Calibration &amp; Ethics Charter</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-[4px] border border-hairline bg-surface-raised">
            <div className="grid grid-cols-1 md:grid-cols-12 border-b border-hairline bg-surface px-4 py-3 sm:px-5 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
              <div className="md:col-span-3">Calibration Dimension</div>
              <div className="md:col-span-5 text-ink">Mocklingo Studio</div>
              <div className="md:col-span-4 hidden md:block">Generic Banks &amp; Copilots</div>
            </div>

            <div className="divide-y divide-hairline">
              {CALIBRATION_SPEC_ROWS.map((row) => (
                <div
                  key={row.dimension}
                  className="grid grid-cols-1 gap-2 px-4 py-4 sm:px-5 md:grid-cols-12 md:gap-6 md:items-baseline"
                >
                  <div className="md:col-span-3 font-mono text-xs font-medium text-ink">
                    {row.dimension}
                  </div>
                  <div className="md:col-span-5 text-sm leading-relaxed text-ink">
                    {row.mocklingo}
                  </div>
                  <div className="md:col-span-4 text-xs leading-relaxed text-muted">
                    <span className="md:hidden font-mono uppercase text-[10px] mr-1.5 text-subtle">
                      Generic baseline:
                    </span>
                    {row.generic}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Launch Strip */}
          <div className="flex flex-col gap-4 border-t border-hairline pt-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-display font-semibold text-lg tracking-[-0.015em] text-ink">
                Ready to map your own resume against a target job description?
              </p>
              <p className="text-xs text-muted">
                Paste plain text or upload a .txt / .md file in the Workbench. Zero account required.
              </p>
            </div>
            <Link
              to="/workbench"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[4px] bg-terracotta px-5 text-sm font-medium text-paper hover:bg-terracotta-hover transition-colors"
            >
              <span>Start from your Resume + JD</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

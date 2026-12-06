import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { CitationTagKind } from '@/domains/interview/types/interview.types';
import { HeroMicroSimulator } from '@/features/hero-preview/HeroMicroSimulator';
import { PageShell } from '@/shared/layout/PageShell';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { TranscriptTag } from '@/shared/ui/TranscriptTag';
import { cn } from '@/shared/ui/cn';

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
    classification: 'Missing JD Requirement',
    classificationTone: 'border-crimson/35 bg-crimson/8 text-crimson',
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
    label: 'Under-Leveraged Resume Metric',
    classification: 'Under-Leveraged Resume Bullet',
    classificationTone: 'border-terracotta/35 bg-terracotta/8 text-terracotta',
    jdLine:
      'Design fault-tolerant, idempotent payment APIs handling >15,000 req/s with strict p99 latency budgets under 120ms.',
    resumeLine:
      'Redesigned the checkout idempotency layer using Redis Lua scripts and PostgreSQL advisory locks, cutting p99 API latency from 420ms to 85ms at 18,000 req/s.',
    resultingProbe:
      'Walk me through the architecture behind your 420ms-to-85ms p99 latency drop at 18,000 req/s—and what failure mode you accepted when pairing Redis Lua checks with PostgreSQL advisory locks.',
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
      'Your resume documents $2.4M/day settlement volume at 99.98% SLA and zero double-charges—yet this answer omitted both scale anchors.',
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

const TRANSPARENCY_ROWS = [
  {
    dimension: 'Practice Stance',
    mocklingo: 'Pre-interview rehearsal studio. Built to sharpen recall before the call.',
    industryTrap: 'Live-call "invisible copilot" overlays that encourage reading scripts mid-interview.',
  },
  {
    dimension: 'Score Explainability',
    mocklingo: '5-axis rubric with clickable sentence citations and missed-resume-metric alerts.',
    industryTrap: 'Opaque 0–100 score badges with generic encouragement and zero transcript anchors.',
  },
  {
    dimension: 'Pricing & Access',
    mocklingo: 'Browser-native preview with zero login wall and zero hidden auto-renew contracts.',
    industryTrap: 'Credit-card gates before your first test or rigid subscription traps.',
  },
  {
    dimension: 'Data Handling',
    mocklingo: 'Runs locally in browser storage during Phase 1; opt-in server sync clearly separated.',
    industryTrap: 'Silent retention of candidate video, voice recordings, and resume PDFs.',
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
      {/* 1. Asymmetric 7/5 Hero Split */}
      <section className="border-b border-hairline bg-paper">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-10 lg:items-start">
            {/* Left 7 Columns: Editorial Thesis + CTAs + Candid Trust Strip */}
            <div className="lg:col-span-7 space-y-7 pt-1">
              <div className="space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
                  Resume + Target JD Interview Studio
                </p>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] tracking-tight text-ink leading-[1.04]">
                  Rehearse the exact follow-ups your{' '}
                  <span className="italic text-terracotta">resume</span> and{' '}
                  <span className="italic">job description</span> invite.
                </h1>

                <p className="max-w-xl text-base sm:text-[17px] leading-relaxed text-muted">
                  Generic question banks miss what hiring panels actually press on. Mocklingo reads
                  your resume alongside your target role, surfaces missing proof and omitted metrics,
                  and grades your answers with sentence-level citations.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/workbench"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-terracotta px-5 text-sm font-medium text-paper hover:bg-terracotta-hover transition-colors"
                >
                  <span>Open Resume + JD Workbench</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/session"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-hairline-strong bg-surface px-5 text-sm font-medium text-ink hover:bg-hairline/55 transition-colors"
                >
                  <span>Start 3-question session</span>
                </Link>
              </div>

              {/* Candid Trust Strip */}
              <p className="font-mono text-xs text-muted border-y border-hairline py-3">
                Pre-interview rehearsal only • Zero auto-renew traps • Browser-native preview
              </p>

              {/* Editorial Mechanism Index (Non-Icon-Card Hairline Ledger) */}
              <dl className="grid grid-cols-1 gap-5 sm:grid-cols-3 pt-1">
                <div className="space-y-1 border-l border-hairline-strong pl-3.5">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-ink">
                    01 · Gap Matrix
                  </dt>
                  <dd className="text-xs leading-relaxed text-muted">
                    Separates matched evidence from missing JD requirements and under-used bullets.
                  </dd>
                </div>
                <div className="space-y-1 border-l border-hairline-strong pl-3.5">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-ink">
                    02 · Cited Grading
                  </dt>
                  <dd className="text-xs leading-relaxed text-muted">
                    Tags vague &ldquo;we&rdquo; framing, missing metrics, and forgotten resume numbers inline.
                  </dd>
                </div>
                <div className="space-y-1 border-l border-hairline-strong pl-3.5">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-ink">
                    03 · 90s Retake
                  </dt>
                  <dd className="text-xs leading-relaxed text-muted">
                    Re-drill only your weakest axis under a single constraint and measure the delta.
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right 5 Columns: Live 30-Second Hero Micro-Simulation */}
            <div className="lg:col-span-5">
              <HeroMicroSimulator />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Below Fold — Section A: Gap-to-Probe Anatomy (5/7 Asymmetric Split) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 border-b border-hairline">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-start">
          <div className="lg:col-span-5 space-y-4">
            <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
              Anatomy 01 · Gap-to-Probe Mapping
            </span>
            <h2 className="font-display text-3xl sm:text-4xl tracking-tight text-ink leading-[1.08]">
              Every question traces back to a real line in your material.
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-muted">
              Interviewers rarely read off random trivia lists. They look at two documents side by
              side: where your resume stops short of the job description, and where your strongest
              accomplishments need deeper cross-examination.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {GAP_ANATOMY_EXAMPLES.map((example) => {
                const active = example.id === activeGapExample.id;
                return (
                  <button
                    key={example.id}
                    type="button"
                    onClick={() => setSelectedGapExampleId(example.id)}
                    className={cn(
                      'rounded-sm border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer',
                      active
                        ? 'border-ink bg-ink text-paper'
                        : 'border-hairline-strong bg-surface text-ink hover:bg-hairline/55'
                    )}
                  >
                    {example.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <HairlinePanel tone="raised" className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                <span
                  className={cn(
                    'inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider',
                    activeGapExample.classificationTone
                  )}
                >
                  {activeGapExample.classification}
                </span>
                <span className="font-mono text-[11px] text-muted">
                  Senior Backend Engineer preset
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-sm border border-hairline bg-paper p-3.5 space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Target Job Description Line
                  </span>
                  <p className="text-xs leading-relaxed text-ink">
                    {activeGapExample.jdLine}
                  </p>
                </div>

                <div className="rounded-sm border border-hairline bg-paper p-3.5 space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Resume Evidence Matched
                  </span>
                  {activeGapExample.resumeLine ? (
                    <p className="text-xs leading-relaxed text-ink">
                      &ldquo;{activeGapExample.resumeLine}&rdquo;
                    </p>
                  ) : (
                    <p className="text-xs italic text-crimson">
                      No multi-region failover or active-active architecture found in resume text.
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-sm border-l-2 border-terracotta bg-surface/70 px-4 py-3 space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta">
                  Generated Interview Prompt
                </span>
                <p className="font-editorial text-[17px] leading-snug text-ink">
                  &ldquo;{activeGapExample.resultingProbe}&rdquo;
                </p>
                <p className="text-xs text-muted pt-1">{activeGapExample.whySelected}</p>
              </div>
            </HairlinePanel>
          </div>
        </div>
      </section>

      {/* 3. Below Fold — Section B: Interactive Cited Rubric Explorer (7/5 Asymmetric Split) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 border-b border-hairline">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-start">
          {/* Left 7 Cols: Annotated Transcript Excerpt */}
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
                Anatomy 02 · Interactive Cited Rubric
              </span>
              <h2 className="font-display text-3xl sm:text-4xl tracking-tight text-ink leading-[1.08]">
                No black-box scores—inspect the exact sentence that moved the grade.
              </h2>
            </div>

            <HairlinePanel tone="raised" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Click any citation tag or sentence below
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

              <div className="space-y-2.5">
                {RUBRIC_EXPLORER_ITEMS.map((item, idx) => {
                  const isActive = item.id === activeCite.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedCiteId(item.id)}
                      className={cn(
                        'w-full text-left rounded-sm border px-3.5 py-2.5 transition-colors cursor-pointer',
                        isActive
                          ? 'border-terracotta bg-surface/80'
                          : 'border-hairline bg-paper hover:bg-surface/40'
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="font-mono text-[10px] text-muted">
                          Sentence {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-mono text-[10px] text-ink/75">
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
            </HairlinePanel>
          </div>

          {/* Right 5 Cols: Active Citation Lens */}
          <div className="lg:col-span-5 lg:pt-16">
            <HairlinePanel tone="surface" className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-hairline-strong pb-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-ink">
                  {activeCite.axisName}
                </span>
                <ScoreBadge score={activeCite.axisScore} />
              </div>

              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Why This Flag Triggered
                </span>
                <p className="text-sm leading-relaxed text-ink">
                  {activeCite.coachingNote}
                </p>
              </div>

              <div className="rounded-sm border border-hairline bg-surface-raised p-3.5 space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-forest">
                  Resume-Grounded Stronger Phrasing
                </span>
                <p className="font-editorial text-[15px] leading-relaxed text-ink">
                  &ldquo;{activeCite.rewriteSuggestion}&rdquo;
                </p>
              </div>

              <div className="pt-1">
                <Link
                  to="/debrief"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-terracotta hover:underline"
                >
                  <span>Inspect the full Debrief &amp; Rubric workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </HairlinePanel>
          </div>
        </div>
      </section>

      {/* 4. Below Fold — Section C: 90-Second Micro-Retake Delta Showcase (5/7 Asymmetric Split) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 border-b border-hairline">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
              Anatomy 03 · 90-Second Micro-Retake
            </span>
            <h2 className="font-display text-3xl sm:text-4xl tracking-tight text-ink leading-[1.08]">
              Fix one weak spot in 90 seconds instead of restarting a full hour.
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-muted">
              After scoring, Mocklingo isolates your lowest rubric dimension, gives you a single
              targeted constraint, and lets you re-drill immediately. Attempt 1 and Attempt 2 sit
              side by side so improvement is verifiable.
            </p>
            <div className="rounded-sm border-l-2 border-ochre bg-surface px-4 py-3 text-xs leading-relaxed text-ink">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-ochre mb-1">
                Sample Retake Constraint
              </span>
              &ldquo;Re-answer in under 90 seconds: explicitly cite your 420ms → 85ms metric, speak
              in first person (&lsquo;I&rsquo;), and name one alternative you rejected.&rdquo;
            </div>
          </div>

          <div className="lg:col-span-7">
            <HairlinePanel tone="raised" className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                <div className="space-y-0.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Attempt 1 → Attempt 2 Comparison
                  </span>
                  <p className="text-sm font-medium text-ink">
                    Checkout Idempotency &amp; Latency Probe
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ScoreBadge score={54} label="Attempt 1" />
                  <span className="font-mono text-xs text-muted">→</span>
                  <ScoreBadge score={86} label="Attempt 2" delta={32} />
                </div>
              </div>

              <div className="space-y-3">
                {RETAKE_AXIS_DELTAS.map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink font-medium">{row.label}</span>
                      <span className="font-mono tabular-nums text-muted">
                        {row.before} → <span className="text-ink font-medium">{row.after}</span>{' '}
                        <span className="text-forest">(+{row.delta})</span>
                      </span>
                    </div>
                    <div className="relative h-2 w-full rounded-sm bg-surface border border-hairline overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-ochre/45"
                        style={{ width: `${row.before}%` }}
                        aria-hidden="true"
                      />
                      <div
                        className="absolute inset-y-0 left-0 border-r-2 border-forest bg-forest/25"
                        style={{ width: `${row.after}%` }}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-xs">
                <span className="font-mono text-[11px] text-forest">
                  Resolved: [Missing Result Metric], [Forgot Resume Metric]
                </span>
                <Link
                  to="/session"
                  className="inline-flex items-center gap-1 font-medium text-terracotta hover:underline"
                >
                  <span>Try a live round &amp; retake</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </HairlinePanel>
          </div>
        </div>
      </section>

      {/* 5. Below Fold — Section D: Plain-English Practice Transparency */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="space-y-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
                Plain-English Transparency
              </span>
              <h2 className="font-display text-3xl sm:text-4xl tracking-tight text-ink leading-[1.08]">
                Deliberate rehearsal without live-call gimmicks or billing traps.
              </h2>
            </div>

            <Link
              to="/charter"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline shrink-0"
            >
              <span>Read the full Calibration &amp; Ethics Charter</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-sm border border-hairline-strong bg-surface-raised">
            <div className="grid grid-cols-1 md:grid-cols-12 border-b border-hairline-strong bg-surface px-4 py-3 font-mono text-[11px] uppercase tracking-wider text-muted">
              <div className="md:col-span-3">Standard</div>
              <div className="md:col-span-5 text-ink">Mocklingo Studio</div>
              <div className="md:col-span-4 hidden md:block">Predatory Copilot Traps</div>
            </div>

            <div className="divide-y divide-hairline">
              {TRANSPARENCY_ROWS.map((row) => (
                <div
                  key={row.dimension}
                  className="grid grid-cols-1 gap-2 px-4 py-4 md:grid-cols-12 md:gap-6 md:items-baseline"
                >
                  <div className="md:col-span-3 font-mono text-xs font-medium text-ink">
                    {row.dimension}
                  </div>
                  <div className="md:col-span-5 text-sm leading-relaxed text-ink">
                    {row.mocklingo}
                  </div>
                  <div className="md:col-span-4 text-xs leading-relaxed text-muted">
                    <span className="md:hidden font-mono uppercase text-[10px] mr-1.5">
                      Avoided pattern:
                    </span>
                    {row.industryTrap}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

import { useState } from 'react';
import type { GapItem, GapMatrix } from '@/domains/interview/types/interview.types';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { cn } from '@/shared/ui/cn';

interface GapProbeMatrixProps {
  gapMatrix: GapMatrix;
  highlightedGapId?: string | null;
  onSelectGap?: (gapId: string) => void;
}

type BucketFilter = 'all' | GapItem['category'];

const BUCKET_META: Record<
  GapItem['category'],
  {
    title: string;
    shortLabel: string;
    badgeTone: string;
    accentBorder: string;
    description: string;
  }
> = {
  'missing-jd-requirement': {
    title: 'Missing JD Requirements',
    shortLabel: 'Missing JD',
    badgeTone: 'text-crimson border-crimson/35 bg-crimson-soft',
    accentBorder: 'border-l-crimson',
    description: 'Requirements in the target role without clear proof on your resume. Expect pointed probing here.',
  },
  'under-leveraged-resume': {
    title: 'Under-Leveraged Resume Bullets',
    shortLabel: 'Under-Leveraged',
    badgeTone: 'text-amber border-amber/35 bg-amber-soft',
    accentBorder: 'border-l-amber',
    description: 'Strong accomplishments on your resume that are not yet framed in the language of this JD.',
  },
  'matched-evidence': {
    title: 'Matched Evidence',
    shortLabel: 'Matched',
    badgeTone: 'text-forest border-forest/35 bg-forest-soft',
    accentBorder: 'border-l-forest',
    description: 'Direct alignment between your documented work and what the hiring team is screening for.',
  },
};

const BUCKET_ORDER: GapItem['category'][] = [
  'missing-jd-requirement',
  'under-leveraged-resume',
  'matched-evidence',
];

export function GapProbeMatrix({
  gapMatrix,
  highlightedGapId,
  onSelectGap,
}: GapProbeMatrixProps) {
  const [filter, setFilter] = useState<BucketFilter>('all');

  const counts: Record<GapItem['category'], number> = {
    'missing-jd-requirement': gapMatrix.missingCount,
    'under-leveraged-resume': gapMatrix.underLeveragedCount,
    'matched-evidence': gapMatrix.matchedCount,
  };

  const visibleBuckets =
    filter === 'all' ? BUCKET_ORDER : BUCKET_ORDER.filter((bucket) => bucket === filter);

  return (
    <div className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
      {/* Header & Coverage Meter */}
      <div className="p-4 sm:p-5 bg-paper flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
              Gap &amp; Probe Matrix
            </span>
            <ScoreBadge
              score={gapMatrix.matchCoveragePercent}
              label="Coverage"
              suffix="%"
            />
          </div>
          <h2 className="font-display font-semibold text-2xl sm:text-[1.75rem] tracking-[-0.025em] text-ink">
            {gapMatrix.roleTitle}
          </h2>
        </div>

        <div className="w-full sm:w-56 space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-muted">
            <span>Resume-to-JD alignment</span>
            <span className="text-ink font-medium">{gapMatrix.matchCoveragePercent}%</span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-[2px] bg-surface border border-hairline"
            role="progressbar"
            aria-valuenow={gapMatrix.matchCoveragePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Resume to job description match coverage"
          >
            <div
              className={cn(
                'h-full transition-all duration-300',
                gapMatrix.matchCoveragePercent >= 75
                  ? 'bg-forest'
                  : gapMatrix.matchCoveragePercent >= 50
                    ? 'bg-amber'
                    : 'bg-terracotta'
              )}
              style={{ width: `${Math.min(100, Math.max(0, gapMatrix.matchCoveragePercent))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bucket Summary Strip / Filter Tabs */}
      <div
        className="px-4 py-3 sm:px-5 bg-surface flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter gap matrix categories"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          onClick={() => setFilter('all')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer',
            filter === 'all'
              ? 'border-ink bg-ink text-paper'
              : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
          )}
        >
          <span>All Signals</span>
          <span className={filter === 'all' ? 'text-paper' : 'text-subtle'}>
            ({gapMatrix.items.length})
          </span>
        </button>

        {BUCKET_ORDER.map((category) => {
          const meta = BUCKET_META[category];
          const active = filter === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(category)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer',
                active
                  ? 'border-ink bg-ink text-paper'
                  : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
              )}
            >
              <span>{meta.shortLabel}</span>
              <span className={active ? 'text-paper' : 'text-subtle'}>
                ({counts[category]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Three-Bucket Flat Ledger */}
      <div className="divide-y divide-hairline">
        {visibleBuckets.map((category) => {
          const meta = BUCKET_META[category];
          const items = gapMatrix.items.filter((item) => item.category === category);

          return (
            <section key={category} aria-label={meta.title}>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between border-b border-hairline bg-paper px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider',
                      meta.badgeTone
                    )}
                  >
                    {meta.title}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-subtle">
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <p className="text-xs text-muted">{meta.description}</p>
              </div>

              {items.length === 0 ? (
                <p className="px-4 py-4 sm:px-5 text-xs text-muted">
                  No signals classified in this bucket for the current Resume and JD pair.
                </p>
              ) : (
                <div className="divide-y divide-hairline">
                  {items.map((item) => {
                    const isHighlighted = highlightedGapId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectGap?.(item.id)}
                        className={cn(
                          'border-l-2 p-4 sm:px-5 transition-colors',
                          meta.accentBorder,
                          onSelectGap && 'cursor-pointer hover:bg-surface',
                          isHighlighted && 'bg-accent-soft'
                        )}
                      >
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
                          <div className="lg:col-span-4 space-y-1.5">
                            <p className="text-sm font-semibold text-ink">
                              {item.skillOrTheme}
                            </p>
                            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-terracotta">
                              Interviewer Probe Angle
                            </p>
                            <p className="font-editorial text-[15px] leading-snug text-ink">
                              {item.probeAngle}
                            </p>
                          </div>

                          <div className="lg:col-span-4 space-y-1">
                            <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                              Target JD Requirement
                            </span>
                            <p className="text-xs leading-relaxed text-ink">
                              {item.jdRequirement}
                            </p>
                          </div>

                          <div className="lg:col-span-4 space-y-1">
                            <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                              Resume Evidence
                            </span>
                            {item.resumeEvidence ? (
                              <p className="border-l-2 border-hairline-strong pl-3 text-xs leading-relaxed text-ink">
                                &ldquo;{item.resumeEvidence}&rdquo;
                              </p>
                            ) : (
                              <p className="text-xs text-crimson">
                                No direct metric or bullet found in resume text.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

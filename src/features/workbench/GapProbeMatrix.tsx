import { useState } from 'react';
import type { GapItem, GapMatrix } from '@/domains/interview/types/interview.types';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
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
    badgeTone: 'text-crimson border-crimson/35 bg-crimson/8',
    accentBorder: 'border-l-crimson',
    description: 'Requirements in the target role without clear proof on your resume—expect pointed probing here.',
  },
  'under-leveraged-resume': {
    title: 'Under-Leveraged Resume Bullets',
    shortLabel: 'Under-Leveraged',
    badgeTone: 'text-terracotta border-terracotta/35 bg-terracotta/8',
    accentBorder: 'border-l-terracotta',
    description: 'Strong accomplishments on your resume that are not yet framed in the language of this JD.',
  },
  'matched-evidence': {
    title: 'Matched Evidence',
    shortLabel: 'Matched',
    badgeTone: 'text-forest border-forest/35 bg-forest/8',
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
    <HairlinePanel tone="raised" className="space-y-6">
      {/* Header & Coverage Meter */}
      <div className="flex flex-col gap-4 border-b border-hairline pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Gap &amp; Probe Matrix
            </span>
            <ScoreBadge
              score={gapMatrix.matchCoveragePercent}
              label="Coverage"
              suffix="%"
            />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl tracking-tight text-ink">
            {gapMatrix.roleTitle}
          </h2>
        </div>

        <div className="w-full sm:w-56 space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-muted">
            <span>Resume-to-JD alignment</span>
            <span className="text-ink font-medium">{gapMatrix.matchCoveragePercent}%</span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-sm bg-surface border border-hairline"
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
                    ? 'bg-ochre'
                    : 'bg-terracotta'
              )}
              style={{ width: `${Math.min(100, Math.max(0, gapMatrix.matchCoveragePercent))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bucket Summary Strip / Filter Tabs */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter gap matrix categories"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          onClick={() => setFilter('all')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer',
            filter === 'all'
              ? 'border-ink bg-ink text-paper'
              : 'border-hairline-strong bg-paper text-muted hover:text-ink'
          )}
        >
          <span>All Signals</span>
          <span className="opacity-75">({gapMatrix.items.length})</span>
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
                'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer',
                active
                  ? 'border-ink bg-ink text-paper'
                  : 'border-hairline-strong bg-paper text-muted hover:text-ink'
              )}
            >
              <span>{meta.shortLabel}</span>
              <span className="opacity-80">({counts[category]})</span>
            </button>
          );
        })}
      </div>

      {/* Three-Bucket Editorial Ledger */}
      <div className="space-y-6">
        {visibleBuckets.map((category) => {
          const meta = BUCKET_META[category];
          const items = gapMatrix.items.filter((item) => item.category === category);

          return (
            <section key={category} aria-label={meta.title} className="space-y-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between border-b border-hairline pb-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider',
                      meta.badgeTone
                    )}
                  >
                    {meta.title}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-muted">
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <p className="text-xs text-muted">{meta.description}</p>
              </div>

              {items.length === 0 ? (
                <p className="rounded-sm border border-dashed border-hairline bg-paper px-4 py-3 text-xs text-muted">
                  No signals classified in this bucket for the current Resume and JD pair.
                </p>
              ) : (
                <div className="divide-y divide-hairline border border-hairline rounded-sm bg-paper">
                  {items.map((item) => {
                    const isHighlighted = highlightedGapId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectGap?.(item.id)}
                        className={cn(
                          'border-l-2 p-4 transition-colors',
                          meta.accentBorder,
                          onSelectGap && 'cursor-pointer hover:bg-surface/45',
                          isHighlighted && 'bg-surface/70'
                        )}
                      >
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-5">
                          <div className="lg:col-span-4 space-y-1">
                            <p className="text-sm font-semibold text-ink">
                              {item.skillOrTheme}
                            </p>
                            <p className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
                              Interviewer Probe Angle
                            </p>
                            <p className="font-editorial text-[15px] leading-snug text-ink/90">
                              {item.probeAngle}
                            </p>
                          </div>

                          <div className="lg:col-span-4 space-y-1">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                              Target JD Requirement
                            </span>
                            <p className="text-xs leading-relaxed text-ink/90">
                              {item.jdRequirement}
                            </p>
                          </div>

                          <div className="lg:col-span-4 space-y-1">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                              Resume Evidence
                            </span>
                            {item.resumeEvidence ? (
                              <p className="text-xs leading-relaxed text-ink/90 bg-surface/65 border border-hairline rounded-sm px-2.5 py-2">
                                &ldquo;{item.resumeEvidence}&rdquo;
                              </p>
                            ) : (
                              <p className="text-xs italic text-muted bg-surface/35 border border-dashed border-hairline rounded-sm px-2.5 py-2">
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
    </HairlinePanel>
  );
}

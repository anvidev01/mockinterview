import { useState } from 'react';
import type { ExtendedRubricAxisScore } from '@/domains/analytics/engine/extendedReportScorer';
import type {
  CitedAnnotation,
  RubricAxisId,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { cn } from '@/shared/ui/cn';

interface RubricScorecardProps {
  rubric: RubricBreakdown;
  selectedAxisId: RubricAxisId | null;
  onSelectAxis: (axisId: RubricAxisId | null) => void;
  annotations?: CitedAnnotation[];
  attemptLabel?: string;
  extendedAxes?: ExtendedRubricAxisScore[];
}

function getBarTone(score: number): string {
  if (score >= 80) return 'bg-forest';
  if (score >= 62) return 'bg-amber';
  return 'bg-crimson';
}

function getScoreTextTone(score: number): string {
  if (score >= 80) return 'text-forest';
  if (score >= 62) return 'text-amber';
  return 'text-crimson';
}

export function RubricScorecard({
  rubric,
  selectedAxisId,
  onSelectAxis,
  annotations = rubric.annotations,
  attemptLabel = 'Attempt 1',
  extendedAxes,
}: RubricScorecardProps) {
  const [viewMode, setViewMode] = useState<'5-axis' | '6-axis'>('5-axis');
  const showExtended = viewMode === '6-axis' && Boolean(extendedAxes && extendedAxes.length > 0);

  return (
    <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 bg-surface p-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
              {showExtended ? '6-Axis Competency Breakdown' : '5-Axis Rubric Breakdown'}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider border border-hairline-strong bg-paper px-1.5 py-0.5 rounded-[2px] text-subtle">
              {attemptLabel}
            </span>
          </div>
          <p className="text-xs text-muted">
            Select any axis to highlight its matching transcript citations.
          </p>
          {extendedAxes && extendedAxes.length > 0 ? (
            <div
              className="no-print inline-flex items-center rounded-[4px] border border-hairline-strong bg-paper p-0.5 pt-0.5"
              role="tablist"
              aria-label="Rubric view mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === '5-axis'}
                onClick={() => setViewMode('5-axis')}
                className={cn(
                  'px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer',
                  viewMode === '5-axis'
                    ? 'bg-ink text-paper font-medium'
                    : 'text-muted hover:text-ink'
                )}
              >
                5-Axis Core
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === '6-axis'}
                onClick={() => setViewMode('6-axis')}
                className={cn(
                  'px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer',
                  viewMode === '6-axis'
                    ? 'bg-ink text-paper font-medium'
                    : 'text-muted hover:text-ink'
                )}
              >
                6-Axis Extended
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {selectedAxisId ? (
            <button
              type="button"
              onClick={() => onSelectAxis(null)}
              className="no-print font-mono text-[11px] text-terracotta hover:underline cursor-pointer"
            >
              Clear filter
            </button>
          ) : null}
          <ScoreBadge score={rubric.overallScore} label="Overall" />
        </div>
      </div>

      {showExtended && extendedAxes ? (
        <div
          className="divide-y divide-hairline"
          role="list"
          aria-label="Extended competency axis scores"
        >
          {extendedAxes.map((axis) => {
            const isSelected = selectedAxisId === axis.mappedPrimaryAxisId;
            const matchingCount = annotations.filter(
              (a) => a.axisId === axis.mappedPrimaryAxisId
            ).length;

            return (
              <button
                key={axis.axisId}
                type="button"
                onClick={() =>
                  onSelectAxis(isSelected ? null : axis.mappedPrimaryAxisId)
                }
                aria-pressed={isSelected}
                className={cn(
                  'w-full text-left px-5 py-4 border-l-2 transition-colors duration-100 cursor-pointer',
                  isSelected
                    ? 'border-l-terracotta bg-accent-soft'
                    : 'border-l-transparent bg-surface-raised hover:bg-surface'
                )}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-ink">{axis.label}</span>
                    {matchingCount > 0 ? (
                      <span className="font-mono text-[10px] text-subtle tabular-nums">
                        {matchingCount} {matchingCount === 1 ? 'citation' : 'citations'}
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={cn(
                      'font-mono text-sm font-semibold tabular-nums shrink-0',
                      getScoreTextTone(axis.score)
                    )}
                  >
                    {axis.score}/100
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[2px] bg-surface">
                  <div
                    className={cn('h-full transition-all duration-200', getBarTone(axis.score))}
                    style={{ width: `${Math.max(4, Math.min(100, axis.score))}%` }}
                  />
                </div>

                <p className="mt-2 text-xs leading-relaxed text-muted">{axis.summary}</p>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-hairline" role="list" aria-label="Rubric axis scores">
          {rubric.axes.map((axis) => {
            const isSelected = selectedAxisId === axis.axisId;
            const matchingCount = annotations.filter((a) => a.axisId === axis.axisId).length;
            const isRecommended = rubric.recommendedRetakeAxis === axis.axisId;

            return (
              <button
                key={axis.axisId}
                type="button"
                onClick={() => onSelectAxis(isSelected ? null : axis.axisId)}
                aria-pressed={isSelected}
                className={cn(
                  'w-full text-left px-5 py-4 border-l-2 transition-colors duration-100 cursor-pointer',
                  isSelected
                    ? 'border-l-terracotta bg-accent-soft'
                    : 'border-l-transparent bg-surface-raised hover:bg-surface'
                )}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-ink">{axis.label}</span>
                    {isRecommended ? (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta bg-accent-soft px-1.5 py-0.5 rounded-[2px] font-medium">
                        Drill target
                      </span>
                    ) : null}
                    {matchingCount > 0 ? (
                      <span className="font-mono text-[10px] text-subtle tabular-nums">
                        {matchingCount} {matchingCount === 1 ? 'citation' : 'citations'}
                      </span>
                    ) : null}
                  </div>

                  <span
                    className={cn(
                      'font-mono text-sm font-semibold tabular-nums shrink-0',
                      getScoreTextTone(axis.score)
                    )}
                  >
                    {axis.score}/100
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[2px] bg-surface">
                  <div
                    className={cn('h-full transition-all duration-200', getBarTone(axis.score))}
                    style={{ width: `${Math.max(4, Math.min(100, axis.score))}%` }}
                  />
                </div>

                <p className="mt-2 text-xs leading-relaxed text-muted">{axis.summary}</p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

import type {
  CitedAnnotation,
  RubricAxisId,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { cn } from '@/shared/ui/cn';

interface RubricScorecardProps {
  rubric: RubricBreakdown;
  selectedAxisId: RubricAxisId | null;
  onSelectAxis: (axisId: RubricAxisId | null) => void;
  annotations?: CitedAnnotation[];
  attemptLabel?: string;
}

function getBarTone(score: number): string {
  if (score >= 80) return 'bg-forest';
  if (score >= 62) return 'bg-ochre';
  return 'bg-crimson';
}

function getScoreTextTone(score: number): string {
  if (score >= 80) return 'text-forest';
  if (score >= 62) return 'text-ochre';
  return 'text-crimson';
}

export function RubricScorecard({
  rubric,
  selectedAxisId,
  onSelectAxis,
  annotations = rubric.annotations,
  attemptLabel = 'Attempt 1',
}: RubricScorecardProps) {
  return (
    <HairlinePanel tone="raised" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
              5-Axis Rubric Breakdown
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider border border-hairline-strong bg-surface px-1.5 py-0.5 rounded-sm text-muted">
              {attemptLabel}
            </span>
          </div>
          <p className="text-xs text-muted">
            Select any axis to highlight its matching transcript citations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedAxisId ? (
            <button
              type="button"
              onClick={() => onSelectAxis(null)}
              className="font-mono text-[11px] text-terracotta hover:underline cursor-pointer"
            >
              Clear filter
            </button>
          ) : null}
          <ScoreBadge score={rubric.overallScore} label="Overall" />
        </div>
      </div>

      <div className="space-y-2.5" role="list" aria-label="Rubric axis scores">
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
                'w-full text-left rounded-sm border p-3.5 transition-colors duration-100 cursor-pointer',
                isSelected
                  ? 'border-terracotta bg-surface'
                  : 'border-hairline bg-paper/60 hover:bg-surface/65 hover:border-hairline-strong'
              )}
            >
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink">{axis.label}</span>
                  {isRecommended ? (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta border border-terracotta/35 bg-terracotta/8 px-1.5 py-0.5 rounded-sm">
                      Drill target
                    </span>
                  ) : null}
                  {matchingCount > 0 ? (
                    <span className="font-mono text-[10px] text-muted tabular-nums">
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

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-xs border border-hairline/70 bg-surface">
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
    </HairlinePanel>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import type { BatchGapInsight } from '@/domains/analytics/repositories/placementRepository';
import { Button } from '@/shared/ui/Button';

interface BatchGapInsightsProps {
  gaps: BatchGapInsight[];
  onAssignDrill: (gapId: string, topic: string) => void;
}

export function BatchGapInsights({ gaps, onAssignDrill }: BatchGapInsightsProps) {
  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Recurring batch gaps and drill assignment"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
            Recurring Batch Bottlenecks
          </div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            Cohort Weaknesses &amp; Targeted Drill Assignment
          </h2>
        </div>
        <Link
          to="/roadmap"
          className="font-mono text-[11px] text-terracotta hover:underline inline-flex items-center gap-1"
        >
          View assigned drills in Roadmap
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      {gaps.length === 0 ? (
        <div className="p-6 text-sm text-muted bg-paper">
          No batch gap insights match the current branch and tier filter combination.
        </div>
      ) : (
        <div className="divide-y divide-hairline">
          {gaps.map((gap) => (
            <div
              key={gap.id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider border border-hairline-strong bg-surface px-1.5 py-0.5 rounded-[2px] text-ink">
                    {gap.tier}
                  </span>
                  <span className="font-mono text-[11px] text-crimson font-semibold tabular-nums">
                    {gap.failureRatePercent}% miss rate
                  </span>
                  <span className="font-mono text-[11px] text-muted tabular-nums">
                    Batch avg {gap.avgScore}/100
                  </span>
                  <span className="font-mono text-[10px] text-subtle">
                    Branches: {gap.affectedBranches.join(', ')}
                  </span>
                </div>
                <div className="text-sm font-semibold text-ink">{gap.topic}</div>
                <p className="text-xs text-muted">
                  Recommended placement prep target: Week {gap.recommendedWeek} drill sequence.
                </p>
              </div>

              <div className="shrink-0">
                {gap.assigned ? (
                  <Link to={`/roadmap?topic=${encodeURIComponent(gap.topic)}`}>
                    <Button variant="secondary" size="sm">
                      <Check className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                      Assigned to Roadmap
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onAssignDrill(gap.id, gap.topic)}
                  >
                    Assign Drill to Roadmap
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

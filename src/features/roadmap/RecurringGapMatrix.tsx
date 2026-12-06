import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { RecurringGapSummary } from '@/domains/analytics/engine/roadmapEngine';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

interface RecurringGapMatrixProps {
  gaps: RecurringGapSummary[];
  sessionCount: number;
  highlightedTopic?: string | null;
}

const SEVERITY_STYLES: Record<RecurringGapSummary['severity'], string> = {
  high: 'border-crimson/40 bg-crimson-soft text-crimson',
  medium: 'border-amber/40 bg-amber-soft text-amber',
  watch: 'border-hairline-strong bg-surface text-muted',
};

export function RecurringGapMatrix({
  gaps,
  sessionCount,
  highlightedTopic,
}: RecurringGapMatrixProps) {
  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Recurring knowledge gaps across session history"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-semibold">
            Recurring Knowledge-Gap Engine
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            Repeated Weak Axes &amp; Unverified JD Concepts
          </h2>
        </div>
        <span className="font-mono text-xs text-muted tabular-nums">
          Aggregated across {sessionCount} {sessionCount === 1 ? 'session' : 'sessions'}
        </span>
      </div>

      {gaps.length === 0 ? (
        <div className="p-6 bg-paper flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <p className="text-sm font-medium text-ink">
              No recurring weak spots logged in local history yet.
            </p>
            <p className="text-xs text-muted leading-relaxed">
              Run a mock interview in Session Room or load a completed debrief to surface repeated
              rubric gaps and missed resume metrics here.
            </p>
          </div>
          <Link to="/workbench">
            <Button variant="primary" size="sm">
              Start in Workbench
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-hairline">
          {gaps.map((gap) => {
            const isHighlighted =
              Boolean(highlightedTopic) &&
              gap.topic.toLowerCase().includes((highlightedTopic ?? '').toLowerCase());

            return (
              <div
                key={gap.id}
                className={cn(
                  'flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6 transition-colors',
                  isHighlighted ? 'border-l-4 border-l-terracotta bg-accent-soft/50' : 'bg-surface-raised'
                )}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'font-mono text-[10px] uppercase tracking-wider border px-1.5 py-0.5 rounded-[2px] font-medium',
                        SEVERITY_STYLES[gap.severity]
                      )}
                    >
                      {gap.severity} priority
                    </span>
                    <span className="font-mono text-[11px] text-subtle tabular-nums">
                      {gap.occurrences}x flagged
                    </span>
                    {gap.averageScore !== null ? (
                      <span className="font-mono text-[11px] text-ink font-semibold tabular-nums">
                        Avg {gap.averageScore}/100
                      </span>
                    ) : null}
                  </div>
                  <div className="text-sm font-semibold text-ink">{gap.topic}</div>
                  <p className="text-xs text-muted leading-relaxed">{gap.evidenceNote}</p>
                </div>

                <Link to={gap.rehearsePath} className="shrink-0">
                  <Button variant="outline" size="sm">
                    Rehearse this weak topic
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

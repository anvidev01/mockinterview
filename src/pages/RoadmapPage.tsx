import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useRoadmapPlan } from '@/domains/analytics/hooks/useRoadmapPlan';
import { PersonalizedRoadmapBoard } from '@/features/roadmap/PersonalizedRoadmapBoard';
import { ReadinessMilestoneStrip } from '@/features/roadmap/ReadinessMilestoneStrip';
import { RecurringGapMatrix } from '@/features/roadmap/RecurringGapMatrix';
import { PageShell } from '@/shared/layout/PageShell';
import { Button } from '@/shared/ui/Button';

export function RoadmapPage() {
  const [searchParams] = useSearchParams();
  const topicParam = searchParams.get('topic');
  const assignedTopicRef = useRef<string | null>(null);

  const { plan, readiness, assignTopic, toggleTask, resetProgress } = useRoadmapPlan();

  useEffect(() => {
    if (topicParam && assignedTopicRef.current !== topicParam) {
      assignedTopicRef.current = topicParam;
      assignTopic(topicParam);
    }
  }, [topicParam, assignTopic]);

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <header className="border-b border-hairline pb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-subtle">
              <span className="text-terracotta font-semibold">Personalized Learning Roadmap</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {plan.sessionCount} {plan.sessionCount === 1 ? 'session' : 'sessions'} analyzed
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Close Recurring Gaps Across Weekly Drill Phases
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-muted">
              Every milestone and badge below reflects real scored interview attempts, 90-second
              micro-retakes, and verified drill completions stored in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/session">
              <Button variant="primary" size="sm">
                Open Session Room
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/debrief">
              <Button variant="outline" size="sm">
                Review Debrief
              </Button>
            </Link>
          </div>
        </header>

        <ReadinessMilestoneStrip
          readiness={readiness}
          roadmapProgressPercent={plan.completionPercent}
        />

        <RecurringGapMatrix
          gaps={plan.recurringGaps}
          sessionCount={plan.sessionCount}
          highlightedTopic={topicParam}
        />

        <PersonalizedRoadmapBoard
          plan={plan}
          onToggleTask={toggleTask}
          onResetProgress={resetProgress}
        />
      </div>
    </PageShell>
  );
}

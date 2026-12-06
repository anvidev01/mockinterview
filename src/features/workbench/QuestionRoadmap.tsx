import { ArrowRight } from 'lucide-react';
import type { InterviewQuestion } from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

interface QuestionRoadmapProps {
  roadmap: InterviewQuestion[];
  highlightedGapId?: string | null;
  onSelectQuestionGap?: (gapId: string) => void;
  onStartSession: () => void;
  isStarting?: boolean;
}

export function QuestionRoadmap({
  roadmap,
  highlightedGapId,
  onSelectQuestionGap,
  onStartSession,
  isStarting = false,
}: QuestionRoadmapProps) {
  return (
    <div className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
      <div className="bg-surface px-4 py-4 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
            Tailored 3-Question Roadmap
          </span>
          <h2 className="font-display font-semibold text-2xl sm:text-[1.75rem] tracking-[-0.025em] text-ink">
            Questions derived from your exact gaps
          </h2>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={onStartSession}
          disabled={isStarting || roadmap.length === 0}
        >
          <span>{isStarting ? 'Preparing session...' : 'Start 3-question session'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <ol className="divide-y divide-hairline">
        {roadmap.map((question) => {
          const isLinked = highlightedGapId === question.targetGapId;
          const indexLabel = String(question.order).padStart(2, '0');

          return (
            <li
              key={question.id}
              onMouseEnter={() => onSelectQuestionGap?.(question.targetGapId)}
              className={cn(
                'border-l-2 p-4 sm:p-5 transition-colors',
                isLinked ? 'border-l-terracotta bg-accent-soft' : 'border-l-transparent bg-surface-raised'
              )}
            >
              <div className="flex flex-col gap-4 md:flex-row md:gap-6">
                <div className="flex items-start gap-3 md:w-20 md:shrink-0 md:flex-col md:gap-1">
                  <span className="font-mono text-lg tabular-nums font-medium text-terracotta">
                    {indexLabel}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                    Round Prompt
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  <p className="font-editorial text-lg sm:text-[19px] leading-snug text-ink">
                    &ldquo;{question.prompt}&rdquo;
                  </p>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="space-y-1">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                        Why this question was selected
                      </span>
                      <p className="text-xs leading-relaxed text-muted">
                        {question.rationale}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                        Resume Anchor &amp; Expected Evidence
                      </span>
                      <blockquote className="border-l-2 border-amber pl-3 py-0.5 text-xs leading-relaxed text-ink">
                        {question.resumeAnchorSnippet}
                      </blockquote>
                      <p className="font-mono text-[11px] text-subtle pt-0.5">
                        Target metric signal: {question.expectedMetricsHint}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="bg-paper px-4 py-4 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          Each prompt branches into a live adaptive follow-up based on what you omit or claim.
        </p>
        <Button
          variant="primary"
          size="md"
          onClick={onStartSession}
          disabled={isStarting || roadmap.length === 0}
        >
          <span>{isStarting ? 'Preparing session...' : 'Start 3-question session'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

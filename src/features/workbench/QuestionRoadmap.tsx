import { ArrowRight } from 'lucide-react';
import type { InterviewQuestion } from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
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
    <HairlinePanel tone="surface" className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-hairline-strong pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Tailored 3-Question Roadmap
          </span>
          <h2 className="font-display text-2xl sm:text-3xl tracking-tight text-ink">
            Questions derived from your exact gaps
          </h2>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={onStartSession}
          disabled={isStarting || roadmap.length === 0}
        >
          <span>{isStarting ? 'Preparing session…' : 'Start 3-question session'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <ol className="space-y-4">
        {roadmap.map((question) => {
          const isLinked = highlightedGapId === question.targetGapId;
          const indexLabel = String(question.order).padStart(2, '0');

          return (
            <li
              key={question.id}
              onMouseEnter={() => onSelectQuestionGap?.(question.targetGapId)}
              className={cn(
                'rounded-sm border bg-surface-raised p-4 sm:p-5 transition-colors',
                isLinked ? 'border-terracotta' : 'border-hairline'
              )}
            >
              <div className="flex flex-col gap-4 md:flex-row md:gap-6">
                <div className="flex items-start gap-3 md:w-20 md:shrink-0 md:flex-col md:gap-1">
                  <span className="font-mono text-lg tabular-nums font-medium text-terracotta">
                    {indexLabel}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Round Prompt
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  <p className="font-editorial text-lg sm:text-[19px] leading-snug text-ink">
                    &ldquo;{question.prompt}&rdquo;
                  </p>

                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <div className="space-y-1">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                        Why this question was selected
                      </span>
                      <p className="text-xs leading-relaxed text-ink/85">
                        {question.rationale}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                        Resume Anchor &amp; Expected Evidence
                      </span>
                      <blockquote className="border-l-2 border-ochre bg-surface/65 px-3 py-1.5 text-xs leading-relaxed text-ink/90">
                        {question.resumeAnchorSnippet}
                      </blockquote>
                      <p className="font-mono text-[11px] text-muted pt-0.5">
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

      <div className="flex flex-col gap-3 border-t border-hairline-strong pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          Each prompt branches into a live adaptive follow-up based on what you omit or claim.
        </p>
        <Button
          variant="primary"
          size="md"
          onClick={onStartSession}
          disabled={isStarting || roadmap.length === 0}
        >
          <span>{isStarting ? 'Preparing session…' : 'Start 3-question session'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </HairlinePanel>
  );
}

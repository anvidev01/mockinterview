import { useState, type KeyboardEvent } from 'react';
import { ArrowRight, CornerDownLeft } from 'lucide-react';
import type { EngineStreamStatus } from '@/domains/interview/contracts/interview-service.contract';
import type {
  AdaptiveFollowUp,
  AnswerAttempt,
} from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { TranscriptTag } from '@/shared/ui/TranscriptTag';

interface AdaptiveFollowUpCardProps {
  streamStatus: EngineStreamStatus;
  followUp: AdaptiveFollowUp | null;
  scoredAttempt: AnswerAttempt | null;
  isLastQuestion: boolean;
  nextQuestionNumber: number;
  personalityLabel?: string;
  framedProbeQuestion?: string;
  onSubmitFollowUp: (followUpAnswerText: string) => Promise<void>;
  onSkipFollowUp: () => Promise<void>;
  onAdvanceNext: () => void;
  onFinishToDebrief: () => void;
}

export function AdaptiveFollowUpCard({
  streamStatus,
  followUp,
  scoredAttempt,
  isLastQuestion,
  nextQuestionNumber,
  personalityLabel,
  framedProbeQuestion,
  onSubmitFollowUp,
  onSkipFollowUp,
  onAdvanceNext,
  onFinishToDebrief,
}: AdaptiveFollowUpCardProps) {
  const [followUpText, setFollowUpText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLoadingProbe = streamStatus === 'analyzing' || streamStatus === 'streaming';

  if (!isLoadingProbe && !followUp && !scoredAttempt) {
    return null;
  }

  const handleSubmit = async () => {
    if (!followUpText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSubmitFollowUp(followUpText.trim());
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSkipFollowUp();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleSubmit();
    }
  };

  const wordCount = followUpText.trim() ? followUpText.trim().split(/\s+/).length : 0;

  return (
    <section
      className="border border-hairline-strong border-l-4 border-l-terracotta bg-surface rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-semibold">
            Adaptive Cross-Examination
          </span>
          {personalityLabel ? (
            <span className="font-mono text-[10px] uppercase tracking-wider bg-surface-raised border border-hairline px-2 py-0.5 rounded-[2px] text-ink">
              {personalityLabel}
            </span>
          ) : null}
          {followUp?.focusedGap ? (
            <span className="font-mono text-[10px] uppercase tracking-wider bg-paper px-2 py-0.5 rounded-[2px] text-subtle">
              Focus: {followUp.focusedGap}
            </span>
          ) : null}
        </div>

        <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
          {streamStatus === 'analyzing'
            ? 'Analyzing response...'
            : streamStatus === 'streaming'
              ? 'Drafting probe...'
              : scoredAttempt
                ? 'Scored & saved'
                : 'Follow-up ready'}
        </span>
      </div>

      {isLoadingProbe ? (
        <div className="bg-surface-raised p-5 sm:p-6 space-y-2.5">
          <p className="font-editorial text-lg text-ink">
            {streamStatus === 'analyzing'
              ? 'Cross-checking your answer against resume metrics and JD requirements...'
              : 'Generating targeted follow-up probe...'}
          </p>
          <div className="h-1.5 w-48 overflow-hidden rounded-[2px] bg-hairline">
            <div className="h-full w-2/3 bg-terracotta animate-pulse" />
          </div>
        </div>
      ) : null}

      {!isLoadingProbe && followUp ? (
        <>
          <div className="bg-surface-raised p-5 sm:p-6 space-y-3">
            <div className="border-l-2 border-l-amber pl-3 text-xs leading-relaxed text-muted">
              <span className="font-mono text-[10px] uppercase tracking-wider text-amber font-medium mr-2">
                Trigger reason:
              </span>
              {followUp.triggerReason}
            </div>

            <blockquote className="font-editorial text-xl leading-snug text-ink">
              &ldquo;{framedProbeQuestion ?? followUp.probeQuestion}&rdquo;
            </blockquote>
          </div>

          {!scoredAttempt ? (
            <div className="bg-paper p-5 sm:p-6 space-y-3">
              <label htmlFor="adaptive-followup-input" className="sr-only">
                Follow-up response
              </label>
              <textarea
                id="adaptive-followup-input"
                rows={4}
                value={followUpText}
                onChange={(e) => setFollowUpText(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSubmitting}
                placeholder="Answer the follow-up directly with your specific action, metric, or trade-off..."
                className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 font-mono text-[11px] text-subtle tabular-nums">
                  <span>{wordCount} words</span>
                  <span className="hidden sm:inline">· Cmd/Ctrl+Enter to submit</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleSkip()}
                    disabled={isSubmitting}
                  >
                    Skip to scoring
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleSubmit()}
                    disabled={!followUpText.trim() || isSubmitting}
                  >
                    <CornerDownLeft className="h-3.5 w-3.5" />
                    {isSubmitting ? 'Scoring...' : 'Submit follow-up & score'}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {scoredAttempt.followUpAnswerText ? (
                <div className="bg-paper px-5 py-4 sm:px-6 space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                    Your follow-up response
                  </div>
                  <p className="text-sm leading-relaxed text-ink">
                    {scoredAttempt.followUpAnswerText}
                  </p>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-raised px-5 py-4 sm:px-6">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <ScoreBadge score={scoredAttempt.rubric.overallScore} label="Initial Score" />
                    {scoredAttempt.rubric.annotations.slice(0, 3).map((ann) => (
                      <TranscriptTag key={ann.id} tag={ann.tag} label={ann.label} />
                    ))}
                  </div>
                  <p className="text-xs text-muted">
                    Full sentence-level citations and 90-second micro-retake are queued in your
                    Debrief.
                  </p>
                </div>

                {isLastQuestion ? (
                  <Button variant="primary" size="md" onClick={onFinishToDebrief}>
                    Finish &amp; Open Cited Debrief
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button variant="primary" size="md" onClick={onAdvanceNext}>
                    Continue to Question {String(nextQuestionNumber).padStart(2, '0')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </>
          )}
        </>
      ) : null}
    </section>
  );
}

import { useState, type KeyboardEvent } from 'react';
import { ArrowRight, CornerDownLeft } from 'lucide-react';
import type { EngineStreamStatus } from '@/domains/interview/contracts/interview-service.contract';
import type {
  AdaptiveFollowUp,
  AnswerAttempt,
} from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { TranscriptTag } from '@/shared/ui/TranscriptTag';

interface AdaptiveFollowUpCardProps {
  streamStatus: EngineStreamStatus;
  followUp: AdaptiveFollowUp | null;
  scoredAttempt: AnswerAttempt | null;
  isLastQuestion: boolean;
  nextQuestionNumber: number;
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
    <HairlinePanel
      tone="surface"
      className="border-l-4 border-l-terracotta space-y-4"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline-strong pb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-semibold">
            Adaptive Cross-Examination
          </span>
          {followUp?.focusedGap ? (
            <span className="font-mono text-[10px] uppercase tracking-wider border border-hairline-strong bg-paper px-2 py-0.5 rounded-sm text-muted">
              Focus: {followUp.focusedGap}
            </span>
          ) : null}
        </div>

        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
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
        <div className="space-y-2 py-2">
          <p className="font-editorial text-lg text-ink">
            {streamStatus === 'analyzing'
              ? 'Cross-checking your answer against resume metrics and JD requirements...'
              : 'Generating targeted follow-up probe...'}
          </p>
          <div className="h-1.5 w-48 overflow-hidden rounded-xs bg-hairline">
            <div className="h-full w-2/3 bg-terracotta animate-pulse" />
          </div>
        </div>
      ) : null}

      {!isLoadingProbe && followUp ? (
        <div className="space-y-4">
          <div className="rounded-sm border border-hairline bg-paper/80 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ochre mr-2">
              Trigger reason:
            </span>
            {followUp.triggerReason}
          </div>

          <blockquote className="font-editorial text-xl leading-snug text-ink">
            “{followUp.probeQuestion}”
          </blockquote>

          {!scoredAttempt ? (
            <div className="space-y-3 pt-1">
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
                className="w-full rounded-sm border border-hairline-strong bg-surface-raised px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/70 focus:border-terracotta focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 font-mono text-[11px] text-muted tabular-nums">
                  <span>{wordCount} words</span>
                  <span className="hidden sm:inline">• Cmd/Ctrl+Enter to submit</span>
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
            <div className="space-y-4 border-t border-hairline-strong pt-4">
              {scoredAttempt.followUpAnswerText ? (
                <div className="rounded-sm border border-hairline bg-paper px-3.5 py-2.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
                    Your follow-up response
                  </div>
                  <p className="text-sm leading-relaxed text-ink">
                    {scoredAttempt.followUpAnswerText}
                  </p>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-hairline bg-surface-raised p-3.5">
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
            </div>
          )}
        </div>
      ) : null}
    </HairlinePanel>
  );
}

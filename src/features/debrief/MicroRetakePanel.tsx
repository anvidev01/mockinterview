import { useEffect, useState, type KeyboardEvent } from 'react';
import { CornerDownLeft, RotateCcw } from 'lucide-react';
import {
  useMicroRetake,
  type SubmitRetakeResult,
} from '@/domains/interview/hooks/useMicroRetake';
import type {
  AnswerAttempt,
  CitationTagKind,
  InterviewQuestion,
  RetakeDelta,
} from '@/domains/interview/types/interview.types';

const CITATION_TAG_LABELS: Record<CitationTagKind, string> = {
  'strong-ownership': 'Strong Ownership',
  'missing-result-metric': 'Missing Result Metric',
  'unverified-claim': 'Unverified Claim',
  'forgot-resume-metric': 'Forgot Resume Metric',
  ramble: 'Ramble / Low Signal',
};
import { Button } from '@/shared/ui/Button';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { TabularTimer } from '@/shared/ui/TabularTimer';
import { cn } from '@/shared/ui/cn';

interface MicroRetakePanelProps {
  question: InterviewQuestion;
  attempt1: AnswerAttempt;
  attempt2: AnswerAttempt | null;
  delta: RetakeDelta | null;
  onRetakeSaved?: (result: SubmitRetakeResult) => void;
}

const RETAKE_LIMIT_SECONDS = 90;

export function MicroRetakePanel({
  question,
  attempt1,
  attempt2,
  delta,
  onRetakeSaved,
}: MicroRetakePanelProps) {
  const { isEvaluating, error, submitRetake } = useMicroRetake();

  const [isDrilling, setIsDrilling] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [retakeText, setRetakeText] = useState('');

  useEffect(() => {
    setIsDrilling(false);
    setElapsedSeconds(0);
    setRetakeText('');
  }, [question.id]);

  useEffect(() => {
    if (!isDrilling) return;
    const intervalId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isDrilling]);

  const handleStartDrill = () => {
    setElapsedSeconds(0);
    setRetakeText('');
    setIsDrilling(true);
  };

  const handleCancelDrill = () => {
    setIsDrilling(false);
    setElapsedSeconds(0);
  };

  const handleSubmit = async () => {
    if (!retakeText.trim() || isEvaluating) return;
    const result = await submitRetake({
      questionId: question.id,
      answerText: retakeText.trim(),
      durationSeconds: elapsedSeconds,
    });
    if (result) {
      setIsDrilling(false);
      onRetakeSaved?.(result);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleSubmit();
    }
  };

  const wordCount = retakeText.trim() ? retakeText.trim().split(/\s+/).length : 0;
  const isOverTime = elapsedSeconds >= RETAKE_LIMIT_SECONDS;

  return (
    <HairlinePanel tone="surface" className="border-l-4 border-l-ochre space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline-strong pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ochre font-semibold">
              90-Second Micro-Retake Loop
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider border border-hairline-strong bg-paper px-2 py-0.5 rounded-sm text-muted">
              Target axis:{' '}
              {attempt1.rubric.axes.find(
                (axis) => axis.axisId === attempt1.rubric.recommendedRetakeAxis
              )?.label ?? attempt1.rubric.recommendedRetakeAxis}
            </span>
          </div>
          <h2 className="font-display text-2xl text-ink">
            Re-drill the flagged gap—without redoing the entire interview.
          </h2>
        </div>

        {!isDrilling ? (
          <Button variant="primary" size="md" onClick={handleStartDrill}>
            <RotateCcw className="h-4 w-4" />
            {delta ? 'Re-drill weak spot again (90s)' : 'Re-drill weak spot (90s)'}
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <TabularTimer
              seconds={elapsedSeconds}
              countdownFrom={RETAKE_LIMIT_SECONDS}
              label="Remaining"
              className={cn(isOverTime && 'border-crimson/50 text-crimson')}
            />
            <Button variant="ghost" size="sm" onClick={handleCancelDrill}>
              Cancel
            </Button>
          </div>
        )}
      </div>

      {/* Single Coaching Constraint */}
      <div className="rounded-sm border border-hairline bg-paper p-4 space-y-1.5">
        <div className="font-mono text-[10px] uppercase tracking-wider text-terracotta">
          Single Coaching Constraint
        </div>
        <p className="font-editorial text-[17px] leading-relaxed text-ink">
          {attempt1.rubric.retakeConstraintPrompt}
        </p>
      </div>

      {/* Inline 90s Composer when active */}
      {isDrilling ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`micro-retake-${question.id}`}
              className="font-mono text-[11px] uppercase tracking-wider text-muted"
            >
              Attempt 2 Revision
            </label>
            <button
              type="button"
              onClick={() => setRetakeText(attempt1.answerText)}
              className="font-mono text-[11px] text-terracotta hover:underline cursor-pointer"
            >
              Load Attempt 1 text to edit
            </button>
          </div>

          <textarea
            id={`micro-retake-${question.id}`}
            rows={6}
            value={retakeText}
            onChange={(e) => setRetakeText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isEvaluating}
            placeholder="Open with personal ownership ('I...'), apply the constraint above, and state the measured result..."
            className="w-full rounded-sm border border-hairline-strong bg-surface-raised px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-terracotta focus:outline-none"
          />

          {isOverTime ? (
            <p className="font-mono text-xs text-amber">
              90-second target reached—finish your final sentence and submit for delta scoring.
            </p>
          ) : null}

          {error ? (
            <p className="text-xs text-crimson" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs tabular-nums text-muted">
              {wordCount} words • Cmd/Ctrl+Enter to score Attempt 2
            </span>
            <Button
              variant="primary"
              size="md"
              onClick={() => void handleSubmit()}
              disabled={!retakeText.trim() || isEvaluating}
            >
              <CornerDownLeft className="h-4 w-4" />
              {isEvaluating ? 'Evaluating delta...' : 'Score Attempt 2 & Compare'}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Side-by-Side Attempt 1 vs Attempt 2 RetakeDelta Comparator */}
      {delta && attempt2 ? (
        <div className="space-y-4 border-t border-hairline-strong pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Retake Delta Comparison
              </div>
              <p className="text-xs text-muted mt-0.5">
                Measured shift from Attempt 1 ({attempt1.durationSeconds}s) to Attempt 2 (
                {attempt2.durationSeconds}s).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ScoreBadge score={delta.attempt1Score} label="Attempt 1" />
              <span className="font-mono text-xs text-muted">→</span>
              <ScoreBadge
                score={delta.attempt2Score}
                label="Attempt 2"
                delta={delta.overallDelta}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Axis Deltas Table */}
            <div className="lg:col-span-7 rounded-sm border border-hairline bg-surface-raised divide-y divide-hairline">
              {delta.axisDeltas.map((axis) => {
                const deltaText =
                  axis.delta > 0 ? `+${axis.delta}` : axis.delta < 0 ? `${axis.delta}` : '0';
                const deltaTone =
                  axis.delta > 0
                    ? 'text-forest'
                    : axis.delta < 0
                      ? 'text-crimson'
                      : 'text-muted';
                return (
                  <div
                    key={axis.axisId}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-ink">{axis.label}</span>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="text-muted">
                        {axis.before} → <strong className="text-ink">{axis.after}</strong>
                      </span>
                      <span className={cn('w-9 text-right font-semibold', deltaTone)}>
                        {deltaText}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Resolved Flags & Side-by-Side Excerpt */}
            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-sm border border-hairline bg-paper p-3.5 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Resolved Citation Flags
                </div>
                {delta.resolvedTags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {delta.resolvedTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center rounded-sm border border-forest/35 bg-forest/10 px-2 py-0.5 font-mono text-[11px] text-forest"
                      >
                        ✓ {CITATION_TAG_LABELS[tag] ?? tag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted">
                    No prior negative tags were cleared yet—focus on the single constraint above on
                    your next pass.
                  </p>
                )}
              </div>

              <div className="rounded-sm border border-hairline bg-paper p-3.5 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Attempt 2 Excerpt
                </div>
                <p className="font-editorial text-sm leading-relaxed text-ink line-clamp-4">
                  {attempt2.answerText}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </HairlinePanel>
  );
}

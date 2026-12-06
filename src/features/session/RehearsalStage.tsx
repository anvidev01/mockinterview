import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { evaluateRequirementCoverage } from '@/domains/interview/engine/rubricScorer';
import type {
  CandidateProfile,
  InterviewQuestion,
} from '@/domains/interview/types/interview.types';
import { TabularTimer } from '@/shared/ui/TabularTimer';
import { cn } from '@/shared/ui/cn';

interface RehearsalStageProps {
  profile: CandidateProfile;
  question: InterviewQuestion;
  questionIndex: number;
  totalQuestions: number;
  elapsedSeconds: number;
  liveAnswerText: string;
  liveFollowUpText?: string;
  framedPrompt?: string;
  formatLabel?: string;
  difficultyLabel?: string;
  difficultyReason?: string;
  bilingualHint?: string | null;
  coachingModeLabel?: string;
  children: React.ReactNode;
}

export function RehearsalStage({
  profile,
  question,
  questionIndex,
  totalQuestions,
  elapsedSeconds,
  liveAnswerText,
  liveFollowUpText,
  framedPrompt,
  formatLabel,
  difficultyLabel,
  difficultyReason,
  bilingualHint,
  coachingModeLabel,
  children,
}: RehearsalStageProps) {
  const [rationaleOpen, setRationaleOpen] = useState(false);

  const progressLabel = `${String(questionIndex + 1).padStart(2, '0')} / ${String(
    Math.max(1, totalQuestions)
  ).padStart(2, '0')}`;

  const coverageSteps = useMemo(
    () => evaluateRequirementCoverage(liveAnswerText, liveFollowUpText),
    [liveAnswerText, liveFollowUpText]
  );

  return (
    <div className="space-y-6">
      {/* Top Distraction-Free Instrumentation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm font-semibold tabular-nums text-ink border border-hairline-strong bg-surface px-2.5 py-1 rounded-[4px]">
            Question {progressLabel}
          </span>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-medium text-ink">{profile.roleTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono uppercase text-[11px] text-subtle">
              {formatLabel ?? profile.roundType}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className="font-mono uppercase text-[11px] text-subtle"
              title={difficultyReason}
            >
              {difficultyLabel ?? profile.seniority}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="font-mono text-[10px] uppercase tracking-wider border border-hairline bg-surface-raised px-2 py-1 rounded-[2px] text-subtle"
            title="All gap parsing, adaptive probing, and scoring run locally in your browser."
          >
            {coachingModeLabel ?? 'Local Simulation Mode'}
          </span>
          <TabularTimer seconds={elapsedSeconds} label="Elapsed" />
        </div>
      </div>

      {/* Main Prompt Stage + Live 4-Step Requirement Coverage Bar */}
      <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
        <div className="p-5 sm:p-6 space-y-3">
          <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-medium">
            Targeted Interview Prompt
          </div>
          <h1 className="font-editorial text-2xl sm:text-[1.75rem] leading-[1.35] text-ink">
            {framedPrompt ?? question.prompt}
          </h1>
          {bilingualHint ? (
            <p className="border-l-2 border-l-forest bg-forest-soft/60 px-3 py-2 text-xs leading-relaxed text-ink">
              {bilingualHint}
            </p>
          ) : null}
        </div>

        {/* Expandable Why This Question Was Selected + Resume Anchor */}
        <div>
          <button
            type="button"
            onClick={() => setRationaleOpen((prev) => !prev)}
            aria-expanded={rationaleOpen}
            className="flex w-full items-center justify-between gap-2 px-5 py-3 text-left font-mono text-xs text-muted hover:bg-surface hover:text-ink transition-colors cursor-pointer sm:px-6"
          >
            <span>Why this question was selected &amp; resume anchor</span>
            {rationaleOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-terracotta" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-terracotta" />
            )}
          </button>

          {rationaleOpen ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-hairline border-t border-hairline bg-surface text-xs leading-relaxed">
              <div className="p-4 sm:p-5 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                  Selection Rationale
                </div>
                <p className="text-ink">{question.rationale}</p>
              </div>
              <div className="p-4 sm:p-5 space-y-3">
                <div className="space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-amber font-medium">
                    Resume Anchor Snippet
                  </div>
                  <p className="font-editorial italic text-sm text-ink">
                    &ldquo;{question.resumeAnchorSnippet}&rdquo;
                  </p>
                </div>
                <div className="space-y-0.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                    Expected Evidence
                  </div>
                  <p className="text-muted">{question.expectedMetricsHint}</p>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* 4-Step Live Requirement Coverage Bar */}
        <div
          className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-paper"
          aria-label="Live answer requirement coverage"
        >
          {coverageSteps.map((step, index) => (
            <div key={step.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] font-mono text-[10px]',
                    step.covered
                      ? 'bg-forest-soft text-forest'
                      : 'bg-surface text-subtle border border-hairline'
                  )}
                  aria-hidden="true"
                >
                  {step.covered ? <Check className="h-2.5 w-2.5" /> : index + 1}
                </span>
                <span
                  className={cn(
                    'font-mono text-[11px] truncate',
                    step.covered ? 'text-ink font-medium' : 'text-subtle'
                  )}
                >
                  {step.label}
                </span>
              </div>
              <span
                className={cn(
                  'font-mono text-[10px] uppercase',
                  step.covered ? 'text-forest' : 'text-subtle'
                )}
              >
                {step.covered ? 'Hit' : 'Gap'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Composer + Adaptive Follow-up Slot */}
      {children}
    </div>
  );
}

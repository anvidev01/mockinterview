import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type {
  CandidateProfile,
  InterviewQuestion,
} from '@/domains/interview/types/interview.types';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { TabularTimer } from '@/shared/ui/TabularTimer';

interface RehearsalStageProps {
  profile: CandidateProfile;
  question: InterviewQuestion;
  questionIndex: number;
  totalQuestions: number;
  elapsedSeconds: number;
  children: React.ReactNode;
}

export function RehearsalStage({
  profile,
  question,
  questionIndex,
  totalQuestions,
  elapsedSeconds,
  children,
}: RehearsalStageProps) {
  const [rationaleOpen, setRationaleOpen] = useState(false);

  const progressLabel = `${String(questionIndex + 1).padStart(2, '0')} / ${String(
    Math.max(1, totalQuestions)
  ).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      {/* Top Distraction-Free Instrumentation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm font-semibold tabular-nums text-ink border border-hairline-strong bg-surface px-2.5 py-1 rounded-sm">
            Question {progressLabel}
          </span>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-medium text-ink">{profile.roleTitle}</span>
            <span>•</span>
            <span className="font-mono uppercase text-[11px]">{profile.roundType}</span>
            <span>•</span>
            <span className="font-mono uppercase text-[11px]">{profile.seniority}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="font-mono text-[10px] uppercase tracking-wider border border-hairline bg-surface-raised px-2 py-1 rounded-sm text-muted"
            title="All gap parsing, adaptive probing, and scoring run locally in your browser."
          >
            Phase 1 Local Simulation Mode
          </span>
          <TabularTimer seconds={elapsedSeconds} label="Elapsed" />
        </div>
      </div>

      {/* Main Prompt Stage */}
      <HairlinePanel tone="raised" className="space-y-5">
        <div className="space-y-3">
          <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
            Targeted Interview Prompt
          </div>
          <h1 className="font-editorial text-2xl sm:text-[1.75rem] leading-[1.35] text-ink">
            {question.prompt}
          </h1>
        </div>

        {/* Expandable Why This Question Was Selected + Resume Anchor */}
        <div className="border-t border-hairline pt-3">
          <button
            type="button"
            onClick={() => setRationaleOpen((prev) => !prev)}
            aria-expanded={rationaleOpen}
            className="inline-flex items-start sm:items-center gap-2 text-left font-mono text-xs text-muted hover:text-ink transition-colors cursor-pointer"
          >
            {rationaleOpen ? (
              <ChevronUp className="h-3.5 w-3.5 mt-0.5 sm:mt-0 shrink-0 text-terracotta" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 mt-0.5 sm:mt-0 shrink-0 text-terracotta" />
            )}
            <span>Why this question was selected &amp; resume anchor</span>
          </button>

          {rationaleOpen ? (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-sm border border-hairline bg-surface p-4 text-xs leading-relaxed">
              <div className="space-y-1">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Selection Rationale
                </div>
                <p className="text-ink">{question.rationale}</p>
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-ochre">
                    Resume Anchor Snippet
                  </div>
                  <p className="font-editorial italic text-sm text-ink">
                    “{question.resumeAnchorSnippet}”
                  </p>
                </div>
                <div className="space-y-0.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Expected Evidence
                  </div>
                  <p className="text-muted">{question.expectedMetricsHint}</p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </HairlinePanel>

      {/* Composer + Adaptive Follow-up Slot */}
      {children}
    </div>
  );
}

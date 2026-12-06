import { Check, Plus, Sparkles } from 'lucide-react';
import type { ResumeImprovementPlan } from '@/domains/resume/engine/resumeImprover';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

interface ResumeImproverPanelProps {
  plan: ResumeImprovementPlan;
  resumeText: string;
  onApplySuggestion: (suggestionId: string) => void;
  onInsertMissingKeyword: (keyword: string, contextHint: string) => void;
}

export function ResumeImproverPanel({
  plan,
  resumeText,
  onApplySuggestion,
  onInsertMissingKeyword,
}: ResumeImproverPanelProps) {
  const resumeLower = resumeText.toLowerCase();

  return (
    <section
      aria-label="AI Resume Bullet Improver"
      className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 sm:p-5 bg-paper flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
              Resume Bullet Improver &amp; ATS Keyword Parity
            </span>
          </div>
          <h2 className="font-display font-semibold text-xl tracking-[-0.02em] text-ink">
            Action-Verb + Quantified-Metric Rewrites
          </h2>
        </div>
        <p className="max-w-md text-xs text-muted">{plan.atsSummaryNote}</p>
      </div>

      {/* Missing JD Keywords Bar */}
      {plan.missingKeywords.length > 0 ? (
        <div className="p-4 sm:px-5 bg-surface space-y-2.5">
          <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            Missing Target JD Keywords (Click to append a verifiable draft cue)
          </span>
          <div className="grid grid-cols-1 divide-y divide-hairline border border-hairline-strong rounded-[4px] bg-surface-raised overflow-hidden md:grid-cols-2 md:divide-y-0 md:divide-x">
            {plan.missingKeywords.map((item) => {
              const alreadyIncluded = resumeLower.includes(item.keyword.toLowerCase());
              return (
                <div
                  key={item.keyword}
                  className="p-3 flex items-start justify-between gap-3 border-b border-hairline last:border-b-0"
                >
                  <div className="space-y-0.5">
                    <span className="font-mono text-xs font-semibold text-ink">
                      {item.keyword}
                    </span>
                    <p className="text-xs text-muted">{item.contextHint}</p>
                  </div>
                  <Button
                    variant={alreadyIncluded ? 'ghost' : 'outline'}
                    size="sm"
                    disabled={alreadyIncluded}
                    onClick={() => onInsertMissingKeyword(item.keyword, item.contextHint)}
                    className="shrink-0"
                  >
                    {alreadyIncluded ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                        <span className="text-forest">In draft</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add cue</span>
                      </>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Bullet-by-Bullet Rewrites */}
      {plan.suggestions.length === 0 ? (
        <div className="p-4 sm:p-5 text-xs text-forest bg-forest-soft/30">
          Your current bullets already use strong action verbs, quantified benchmarks, and target JD vocabulary.
        </div>
      ) : (
        <div className="divide-y divide-hairline">
          {plan.suggestions.map((suggestion) => (
            <div
              key={suggestion.id}
              className="p-4 sm:px-5 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start"
            >
              <div className="lg:col-span-4 space-y-1">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                  Current Draft Bullet
                </span>
                <p className="border-l-2 border-hairline-strong pl-3 text-xs leading-relaxed text-muted">
                  {suggestion.originalBullet}
                </p>
              </div>

              <div className="lg:col-span-5 space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-forest">
                  Suggested Action + Metric Rewrite
                </span>
                <p className="border-l-2 border-forest pl-3 text-xs sm:text-[13px] leading-relaxed text-ink font-medium">
                  {suggestion.improvedBullet}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {suggestion.improvementReasons.map((reason) => (
                    <span
                      key={reason}
                      className="rounded-[2px] border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted"
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-3 flex lg:justify-end">
                <Button
                  variant={suggestion.applied ? 'secondary' : 'primary'}
                  size="sm"
                  disabled={suggestion.applied}
                  onClick={() => onApplySuggestion(suggestion.id)}
                  className={cn(suggestion.applied && 'text-forest border-forest/35 bg-forest-soft')}
                >
                  {suggestion.applied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Applied to resume draft</span>
                    </>
                  ) : (
                    <span>Apply suggestion to resume draft</span>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

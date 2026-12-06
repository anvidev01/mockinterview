import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';
import type { DebriefPerformanceReport } from '@/domains/analytics/engine/extendedReportScorer';
import { roadmapRepository } from '@/domains/analytics/repositories/roadmapRepository';
import { Button } from '@/shared/ui/Button';

interface ActionableStepsPanelProps {
  report: DebriefPerformanceReport;
}

export function ActionableStepsPanel({ report }: ActionableStepsPanelProps) {
  const handleLaunchDrill = (topic: string) => {
    roadmapRepository.assignTopic(topic);
  };

  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Evidence-based strengths, weaknesses, and actionable steps"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-semibold">
            Evidence-Based Diagnostic Report
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            Strengths, Weaknesses, Missed Concepts &amp; Next Drills
          </h2>
        </div>
        <span className="font-mono text-xs text-muted tabular-nums">
          {report.answeredCount}/{report.totalQuestions} questions · {report.overallScore}/100 avg
        </span>
      </div>

      {/* 3-Column Flat Ledger for Strengths / Weaknesses / Missed Concepts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
        <div className="p-5 space-y-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-forest font-semibold">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Strengths</span>
          </div>
          <ul className="space-y-2 text-sm text-ink leading-relaxed">
            {report.strengths.map((item, idx) => (
              <li key={`str-${idx}`} className="border-l-2 border-l-forest pl-3">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-crimson font-semibold">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Weaknesses</span>
          </div>
          <ul className="space-y-2 text-sm text-ink leading-relaxed">
            {report.weaknesses.map((item, idx) => (
              <li key={`weak-${idx}`} className="border-l-2 border-l-crimson pl-3">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-amber font-semibold">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Missed Concepts</span>
          </div>
          {report.missedConcepts.length > 0 ? (
            <ul className="space-y-2 text-sm text-ink leading-relaxed">
              {report.missedConcepts.map((item, idx) => (
                <li key={`miss-${idx}`} className="border-l-2 border-l-amber pl-3">
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              All prioritized JD concepts in this round were referenced in your responses.
            </p>
          )}
        </div>
      </div>

      {/* Numbered Actionable Next Steps with Roadmap Drill Links */}
      <div className="divide-y divide-hairline bg-paper">
        <div className="px-5 py-3 bg-surface flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
            Actionable Next Steps
          </span>
          <Link
            to="/roadmap"
            className="no-print font-mono text-[11px] text-terracotta hover:underline inline-flex items-center gap-1"
          >
            Open full 3-week Roadmap
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        {report.actionableNextSteps.map((step) => (
          <div
            key={step.id}
            className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6"
          >
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              <span className="font-mono text-xs font-semibold tabular-nums text-terracotta border border-hairline-strong bg-surface-raised rounded-[2px] px-2 py-0.5 shrink-0">
                {String(step.stepNumber).padStart(2, '0')}
              </span>
              <div className="space-y-0.5 min-w-0">
                <div className="text-sm font-semibold text-ink">{step.title}</div>
                <p className="text-xs leading-relaxed text-muted">{step.detail}</p>
              </div>
            </div>

            <Link
              to={step.roadmapUrl}
              onClick={() => handleLaunchDrill(step.targetTopic)}
              className="no-print shrink-0"
            >
              <Button variant="outline" size="sm">
                Launch Roadmap Drill
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

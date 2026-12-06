import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { ClaimCredibilityReport } from '@/domains/resume/engine/claimCredibilityChecker';
import type { CompatibilityReport } from '@/domains/resume/engine/compatibilityScorer';
import type { ParsedResumeProfile } from '@/domains/resume/engine/resumeParser';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { cn } from '@/shared/ui/cn';

interface ClaimCredibilityPanelProps {
  parsedResume: ParsedResumeProfile;
  compatibility: CompatibilityReport;
  credibility: ClaimCredibilityReport;
}

const SEVERITY_BADGE: Record<'high' | 'medium' | 'watch', string> = {
  high: 'border-crimson/35 bg-crimson-soft text-crimson',
  medium: 'border-amber/35 bg-amber-soft text-amber',
  watch: 'border-hairline-strong bg-surface text-ink',
};

const ELIGIBILITY_TONE: Record<'pass' | 'caution' | 'blocker', string> = {
  pass: 'border-l-forest bg-forest-soft/50 text-ink',
  caution: 'border-l-amber bg-amber-soft/60 text-ink',
  blocker: 'border-l-crimson bg-crimson-soft/70 text-ink',
};

export function ClaimCredibilityPanel({
  parsedResume,
  compatibility,
  credibility,
}: ClaimCredibilityPanelProps) {
  return (
    <section
      aria-label="Campus Compatibility and Claim Credibility Audit"
      className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 sm:p-5 bg-paper flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
              Campus Fit &amp; Claim Credibility Audit
            </span>
            <ScoreBadge score={compatibility.overallCompatibilityScore} label="JD Fit" />
            <ScoreBadge score={credibility.credibilityScore} label="Credibility" />
          </div>
          <h2 className="font-display font-semibold text-xl sm:text-2xl tracking-[-0.02em] text-ink">
            Indian Campus Eligibility, Service vs Product Readiness &amp; Verification Probes
          </h2>
        </div>

        <div className="font-mono text-[11px] tabular-nums text-muted">
          ATS Keyword Parity:{' '}
          <span className="font-semibold text-ink">{compatibility.atsKeywordCoverage}%</span>
        </div>
      </div>

      {/* Parsed Resume Telemetry Strip */}
      <div className="grid grid-cols-2 divide-y divide-x divide-hairline bg-surface sm:grid-cols-5 sm:divide-y-0">
        <div className="p-3.5">
          <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            CGPA / Academic
          </span>
          <p className="mt-1 font-mono text-sm tabular-nums font-medium text-ink">
            {parsedResume.effectiveCgpaBand &&
            parsedResume.cgpa &&
            parsedResume.effectiveCgpaBand !== parsedResume.cgpa.band
              ? `${parsedResume.effectiveCgpaBand} (override)`
              : parsedResume.cgpa
                ? `${parsedResume.cgpa.raw} (${parsedResume.cgpa.band})`
                : parsedResume.effectiveCgpaBand ?? 'Not detected'}
          </p>
        </div>

        <div className="p-3.5">
          <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            Branch
          </span>
          <p className="mt-1 font-mono text-sm font-medium text-ink">
            {parsedResume.branch ?? 'Unspecified'}
          </p>
        </div>

        <div className="p-3.5">
          <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            Backlogs
          </span>
          <p
            className={cn(
              'mt-1 font-mono text-sm font-medium',
              parsedResume.activeBacklogs ? 'text-crimson' : 'text-forest'
            )}
          >
            {parsedResume.activeBacklogs ? 'Active Backlog' : '0 Active'}
          </p>
        </div>

        <div className="p-3.5">
          <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            Projects / Internships
          </span>
          <p className="mt-1 font-mono text-sm tabular-nums font-medium text-ink">
            {parsedResume.academicProjects.length} proj · {parsedResume.internships.length} intern
          </p>
        </div>

        <div className="col-span-2 p-3.5 sm:col-span-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            Detected Stack
          </span>
          <p className="mt-1 text-xs text-ink truncate">
            {parsedResume.techStackTokens.length > 0
              ? parsedResume.techStackTokens.slice(0, 5).join(', ')
              : 'No stack tokens detected'}
          </p>
        </div>
      </div>

      {/* Service vs Product Track Fit */}
      <div className="grid grid-cols-1 divide-y divide-hairline lg:grid-cols-2 lg:divide-y-0 lg:divide-x">
        {[
          { key: 'service', track: compatibility.serviceTrackFit, tier: 'Service Track' },
          { key: 'product', track: compatibility.productTrackFit, tier: 'Product Track' },
        ].map(({ key, track, tier }) => (
          <div key={key} className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                  {tier}
                </span>
                <h3 className="text-sm font-semibold text-ink">{track.label}</h3>
              </div>
              <ScoreBadge score={track.score} label={track.readinessBand} />
            </div>

            {track.highlights.length > 0 ? (
              <ul className="space-y-1 text-xs text-ink">
                {track.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-forest mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            {track.gaps.length > 0 ? (
              <ul className="space-y-1 text-xs text-muted">
                {track.gaps.map((gap) => (
                  <li key={gap} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber mt-0.5" aria-hidden="true" />
                    <span>{gap}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>

      {/* Eligibility Cues Row */}
      <div className="divide-y divide-hairline bg-paper">
        <div className="px-4 py-2.5 sm:px-5 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            Campus Shortlist Eligibility Cues
          </span>
          <span className="font-mono text-[10px] uppercase text-terracotta">
            Recommended track: {compatibility.recommendedTrack}
          </span>
        </div>
        <div className="grid grid-cols-1 divide-y divide-hairline md:grid-cols-3 md:divide-y-0 md:divide-x">
          {compatibility.eligibilityCues.map((cue) => (
            <div
              key={cue.id}
              className={cn('border-l-2 p-3.5 space-y-1', ELIGIBILITY_TONE[cue.level])}
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em]">
                {cue.title}
              </p>
              <p className="text-xs leading-relaxed text-muted">{cue.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Claim Credibility Flags & Verification Questions */}
      <div className="divide-y divide-hairline">
        <div className="px-4 py-3 sm:px-5 bg-surface flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-terracotta" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink font-medium">
              Claim Credibility Flags &amp; Interviewer Verification Questions
            </span>
          </div>
          <span className="font-mono text-xs tabular-nums text-muted">
            {credibility.flags.length} flag(s) · {credibility.highRiskCount} high risk
          </span>
        </div>

        {credibility.flags.length === 0 ? (
          <div className="p-4 sm:p-5 flex items-center gap-2.5 text-xs text-forest bg-forest-soft/40">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              No cliché clone projects, unverified AI accuracy claims, or passive ownership phrasing detected.
            </span>
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {credibility.flags.map((flag) => (
              <div key={flag.id} className="p-4 sm:px-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'inline-flex rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] uppercase',
                        SEVERITY_BADGE[flag.severity]
                      )}
                    >
                      {flag.severity}
                    </span>
                    <span className="text-xs font-semibold text-ink">{flag.title}</span>
                  </div>
                  <p className="border-l-2 border-hairline-strong pl-3 text-xs text-muted">
                    &ldquo;{flag.excerpt}&rdquo;
                  </p>
                  <p className="text-xs text-subtle">{flag.whyFlagged}</p>
                </div>

                <div className="lg:col-span-4 space-y-1">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-terracotta">
                    Interviewer Will Ask
                  </span>
                  <p className="font-editorial text-[15px] leading-snug text-ink">
                    &ldquo;{flag.interviewerQuestion}&rdquo;
                  </p>
                </div>

                <div className="lg:col-span-3 space-y-1">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-forest">
                    How to Defend / Fix
                  </span>
                  <p className="text-xs leading-relaxed text-ink">{flag.howToDefend}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

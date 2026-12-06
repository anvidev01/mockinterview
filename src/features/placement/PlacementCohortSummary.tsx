import { Download } from 'lucide-react';
import {
  COMPANY_TIERS,
  ENGINEERING_BRANCHES,
  type CompanyTier,
  type EngineeringBranch,
  type PlacementCohortSnapshot,
  type PlacementFilterState,
} from '@/domains/analytics/repositories/placementRepository';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

interface PlacementCohortSummaryProps {
  snapshot: PlacementCohortSnapshot;
  filters: PlacementFilterState;
  onBranchChange: (branch: EngineeringBranch | 'ALL') => void;
  onTierChange: (tier: CompanyTier | 'ALL') => void;
  onExportCsv: () => boolean;
}

function getScoreTone(score: number): string {
  if (score >= 74) return 'text-forest';
  if (score >= 62) return 'text-amber';
  return 'text-crimson';
}

export function PlacementCohortSummary({
  snapshot,
  filters,
  onBranchChange,
  onTierChange,
  onExportCsv,
}: PlacementCohortSummaryProps) {
  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Placement cohort branch readiness summary"
    >
      {/* Header & CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-surface px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-semibold">
            Campus Placement Cohort Ledger
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            Branch-Wise Readiness &amp; Package Outcomes
          </h2>
        </div>

        <Button variant="outline" size="sm" onClick={onExportCsv}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Formula-Safe CSV
        </Button>
      </div>

      {/* Live Blend Disclosure */}
      <div className="bg-amber-soft/50 px-5 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-ink">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-amber font-semibold mr-2">
            Data Disclosure:
          </span>
          <span>{snapshot.liveBlendDisclosure.note}</span>
        </div>
        {snapshot.liveBlendDisclosure.liveAverageScore !== null ? (
          <span className="font-mono text-[11px] font-semibold text-forest tabular-nums">
            Live Branch: {snapshot.liveBlendDisclosure.liveBranch} (
            {snapshot.liveBlendDisclosure.liveAverageScore}/100)
          </span>
        ) : null}
      </div>

      {/* Branch & Tier Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline bg-paper">
        <div className="lg:col-span-6 px-5 py-3.5 space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Branch Filter
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by branch">
            {(['ALL', ...ENGINEERING_BRANCHES] as const).map((branch) => {
              const active = filters.branch === branch;
              return (
                <button
                  key={branch}
                  type="button"
                  onClick={() => onBranchChange(branch)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
                    active
                      ? 'border-ink bg-ink text-paper font-medium'
                      : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
                  )}
                >
                  {branch === 'ALL' ? 'All Branches' : branch}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 px-5 py-3.5 space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Company Tier Filter
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by company tier">
            {(['ALL', ...COMPANY_TIERS] as const).map((tier) => {
              const active = filters.tier === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onTierChange(tier)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
                    active
                      ? 'border-terracotta bg-terracotta text-paper font-medium'
                      : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
                  )}
                >
                  {tier === 'ALL' ? 'All Tiers' : tier}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tabular Branch Readiness Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-hairline bg-surface font-mono text-[10px] uppercase tracking-wider text-subtle">
              <th className="px-5 py-3 font-medium">Branch</th>
              <th className="px-4 py-3 text-right font-medium">Registered</th>
              <th className="px-4 py-3 text-right font-medium">Resume Verified</th>
              <th className="px-4 py-3 text-right font-medium">Mock Cleared</th>
              <th className="px-4 py-3 text-right font-medium">Shortlisted</th>
              <th className="px-4 py-3 text-right font-medium">Offers</th>
              <th className="px-4 py-3 text-right font-medium">Avg Readiness</th>
              <th className="px-5 py-3 text-right font-medium">Median LPA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {snapshot.rows.map((row) => (
              <tr key={row.branch} className="hover:bg-surface/60 transition-colors">
                <td className="px-5 py-3.5 font-medium text-ink">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{row.branch}</span>
                    {row.includesLiveStudentData ? (
                      <span className="font-mono text-[10px] uppercase tracking-wider border border-forest/30 bg-forest-soft text-forest px-1.5 py-0.5 rounded-[2px]">
                        + Live Session
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-ink">
                  {row.registered}
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-muted">
                  {row.resumeVerified}
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-muted">
                  {row.mockCleared}
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-muted">
                  {row.shortlisted}
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-ink">
                  {row.offers}
                </td>
                <td
                  className={cn(
                    'px-4 py-3.5 text-right font-mono tabular-nums font-semibold',
                    getScoreTone(row.avgReadinessScore)
                  )}
                >
                  {row.avgReadinessScore}/100
                </td>
                <td className="px-5 py-3.5 text-right font-mono tabular-nums text-ink">
                  {row.medianPackageLpa.toFixed(1)} LPA
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

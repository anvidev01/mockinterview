import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePlacementAnalytics } from '@/domains/analytics/hooks/usePlacementAnalytics';
import { BatchGapInsights } from '@/features/placement/BatchGapInsights';
import { OfferFunnelChart } from '@/features/placement/OfferFunnelChart';
import { PlacementCohortSummary } from '@/features/placement/PlacementCohortSummary';
import { PageShell } from '@/shared/layout/PageShell';
import { Button } from '@/shared/ui/Button';

export function PlacementPage() {
  const {
    snapshot,
    filters,
    setBranchFilter,
    setTierFilter,
    assignBatchDrill,
    exportCohortCsv,
  } = usePlacementAnalytics();

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <header className="border-b border-hairline pb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-subtle">
              <span className="text-terracotta font-semibold">
                College Placement Cell Analytics
              </span>
              <span aria-hidden="true">·</span>
              <span>Indian Campus Cohort &amp; Tier Intelligence</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Branch Readiness, Offer Funnel &amp; Batch Gap Interventions
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-muted">
              Track campus readiness across CSE, IT, ECE, EEE, and MECH tiers from Service (4-7
              LPA) to Tier-1 (20+ LPA), assign targeted cohort drills, and export formula-safe
              placement CSV reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/roadmap">
              <Button variant="primary" size="sm">
                Open Student Roadmap
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/workbench">
              <Button variant="outline" size="sm">
                Launch Mock Round
              </Button>
            </Link>
          </div>
        </header>

        <PlacementCohortSummary
          snapshot={snapshot}
          filters={filters}
          onBranchChange={setBranchFilter}
          onTierChange={setTierFilter}
          onExportCsv={exportCohortCsv}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <OfferFunnelChart funnel={snapshot.funnel} />
          </div>
          <div className="lg:col-span-7">
            <BatchGapInsights gaps={snapshot.batchGaps} onAssignDrill={assignBatchDrill} />
          </div>
        </div>
      </div>
    </PageShell>
  );
}

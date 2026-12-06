import type { OfferFunnelStage } from '@/domains/analytics/repositories/placementRepository';
import { cn } from '@/shared/ui/cn';

interface OfferFunnelChartProps {
  funnel: OfferFunnelStage[];
}

const STAGE_BAR_COLORS: Record<OfferFunnelStage['id'], string> = {
  registered: 'bg-ink',
  'resume-verified': 'bg-subtle',
  'mock-cleared': 'bg-amber',
  shortlisted: 'bg-terracotta',
  offer: 'bg-forest',
};

export function OfferFunnelChart({ funnel }: OfferFunnelChartProps) {
  const registered = funnel[0]?.count ?? 0;
  const offers = funnel[funnel.length - 1]?.count ?? 0;
  const overallConversion = registered > 0 ? Math.round((offers / registered) * 100) : 0;

  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Offer conversion funnel"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
            Pipeline Conversion Ledger
          </div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            Offer Conversion Funnel
          </h2>
        </div>

        <span className="font-mono text-xs font-semibold text-forest tabular-nums">
          End-to-end offer yield: {overallConversion}%
        </span>
      </div>

      <div className="divide-y divide-hairline">
        {funnel.map((stage, idx) => (
          <div key={stage.id} className="px-5 py-4 sm:px-6 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[11px] text-subtle tabular-nums">
                  0{idx + 1}
                </span>
                <span className="text-sm font-semibold text-ink">{stage.label}</span>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                <span className="text-muted">
                  {idx === 0 ? 'Baseline' : `${stage.stepConversionPercent}% from prev stage`}
                </span>
                <span className="font-semibold text-ink">
                  {stage.count} ({stage.percentOfRegistered}%)
                </span>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-[2px] bg-surface overflow-hidden">
              <div
                className={cn('h-full transition-all duration-200', STAGE_BAR_COLORS[stage.id])}
                style={{ width: `${Math.max(2, Math.min(100, stage.percentOfRegistered))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

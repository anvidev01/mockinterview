import type { ReadinessMetrics } from '@/domains/analytics/engine/readinessGamifier';
import { cn } from '@/shared/ui/cn';

interface ReadinessMilestoneStripProps {
  readiness: ReadinessMetrics;
  roadmapProgressPercent: number;
}

export function ReadinessMilestoneStrip({
  readiness,
  roadmapProgressPercent,
}: ReadinessMilestoneStripProps) {
  const readinessTone =
    readiness.readinessScore >= 76
      ? 'text-forest'
      : readiness.readinessScore >= 50
        ? 'text-amber'
        : 'text-ink';

  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Gamified readiness metrics and earned badges"
    >
      {/* 4-column flat ledger metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-hairline bg-surface">
        <div className="p-5 space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Readiness Score
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className={cn('font-display text-3xl font-bold tabular-nums', readinessTone)}>
              {readiness.readinessScore}
            </span>
            <span className="font-mono text-xs text-muted tabular-nums">/100</span>
          </div>
          <p className="text-xs text-muted tabular-nums">
            Round avg: {readiness.averageRoundScore}/100 · Roadmap: {roadmapProgressPercent}%
          </p>
        </div>

        <div className="p-5 space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Practice Streak
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold text-ink tabular-nums">
              {readiness.practiceStreakDays}
            </span>
            <span className="font-mono text-xs text-muted">
              {readiness.practiceStreakDays === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="text-xs text-muted tabular-nums">
            {readiness.sessionsCompleted} {readiness.sessionsCompleted === 1 ? 'session' : 'sessions'} recorded
          </p>
        </div>

        <div className="p-5 space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Completed Drills
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold text-ink tabular-nums">
              {readiness.completedDrills}
            </span>
            <span className="font-mono text-xs text-muted">logged</span>
          </div>
          <p className="text-xs text-muted tabular-nums">
            Scored answers + roadmap tasks · <span className="font-mono font-medium text-ink">{readiness.xp} XP</span>
          </p>
        </div>

        <div className="p-5 space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Retake Improvement
          </div>
          <div className="flex items-baseline gap-1.5">
            <span
              className={cn(
                'font-display text-3xl font-bold tabular-nums',
                readiness.retakeImprovementPoints > 0 ? 'text-forest' : 'text-ink'
              )}
            >
              +{readiness.retakeImprovementPoints}
            </span>
            <span className="font-mono text-xs text-muted">pts</span>
          </div>
          <p className="text-xs text-muted">Cumulative 90s micro-retake delta</p>
        </div>
      </div>

      {/* Earned Skill Badges Strip (strictly evidence-gated) */}
      <div className="bg-paper px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
            Verified Readiness Milestones
          </span>
          <span className="font-mono text-[11px] text-subtle tabular-nums">
            {readiness.badges.filter((b) => b.earned).length}/{readiness.badges.length} unlocked from
            real attempts
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-hairline rounded-[4px] divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-surface-raised overflow-hidden">
          {readiness.badges.map((badge) => (
            <div
              key={badge.id}
              className={cn(
                'p-3.5 space-y-1',
                badge.earned ? 'border-t-2 border-t-forest bg-forest-soft/40' : 'opacity-80'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'font-mono text-[10px] uppercase tracking-wider font-semibold',
                    badge.earned ? 'text-forest' : 'text-subtle'
                  )}
                >
                  {badge.earned ? 'Earned' : 'Locked'}
                </span>
                <span className="font-mono text-[10px] text-muted tabular-nums">
                  {badge.progressLabel}
                </span>
              </div>
              <div className="text-xs font-semibold text-ink">{badge.label}</div>
              <p className="text-[11px] leading-snug text-muted">{badge.criteria}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

import { cn } from '@/shared/ui/cn';

export type HireVerdict =
  | 'Strong Hire'
  | 'Hire'
  | 'Leaning Hire'
  | 'Leaning No Hire'
  | 'No Hire';

// eslint-disable-next-line react-refresh/only-export-components
export function getHireVerdict(score: number): HireVerdict {
  if (score >= 88) return 'Strong Hire';
  if (score >= 76) return 'Hire';
  if (score >= 64) return 'Leaning Hire';
  if (score >= 50) return 'Leaning No Hire';
  return 'No Hire';
}

interface ScoreBadgeProps {
  score: number;
  label?: string;
  suffix?: string;
  delta?: number;
  showVerdict?: boolean;
  className?: string;
}

export function ScoreBadge({
  score,
  label,
  suffix = '/100',
  delta,
  showVerdict = false,
  className,
}: ScoreBadgeProps) {
  const toneClass =
    score >= 76
      ? 'text-forest border-forest/30 bg-forest-soft'
      : score >= 50
        ? 'text-amber border-amber/30 bg-amber-soft'
        : 'text-crimson border-crimson/30 bg-crimson-soft';

  const verdict = showVerdict ? getHireVerdict(score) : null;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-xs tabular-nums font-medium',
        toneClass,
        className
      )}
    >
      {label ? <span className="text-muted font-normal">{label}</span> : null}
      <span>
        {score}
        {suffix}
      </span>
      {verdict ? (
        <span className="border-l border-current/25 pl-1.5 font-sans text-[11px] font-semibold">
          {verdict}
        </span>
      ) : null}
      {typeof delta === 'number' && delta !== 0 ? (
        <span className={delta > 0 ? 'text-forest' : 'text-crimson'}>
          ({delta > 0 ? `+${delta}` : delta})
        </span>
      ) : null}
    </span>
  );
}

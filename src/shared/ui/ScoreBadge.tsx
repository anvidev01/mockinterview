import { cn } from '@/shared/ui/cn';

interface ScoreBadgeProps {
  score: number;
  label?: string;
  suffix?: string;
  delta?: number;
  className?: string;
}

export function ScoreBadge({ score, label, suffix = '/100', delta, className }: ScoreBadgeProps) {
  const toneClass =
    score >= 80
      ? 'text-forest border-forest/30 bg-forest/8'
      : score >= 62
        ? 'text-ochre border-ochre/35 bg-ochre/10'
        : 'text-crimson border-crimson/30 bg-crimson/8';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-xs tabular-nums font-medium',
        toneClass,
        className
      )}
    >
      {label ? <span className="text-muted font-normal">{label}</span> : null}
      <span>
        {score}
        {suffix}
      </span>
      {typeof delta === 'number' && delta !== 0 ? (
        <span className={delta > 0 ? 'text-forest' : 'text-crimson'}>
          ({delta > 0 ? `+${delta}` : delta})
        </span>
      ) : null}
    </span>
  );
}

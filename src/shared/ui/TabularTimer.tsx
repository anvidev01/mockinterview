import { cn } from '@/shared/ui/cn';

interface TabularTimerProps {
  seconds: number;
  countdownFrom?: number;
  label?: string;
  className?: string;
}

export function TabularTimer({ seconds, countdownFrom, label, className }: TabularTimerProps) {
  const displaySeconds =
    typeof countdownFrom === 'number' ? Math.max(0, countdownFrom - seconds) : seconds;
  const mins = Math.floor(displaySeconds / 60);
  const secs = displaySeconds % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 border border-hairline-strong bg-surface px-2.5 py-1 rounded-[4px] font-mono text-xs tabular-nums text-ink',
        className
      )}
      aria-label={label ? `${label}: ${formatted}` : `Timer ${formatted}`}
    >
      {label ? <span className="text-subtle uppercase tracking-wider text-[10px]">{label}</span> : null}
      <span className="font-semibold">{formatted}</span>
    </div>
  );
}

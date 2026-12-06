import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/ui/cn';

type PanelTone = 'paper' | 'surface' | 'raised';

interface HairlinePanelProps extends HTMLAttributes<HTMLDivElement> {
  tone?: PanelTone;
  padded?: boolean;
}

const toneClasses: Record<PanelTone, string> = {
  paper: 'bg-paper border-hairline',
  surface: 'bg-surface border-hairline-strong',
  raised: 'bg-surface-raised border-hairline',
};

export function HairlinePanel({
  tone = 'raised',
  padded = true,
  className,
  ...props
}: HairlinePanelProps) {
  return (
    <div
      className={cn('border rounded-[4px] shadow-none', toneClasses[tone], padded && 'p-5 sm:p-6', className)}
      {...props}
    />
  );
}

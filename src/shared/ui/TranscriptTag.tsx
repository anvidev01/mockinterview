import type { CitationTagKind } from '@/domains/interview/types/interview.types';
import { cn } from '@/shared/ui/cn';

interface TranscriptTagProps {
  tag: CitationTagKind;
  label: string;
  active?: boolean;
  onClick?: () => void;
}

const tagTone: Record<CitationTagKind, string> = {
  'strong-ownership': 'border-forest/35 bg-forest-soft text-forest',
  'missing-result-metric': 'border-crimson/35 bg-crimson-soft text-crimson',
  'unverified-claim': 'border-amber/35 bg-amber-soft text-amber',
  'forgot-resume-metric': 'border-terracotta/35 bg-accent-soft text-terracotta',
  ramble: 'border-amber/35 bg-amber-soft text-amber',
};

export function TranscriptTag({ tag, label, active = false, onClick }: TranscriptTagProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[11px] leading-tight transition-colors duration-100 cursor-pointer',
        tagTone[tag],
        active && 'ring-2 ring-terracotta ring-offset-1 ring-offset-paper'
      )}
    >
      [{label}]
    </button>
  );
}

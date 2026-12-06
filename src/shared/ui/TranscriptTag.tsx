import type { CitationTagKind } from '@/domains/interview/types/interview.types';
import { cn } from '@/shared/ui/cn';

interface TranscriptTagProps {
  tag: CitationTagKind;
  label: string;
  active?: boolean;
  onClick?: () => void;
}

const tagTone: Record<CitationTagKind, string> = {
  'strong-ownership': 'border-forest/35 bg-forest/10 text-forest',
  'missing-result-metric': 'border-crimson/35 bg-crimson/10 text-crimson',
  'unverified-claim': 'border-amber/35 bg-amber/10 text-amber',
  'forgot-resume-metric': 'border-terracotta/40 bg-terracotta/10 text-terracotta',
  ramble: 'border-ochre/40 bg-ochre/12 text-ochre',
};

export function TranscriptTag({ tag, label, active = false, onClick }: TranscriptTagProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] leading-tight transition-colors duration-100 cursor-pointer',
        tagTone[tag],
        active && 'ring-2 ring-terracotta ring-offset-1 ring-offset-paper'
      )}
    >
      [{label}]
    </button>
  );
}

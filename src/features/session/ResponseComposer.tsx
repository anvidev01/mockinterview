import { useEffect, useRef, type KeyboardEvent } from 'react';
import { CornerDownLeft, Mic, MicOff } from 'lucide-react';
import { useSpeechDictation } from '@/domains/interview/hooks/useSpeechDictation';
import { Button } from '@/shared/ui/Button';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { cn } from '@/shared/ui/cn';

interface ResponseComposerProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  isSubmitting?: boolean;
  submitLabel?: string;
  placeholder?: string;
  expectedMetricsHint?: string;
  id?: string;
}

export function ResponseComposer({
  value,
  onChange,
  onSubmit,
  disabled = false,
  isSubmitting = false,
  submitLabel = 'Submit answer for adaptive probe',
  placeholder = 'Structure your answer around what you personally owned, the trade-off you chose, and the measured outcome...',
  expectedMetricsHint,
  id = 'session-answer-composer',
}: ResponseComposerProps) {
  const {
    isSupported,
    isListening,
    transcript,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechDictation();

  const dictationBaseRef = useRef<string>('');
  const lastAppliedTranscriptRef = useRef<string>('');

  useEffect(() => {
    if (!transcript || transcript === lastAppliedTranscriptRef.current) {
      return;
    }
    lastAppliedTranscriptRef.current = transcript;
    const base = dictationBaseRef.current;
    onChange(base ? `${base} ${transcript}` : transcript);
  }, [transcript, onChange]);

  const handleToggleDictation = () => {
    if (isListening) {
      stopListening();
      return;
    }
    dictationBaseRef.current = value.trim();
    lastAppliedTranscriptRef.current = '';
    resetTranscript();
    startListening();
  };

  const handleTriggerSubmit = () => {
    if (disabled || isSubmitting || !value.trim()) return;
    if (isListening) {
      stopListening();
    }
    onSubmit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      handleTriggerSubmit();
    }
  };

  const trimmed = value.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  return (
    <HairlinePanel tone="raised" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="font-mono text-[11px] uppercase tracking-wider text-muted"
        >
          Your Rehearsal Response
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleDictation}
            disabled={!isSupported || disabled || isSubmitting}
            aria-pressed={isListening}
            title={
              isSupported
                ? isListening
                  ? 'Stop voice dictation'
                  : 'Dictate answer using browser speech recognition'
                : 'Speech recognition is unsupported in this browser'
            }
            className={cn(
              'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[11px] transition-colors',
              !isSupported
                ? 'border-hairline bg-surface/60 text-muted/65 cursor-not-allowed'
                : isListening
                  ? 'border-terracotta bg-terracotta/12 text-terracotta cursor-pointer'
                  : 'border-hairline-strong bg-surface text-ink hover:bg-hairline/55 cursor-pointer'
            )}
          >
            {isListening ? (
              <>
                <MicOff className="h-3.5 w-3.5" />
                Listening (Stop)
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" />
                {isSupported ? 'Dictate via mic' : 'Mic unavailable'}
              </>
            )}
          </button>
        </div>
      </div>

      {!isSupported ? (
        <p className="text-xs text-muted">
          Voice dictation is unavailable in this browser—type or paste your response directly.
        </p>
      ) : isListening ? (
        <p className="font-mono text-xs text-terracotta">
          Dictating live into the editor below. You can edit any misheard technical terms before
          submitting.
        </p>
      ) : null}

      {speechError ? (
        <p className="text-xs text-crimson" role="status">
          {speechError}
        </p>
      ) : null}

      <textarea
        id={id}
        rows={7}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled || isSubmitting}
        placeholder={placeholder}
        className="w-full rounded-sm border border-hairline-strong bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-terracotta focus:outline-none disabled:opacity-60"
      />

      {expectedMetricsHint ? (
        <div className="rounded-sm border border-hairline bg-surface/75 px-3 py-2 text-xs text-muted">
          <span className="font-mono text-[10px] uppercase tracking-wider text-ochre mr-2">
            Evidence target:
          </span>
          {expectedMetricsHint}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums text-muted">
          <span>
            <strong className="text-ink font-medium">{wordCount}</strong> words
          </span>
          <span>•</span>
          <span>Aim for 90–180 words</span>
          <span className="hidden sm:inline">• Cmd/Ctrl+Enter to submit</span>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={handleTriggerSubmit}
          disabled={disabled || isSubmitting || !trimmed}
        >
          <CornerDownLeft className="h-4 w-4" />
          {isSubmitting ? 'Analyzing & Probing...' : submitLabel}
        </Button>
      </div>
    </HairlinePanel>
  );
}

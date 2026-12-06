import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CornerDownLeft, Mic, MicOff } from 'lucide-react';
import { useLocaleDictation } from '@/domains/studio/hooks/useLiveCaptions';
import type {
  CodingArtifact,
  WhiteboardArtifact,
} from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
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
  speechLang?: string;
  alternateSpeechLang?: string;
  onListeningChange?: (listening: boolean) => void;
  attachedCodingArtifact?: CodingArtifact | null;
  attachedWhiteboardArtifact?: WhiteboardArtifact | null;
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
  speechLang = 'en-IN',
  alternateSpeechLang,
  onListeningChange,
  attachedCodingArtifact,
  attachedWhiteboardArtifact,
  id = 'session-answer-composer',
}: ResponseComposerProps) {
  const [preferAlternateLang, setPreferAlternateLang] = useState(false);
  const resolvedLang =
    preferAlternateLang && alternateSpeechLang ? alternateSpeechLang : speechLang;

  const {
    isSupported,
    isListening,
    transcript,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
  } = useLocaleDictation(resolvedLang);

  const dictationBaseRef = useRef<string>('');
  const lastAppliedTranscriptRef = useRef<string>('');

  useEffect(() => {
    onListeningChange?.(isListening);
  }, [isListening, onListeningChange]);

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
    startListening(resolvedLang);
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
    <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-surface px-5 py-3 sm:px-6">
        <label
          htmlFor={id}
          className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium"
        >
          Your Rehearsal Response
        </label>

        <div className="flex items-center gap-2">
          {alternateSpeechLang ? (
            <button
              type="button"
              onClick={() => setPreferAlternateLang((prev) => !prev)}
              disabled={isListening}
              className="rounded-[4px] border border-hairline bg-paper px-2 py-1 font-mono text-[10px] text-muted hover:text-ink disabled:opacity-50 cursor-pointer"
              title="Switch dictation recognition language"
            >
              ASR: {resolvedLang}
            </button>
          ) : null}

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
              'inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors',
              !isSupported
                ? 'border-hairline bg-paper text-subtle cursor-not-allowed'
                : isListening
                  ? 'border-terracotta bg-accent-soft text-terracotta cursor-pointer'
                  : 'border-hairline-strong bg-paper text-ink hover:bg-surface cursor-pointer'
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

      <div className="p-5 sm:p-6 space-y-3">
        {!isSupported ? (
          <p className="text-xs text-subtle">
            Voice dictation is unavailable in this browser. Type or paste your response directly.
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
          className="w-full rounded-[4px] border border-hairline-strong bg-paper px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none disabled:bg-surface disabled:text-muted"
        />

        {expectedMetricsHint ? (
          <div className="border-l-2 border-l-amber bg-surface px-3.5 py-2 text-xs text-muted">
            <span className="font-mono text-[10px] uppercase tracking-wider text-amber font-medium mr-2">
              Evidence target:
            </span>
            {expectedMetricsHint}
          </div>
        ) : null}

        {attachedCodingArtifact || attachedWhiteboardArtifact ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {attachedCodingArtifact ? (
              <span className="inline-flex items-center gap-1.5 border border-forest/30 bg-forest-soft px-2.5 py-1 rounded-[2px] font-mono text-[11px] text-forest tabular-nums">
                Code attached: {attachedCodingArtifact.problemTitle} (
                {attachedCodingArtifact.passedTests}/{attachedCodingArtifact.totalTests} tests)
              </span>
            ) : null}
            {attachedWhiteboardArtifact ? (
              <span className="inline-flex items-center gap-1.5 border border-forest/30 bg-forest-soft px-2.5 py-1 rounded-[2px] font-mono text-[11px] text-forest tabular-nums">
                Diagram attached: {attachedWhiteboardArtifact.nodes.length} nodes,{' '}
                {attachedWhiteboardArtifact.edges.length} edges
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums text-subtle">
          <span>
            <strong className="text-ink font-medium">{wordCount}</strong> words
          </span>
          <span aria-hidden="true">·</span>
          <span>Aim for 90-180 words</span>
          <span className="hidden sm:inline">· Cmd/Ctrl+Enter to submit</span>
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
    </section>
  );
}

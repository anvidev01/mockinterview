import { useState } from 'react';
import { ChevronDown, ChevronUp, Volume2, VolumeX } from 'lucide-react';
import type { PersonalityCatalogEntry } from '@/domains/studio/catalog/personalityCatalog';
import { formatOffsetTimestamp } from '@/domains/studio/hooks/useLiveCaptions';
import type {
  SessionDeliveryMode,
  TranscriptSegment,
} from '@/domains/interview/types/interview.types';
import { cn } from '@/shared/ui/cn';

export type InterviewerState = 'idle' | 'speaking' | 'listening' | 'thinking';

interface InterviewerStageProps {
  personality: PersonalityCatalogEntry;
  deliveryMode: SessionDeliveryMode;
  interviewerState: InterviewerState;
  activeCaption: string;
  framedPrompt?: string;
  segments: TranscriptSegment[];
  speechSynthesisSupported: boolean;
  isSpeakingPrompt: boolean;
  onSpeakPrompt: () => void;
  onStopSpeaking: () => void;
  dataSaverNotice: string | null;
}

export function InterviewerStage({
  personality,
  deliveryMode,
  interviewerState,
  activeCaption,
  framedPrompt,
  segments,
  speechSynthesisSupported,
  isSpeakingPrompt,
  onSpeakPrompt,
  onStopSpeaking,
  dataSaverNotice,
}: InterviewerStageProps) {
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  const isAvatarPaused =
    deliveryMode === 'audio-only' ||
    deliveryMode === 'text' ||
    deliveryMode === 'low-bandwidth';
  const canSpeakAloud =
    deliveryMode === 'avatar' ||
    deliveryMode === 'voice' ||
    deliveryMode === 'audio-only';

  const statusTone =
    isAvatarPaused
      ? 'border-hairline bg-surface text-muted'
      : interviewerState === 'speaking'
        ? 'border-terracotta/40 bg-accent-soft text-terracotta'
        : interviewerState === 'listening'
          ? 'border-forest/40 bg-forest-soft text-forest'
          : interviewerState === 'thinking'
            ? 'border-amber/40 bg-amber-soft text-amber'
            : 'border-hairline bg-paper text-subtle';

  const statusLabel = isAvatarPaused
    ? `Avatar paused (${deliveryMode})`
    : interviewerState === 'speaking'
      ? 'Speaking prompt'
      : interviewerState === 'listening'
        ? 'Listening to mic'
        : interviewerState === 'thinking'
          ? 'Reviewing response'
          : 'Ready for your turn';

  const trimmedCaption = activeCaption.trim();
  const showActiveCaption =
    Boolean(trimmedCaption) &&
    (!framedPrompt || trimmedCaption !== framedPrompt.trim());

  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Interviewer presence bar and live transcript log"
    >
      {/* Calm Presence Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border bg-paper',
              !isAvatarPaused && interviewerState === 'speaking'
                ? 'border-terracotta'
                : !isAvatarPaused && interviewerState === 'listening'
                  ? 'border-forest'
                  : 'border-hairline-strong'
            )}
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 64 64"
              className="h-9 w-9"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="4"
                y="4"
                width="56"
                height="56"
                rx="2"
                stroke="#DED9CE"
                strokeWidth="1"
              />
              <path
                d="M14 54C14 43.5 22 38 32 38C42 38 50 43.5 50 54"
                stroke="#141413"
                strokeWidth="1.75"
                strokeLinecap="square"
              />
              <circle
                cx="32"
                cy="24"
                r="9.5"
                fill="#FAF9F6"
                stroke="#141413"
                strokeWidth="1.75"
              />
              <line
                x1="25.5"
                y1="23"
                x2="38.5"
                y2="23"
                stroke={
                  personality.id === 'direct-bar-raiser'
                    ? '#A8381B'
                    : personality.id === 'curious-architect'
                      ? '#1B5E3A'
                      : '#141413'
                }
                strokeWidth="1.5"
              />
              {!isAvatarPaused && interviewerState === 'speaking' ? (
                <g stroke="#A8381B" strokeWidth="1.8" strokeLinecap="round">
                  <line x1="25" y1="30" x2="25" y2="32">
                    <animate
                      attributeName="y2"
                      values="31;34;31"
                      dur="0.7s"
                      repeatCount="indefinite"
                    />
                  </line>
                  <line x1="32" y1="29" x2="32" y2="33">
                    <animate
                      attributeName="y2"
                      values="34;30;34"
                      dur="0.6s"
                      repeatCount="indefinite"
                    />
                  </line>
                  <line x1="39" y1="30" x2="39" y2="32">
                    <animate
                      attributeName="y2"
                      values="31;34;31"
                      dur="0.8s"
                      repeatCount="indefinite"
                    />
                  </line>
                </g>
              ) : !isAvatarPaused && interviewerState === 'listening' ? (
                <circle cx="48" cy="14" r="3" fill="#1B5E3A" />
              ) : !isAvatarPaused && interviewerState === 'thinking' ? (
                <rect x="44" y="11" width="6" height="6" fill="#854D0E" />
              ) : null}
            </svg>
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink">{personality.label}</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-subtle hidden sm:inline">
                {personality.titleRole}
              </span>
              <span
                className={cn(
                  'inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider',
                  statusTone
                )}
              >
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-muted truncate">{personality.openingCue}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSpeakAloud ? (
            <button
              type="button"
              onClick={isSpeakingPrompt ? onStopSpeaking : onSpeakPrompt}
              disabled={!speechSynthesisSupported}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors',
                !speechSynthesisSupported
                  ? 'border-hairline bg-paper text-subtle cursor-not-allowed'
                  : isSpeakingPrompt
                    ? 'border-terracotta bg-accent-soft text-terracotta cursor-pointer'
                    : 'border-hairline-strong bg-paper text-ink hover:bg-surface cursor-pointer'
              )}
            >
              {isSpeakingPrompt ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  Mute Voice
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  {speechSynthesisSupported ? 'Speak Prompt' : 'TTS Unavailable'}
                </>
              )}
            </button>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-wider text-subtle border border-hairline bg-paper px-2 py-1 rounded-[2px]">
              Silent {deliveryMode}
            </span>
          )}

          {segments.length > 0 ? (
            <button
              type="button"
              onClick={() => setTranscriptOpen((prev) => !prev)}
              aria-expanded={transcriptOpen}
              className="inline-flex items-center gap-1 rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1 font-mono text-[11px] text-ink hover:bg-surface cursor-pointer tabular-nums"
            >
              {transcriptOpen ? 'Hide [MM:SS] log' : `[MM:SS] log (${segments.length})`}
              {transcriptOpen ? (
                <ChevronUp className="h-3 w-3 text-terracotta" />
              ) : (
                <ChevronDown className="h-3 w-3 text-terracotta" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {dataSaverNotice ? (
        <div
          className="bg-amber-soft px-4 py-1.5 sm:px-5 font-mono text-[11px] text-amber"
          role="status"
        >
          {dataSaverNotice}
        </div>
      ) : null}

      {showActiveCaption ? (
        <div
          className="bg-paper px-4 py-2.5 sm:px-5 text-sm leading-relaxed text-ink"
          aria-live="polite"
        >
          <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta mr-2">
            {interviewerState === 'listening' ? 'Live dictation' : 'Live audio'}
          </span>
          <span className="font-editorial text-[15px] text-ink">{trimmedCaption}</span>
        </div>
      ) : null}

      {transcriptOpen && segments.length > 0 ? (
        <div className="divide-y divide-hairline bg-paper max-h-48 overflow-y-auto">
          {segments.map((seg) => (
            <div
              key={seg.id}
              className="flex items-baseline gap-3 px-4 py-2 text-xs leading-relaxed"
            >
              <span className="font-mono text-[11px] text-subtle tabular-nums shrink-0">
                {formatOffsetTimestamp(seg.startOffsetMs)}
              </span>
              <span
                className={cn(
                  'font-mono text-[10px] uppercase tracking-wider shrink-0 w-20',
                  seg.speaker === 'interviewer' ? 'text-terracotta' : 'text-forest'
                )}
              >
                {seg.speaker}
              </span>
              <span className="text-ink">{seg.text}</span>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

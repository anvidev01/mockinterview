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

  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Interviewer stage and live captions"
    >
      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] divide-y md:divide-y-0 md:divide-x divide-hairline">
        {/* Left: Editorial SVG Geometric Portrait */}
        <div className="flex items-center gap-4 md:flex-col md:items-start md:justify-between bg-surface p-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[4px] border bg-paper',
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
                className="h-14 w-14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Editorial framing rules */}
                <rect
                  x="4"
                  y="4"
                  width="56"
                  height="56"
                  rx="2"
                  stroke="#DED9CE"
                  strokeWidth="1"
                />
                {/* Shoulders geometric arc */}
                <path
                  d="M14 54C14 43.5 22 38 32 38C42 38 50 43.5 50 54"
                  stroke="#141413"
                  strokeWidth="1.75"
                  strokeLinecap="square"
                />
                {/* Head */}
                <circle
                  cx="32"
                  cy="24"
                  r="9.5"
                  fill="#FAF9F6"
                  stroke="#141413"
                  strokeWidth="1.75"
                />
                {/* Minimal editorial glasses / brow line */}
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
                {/* Animated cadence bar only when active (never in paused/low-bandwidth modes) */}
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

            <div className="space-y-0.5 md:hidden">
              <div className="text-sm font-semibold text-ink">{personality.label}</div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                {personality.titleRole}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="hidden md:block space-y-0.5">
              <div className="text-sm font-semibold text-ink">{personality.label}</div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                {personality.titleRole}
              </div>
            </div>

            <span
              className={cn(
                'inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider',
                statusTone
              )}
            >
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Right: Live Captions & Audio Playback */}
        <div className="flex flex-col justify-between p-4 sm:p-5 space-y-3 bg-surface-raised">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Live Caption Feed
              </span>
              <p className="text-xs text-muted">{personality.openingCue}</p>
            </div>

            <div className="flex items-center gap-2">
              {canSpeakAloud ? (
                <button
                  type="button"
                  onClick={isSpeakingPrompt ? onStopSpeaking : onSpeakPrompt}
                  disabled={!speechSynthesisSupported}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors',
                    !speechSynthesisSupported
                      ? 'border-hairline bg-surface text-subtle cursor-not-allowed'
                      : isSpeakingPrompt
                        ? 'border-terracotta bg-accent-soft text-terracotta cursor-pointer'
                        : 'border-hairline-strong bg-paper text-ink hover:bg-surface cursor-pointer'
                  )}
                >
                  {isSpeakingPrompt ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      Stop Voice
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      {speechSynthesisSupported ? 'Read Prompt' : 'TTS Unavailable'}
                    </>
                  )}
                </button>
              ) : (
                <span className="font-mono text-[10px] uppercase tracking-wider text-subtle border border-hairline bg-surface px-2 py-1 rounded-[2px]">
                  Silent {deliveryMode}
                </span>
              )}
            </div>
          </div>

          <div
            className="border border-hairline bg-paper rounded-[4px] px-3.5 py-2.5 text-sm leading-relaxed text-ink"
            aria-live="polite"
          >
            {dataSaverNotice ? (
              <span className="font-mono text-xs text-amber block mb-1">
                {dataSaverNotice}
              </span>
            ) : null}
            <span className="font-editorial text-[15px] text-ink">
              {activeCaption || 'Prompt captions and live dictation will stream here.'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-mono text-[11px] text-subtle tabular-nums">
              {segments.length} timestamped{' '}
              {segments.length === 1 ? 'segment' : 'segments'} recorded
            </span>

            {segments.length > 0 ? (
              <button
                type="button"
                onClick={() => setTranscriptOpen((prev) => !prev)}
                aria-expanded={transcriptOpen}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-terracotta hover:underline cursor-pointer"
              >
                {transcriptOpen ? 'Hide timestamps' : 'View [MM:SS] log'}
                {transcriptOpen ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            ) : null}
          </div>
        </div>
      </div>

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

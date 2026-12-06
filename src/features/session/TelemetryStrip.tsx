import { useState } from 'react';
import { Camera, CameraOff } from 'lucide-react';
import type { TrackedFillerWord } from '@/domains/studio/engine/telemetryAnalyzer';
import type { PresentationTelemetry } from '@/domains/interview/types/interview.types';
import { cn } from '@/shared/ui/cn';

interface TelemetryStripProps {
  telemetry: PresentationTelemetry;
  fillerBreakdown: Record<TrackedFillerWord, number>;
  cameraSupported: boolean;
  cameraActive: boolean;
  cameraError: string | null;
  isLowBandwidth: boolean;
  dataSaverNotice: string | null;
  onToggleCamera: () => void;
}

export function TelemetryStrip({
  telemetry,
  fillerBreakdown,
  cameraSupported,
  cameraActive,
  cameraError,
  isLowBandwidth,
  dataSaverNotice,
  onToggleCamera,
}: TelemetryStripProps) {
  const [expanded, setExpanded] = useState(false);

  const isRecording = telemetry.micActive || cameraActive;
  const showGrid = expanded || isRecording;

  const paceTone =
    telemetry.wpm === 0
      ? 'text-subtle'
      : telemetry.wpm >= 110 && telemetry.wpm <= 165
        ? 'text-forest'
        : 'text-amber';

  const activeFillers = (Object.entries(fillerBreakdown) as Array<[TrackedFillerWord, number]>)
    .filter(([, count]) => count > 0)
    .map(([word, count]) => `${word}: ${count}`)
    .join(', ');

  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Verbal and camera presentation telemetry"
    >
      <div className="flex items-center justify-between gap-3 bg-surface px-4 py-2">
        <span className="font-mono text-[11px] text-muted">
          Mic/Cam &amp; Pace Telemetry
          {isRecording ? (
            <span className="ml-2 text-forest font-medium">· Recording active</span>
          ) : null}
        </span>

        {!isRecording ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={showGrid}
            className="rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-0.5 font-mono text-[11px] text-ink hover:bg-surface cursor-pointer"
          >
            {showGrid ? 'Hide' : 'Show'}
          </button>
        ) : null}
      </div>

      {showGrid ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-paper">
        {/* Pace */}
        <div className="px-4 py-3 space-y-0.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Speaking Pace
          </div>
          <div className={cn('font-mono text-base font-semibold tabular-nums', paceTone)}>
            {telemetry.wpm} <span className="text-xs font-normal text-muted">WPM</span>
          </div>
          <div className="text-[11px] text-muted">Target 110 to 165 WPM</div>
        </div>

        {/* Fillers */}
        <div className="px-4 py-3 space-y-0.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Filler Words
          </div>
          <div
            className={cn(
              'font-mono text-base font-semibold tabular-nums',
              telemetry.fillerCount === 0
                ? 'text-forest'
                : telemetry.fillerCount <= 3
                  ? 'text-amber'
                  : 'text-crimson'
            )}
          >
            {telemetry.fillerCount}
          </div>
          <div className="text-[11px] text-muted truncate" title={activeFillers || 'No fillers detected'}>
            {activeFillers || 'um, uh, like, basically, actually'}
          </div>
        </div>

        {/* Pauses */}
        <div className="px-4 py-3 space-y-0.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Cadence Pauses
          </div>
          <div className="font-mono text-base font-semibold tabular-nums text-ink">
            {telemetry.pauseCount}
          </div>
          <div className="text-[11px] text-muted">
            {telemetry.micActive ? 'Mic live' : 'Typed / silent cadence'}
          </div>
        </div>

        {/* Camera Lighting & Framing */}
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
              Camera Check
            </div>
            {isLowBandwidth ? (
              <div className="font-mono text-[11px] text-amber">Paused (Data-Saver)</div>
            ) : cameraActive ? (
              <div className="font-mono text-xs text-ink tabular-nums">
                Light: <span className="text-forest">{telemetry.lightingStatus}</span> | Frame:{' '}
                <span className="text-forest">{telemetry.framingStatus}</span>
              </div>
            ) : (
              <div className="font-mono text-xs text-subtle">Off (optional)</div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCamera}
            disabled={isLowBandwidth || (!cameraSupported && !cameraActive)}
            className={cn(
              'inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1.5 font-mono text-[11px] shrink-0 transition-colors',
              isLowBandwidth
                ? 'border-hairline bg-surface text-subtle cursor-not-allowed'
                : cameraActive
                  ? 'border-terracotta bg-accent-soft text-terracotta cursor-pointer'
                  : 'border-hairline-strong bg-surface-raised text-ink hover:bg-surface cursor-pointer'
            )}
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-3.5 w-3.5" />
                Stop
              </>
            ) : (
              <>
                <Camera className="h-3.5 w-3.5" />
                Check
              </>
            )}
          </button>
        </div>
      </div>

      {dataSaverNotice || cameraError ? (
        <div
          className={cn(
            'px-4 py-2 font-mono text-[11px]',
            dataSaverNotice ? 'bg-amber-soft text-amber' : 'bg-surface text-muted'
          )}
          role="status"
        >
          {dataSaverNotice ?? cameraError}
        </div>
      ) : null}
        </>
      ) : null}
    </section>
  );
}

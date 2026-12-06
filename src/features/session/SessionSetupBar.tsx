import { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal, WifiOff } from 'lucide-react';
import { FORMAT_CATALOG } from '@/domains/studio/catalog/formatCatalog';
import { LOCALE_CATALOG } from '@/domains/studio/catalog/localeCatalog';
import { PERSONALITY_CATALOG } from '@/domains/studio/catalog/personalityCatalog';
import type { BandwidthState } from '@/domains/studio/engine/bandwidthDetector';
import {
  DIFFICULTY_LEVELS,
  type DifficultyTransition,
} from '@/domains/studio/engine/difficultyEngine';
import type {
  DifficultyLevel,
  InterviewFormatId,
  InterviewerPersonality,
  PracticeLocale,
  SessionDeliveryMode,
  SessionStudioConfig,
} from '@/domains/interview/types/interview.types';
import { cn } from '@/shared/ui/cn';

const DELIVERY_MODES: Array<{ id: SessionDeliveryMode; label: string }> = [
  { id: 'avatar', label: 'Editorial Avatar' },
  { id: 'voice', label: 'Voice (TTS + Mic)' },
  { id: 'audio-only', label: 'Audio-Only' },
  { id: 'text', label: 'Text Only' },
  { id: 'low-bandwidth', label: 'Low-Bandwidth' },
];

interface SessionSetupBarProps {
  studioConfig: SessionStudioConfig;
  effectiveDeliveryMode: SessionDeliveryMode;
  bandwidthState: BandwidthState;
  manualDataSaver: boolean;
  difficultyTransition: DifficultyTransition;
  onToggleDataSaver: (enabled: boolean) => void;
  onUpdateConfig: (patch: Partial<SessionStudioConfig>) => void;
}

export function SessionSetupBar({
  studioConfig,
  effectiveDeliveryMode,
  bandwidthState,
  manualDataSaver,
  difficultyTransition,
  onToggleDataSaver,
  onUpdateConfig,
}: SessionSetupBarProps) {
  const [expanded, setExpanded] = useState(false);

  const activeFormat =
    FORMAT_CATALOG.find((f) => f.id === studioConfig.formatId) ?? FORMAT_CATALOG[1]!;
  const activePersonality =
    PERSONALITY_CATALOG.find((p) => p.id === studioConfig.personality) ??
    PERSONALITY_CATALOG[0]!;
  const activeLocale =
    LOCALE_CATALOG.find((l) => l.id === studioConfig.locale) ?? LOCALE_CATALOG[0]!;
  const activeDifficulty =
    DIFFICULTY_LEVELS.find((d) => d.id === difficultyTransition.nextDifficulty) ??
    DIFFICULTY_LEVELS[1]!;

  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Session studio configuration"
    >
      {/* Compact summary header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-terracotta font-semibold">
            <SlidersHorizontal className="h-3 w-3" />
            Studio Calibration
          </span>
          <span className="font-mono text-[11px] border border-hairline bg-paper px-2 py-0.5 rounded-[2px] text-ink">
            {activeFormat.label}
          </span>
          <span className="font-mono text-[11px] border border-hairline bg-paper px-2 py-0.5 rounded-[2px] text-muted">
            {activePersonality.label}
          </span>
          <span
            className={cn(
              'font-mono text-[11px] border px-2 py-0.5 rounded-[2px]',
              difficultyTransition.direction === 'escalated'
                ? 'border-terracotta/40 bg-accent-soft text-terracotta'
                : difficultyTransition.direction === 'eased'
                  ? 'border-amber/40 bg-amber-soft text-amber'
                  : 'border-hairline bg-paper text-ink'
            )}
            title={difficultyTransition.reason}
          >
            {activeDifficulty.label}
            {difficultyTransition.direction !== 'held'
              ? ` (${difficultyTransition.direction})`
              : ''}
          </span>
          <span className="font-mono text-[11px] border border-hairline bg-paper px-2 py-0.5 rounded-[2px] text-muted">
            {activeLocale.label}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleDataSaver(!manualDataSaver)}
            aria-pressed={bandwidthState.isLowBandwidth}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
              bandwidthState.isLowBandwidth
                ? 'border-amber bg-amber-soft text-amber font-medium'
                : 'border-hairline-strong bg-paper text-muted hover:text-ink'
            )}
          >
            <WifiOff className="h-3 w-3" />
            {bandwidthState.isLowBandwidth ? 'Data-Saver On' : 'Data-Saver'}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1 font-mono text-[11px] text-ink hover:bg-surface cursor-pointer"
          >
            {expanded ? 'Hide Controls' : 'Configure Round'}
            {expanded ? (
              <ChevronUp className="h-3 w-3 text-terracotta" />
            ) : (
              <ChevronDown className="h-3 w-3 text-terracotta" />
            )}
          </button>
        </div>
      </div>

      {bandwidthState.statusNotice ? (
        <div
          className="bg-amber-soft px-4 py-2 font-mono text-[11px] text-amber sm:px-5"
          role="status"
        >
          {bandwidthState.statusNotice}
          {bandwidthState.effectiveType
            ? ` (detected network: ${bandwidthState.effectiveType})`
            : ''}
        </div>
      ) : null}

      {expanded ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-paper">
          {/* Format + Company */}
          <div className="p-4 space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="studio-format-select"
                className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
              >
                Interview Format (12 Tracks)
              </label>
              <select
                id="studio-format-select"
                value={studioConfig.formatId}
                onChange={(e) =>
                  onUpdateConfig({ formatId: e.target.value as InterviewFormatId })
                }
                className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 py-1.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              >
                {FORMAT_CATALOG.map((fmt) => (
                  <option key={fmt.id} value={fmt.id}>
                    {fmt.label} ({fmt.recommendedMinutes}m)
                  </option>
                ))}
              </select>
            </div>

            {studioConfig.formatId === 'company-specific' ? (
              <div className="space-y-1">
                <label
                  htmlFor="studio-target-company"
                  className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
                >
                  Target Company Loop
                </label>
                <input
                  id="studio-target-company"
                  type="text"
                  value={studioConfig.targetCompany ?? ''}
                  onChange={(e) => onUpdateConfig({ targetCompany: e.target.value })}
                  placeholder="e.g. Razorpay, Swiggy, Atlassian"
                  className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none"
                />
              </div>
            ) : (
              <p className="text-[11px] leading-relaxed text-muted">
                {activeFormat.questionFraming}
              </p>
            )}
          </div>

          {/* Personality + Difficulty */}
          <div className="p-4 space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="studio-personality-select"
                className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
              >
                Interviewer Personality
              </label>
              <select
                id="studio-personality-select"
                value={studioConfig.personality}
                onChange={(e) =>
                  onUpdateConfig({
                    personality: e.target.value as InterviewerPersonality,
                  })
                }
                className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 py-1.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              >
                {PERSONALITY_CATALOG.map((pers) => (
                  <option key={pers.id} value={pers.id}>
                    {pers.label} ({pers.titleRole})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="studio-difficulty-select"
                className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
              >
                Starting Difficulty Ramp
              </label>
              <select
                id="studio-difficulty-select"
                value={studioConfig.difficulty}
                onChange={(e) =>
                  onUpdateConfig({ difficulty: e.target.value as DifficultyLevel })
                }
                className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 py-1.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              >
                {DIFFICULTY_LEVELS.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.label} ({lvl.escalationTag})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Delivery Mode + Locale + Bilingual Toggle */}
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="studio-delivery-select"
                  className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
                >
                  Delivery Mode
                </label>
                <select
                  id="studio-delivery-select"
                  value={effectiveDeliveryMode}
                  onChange={(e) =>
                    onUpdateConfig({
                      deliveryMode: e.target.value as SessionDeliveryMode,
                    })
                  }
                  className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised px-2 py-1.5 text-xs text-ink focus:border-terracotta focus:outline-none"
                >
                  {DELIVERY_MODES.map((mode) => (
                    <option key={mode.id} value={mode.id}>
                      {mode.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="studio-locale-select"
                  className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
                >
                  Practice Locale
                </label>
                <select
                  id="studio-locale-select"
                  value={studioConfig.locale}
                  onChange={(e) =>
                    onUpdateConfig({ locale: e.target.value as PracticeLocale })
                  }
                  className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised px-2 py-1.5 text-xs text-ink focus:border-terracotta focus:outline-none"
                >
                  {LOCALE_CATALOG.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-subtle">
                Coaching Evaluation Toggle
              </span>
              <div className="grid grid-cols-2 divide-x divide-hairline border border-hairline-strong rounded-[4px] overflow-hidden bg-surface-raised">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({ bilingualEvalMode: 'bilingual-coaching' })
                  }
                  className={cn(
                    'px-2 py-1.5 font-mono text-[11px] transition-colors cursor-pointer',
                    (studioConfig.bilingualEvalMode ?? 'bilingual-coaching') ===
                      'bilingual-coaching'
                      ? 'bg-accent-soft text-terracotta font-semibold'
                      : 'text-muted hover:text-ink'
                  )}
                >
                  Bilingual Coaching
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ bilingualEvalMode: 'strict-english' })}
                  className={cn(
                    'px-2 py-1.5 font-mono text-[11px] transition-colors cursor-pointer',
                    studioConfig.bilingualEvalMode === 'strict-english'
                      ? 'bg-accent-soft text-terracotta font-semibold'
                      : 'text-muted hover:text-ink'
                  )}
                >
                  Strict English
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

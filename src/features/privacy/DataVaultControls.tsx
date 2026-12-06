import { useState } from 'react';
import { Download, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  PrivacyPreferences,
  ResumeRetentionMode,
  StorageInspectionReport,
  StudioExportBundle,
} from '@/domains/resume/repositories/privacyVaultRepository';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

interface DataVaultControlsProps {
  prefs: PrivacyPreferences;
  inspection: StorageInspectionReport;
  isWiping: boolean;
  lastMessage: string | null;
  onUpdatePrefs: (patch: Partial<PrivacyPreferences>) => void;
  onRefreshInspection: () => void;
  onExportJson: () => StudioExportBundle;
  onWipeAllData: () => Promise<void>;
}

const RETENTION_OPTIONS: Array<{
  value: ResumeRetentionMode;
  label: string;
  detail: string;
}> = [
  {
    value: 'local-persistent',
    label: 'Persistent Local Vault',
    detail: 'Retain resume drafts and gap audits in localStorage across browser reloads.',
  },
  {
    value: 'auto-purge-7d',
    label: '7-Day Rolling Purge',
    detail: 'Mark older resume audit snapshots for periodic cleanup while keeping active tracker rows.',
  },
  {
    value: 'session-only',
    label: 'Session-Only Ephemeral',
    detail: 'Keep preferences minimal and wipe resume drafts manually after each practice block.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

export function DataVaultControls({
  prefs,
  inspection,
  isWiping,
  lastMessage,
  onUpdatePrefs,
  onRefreshInspection,
  onExportJson,
  onWipeAllData,
}: DataVaultControlsProps) {
  const [confirmWipe, setConfirmWipe] = useState(false);

  const handleDownloadExport = () => {
    const bundle = onExportJson();
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `mocklingo-vault-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleConfirmWipe = async () => {
    await onWipeAllData();
    setConfirmWipe(false);
  };

  return (
    <div className="space-y-8">
      {lastMessage ? (
        <div
          role="status"
          className="rounded-[4px] border border-forest/35 bg-forest-soft px-4 py-2.5 font-mono text-xs text-forest flex items-center gap-2"
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{lastMessage}</span>
        </div>
      ) : null}

      {/* Governance & Telemetry Toggles */}
      <section
        aria-label="Privacy and Media Processing Controls"
        className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      >
        <div className="p-4 sm:p-5 bg-paper">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
            01. Retention &amp; Processing Boundaries
          </span>
          <h2 className="mt-1 font-display font-semibold text-xl text-ink">
            Browser-Local Execution &amp; Rubric Transparency
          </h2>
        </div>

        {/* Resume Retention */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="space-y-0.5">
            <span className="text-sm font-semibold text-ink">Resume Draft Retention Policy</span>
            <p className="text-xs text-muted">
              Choose how Mocklingo handles parsed resume text, CGPA metadata, and audit snapshots in browser storage.
            </p>
          </div>
          <div className="grid grid-cols-1 divide-y divide-hairline border border-hairline-strong rounded-[4px] overflow-hidden md:grid-cols-3 md:divide-y-0 md:divide-x">
            {RETENTION_OPTIONS.map((opt) => {
              const selected = prefs.resumeRetention === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdatePrefs({ resumeRetention: opt.value })}
                  aria-pressed={selected}
                  className={cn(
                    'p-3.5 text-left transition-colors cursor-pointer',
                    selected ? 'bg-accent-soft border-b-2 border-b-terracotta' : 'bg-paper hover:bg-surface'
                  )}
                >
                  <span className="block text-xs font-semibold text-ink">{opt.label}</span>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{opt.detail}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Boolean Toggles */}
        <div className="divide-y divide-hairline">
          <div className="p-4 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <span className="block text-sm font-semibold text-ink">
                Camera &amp; Audio Local-Only Processing
              </span>
              <p className="text-xs text-muted">
                Keep Web Speech dictation, WPM pacing, filler detection, and camera framing strictly inside your browser tab with zero remote video/audio upload.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.localOnlyMediaProcessing}
              onClick={() =>
                onUpdatePrefs({ localOnlyMediaProcessing: !prefs.localOnlyMediaProcessing })
              }
              className={cn(
                'shrink-0 h-9 px-3.5 rounded-[4px] border font-mono text-xs font-medium transition-colors cursor-pointer',
                prefs.localOnlyMediaProcessing
                  ? 'border-forest/40 bg-forest-soft text-forest'
                  : 'border-hairline-strong bg-surface text-muted'
              )}
            >
              {prefs.localOnlyMediaProcessing ? 'Local-Only Active' : 'Disabled'}
            </button>
          </div>

          <div className="p-4 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <span className="block text-sm font-semibold text-ink">
                Rubric Calibration Transparency Opt-In
              </span>
              <p className="text-xs text-muted">
                Show exact sentence-level evidence citations, hire verdict bands, and retake deltas alongside scores in Debrief.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.rubricCalibrationOptIn}
              onClick={() =>
                onUpdatePrefs({ rubricCalibrationOptIn: !prefs.rubricCalibrationOptIn })
              }
              className={cn(
                'shrink-0 h-9 px-3.5 rounded-[4px] border font-mono text-xs font-medium transition-colors cursor-pointer',
                prefs.rubricCalibrationOptIn
                  ? 'border-forest/40 bg-forest-soft text-forest'
                  : 'border-hairline-strong bg-surface text-muted'
              )}
            >
              {prefs.rubricCalibrationOptIn ? 'Opted In' : 'Minimal Mode'}
            </button>
          </div>

          <div className="p-4 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <span className="block text-sm font-semibold text-ink">
                Redact Email &amp; Phone Numbers in JSON Exports
              </span>
              <p className="text-xs text-muted">
                Automatically mask personal emails and +91 phone numbers when generating portable JSON vault backups.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.stripContactPiiOnExport}
              onClick={() =>
                onUpdatePrefs({ stripContactPiiOnExport: !prefs.stripContactPiiOnExport })
              }
              className={cn(
                'shrink-0 h-9 px-3.5 rounded-[4px] border font-mono text-xs font-medium transition-colors cursor-pointer',
                prefs.stripContactPiiOnExport
                  ? 'border-forest/40 bg-forest-soft text-forest'
                  : 'border-hairline-strong bg-surface text-muted'
              )}
            >
              {prefs.stripContactPiiOnExport ? 'PII Redaction On' : 'Full Export'}
            </button>
          </div>
        </div>
      </section>

      {/* Live Storage Inspector & Export/Wipe Ledger */}
      <section
        aria-label="Browser Storage Byte-Size Inspector"
        className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      >
        <div className="p-4 sm:p-5 bg-paper flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
              02. Live Storage Inspector
            </span>
            <h2 className="font-display font-semibold text-xl text-ink">
              Real-Time Byte Footprint Across All Studio Keys
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
            <span className="text-muted">
              Active Keys:{' '}
              <strong className="text-ink">
                {inspection.populatedCount}/{inspection.items.length}
              </strong>
            </span>
            <span className="text-muted">
              Total Footprint:{' '}
              <strong className="text-ink">{formatBytes(inspection.totalBytes)}</strong>
            </span>
          </div>
        </div>

        <div className="divide-y divide-hairline">
          {inspection.items.map((item) => (
            <div
              key={item.keyName}
              className="px-4 py-3 sm:px-5 grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-5">
                <p className="text-xs font-semibold text-ink">{item.label}</p>
                <code className="font-mono text-[11px] text-subtle">{item.storageKey}</code>
              </div>
              <div className="sm:col-span-4 text-xs text-muted truncate">{item.itemSummary}</div>
              <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-3">
                <span
                  className={cn(
                    'rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] uppercase',
                    item.exists
                      ? 'border-forest/35 bg-forest-soft text-forest'
                      : 'border-hairline text-subtle'
                  )}
                >
                  {item.exists ? 'Stored' : 'Empty'}
                </span>
                <span className="font-mono text-xs tabular-nums font-medium text-ink w-20 text-right">
                  {formatBytes(item.bytes)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Export & Wipe Action Footer */}
        <div className="p-4 sm:px-5 bg-surface flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={onRefreshInspection}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh Inspector</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownloadExport}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export All Studio Data (.json)</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {confirmWipe ? (
              <>
                <span className="font-mono text-xs text-crimson">
                  Erase all {inspection.items.length} storage keys?
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmWipe(false)}
                  disabled={isWiping}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleConfirmWipe()}
                  disabled={isWiping}
                  className="bg-crimson border-crimson hover:bg-crimson/90"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isWiping ? 'Wiping...' : 'Confirm Wipe'}</span>
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmWipe(true)}
                className="border-crimson/40 text-crimson hover:bg-crimson-soft"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Wipe All Studio Data</span>
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

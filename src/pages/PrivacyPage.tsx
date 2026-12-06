import { usePrivacyVault } from '@/domains/resume/hooks/usePrivacyVault';
import { DataVaultControls } from '@/features/privacy/DataVaultControls';
import { PageShell } from '@/shared/layout/PageShell';

export function PrivacyPage() {
  const {
    prefs,
    inspection,
    isWiping,
    lastMessage,
    updatePrefs,
    refreshInspection,
    exportStudioJson,
    wipeAllData,
  } = usePrivacyVault();

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-8">
        <header className="border-b border-hairline pb-6 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
              Privacy &amp; Data Vault
            </span>
            <span className="text-hairline-strong">·</span>
            <span className="font-mono text-[11px] text-subtle">
              Zero external telemetry · Full local ownership
            </span>
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-ink leading-[1.06]">
            Inspect, export, or erase every byte stored in your browser.
          </h1>
          <p className="max-w-2xl text-sm sm:text-[15px] leading-relaxed text-muted">
            Mocklingo runs resume parsing, media pacing, and interview scoring directly inside your
            browser. Control retention rules, inspect live storage sizes across all namespaces,
            download a portable JSON backup, or wipe everything in one click.
          </p>
        </header>

        <DataVaultControls
          prefs={prefs}
          inspection={inspection}
          isWiping={isWiping}
          lastMessage={lastMessage}
          onUpdatePrefs={updatePrefs}
          onRefreshInspection={refreshInspection}
          onExportJson={exportStudioJson}
          onWipeAllData={wipeAllData}
        />
      </div>
    </PageShell>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { SESSION_UPDATED_EVENT } from '@/domains/interview/repositories/localSessionRepository';
import {
  PRIVACY_UPDATED_EVENT,
  privacyVaultRepository,
  type PrivacyPreferences,
  type StorageInspectionReport,
  type StudioExportBundle,
} from '@/domains/resume/repositories/privacyVaultRepository';

export interface UsePrivacyVaultResult {
  prefs: PrivacyPreferences;
  inspection: StorageInspectionReport;
  isWiping: boolean;
  lastMessage: string | null;
  updatePrefs: (patch: Partial<PrivacyPreferences>) => void;
  refreshInspection: () => void;
  exportStudioJson: () => StudioExportBundle;
  wipeAllData: () => Promise<void>;
}

export function usePrivacyVault(): UsePrivacyVaultResult {
  const { sessionRepository } = useStudioEngine();
  const [prefs, setPrefs] = useState<PrivacyPreferences>(() => privacyVaultRepository.loadPrefs());
  const [inspection, setInspection] = useState<StorageInspectionReport>(() =>
    privacyVaultRepository.inspectStorage()
  );
  const [isWiping, setIsWiping] = useState(false);
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  const refreshInspection = useCallback(() => {
    setPrefs(privacyVaultRepository.loadPrefs());
    setInspection(privacyVaultRepository.inspectStorage());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener(PRIVACY_UPDATED_EVENT, refreshInspection);
    window.addEventListener(SESSION_UPDATED_EVENT, refreshInspection);
    return () => {
      window.removeEventListener(PRIVACY_UPDATED_EVENT, refreshInspection);
      window.removeEventListener(SESSION_UPDATED_EVENT, refreshInspection);
    };
  }, [refreshInspection]);

  const updatePrefs = useCallback((patch: Partial<PrivacyPreferences>) => {
    const next = privacyVaultRepository.savePrefs(patch);
    setPrefs(next);
    setInspection(privacyVaultRepository.inspectStorage());
    setLastMessage('Privacy preferences saved to browser storage.');
  }, []);

  const exportStudioJson = useCallback(() => {
    const bundle = privacyVaultRepository.exportAllStudioData();
    setLastMessage(
      `Exported ${Object.keys(bundle.keys).length} storage namespaces (${bundle.privacyPrefs.stripContactPiiOnExport ? 'PII-redacted' : 'full fidelity'}).`
    );
    return bundle;
  }, []);

  const wipeAllData = useCallback(async () => {
    setIsWiping(true);
    try {
      await privacyVaultRepository.wipeAllStudioData(
        sessionRepository.clearAllStudioStorage
          ? () => sessionRepository.clearAllStudioStorage!()
          : undefined
      );
      setPrefs(privacyVaultRepository.loadPrefs());
      setInspection(privacyVaultRepository.inspectStorage());
      setLastMessage('All Mocklingo browser storage keys were wiped cleanly.');
    } finally {
      setIsWiping(false);
    }
  }, [sessionRepository]);

  return {
    prefs,
    inspection,
    isWiping,
    lastMessage,
    updatePrefs,
    refreshInspection,
    exportStudioJson,
    wipeAllData,
  };
}

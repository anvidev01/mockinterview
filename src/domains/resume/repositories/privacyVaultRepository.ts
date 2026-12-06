import { STORAGE_KEYS } from '@/domains/interview/contracts/interview-service.contract';

export type ResumeRetentionMode = 'session-only' | 'local-persistent' | 'auto-purge-7d';

export interface PrivacyPreferences {
  resumeRetention: ResumeRetentionMode;
  localOnlyMediaProcessing: boolean;
  rubricCalibrationOptIn: boolean;
  stripContactPiiOnExport: boolean;
  updatedAt: string;
}

export interface StorageKeyInspection {
  keyName: keyof typeof STORAGE_KEYS;
  storageKey: string;
  label: string;
  exists: boolean;
  bytes: number;
  itemSummary: string;
}

export interface StorageInspectionReport {
  items: StorageKeyInspection[];
  totalBytes: number;
  populatedCount: number;
}

export interface StudioExportBundle {
  exportedAt: string;
  schemaVersion: 'mocklingo-vault-v1';
  privacyPrefs: PrivacyPreferences;
  keys: Record<string, unknown>;
}

export const PRIVACY_PREFS_STORAGE_KEY = STORAGE_KEYS.privacyPrefs;
export const PRIVACY_UPDATED_EVENT = 'mocklingo:privacy-updated';

const KEY_LABELS: Record<keyof typeof STORAGE_KEYS, string> = {
  activeSession: 'Active Interview Session',
  sessionHistory: 'Completed Session History',
  resumeAudit: 'Resume & Credibility Audit',
  jobTracker: 'Job Application Tracker',
  roadmap: 'Personalized Gap Roadmap',
  placement: 'Placement Cohort Analytics',
  privacyPrefs: 'Privacy & Vault Preferences',
};

export function createDefaultPrivacyPreferences(): PrivacyPreferences {
  return {
    resumeRetention: 'local-persistent',
    localOnlyMediaProcessing: true,
    rubricCalibrationOptIn: true,
    stripContactPiiOnExport: false,
    updatedAt: new Date().toISOString(),
  };
}

function getSafeStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function notifyPrivacyUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(PRIVACY_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch failure.
  }
}

function measureUtf8Bytes(raw: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(raw).length;
  }
  return raw.length * 2;
}

function summarizeParsedValue(parsed: unknown): string {
  if (Array.isArray(parsed)) {
    return `${parsed.length} record(s)`;
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.items)) {
      return `${obj.items.length} tracked item(s)`;
    }
    if (typeof obj.roleTitle === 'string') {
      return obj.roleTitle;
    }
    if (obj.profile && typeof (obj.profile as Record<string, unknown>).roleTitle === 'string') {
      return String((obj.profile as Record<string, unknown>).roleTitle);
    }
    return `${Object.keys(obj).length} field(s)`;
  }
  return 'Stored value';
}

function redactBasicPii(value: unknown): unknown {
  if (typeof value === 'string') {
    return value
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
      .replace(/(?:\+91[-\s]?)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]');
  }
  if (Array.isArray(value)) {
    return value.map(redactBasicPii);
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      result[k] = redactBasicPii(v);
    }
    return result;
  }
  return value;
}

export const privacyVaultRepository = {
  loadPrefs(): PrivacyPreferences {
    const storage = getSafeStorage();
    if (!storage) {
      return createDefaultPrivacyPreferences();
    }
    try {
      const raw = storage.getItem(PRIVACY_PREFS_STORAGE_KEY);
      if (!raw) {
        return createDefaultPrivacyPreferences();
      }
      const parsed = JSON.parse(raw) as Partial<PrivacyPreferences>;
      const defaults = createDefaultPrivacyPreferences();
      return {
        resumeRetention:
          parsed.resumeRetention === 'session-only' ||
          parsed.resumeRetention === 'auto-purge-7d' ||
          parsed.resumeRetention === 'local-persistent'
            ? parsed.resumeRetention
            : defaults.resumeRetention,
        localOnlyMediaProcessing:
          typeof parsed.localOnlyMediaProcessing === 'boolean'
            ? parsed.localOnlyMediaProcessing
            : defaults.localOnlyMediaProcessing,
        rubricCalibrationOptIn:
          typeof parsed.rubricCalibrationOptIn === 'boolean'
            ? parsed.rubricCalibrationOptIn
            : defaults.rubricCalibrationOptIn,
        stripContactPiiOnExport:
          typeof parsed.stripContactPiiOnExport === 'boolean'
            ? parsed.stripContactPiiOnExport
            : defaults.stripContactPiiOnExport,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
      };
    } catch {
      return createDefaultPrivacyPreferences();
    }
  },

  savePrefs(patch: Partial<PrivacyPreferences>): PrivacyPreferences {
    const current = this.loadPrefs();
    const next: PrivacyPreferences = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const storage = getSafeStorage();
    if (storage) {
      try {
        storage.setItem(PRIVACY_PREFS_STORAGE_KEY, JSON.stringify(next));
        notifyPrivacyUpdated();
      } catch {
        // Ignore quota failure.
      }
    }
    return next;
  },

  inspectStorage(): StorageInspectionReport {
    const storage = getSafeStorage();
    const keyNames = Object.keys(STORAGE_KEYS) as Array<keyof typeof STORAGE_KEYS>;
    let totalBytes = 0;
    let populatedCount = 0;

    const items: StorageKeyInspection[] = keyNames.map((keyName) => {
      const storageKey = STORAGE_KEYS[keyName];
      const raw = storage ? storage.getItem(storageKey) : null;
      if (!raw) {
        return {
          keyName,
          storageKey,
          label: KEY_LABELS[keyName],
          exists: false,
          bytes: 0,
          itemSummary: 'Empty',
        };
      }

      const bytes = measureUtf8Bytes(raw);
      totalBytes += bytes;
      populatedCount += 1;

      let summary = 'Raw string';
      try {
        summary = summarizeParsedValue(JSON.parse(raw));
      } catch {
        summary = 'Corrupt or raw payload';
      }

      return {
        keyName,
        storageKey,
        label: KEY_LABELS[keyName],
        exists: true,
        bytes,
        itemSummary: summary,
      };
    });

    return { items, totalBytes, populatedCount };
  },

  exportAllStudioData(): StudioExportBundle {
    const storage = getSafeStorage();
    const prefs = this.loadPrefs();
    const keys: Record<string, unknown> = {};

    for (const [keyName, storageKey] of Object.entries(STORAGE_KEYS)) {
      const raw = storage ? storage.getItem(storageKey) : null;
      if (!raw) {
        keys[keyName] = null;
        continue;
      }
      try {
        const parsed = JSON.parse(raw) as unknown;
        keys[keyName] = prefs.stripContactPiiOnExport ? redactBasicPii(parsed) : parsed;
      } catch {
        keys[keyName] = prefs.stripContactPiiOnExport ? redactBasicPii(raw) : raw;
      }
    }

    return {
      exportedAt: new Date().toISOString(),
      schemaVersion: 'mocklingo-vault-v1',
      privacyPrefs: prefs,
      keys,
    };
  },

  async wipeAllStudioData(clearAllStudioStorage?: () => Promise<void>): Promise<void> {
    if (clearAllStudioStorage) {
      await clearAllStudioStorage();
    }
    const storage = getSafeStorage();
    if (storage) {
      try {
        Object.values(STORAGE_KEYS).forEach((key) => {
          storage.removeItem(key);
        });
      } catch {
        // Ignore removal errors.
      }
    }
    notifyPrivacyUpdated();
  },
};

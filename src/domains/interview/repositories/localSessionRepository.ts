import {
  STORAGE_KEYS,
  type ISessionRepository,
} from '@/domains/interview/contracts/interview-service.contract';
import type { InterviewSessionRecord, RolePreset } from '@/domains/interview/types/interview.types';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';

export const ACTIVE_SESSION_STORAGE_KEY = STORAGE_KEYS.activeSession;
export const SESSION_HISTORY_STORAGE_KEY = STORAGE_KEYS.sessionHistory;
export const SESSION_UPDATED_EVENT = 'mocklingo:session-updated';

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

function isValidSessionRecord(value: unknown): value is InterviewSessionRecord {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<InterviewSessionRecord>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.currentQuestionIndex === 'number' &&
    Boolean(candidate.profile && typeof candidate.profile.roleTitle === 'string') &&
    Boolean(candidate.gapMatrix && Array.isArray(candidate.gapMatrix.roadmap)) &&
    Array.isArray(candidate.attempts) &&
    Array.isArray(candidate.retakeDeltas)
  );
}

function notifySessionUpdated(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.dispatchEvent(new CustomEvent(SESSION_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch failures in restricted environments.
  }
}

export function createLocalSessionRepository(): ISessionRepository {
  return {
    async listPresets(): Promise<RolePreset[]> {
      return ROLE_PRESETS;
    },

    async loadActiveSession(): Promise<InterviewSessionRecord | null> {
      const storage = getSafeStorage();
      if (!storage) {
        return null;
      }
      try {
        const raw = storage.getItem(ACTIVE_SESSION_STORAGE_KEY);
        if (!raw) {
          return null;
        }
        const parsed: unknown = JSON.parse(raw);
        if (!isValidSessionRecord(parsed)) {
          storage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
          return null;
        }
        return parsed;
      } catch {
        try {
          storage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
        } catch {
          // Ignore storage cleanup errors.
        }
        return null;
      }
    },

    async saveActiveSession(session: InterviewSessionRecord): Promise<void> {
      const storage = getSafeStorage();
      if (!storage) {
        return;
      }
      try {
        storage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(session));
        if (session.status === 'completed' || session.attempts.length > 0) {
          const rawHistory = storage.getItem(SESSION_HISTORY_STORAGE_KEY);
          let history: InterviewSessionRecord[] = [];
          if (rawHistory) {
            try {
              const parsed = JSON.parse(rawHistory) as unknown;
              if (Array.isArray(parsed)) {
                history = parsed.filter(isValidSessionRecord);
              }
            } catch {
              history = [];
            }
          }
          const filtered = history.filter((item) => item.id !== session.id);
          storage.setItem(
            SESSION_HISTORY_STORAGE_KEY,
            JSON.stringify([session, ...filtered].slice(0, 20))
          );
        }
        notifySessionUpdated();
      } catch {
        // Ignore storage quota or private-browsing write failures cleanly.
      }
    },

    async clearActiveSession(): Promise<void> {
      const storage = getSafeStorage();
      if (!storage) {
        return;
      }
      try {
        storage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
        notifySessionUpdated();
      } catch {
        // Ignore storage errors cleanly.
      }
    },

    async listSessionHistory(): Promise<InterviewSessionRecord[]> {
      const storage = getSafeStorage();
      if (!storage) {
        return [];
      }
      try {
        const raw = storage.getItem(SESSION_HISTORY_STORAGE_KEY);
        if (!raw) {
          return [];
        }
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(isValidSessionRecord) : [];
      } catch {
        return [];
      }
    },

    async appendSessionHistory(session: InterviewSessionRecord): Promise<void> {
      const storage = getSafeStorage();
      if (!storage) {
        return;
      }
      try {
        const existing = await this.listSessionHistory?.();
        const filtered = (existing ?? []).filter((item) => item.id !== session.id);
        storage.setItem(
          SESSION_HISTORY_STORAGE_KEY,
          JSON.stringify([session, ...filtered].slice(0, 20))
        );
        notifySessionUpdated();
      } catch {
        // Ignore storage write failures cleanly.
      }
    },

    async clearAllStudioStorage(): Promise<void> {
      const storage = getSafeStorage();
      if (!storage) {
        return;
      }
      try {
        Object.values(STORAGE_KEYS).forEach((key) => {
          storage.removeItem(key);
        });
        notifySessionUpdated();
      } catch {
        // Ignore storage errors cleanly.
      }
    },
  };
}

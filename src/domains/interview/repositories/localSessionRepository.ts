import type { ISessionRepository } from '@/domains/interview/contracts/interview-service.contract';
import type { InterviewSessionRecord, RolePreset } from '@/domains/interview/types/interview.types';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';

export const ACTIVE_SESSION_STORAGE_KEY = 'mocklingo_active_session_v1';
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
  };
}

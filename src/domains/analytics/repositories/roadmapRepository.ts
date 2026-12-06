import { STORAGE_KEYS } from '@/domains/interview/contracts/interview-service.contract';

export const ROADMAP_STORAGE_KEY = STORAGE_KEYS.roadmap;
export const ROADMAP_UPDATED_EVENT = 'mocklingo:roadmap-updated';

export interface RoadmapPersistenceState {
  completedTaskIds: string[];
  assignedTopics: string[];
  updatedAt: string;
}

const DEFAULT_STATE: RoadmapPersistenceState = {
  completedTaskIds: [],
  assignedTopics: [],
  updatedAt: '',
};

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

function notifyRoadmapUpdated(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.dispatchEvent(new CustomEvent(ROADMAP_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch failures in restricted environments.
  }
}

function isValidState(value: unknown): value is RoadmapPersistenceState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<RoadmapPersistenceState>;
  return (
    Array.isArray(candidate.completedTaskIds) &&
    Array.isArray(candidate.assignedTopics) &&
    typeof candidate.updatedAt === 'string'
  );
}

export function createRoadmapRepository() {
  return {
    loadState(): RoadmapPersistenceState {
      const storage = getSafeStorage();
      if (!storage) {
        return { ...DEFAULT_STATE };
      }
      try {
        const raw = storage.getItem(ROADMAP_STORAGE_KEY);
        if (!raw) {
          return { ...DEFAULT_STATE };
        }
        const parsed: unknown = JSON.parse(raw);
        if (!isValidState(parsed)) {
          return { ...DEFAULT_STATE };
        }
        return {
          completedTaskIds: parsed.completedTaskIds.filter(
            (item): item is string => typeof item === 'string'
          ),
          assignedTopics: parsed.assignedTopics.filter(
            (item): item is string => typeof item === 'string'
          ),
          updatedAt: parsed.updatedAt,
        };
      } catch {
        return { ...DEFAULT_STATE };
      }
    },

    saveState(next: RoadmapPersistenceState): void {
      const storage = getSafeStorage();
      if (!storage) {
        return;
      }
      try {
        storage.setItem(ROADMAP_STORAGE_KEY, JSON.stringify(next));
        notifyRoadmapUpdated();
      } catch {
        // Ignore quota/storage errors cleanly.
      }
    },

    toggleTaskCompletion(taskId: string): RoadmapPersistenceState {
      const current = this.loadState();
      const exists = current.completedTaskIds.includes(taskId);
      const completedTaskIds = exists
        ? current.completedTaskIds.filter((id) => id !== taskId)
        : [...current.completedTaskIds, taskId];
      const next: RoadmapPersistenceState = {
        ...current,
        completedTaskIds,
        updatedAt: new Date().toISOString(),
      };
      this.saveState(next);
      return next;
    },

    assignTopic(topic: string): RoadmapPersistenceState {
      const normalized = topic.trim();
      const current = this.loadState();
      if (!normalized) {
        return current;
      }
      const alreadyExists = current.assignedTopics.some(
        (item) => item.toLowerCase() === normalized.toLowerCase()
      );
      const assignedTopics = alreadyExists
        ? current.assignedTopics
        : [normalized, ...current.assignedTopics].slice(0, 12);
      const next: RoadmapPersistenceState = {
        ...current,
        assignedTopics,
        updatedAt: new Date().toISOString(),
      };
      this.saveState(next);
      return next;
    },

    clearState(): void {
      const storage = getSafeStorage();
      if (!storage) {
        return;
      }
      try {
        storage.removeItem(ROADMAP_STORAGE_KEY);
        notifyRoadmapUpdated();
      } catch {
        // Ignore storage errors cleanly.
      }
    },
  };
}

export const roadmapRepository = createRoadmapRepository();

import { STORAGE_KEYS } from '@/domains/interview/contracts/interview-service.contract';
import type {
  ApplicationStage,
  CandidateSeniority,
  InterviewFormatId,
  InterviewRoundType,
} from '@/domains/interview/types/interview.types';

export type ApplicationSource = 'campus-drive' | 'off-campus' | 'referral';

export interface JobApplicationRecord {
  id: string;
  company: string;
  roleTitle: string;
  stage: ApplicationStage;
  source: ApplicationSource;
  ctcOrStipend: string;
  location: string;
  formatId: InterviewFormatId;
  roundType: InterviewRoundType;
  seniority: CandidateSeniority;
  targetDate: string;
  notes: string;
  jobDescriptionText: string;
  linkedSessionId: string | null;
  linkedReadinessScore: number | null;
  updatedAt: string;
}

export interface CreateJobApplicationInput {
  company: string;
  roleTitle: string;
  stage?: ApplicationStage;
  source: ApplicationSource;
  ctcOrStipend: string;
  location?: string;
  formatId?: InterviewFormatId;
  roundType?: InterviewRoundType;
  seniority?: CandidateSeniority;
  targetDate?: string;
  notes?: string;
  jobDescriptionText?: string;
}

export const JOB_TRACKER_STORAGE_KEY = STORAGE_KEYS.jobTracker;
export const JOB_TRACKER_UPDATED_EVENT = 'mocklingo:job-tracker-updated';

interface StoredTrackerEnvelope {
  seeded: boolean;
  items: JobApplicationRecord[];
}

export const SEEDED_APPLICATIONS: JobApplicationRecord[] = [
  {
    id: 'app-razorpay-sde1',
    company: 'Razorpay',
    roleTitle: 'SDE-1 (Payments Core)',
    stage: 'interview',
    source: 'off-campus',
    ctcOrStipend: '18 LPA CTC',
    location: 'Bengaluru',
    formatId: 'technical',
    roundType: 'technical',
    seniority: 'early-career',
    targetDate: '2026-12-14',
    notes: 'Cleared HackerEarth OA (2/2 DSA + 1 SQL). Technical Round 1 focuses on idempotency, Redis locking, and DBMS indexing.',
    jobDescriptionText: [
      'Role: SDE-1, Payments Core (Razorpay)',
      '- Build resilient, idempotent REST APIs in Java, Go, or Node.js backed by PostgreSQL and Redis.',
      '- Apply strong DSA, concurrency control, and ACID transaction guarantees for payment state machines.',
      '- Debug latency spikes, slow SQL queries, and payment webhook retry storms with measurable SLA impact.',
    ].join('\n'),
    linkedSessionId: null,
    linkedReadinessScore: 78,
    updatedAt: '2026-12-05T10:30:00.000Z',
  },
  {
    id: 'app-tcs-digital',
    company: 'TCS Digital',
    roleTitle: 'System Engineer (Campus Drive)',
    stage: 'oa',
    source: 'campus-drive',
    ctcOrStipend: '7.0 LPA CTC',
    location: 'Pune / Hyderabad',
    formatId: 'campus-placement',
    roundType: 'technical',
    seniority: 'early-career',
    targetDate: '2026-12-11',
    notes: 'NQT score shortlisted for Digital slot. Prepare project walkthrough, OOP, SQL joins, and TR+HR behavioral probes.',
    jobDescriptionText: [
      'Role: TCS Digital System Engineer (Campus Placement)',
      '- Demonstrate strong fundamentals in Java or Python, OOP principles, SQL, DBMS normalization, and OS basics.',
      '- Walk interviewers through your final-year academic project architecture, database schema, and edge cases.',
      '- Communicate clearly across Technical (TR), Managerial (MR), and HR evaluation rounds.',
    ].join('\n'),
    linkedSessionId: null,
    linkedReadinessScore: 82,
    updatedAt: '2026-12-04T14:15:00.000Z',
  },
  {
    id: 'app-zoho-mts',
    company: 'Zoho',
    roleTitle: 'Member Technical Staff (MTS)',
    stage: 'applied',
    source: 'off-campus',
    ctcOrStipend: '8.4 LPA CTC',
    location: 'Chennai',
    formatId: 'dsa',
    roundType: 'technical',
    seniority: 'early-career',
    targetDate: '2026-12-19',
    notes: 'Expect C/Java pointer and array dry-run round plus 3-hour LLD console coding round without external libraries.',
    jobDescriptionText: [
      'Role: Member Technical Staff (Zoho)',
      '- Solve algorithmic and matrix/string problems cleanly in Java or C++ without relying on heavy third-party frameworks.',
      '- Design clean object-oriented low-level systems (e.g., Railway Booking, Call Taxi, Invoice Engine) in live coding.',
      '- Explain time/space complexity trade-offs and edge-case handling clearly.',
    ].join('\n'),
    linkedSessionId: null,
    linkedReadinessScore: null,
    updatedAt: '2026-12-03T09:00:00.000Z',
  },
  {
    id: 'app-flipkart-apm',
    company: 'Flipkart',
    roleTitle: 'APM Intern (Marketplace Growth)',
    stage: 'saved',
    source: 'campus-drive',
    ctcOrStipend: 'INR 50,000/mo + PPO',
    location: 'Bengaluru',
    formatId: 'internship',
    roundType: 'behavioral',
    seniority: 'internship',
    targetDate: '2026-12-22',
    notes: 'Product teardown deck due before shortlist. Prep RCA metrics, SQL funnel queries, and STAR ownership examples.',
    jobDescriptionText: [
      'Role: Associate Product Manager Intern, Marketplace Growth (Flipkart)',
      '- Analyze funnel drop-off using SQL and experiment metrics to improve buyer conversion and repeat orders.',
      '- Structure product root-cause analysis (RCA) and prioritization trade-offs for Tier-2/Tier-3 Indian shoppers.',
      '- Collaborate with Engineering and Design with quantified user-impact hypotheses.',
    ].join('\n'),
    linkedSessionId: null,
    linkedReadinessScore: null,
    updatedAt: '2026-12-02T16:45:00.000Z',
  },
];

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

function notifyTrackerUpdated(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.dispatchEvent(new CustomEvent(JOB_TRACKER_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch errors.
  }
}

function isValidApplication(value: unknown): value is JobApplicationRecord {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<JobApplicationRecord>;
  return (
    typeof item.id === 'string' &&
    typeof item.company === 'string' &&
    typeof item.roleTitle === 'string' &&
    typeof item.stage === 'string'
  );
}

function readEnvelope(): StoredTrackerEnvelope {
  const storage = getSafeStorage();
  if (!storage) {
    return { seeded: true, items: [...SEEDED_APPLICATIONS] };
  }

  try {
    const raw = storage.getItem(JOB_TRACKER_STORAGE_KEY);
    if (!raw) {
      const initial: StoredTrackerEnvelope = { seeded: true, items: [...SEEDED_APPLICATIONS] };
      storage.setItem(JOB_TRACKER_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { seeded: true, items: parsed.filter(isValidApplication) };
    }
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as StoredTrackerEnvelope).items)) {
      return {
        seeded: true,
        items: (parsed as StoredTrackerEnvelope).items.filter(isValidApplication),
      };
    }
  } catch {
    // Recover from corrupt JSON by re-seeding cleanly.
  }

  const fallback: StoredTrackerEnvelope = { seeded: true, items: [...SEEDED_APPLICATIONS] };
  try {
    storage.setItem(JOB_TRACKER_STORAGE_KEY, JSON.stringify(fallback));
  } catch {
    // Ignore write failure.
  }
  return fallback;
}

function writeEnvelope(items: JobApplicationRecord[]): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    const payload: StoredTrackerEnvelope = { seeded: true, items };
    storage.setItem(JOB_TRACKER_STORAGE_KEY, JSON.stringify(payload));
    notifyTrackerUpdated();
  } catch {
    // Ignore storage quota failure.
  }
}

export const applicationTrackerRepository = {
  list(): JobApplicationRecord[] {
    return readEnvelope().items;
  },

  getById(id: string): JobApplicationRecord | null {
    return readEnvelope().items.find((item) => item.id === id) ?? null;
  },

  create(input: CreateJobApplicationInput): JobApplicationRecord {
    const existing = readEnvelope().items;
    const record: JobApplicationRecord = {
      id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      company: input.company.trim(),
      roleTitle: input.roleTitle.trim(),
      stage: input.stage ?? 'saved',
      source: input.source,
      ctcOrStipend: input.ctcOrStipend.trim() || 'Undisclosed',
      location: input.location?.trim() || 'Bengaluru / Hybrid',
      formatId: input.formatId ?? 'technical',
      roundType: input.roundType ?? 'technical',
      seniority: input.seniority ?? 'early-career',
      targetDate: input.targetDate?.trim() || new Date().toISOString().slice(0, 10),
      notes: input.notes?.trim() || '',
      jobDescriptionText:
        input.jobDescriptionText?.trim() ||
        `Role: ${input.roleTitle.trim()} at ${input.company.trim()}\n- Demonstrate strong CS fundamentals, project ownership, and measurable technical impact.`,
      linkedSessionId: null,
      linkedReadinessScore: null,
      updatedAt: new Date().toISOString(),
    };
    const next = [record, ...existing];
    writeEnvelope(next);
    return record;
  },

  update(id: string, patch: Partial<JobApplicationRecord>): JobApplicationRecord | null {
    const existing = readEnvelope().items;
    let updated: JobApplicationRecord | null = null;
    const next = existing.map((item) => {
      if (item.id !== id) return item;
      updated = {
        ...item,
        ...patch,
        id: item.id,
        updatedAt: new Date().toISOString(),
      };
      return updated;
    });
    if (updated) {
      writeEnvelope(next);
    }
    return updated;
  },

  updateStage(id: string, stage: ApplicationStage): JobApplicationRecord | null {
    return this.update(id, { stage });
  },

  remove(id: string): boolean {
    const existing = readEnvelope().items;
    const next = existing.filter((item) => item.id !== id);
    if (next.length === existing.length) {
      return false;
    }
    writeEnvelope(next);
    return true;
  },

  linkSession(id: string, sessionId: string, readinessScore: number): JobApplicationRecord | null {
    return this.update(id, {
      linkedSessionId: sessionId,
      linkedReadinessScore: Math.max(0, Math.min(100, Math.round(readinessScore))),
    });
  },

  resetSeeds(): JobApplicationRecord[] {
    const fresh = [...SEEDED_APPLICATIONS];
    writeEnvelope(fresh);
    return fresh;
  },
};

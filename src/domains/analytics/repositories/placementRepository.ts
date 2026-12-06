import { STORAGE_KEYS } from '@/domains/interview/contracts/interview-service.contract';
import type { InterviewSessionRecord } from '@/domains/interview/types/interview.types';
import { roadmapRepository } from '@/domains/analytics/repositories/roadmapRepository';

export const PLACEMENT_STORAGE_KEY = STORAGE_KEYS.placement;
export const PLACEMENT_UPDATED_EVENT = 'mocklingo:placement-updated';

export type EngineeringBranch = 'CSE' | 'IT' | 'ECE' | 'EEE' | 'MECH';
export type CompanyTier = 'Service 4-7 LPA' | 'Product 10-18 LPA' | 'Tier-1 20+ LPA';

export const ENGINEERING_BRANCHES: EngineeringBranch[] = ['CSE', 'IT', 'ECE', 'EEE', 'MECH'];
export const COMPANY_TIERS: CompanyTier[] = [
  'Service 4-7 LPA',
  'Product 10-18 LPA',
  'Tier-1 20+ LPA',
];

export interface BranchCohortRow {
  branch: EngineeringBranch;
  registered: number;
  resumeVerified: number;
  mockCleared: number;
  shortlisted: number;
  offers: number;
  avgReadinessScore: number;
  medianPackageLpa: number;
  includesLiveStudentData: boolean;
}

export interface OfferFunnelStage {
  id: 'registered' | 'resume-verified' | 'mock-cleared' | 'shortlisted' | 'offer';
  label: string;
  count: number;
  percentOfRegistered: number;
  stepConversionPercent: number;
}

export interface BatchGapInsight {
  id: string;
  topic: string;
  affectedBranches: EngineeringBranch[];
  tier: CompanyTier;
  failureRatePercent: number;
  avgScore: number;
  recommendedWeek: 1 | 2 | 3;
  assigned: boolean;
}

export interface PlacementFilterState {
  branch: EngineeringBranch | 'ALL';
  tier: CompanyTier | 'ALL';
}

export interface PlacementCohortSnapshot {
  filters: PlacementFilterState;
  rows: BranchCohortRow[];
  funnel: OfferFunnelStage[];
  batchGaps: BatchGapInsight[];
  liveBlendDisclosure: {
    liveSessionCount: number;
    liveBranch: EngineeringBranch;
    liveAverageScore: number | null;
    note: string;
  };
}

interface PlacementPersistenceState {
  assignedGapIds: string[];
  updatedAt: string;
}

interface BaselineCohortRecord {
  branch: EngineeringBranch;
  tier: CompanyTier;
  registered: number;
  resumeVerified: number;
  mockCleared: number;
  shortlisted: number;
  offers: number;
  avgReadinessScore: number;
  medianPackageLpa: number;
}

const BASELINE_COHORT_DATA: BaselineCohortRecord[] = [
  { branch: 'CSE', tier: 'Service 4-7 LPA', registered: 110, resumeVerified: 102, mockCleared: 88, shortlisted: 72, offers: 58, avgReadinessScore: 76, medianPackageLpa: 5.5 },
  { branch: 'CSE', tier: 'Product 10-18 LPA', registered: 92, resumeVerified: 84, mockCleared: 61, shortlisted: 44, offers: 29, avgReadinessScore: 72, medianPackageLpa: 13.5 },
  { branch: 'CSE', tier: 'Tier-1 20+ LPA', registered: 48, resumeVerified: 44, mockCleared: 27, shortlisted: 16, offers: 9, avgReadinessScore: 68, medianPackageLpa: 24.0 },

  { branch: 'IT', tier: 'Service 4-7 LPA', registered: 85, resumeVerified: 78, mockCleared: 66, shortlisted: 54, offers: 42, avgReadinessScore: 74, medianPackageLpa: 5.2 },
  { branch: 'IT', tier: 'Product 10-18 LPA', registered: 64, resumeVerified: 58, mockCleared: 41, shortlisted: 29, offers: 18, avgReadinessScore: 70, medianPackageLpa: 12.4 },
  { branch: 'IT', tier: 'Tier-1 20+ LPA', registered: 26, resumeVerified: 24, mockCleared: 14, shortlisted: 8, offers: 4, avgReadinessScore: 65, medianPackageLpa: 22.0 },

  { branch: 'ECE', tier: 'Service 4-7 LPA', registered: 96, resumeVerified: 85, mockCleared: 67, shortlisted: 51, offers: 39, avgReadinessScore: 71, medianPackageLpa: 4.8 },
  { branch: 'ECE', tier: 'Product 10-18 LPA', registered: 44, resumeVerified: 38, mockCleared: 24, shortlisted: 15, offers: 9, avgReadinessScore: 64, medianPackageLpa: 11.2 },
  { branch: 'ECE', tier: 'Tier-1 20+ LPA', registered: 14, resumeVerified: 12, mockCleared: 6, shortlisted: 3, offers: 1, avgReadinessScore: 59, medianPackageLpa: 21.0 },

  { branch: 'EEE', tier: 'Service 4-7 LPA', registered: 72, resumeVerified: 62, mockCleared: 46, shortlisted: 34, offers: 25, avgReadinessScore: 67, medianPackageLpa: 4.5 },
  { branch: 'EEE', tier: 'Product 10-18 LPA', registered: 28, resumeVerified: 23, mockCleared: 13, shortlisted: 8, offers: 4, avgReadinessScore: 61, medianPackageLpa: 10.6 },
  { branch: 'EEE', tier: 'Tier-1 20+ LPA', registered: 8, resumeVerified: 7, mockCleared: 3, shortlisted: 1, offers: 0, avgReadinessScore: 56, medianPackageLpa: 20.5 },

  { branch: 'MECH', tier: 'Service 4-7 LPA', registered: 80, resumeVerified: 66, mockCleared: 45, shortlisted: 32, offers: 22, avgReadinessScore: 63, medianPackageLpa: 4.3 },
  { branch: 'MECH', tier: 'Product 10-18 LPA', registered: 20, resumeVerified: 15, mockCleared: 8, shortlisted: 4, offers: 2, avgReadinessScore: 58, medianPackageLpa: 10.0 },
  { branch: 'MECH', tier: 'Tier-1 20+ LPA', registered: 4, resumeVerified: 3, mockCleared: 1, shortlisted: 0, offers: 0, avgReadinessScore: 52, medianPackageLpa: 20.0 },
];

const BASELINE_BATCH_GAPS: Omit<BatchGapInsight, 'assigned'>[] = [
  {
    id: 'batch-gap-quantified-impact',
    topic: 'Quantified Latency & Scale Metrics in Project Defense',
    affectedBranches: ['CSE', 'IT', 'ECE'],
    tier: 'Product 10-18 LPA',
    failureRatePercent: 46,
    avgScore: 58,
    recommendedWeek: 1,
  },
  {
    id: 'batch-gap-tradeoff-justification',
    topic: 'SQL vs NoSQL & Cache Invalidation Trade-offs',
    affectedBranches: ['CSE', 'IT'],
    tier: 'Tier-1 20+ LPA',
    failureRatePercent: 54,
    avgScore: 54,
    recommendedWeek: 2,
  },
  {
    id: 'batch-gap-star-ownership',
    topic: 'First-Person STAR Ownership vs Team "We" Framing',
    affectedBranches: ['ECE', 'EEE', 'MECH'],
    tier: 'Service 4-7 LPA',
    failureRatePercent: 39,
    avgScore: 62,
    recommendedWeek: 1,
  },
  {
    id: 'batch-gap-dsa-complexity',
    topic: 'Time/Space Complexity Walkthrough Under Follow-up Probes',
    affectedBranches: ['CSE', 'IT', 'ECE', 'EEE'],
    tier: 'Product 10-18 LPA',
    failureRatePercent: 49,
    avgScore: 57,
    recommendedWeek: 2,
  },
  {
    id: 'batch-gap-concise-90s',
    topic: '90-Second Concise Delivery Without Filler Spikes',
    affectedBranches: ['CSE', 'ECE', 'EEE', 'MECH'],
    tier: 'Service 4-7 LPA',
    failureRatePercent: 34,
    avgScore: 64,
    recommendedWeek: 3,
  },
];

function getSafeStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function notifyPlacementUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(PLACEMENT_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch failures.
  }
}

function normalizeBranch(raw?: string): EngineeringBranch {
  const upper = (raw ?? '').trim().toUpperCase();
  if (ENGINEERING_BRANCHES.includes(upper as EngineeringBranch)) {
    return upper as EngineeringBranch;
  }
  return 'CSE';
}

function loadPersistence(): PlacementPersistenceState {
  const storage = getSafeStorage();
  if (!storage) {
    return { assignedGapIds: [], updatedAt: '' };
  }
  try {
    const raw = storage.getItem(PLACEMENT_STORAGE_KEY);
    if (!raw) return { assignedGapIds: [], updatedAt: '' };
    const parsed = JSON.parse(raw) as Partial<PlacementPersistenceState>;
    if (!Array.isArray(parsed.assignedGapIds)) {
      return { assignedGapIds: [], updatedAt: '' };
    }
    return {
      assignedGapIds: parsed.assignedGapIds.filter((id): id is string => typeof id === 'string'),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return { assignedGapIds: [], updatedAt: '' };
  }
}

function savePersistence(state: PlacementPersistenceState): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(PLACEMENT_STORAGE_KEY, JSON.stringify(state));
    notifyPlacementUpdated();
  } catch {
    // Ignore storage quota errors.
  }
}

function deduplicateSessions(sessions: InterviewSessionRecord[]): InterviewSessionRecord[] {
  const map = new Map<string, InterviewSessionRecord>();
  for (const s of sessions) {
    if (s && s.id) {
      map.set(s.id, s);
    }
  }
  return Array.from(map.values());
}

/**
 * RFC-4180 formula-safe CSV cell escaping:
 * Prefix leading =, +, -, @, \t, or \r with single quote (') to neutralize spreadsheet formula injection,
 * then quote and double internal quotes when needed.
 */
export function escapeFormulaSafeCsvCell(value: string | number | boolean): string {
  const raw = String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(raw);
  const safeValue = needsFormulaGuard ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

export function buildPlacementCohortCsv(snapshot: PlacementCohortSnapshot): string {
  const headers = [
    'Branch',
    'Tier Filter',
    'Registered',
    'Resume Verified',
    'Mock Cleared',
    'Shortlisted',
    'Offers',
    'Avg Readiness (0-100)',
    'Median Package (LPA)',
    'Live Local Session Blended',
  ];

  const rows = snapshot.rows.map((row) =>
    [
      row.branch,
      snapshot.filters.tier,
      row.registered,
      row.resumeVerified,
      row.mockCleared,
      row.shortlisted,
      row.offers,
      row.avgReadinessScore,
      row.medianPackageLpa.toFixed(1),
      row.includesLiveStudentData ? 'Yes' : 'No',
    ]
      .map(escapeFormulaSafeCsvCell)
      .join(',')
  );

  return [headers.map(escapeFormulaSafeCsvCell).join(','), ...rows].join('\r\n');
}

export function buildCohortSnapshot(params: {
  sessions: InterviewSessionRecord[];
  activeSession: InterviewSessionRecord | null;
  filters: PlacementFilterState;
  assignedGapIds?: string[];
}): PlacementCohortSnapshot {
  const allSessions = deduplicateSessions([
    ...(params.activeSession ? [params.activeSession] : []),
    ...params.sessions,
  ]).filter((s) => s.attempts.length > 0);

  const liveScores = allSessions.flatMap((s) => {
    const scores: number[] = [];
    for (const q of s.gapMatrix.roadmap) {
      const a2 = s.attempts.find((a) => a.questionId === q.id && a.attemptNumber === 2);
      const a1 = s.attempts.find((a) => a.questionId === q.id && a.attemptNumber === 1);
      const picked = a2 ?? a1;
      if (picked) scores.push(picked.rubric.overallScore);
    }
    return scores;
  });

  const liveAverageScore =
    liveScores.length > 0
      ? Math.round(liveScores.reduce((sum, v) => sum + v, 0) / liveScores.length)
      : null;

  const liveBranch = normalizeBranch(
    params.activeSession?.profile.branch ?? allSessions[0]?.profile.branch
  );

  const matchingRecords = BASELINE_COHORT_DATA.filter((rec) => {
    const branchMatch = params.filters.branch === 'ALL' || rec.branch === params.filters.branch;
    const tierMatch = params.filters.tier === 'ALL' || rec.tier === params.filters.tier;
    return branchMatch && tierMatch;
  });

  const branchesToRender =
    params.filters.branch === 'ALL' ? ENGINEERING_BRANCHES : [params.filters.branch];

  const rows: BranchCohortRow[] = branchesToRender
    .map((branch) => {
      const branchRecs = matchingRecords.filter((r) => r.branch === branch);
      if (branchRecs.length === 0) return null;

      let registered = branchRecs.reduce((s, r) => s + r.registered, 0);
      let resumeVerified = branchRecs.reduce((s, r) => s + r.resumeVerified, 0);
      let mockCleared = branchRecs.reduce((s, r) => s + r.mockCleared, 0);
      let shortlisted = branchRecs.reduce((s, r) => s + r.shortlisted, 0);
      let offers = branchRecs.reduce((s, r) => s + r.offers, 0);

      const weightedReadiness =
        branchRecs.reduce((s, r) => s + r.avgReadinessScore * r.registered, 0) /
        Math.max(1, registered);
      const weightedPackage =
        branchRecs.reduce((s, r) => s + r.medianPackageLpa * Math.max(1, r.offers), 0) /
        Math.max(
          1,
          branchRecs.reduce((s, r) => s + Math.max(1, r.offers), 0)
        );

      const includesLive = liveAverageScore !== null && branch === liveBranch;
      let finalReadiness = Math.round(weightedReadiness);

      if (includesLive && liveAverageScore !== null) {
        registered += 1;
        resumeVerified += 1;
        if (liveAverageScore >= 68) mockCleared += 1;
        if (liveAverageScore >= 76) shortlisted += 1;
        if (liveAverageScore >= 84) offers += 1;
        finalReadiness = Math.round(
          (weightedReadiness * Math.max(1, registered - 1) + liveAverageScore) / registered
        );
      }

      return {
        branch,
        registered,
        resumeVerified,
        mockCleared,
        shortlisted,
        offers,
        avgReadinessScore: finalReadiness,
        medianPackageLpa: Number(weightedPackage.toFixed(1)),
        includesLiveStudentData: includesLive,
      };
    })
    .filter((row): row is BranchCohortRow => row !== null);

  const totalRegistered = rows.reduce((s, r) => s + r.registered, 0);
  const totalVerified = rows.reduce((s, r) => s + r.resumeVerified, 0);
  const totalMockCleared = rows.reduce((s, r) => s + r.mockCleared, 0);
  const totalShortlisted = rows.reduce((s, r) => s + r.shortlisted, 0);
  const totalOffers = rows.reduce((s, r) => s + r.offers, 0);

  const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

  const funnel: OfferFunnelStage[] = [
    {
      id: 'registered',
      label: 'Registered',
      count: totalRegistered,
      percentOfRegistered: totalRegistered > 0 ? 100 : 0,
      stepConversionPercent: 100,
    },
    {
      id: 'resume-verified',
      label: 'Resume Verified',
      count: totalVerified,
      percentOfRegistered: pct(totalVerified, totalRegistered),
      stepConversionPercent: pct(totalVerified, totalRegistered),
    },
    {
      id: 'mock-cleared',
      label: 'Mock Cleared',
      count: totalMockCleared,
      percentOfRegistered: pct(totalMockCleared, totalRegistered),
      stepConversionPercent: pct(totalMockCleared, totalVerified),
    },
    {
      id: 'shortlisted',
      label: 'Shortlisted',
      count: totalShortlisted,
      percentOfRegistered: pct(totalShortlisted, totalRegistered),
      stepConversionPercent: pct(totalShortlisted, totalMockCleared),
    },
    {
      id: 'offer',
      label: 'Offer',
      count: totalOffers,
      percentOfRegistered: pct(totalOffers, totalRegistered),
      stepConversionPercent: pct(totalOffers, totalShortlisted),
    },
  ];

  const assignedSet = new Set(params.assignedGapIds ?? loadPersistence().assignedGapIds);

  const batchGaps: BatchGapInsight[] = BASELINE_BATCH_GAPS.filter((gap) => {
    const branchMatch =
      params.filters.branch === 'ALL' || gap.affectedBranches.includes(params.filters.branch);
    const tierMatch = params.filters.tier === 'ALL' || gap.tier === params.filters.tier;
    return branchMatch && tierMatch;
  }).map((gap) => ({
    ...gap,
    assigned: assignedSet.has(gap.id),
  }));

  const note =
    allSessions.length > 0 && liveAverageScore !== null
      ? `Blends synthetic 2025-26 campus cohort data with ${allSessions.length} live local ${allSessions.length === 1 ? 'session' : 'sessions'} (avg ${liveAverageScore}/100) into ${liveBranch}.`
      : 'Displaying synthetic 2025-26 campus cohort benchmark data. Complete a local mock interview to blend your live score into your branch row.';

  return {
    filters: params.filters,
    rows,
    funnel,
    batchGaps,
    liveBlendDisclosure: {
      liveSessionCount: allSessions.length,
      liveBranch,
      liveAverageScore,
      note,
    },
  };
}

export function createPlacementRepository() {
  return {
    loadAssignedGapIds(): string[] {
      return loadPersistence().assignedGapIds;
    },

    assignBatchGapDrill(gapId: string, topic: string): string[] {
      const current = loadPersistence();
      const exists = current.assignedGapIds.includes(gapId);
      const nextIds = exists ? current.assignedGapIds : [...current.assignedGapIds, gapId];
      savePersistence({
        assignedGapIds: nextIds,
        updatedAt: new Date().toISOString(),
      });
      roadmapRepository.assignTopic(topic);
      return nextIds;
    },

    clearState(): void {
      const storage = getSafeStorage();
      if (!storage) return;
      try {
        storage.removeItem(PLACEMENT_STORAGE_KEY);
        notifyPlacementUpdated();
      } catch {
        // Ignore storage cleanup errors.
      }
    },
  };
}

export const placementRepository = createPlacementRepository();

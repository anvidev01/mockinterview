import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildDebriefPerformanceReport,
  buildTimestampedSegments,
  computeExtendedAxesForAttempt,
  computeTelemetrySummary,
} from '@/domains/analytics/engine/extendedReportScorer';
import { computeReadinessMetrics } from '@/domains/analytics/engine/readinessGamifier';
import {
  buildJsonReport,
  buildMarkdownReport,
} from '@/domains/analytics/engine/reportExporter';
import { buildPersonalizedRoadmap } from '@/domains/analytics/engine/roadmapEngine';
import {
  buildCohortSnapshot,
  buildPlacementCohortCsv,
  escapeFormulaSafeCsvCell,
  PLACEMENT_STORAGE_KEY,
  placementRepository,
} from '@/domains/analytics/repositories/placementRepository';
import {
  ROADMAP_STORAGE_KEY,
  roadmapRepository,
} from '@/domains/analytics/repositories/roadmapRepository';
import { createLocalGapAnalyzer } from '@/domains/interview/engine/gapAnalyzer';
import { createLocalRubricEvaluator } from '@/domains/interview/engine/rubricScorer';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import type {
  AnswerAttempt,
  CandidateProfile,
  InterviewSessionRecord,
} from '@/domains/interview/types/interview.types';

async function buildSampleSession(options?: {
  id?: string;
  branch?: string;
  includeRetake?: boolean;
  includeTelemetry?: boolean;
  submittedAt?: string;
}): Promise<InterviewSessionRecord> {
  const preset = ROLE_PRESETS[0]!;
  const profile: CandidateProfile = {
    presetId: preset.id,
    roleTitle: preset.title,
    seniority: preset.seniority,
    roundType: preset.roundType,
    resumeText: preset.resumeText,
    jobDescriptionText: preset.jobDescriptionText,
    branch: options?.branch ?? 'CSE',
  };

  const gapAnalyzer = createLocalGapAnalyzer();
  const rubricEvaluator = createLocalRubricEvaluator();
  const gapMatrix = await gapAnalyzer.analyzeProfile(profile);
  const q1 = gapMatrix.roadmap[0]!;
  const q2 = gapMatrix.roadmap[1]!;

  const rubric1 = await rubricEvaluator.evaluateAnswer({
    question: q1,
    answerText: preset.heroSampleWeakAnswer,
    profile,
    gapMatrix,
  });

  const rubric2 = await rubricEvaluator.evaluateAnswer({
    question: q2,
    answerText: preset.heroSampleStrongAnswer,
    profile,
    gapMatrix,
  });

  const submittedAt = options?.submittedAt ?? '2026-12-05T10:00:00.000Z';

  const attempt1: AnswerAttempt = {
    id: 'att-q1-1',
    questionId: q1.id,
    attemptNumber: 1,
    answerText: preset.heroSampleWeakAnswer,
    durationSeconds: 64,
    submittedAt,
    followUp: {
      id: 'fu-1',
      triggerReason: 'Missing baseline metric',
      probeQuestion: 'What exact p95 latency reduction did you observe?',
      focusedGap: 'Evidence & Metrics',
    },
    followUpAnswerText: 'I measured p95 dropping from 820ms to 190ms using Grafana.',
    rubric: rubric1,
    telemetry: options?.includeTelemetry
      ? {
          wpm: 142,
          fillerCount: 2,
          pauseCount: 3,
          durationSeconds: 64,
          micActive: true,
          cameraEnabled: true,
          lightingStatus: 'good',
          framingStatus: 'centered',
        }
      : undefined,
  };

  const attempt2Q2: AnswerAttempt = {
    id: 'att-q2-1',
    questionId: q2.id,
    attemptNumber: 1,
    answerText: preset.heroSampleStrongAnswer,
    durationSeconds: 78,
    submittedAt,
    followUp: null,
    rubric: rubric2,
  };

  const attempts: AnswerAttempt[] = [attempt1, attempt2Q2];
  const retakeDeltas = [];

  if (options?.includeRetake) {
    const retakeRubric = await rubricEvaluator.evaluateAnswer({
      question: q1,
      answerText: preset.heroSampleStrongAnswer,
      profile,
      gapMatrix,
    });
    const retakeAttempt: AnswerAttempt = {
      id: 'att-q1-2',
      questionId: q1.id,
      attemptNumber: 2,
      answerText: preset.heroSampleStrongAnswer,
      durationSeconds: 70,
      submittedAt,
      followUp: null,
      rubric: retakeRubric,
    };
    attempts.push(retakeAttempt);
    retakeDeltas.push(
      rubricEvaluator.computeRetakeDelta({
        questionId: q1.id,
        attempt1,
        attempt2: retakeAttempt,
      })
    );
  }

  return {
    id: options?.id ?? 'session-analytics-1',
    profile,
    gapMatrix,
    currentQuestionIndex: 1,
    attempts,
    retakeDeltas,
    status: 'completed',
    updatedAt: submittedAt,
  };
}

describe('extendedReportScorer & reportExporter', () => {
  it('computes 6 extended competency axes, timestamped segments, telemetry, and actionable steps', async () => {
    const session = await buildSampleSession({ includeTelemetry: true, includeRetake: true });
    const q1 = session.gapMatrix.roadmap[0]!;
    const att1 = session.attempts[0]!;

    const extendedAxes = computeExtendedAxesForAttempt(att1, session.gapMatrix, q1);
    expect(extendedAxes.map((a) => a.label)).toEqual([
      'Technical Correctness',
      'Depth',
      'JD Relevance',
      'Problem-Solving',
      'Communication',
      'Structure',
    ]);
    for (const axis of extendedAxes) {
      expect(axis.score).toBeGreaterThanOrEqual(0);
      expect(axis.score).toBeLessThanOrEqual(100);
    }

    const telemetry = computeTelemetrySummary(att1);
    expect(telemetry.hasHardwareTelemetry).toBe(true);
    expect(telemetry.wpm).toBe(142);
    expect(telemetry.cameraEnabled).toBe(true);

    const segments = buildTimestampedSegments(att1, q1.prompt);
    expect(segments[0]?.timestampLabel).toBe('[00:00]');
    expect(segments.some((s) => s.speaker === 'candidate' && /^\[\d{2}:\d{2}\]$/.test(s.timestampLabel))).toBe(
      true
    );

    const report = buildDebriefPerformanceReport(session, att1, q1);
    expect(report.strengths.length).toBeGreaterThanOrEqual(1);
    expect(report.weaknesses.length).toBeGreaterThanOrEqual(1);
    expect(report.actionableNextSteps.length).toBeGreaterThanOrEqual(2);
    expect(report.actionableNextSteps[0]?.roadmapUrl).toMatch(/^\/roadmap\?topic=/);

    const md = buildMarkdownReport(report, session);
    expect(md).toContain('# Mocklingo Debrief Performance Report');
    expect(md).toContain('6-Axis Extended Competency Breakdown');
    expect(md).not.toContain('—');

    const jsonStr = buildJsonReport(report, session);
    const parsed = JSON.parse(jsonStr) as { schema: string; summary: { overallScore: number } };
    expect(parsed.schema).toBe('mocklingo-debrief-v1');
    expect(parsed.summary.overallScore).toBe(report.overallScore);
  });
});

describe('roadmapEngine, roadmapRepository & readinessGamifier', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('aggregates recurring gaps across sessions, persists task completions, and computes honest readiness badges', async () => {
    const emptyReadiness = computeReadinessMetrics({
      sessions: [],
      activeSession: null,
      completedTaskIds: [],
      totalRoadmapTasks: 6,
    });
    expect(emptyReadiness.readinessScore).toBe(0);
    expect(emptyReadiness.badges.every((b) => !b.earned)).toBe(true);

    const session1 = await buildSampleSession({
      id: 's1',
      includeRetake: true,
      submittedAt: '2026-12-04T09:00:00.000Z',
    });
    const session2 = await buildSampleSession({
      id: 's2',
      includeRetake: false,
      submittedAt: '2026-12-05T09:00:00.000Z',
    });

    const initialPlan = buildPersonalizedRoadmap({
      sessions: [session1, session2],
      activeSession: session2,
      completedTaskIds: [],
    });

    expect(initialPlan.sessionCount).toBe(2);
    expect(initialPlan.phases.map((p) => p.heading)).toEqual([
      'Week 1: Core Gaps',
      'Week 2: Depth & Trade-offs',
      'Week 3: Timed Mocks',
    ]);
    expect(initialPlan.recurringGaps.length).toBeGreaterThan(0);

    const firstTaskId = initialPlan.phases[0]!.tasks[0]!.id;
    roadmapRepository.toggleTaskCompletion(firstTaskId);
    const secondTaskId = initialPlan.phases[1]!.tasks[0]!.id;
    roadmapRepository.toggleTaskCompletion(secondTaskId);
    const thirdTaskId = initialPlan.phases[2]!.tasks[0]!.id;
    const savedState = roadmapRepository.toggleTaskCompletion(thirdTaskId);

    expect(window.localStorage.getItem(ROADMAP_STORAGE_KEY)).toBeTruthy();
    expect(savedState.completedTaskIds).toHaveLength(3);

    const updatedPlan = buildPersonalizedRoadmap({
      sessions: [session1, session2],
      activeSession: session2,
      completedTaskIds: savedState.completedTaskIds,
    });
    expect(updatedPlan.completedTasks).toBe(3);

    const metrics = computeReadinessMetrics({
      sessions: [session1, session2],
      activeSession: session2,
      completedTaskIds: savedState.completedTaskIds,
      totalRoadmapTasks: updatedPlan.totalTasks,
    });

    expect(metrics.readinessScore).toBeGreaterThan(0);
    expect(metrics.practiceStreakDays).toBe(2);
    expect(metrics.retakeImprovementPoints).toBeGreaterThan(0);
    expect(metrics.badges.find((b) => b.id === 'badge-first-attempt')?.earned).toBe(true);
    expect(metrics.badges.find((b) => b.id === 'badge-retake-climber')?.earned).toBe(true);
    expect(metrics.badges.find((b) => b.id === 'badge-roadmap-executor')?.earned).toBe(true);
  });
});

describe('placementRepository & formula-safe CSV export', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('blends live student session into matching branch, filters cohorts, assigns drills, and escapes CSV formulas', async () => {
    const session = await buildSampleSession({ id: 'live-ece', branch: 'ECE', includeRetake: true });

    const snapshot = buildCohortSnapshot({
      sessions: [session],
      activeSession: session,
      filters: { branch: 'ALL', tier: 'Product 10-18 LPA' },
    });

    expect(snapshot.rows).toHaveLength(5);
    const eceRow = snapshot.rows.find((r) => r.branch === 'ECE');
    expect(eceRow?.includesLiveStudentData).toBe(true);
    expect(snapshot.liveBlendDisclosure.liveSessionCount).toBe(1);
    expect(snapshot.funnel.map((f) => f.label)).toEqual([
      'Registered',
      'Resume Verified',
      'Mock Cleared',
      'Shortlisted',
      'Offer',
    ]);

    const firstGap = snapshot.batchGaps[0]!;
    const assignedIds = placementRepository.assignBatchGapDrill(firstGap.id, firstGap.topic);
    expect(assignedIds).toContain(firstGap.id);
    expect(window.localStorage.getItem(PLACEMENT_STORAGE_KEY)).toBeTruthy();
    expect(roadmapRepository.loadState().assignedTopics).toContain(firstGap.topic);

    // Formula-injection safety checks (RFC-4180 + leading =, +, -, @ prefixing)
    expect(escapeFormulaSafeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(escapeFormulaSafeCsvCell('+1+1')).toBe("'+1+1");
    expect(escapeFormulaSafeCsvCell('-SUM(A1:A2)')).toBe("'-SUM(A1:A2)");
    expect(escapeFormulaSafeCsvCell('@SUM(1)')).toBe("'@SUM(1)");
    expect(escapeFormulaSafeCsvCell('@SUM(1,2)')).toBe('"\'@SUM(1,2)"');
    expect(escapeFormulaSafeCsvCell('CSE, Batch A')).toBe('"CSE, Batch A"');

    const csv = buildPlacementCohortCsv(snapshot);
    expect(csv).toContain('Branch,Tier Filter,Registered');
    expect(csv).toContain('Product 10-18 LPA');
  });
});

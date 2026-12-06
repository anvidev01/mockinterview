import { tokenizeSignificantTerms } from '@/domains/interview/engine/gapAnalyzer';
import type {
  AnswerAttempt,
  InterviewSessionRecord,
  RubricAxisId,
} from '@/domains/interview/types/interview.types';

export interface RecurringGapSummary {
  id: string;
  topic: string;
  category: 'competency-axis' | 'jd-concept' | 'citation-pattern';
  occurrences: number;
  averageScore: number | null;
  severity: 'high' | 'medium' | 'watch';
  recommendedAxisId: RubricAxisId;
  rehearsePath: string;
  evidenceNote: string;
}

export interface RoadmapTask {
  id: string;
  weekNumber: 1 | 2 | 3;
  title: string;
  description: string;
  estimatedMinutes: number;
  targetTopic: string;
  rehearsePath: string;
  sourceLabel: string;
  completed: boolean;
}

export interface RoadmapPhase {
  weekNumber: 1 | 2 | 3;
  heading: string;
  focusSummary: string;
  tasks: RoadmapTask[];
}

export interface PersonalizedRoadmapPlan {
  sessionCount: number;
  attemptCount: number;
  recurringGaps: RecurringGapSummary[];
  phases: RoadmapPhase[];
  totalTasks: number;
  completedTasks: number;
  completionPercent: number;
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

function getPreferredPresetParam(sessions: InterviewSessionRecord[]): string {
  const firstPreset = sessions.find((s) => s.profile.presetId)?.profile.presetId;
  return firstPreset ? `/workbench?preset=${encodeURIComponent(firstPreset)}` : '/workbench';
}

function getRehearseRoute(
  hasActiveSession: boolean,
  sessions: InterviewSessionRecord[],
  preferSession: boolean
): string {
  if (preferSession && hasActiveSession) {
    return '/session';
  }
  return hasActiveSession ? '/session' : getPreferredPresetParam(sessions);
}

function getLatestAttemptPerQuestion(session: InterviewSessionRecord): AnswerAttempt[] {
  const result: AnswerAttempt[] = [];
  for (const q of session.gapMatrix.roadmap) {
    const a2 = session.attempts.find((a) => a.questionId === q.id && a.attemptNumber === 2);
    const a1 = session.attempts.find((a) => a.questionId === q.id && a.attemptNumber === 1);
    const latest = a2 ?? a1;
    if (latest) {
      result.push(latest);
    }
  }
  return result;
}

export function buildPersonalizedRoadmap(params: {
  sessions: InterviewSessionRecord[];
  activeSession: InterviewSessionRecord | null;
  completedTaskIds: string[];
  assignedTopics?: string[];
}): PersonalizedRoadmapPlan {
  const allSessions = deduplicateSessions([
    ...(params.activeSession ? [params.activeSession] : []),
    ...params.sessions,
  ]);
  const completedSet = new Set(params.completedTaskIds);
  const assignedTopics = params.assignedTopics ?? [];
  const hasActiveSession = Boolean(params.activeSession);

  const axisTotals = new Map<
    RubricAxisId,
    { label: string; sum: number; count: number; weakCount: number }
  >();
  const conceptAgg = new Map<
    string,
    { topic: string; count: number; probeAngle: string }
  >();
  const citationAgg = new Map<
    string,
    { label: string; count: number; axisId: RubricAxisId }
  >();

  let totalAttempts = 0;

  for (const session of allSessions) {
    const latestAttempts = getLatestAttemptPerQuestion(session);
    totalAttempts += session.attempts.length;
    const combinedAnswerText = latestAttempts
      .map((a) => `${a.answerText} ${a.followUpAnswerText ?? ''}`)
      .join(' ')
      .toLowerCase();

    for (const attempt of latestAttempts) {
      for (const axis of attempt.rubric.axes) {
        const current = axisTotals.get(axis.axisId) ?? {
          label: axis.label,
          sum: 0,
          count: 0,
          weakCount: 0,
        };
        current.sum += axis.score;
        current.count += 1;
        if (axis.score < 74) {
          current.weakCount += 1;
        }
        axisTotals.set(axis.axisId, current);
      }

      for (const ann of attempt.rubric.annotations) {
        if (ann.tag === 'strong-ownership') continue;
        const existing = citationAgg.get(ann.tag) ?? {
          label: ann.label,
          count: 0,
          axisId: ann.axisId,
        };
        existing.count += 1;
        citationAgg.set(ann.tag, existing);
      }
    }

    for (const gap of session.gapMatrix.items) {
      if (gap.category === 'matched-evidence') continue;
      const terms = tokenizeSignificantTerms(gap.skillOrTheme);
      const isCovered = terms.length > 0 && terms.every((t) => combinedAnswerText.includes(t));
      if (!isCovered || latestAttempts.length === 0) {
        const key = gap.skillOrTheme.toLowerCase();
        const existing = conceptAgg.get(key) ?? {
          topic: gap.skillOrTheme,
          count: 0,
          probeAngle: gap.probeAngle,
        };
        existing.count += 1;
        conceptAgg.set(key, existing);
      }
    }
  }

  const recurringGaps: RecurringGapSummary[] = [];

  for (const [axisId, stats] of axisTotals.entries()) {
    const avg = Math.round(stats.sum / Math.max(1, stats.count));
    if (avg < 76 || stats.weakCount > 0) {
      recurringGaps.push({
        id: `gap-axis-${axisId}`,
        topic: stats.label,
        category: 'competency-axis',
        occurrences: Math.max(1, stats.weakCount),
        averageScore: avg,
        severity: avg < 62 ? 'high' : avg < 74 ? 'medium' : 'watch',
        recommendedAxisId: axisId,
        rehearsePath: getRehearseRoute(hasActiveSession, allSessions, true),
        evidenceNote: `Average ${avg}/100 across ${stats.count} scored ${stats.count === 1 ? 'response' : 'responses'}.`,
      });
    }
  }

  for (const [key, concept] of conceptAgg.entries()) {
    recurringGaps.push({
      id: `gap-concept-${key.replace(/[^a-z0-9]+/g, '-')}`,
      topic: concept.topic,
      category: 'jd-concept',
      occurrences: concept.count,
      averageScore: null,
      severity: concept.count >= 2 ? 'high' : 'medium',
      recommendedAxisId: 'evidence-metrics',
      rehearsePath: getPreferredPresetParam(allSessions),
      evidenceNote: concept.probeAngle,
    });
  }

  for (const [tag, info] of citationAgg.entries()) {
    recurringGaps.push({
      id: `gap-citation-${tag}`,
      topic: info.label,
      category: 'citation-pattern',
      occurrences: info.count,
      averageScore: null,
      severity: info.count >= 2 ? 'high' : 'medium',
      recommendedAxisId: info.axisId,
      rehearsePath: '/debrief',
      evidenceNote: `Flagged ${info.count} ${info.count === 1 ? 'time' : 'times'} in transcript citations.`,
    });
  }

  for (const assigned of assignedTopics) {
    const alreadyInList = recurringGaps.some(
      (g) => g.topic.toLowerCase() === assigned.toLowerCase()
    );
    if (!alreadyInList) {
      recurringGaps.push({
        id: `gap-assigned-${assigned.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        topic: assigned,
        category: 'jd-concept',
        occurrences: 1,
        averageScore: null,
        severity: 'medium',
        recommendedAxisId: 'evidence-metrics',
        rehearsePath: '/workbench',
        evidenceNote: 'Assigned from Debrief or Placement Batch Gap Insights.',
      });
    }
  }

  recurringGaps.sort((a, b) => {
    const severityOrder = { high: 0, medium: 1, watch: 2 };
    if (severityOrder[a.severity] !== severityOrder[b.severity]) {
      return severityOrder[a.severity] - severityOrder[b.severity];
    }
    return b.occurrences - a.occurrences;
  });

  const topGaps = recurringGaps.slice(0, 8);

  const week1Tasks: RoadmapTask[] = [];
  const week2Tasks: RoadmapTask[] = [];
  const week3Tasks: RoadmapTask[] = [];

  const coreGapSources = topGaps.filter((g) => g.category !== 'competency-axis').slice(0, 2);
  const weakAxisSources = topGaps.filter((g) => g.category === 'competency-axis');

  if (coreGapSources.length > 0) {
    for (const gap of coreGapSources) {
      const id = `w1-${gap.id}`;
      week1Tasks.push({
        id,
        weekNumber: 1,
        title: `Anchor evidence for ${gap.topic}`,
        description: gap.evidenceNote,
        estimatedMinutes: 25,
        targetTopic: gap.topic,
        rehearsePath: gap.rehearsePath,
        sourceLabel: `${gap.occurrences}x recurring gap`,
        completed: completedSet.has(id),
      });
    }
  } else {
    const id = 'w1-baseline-audit';
    week1Tasks.push({
      id,
      weekNumber: 1,
      title: 'Run resume-to-JD baseline gap audit',
      description: 'Paste your target JD and resume in Workbench to isolate unverified and missing claims.',
      estimatedMinutes: 20,
      targetTopic: 'Baseline Gap Audit',
      rehearsePath: '/workbench',
      sourceLabel: 'Starter calibration',
      completed: completedSet.has(id),
    });
  }

  const evidenceOrStarTaskId = 'w1-ownership-metric-drill';
  week1Tasks.push({
    id: evidenceOrStarTaskId,
    weekNumber: 1,
    title: 'Re-drill first-person ownership & baseline metrics',
    description: 'Rewrite your weakest opening in 4 crisp sentences citing exact resume deltas.',
    estimatedMinutes: 15,
    targetTopic: 'Evidence & Metrics',
    rehearsePath: hasActiveSession ? '/debrief' : '/session',
    sourceLabel: 'Core rubric drill',
    completed: completedSet.has(evidenceOrStarTaskId),
  });

  const depthAxis = weakAxisSources.find(
    (g) => g.recommendedAxisId === 'tradeoffs' || g.recommendedAxisId === 'star-structure'
  );
  const w2Id1 = 'w2-tradeoff-justification';
  week2Tasks.push({
    id: w2Id1,
    weekNumber: 2,
    title: depthAxis
      ? `Strengthen ${depthAxis.topic} (avg ${depthAxis.averageScore ?? '--'}/100)`
      : 'Articulate rejected alternatives & engineering trade-offs',
    description:
      'Explain why an alternative design was rejected, what downside you accepted, and how you mitigated risk.',
    estimatedMinutes: 30,
    targetTopic: depthAxis?.topic ?? 'Decision Trade-offs',
    rehearsePath: getRehearseRoute(hasActiveSession, allSessions, true),
    sourceLabel: depthAxis ? 'Rubric history' : 'Depth drill',
    completed: completedSet.has(w2Id1),
  });

  const w2Id2 = 'w2-followup-pressure';
  week2Tasks.push({
    id: w2Id2,
    weekNumber: 2,
    title: 'Practice adaptive follow-up defense without hedging',
    description: 'Respond to targeted interviewer probes with concrete failure-mode checks and rollback criteria.',
    estimatedMinutes: 25,
    targetTopic: 'Adaptive Follow-Up Defense',
    rehearsePath: '/session',
    sourceLabel: 'Follow-up readiness',
    completed: completedSet.has(w2Id2),
  });

  for (const assigned of assignedTopics.slice(0, 2)) {
    const id = `w2-assigned-${assigned.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    if (!week1Tasks.some((t) => t.id === id) && !week2Tasks.some((t) => t.id === id)) {
      week2Tasks.push({
        id,
        weekNumber: 2,
        title: `Focused practice: ${assigned}`,
        description: 'Targeted drill pinned from Debrief or Placement Batch Insights.',
        estimatedMinutes: 20,
        targetTopic: assigned,
        rehearsePath: '/workbench',
        sourceLabel: 'Assigned drill',
        completed: completedSet.has(id),
      });
    }
  }

  const w3Id1 = 'w3-timed-90s-retakes';
  week3Tasks.push({
    id: w3Id1,
    weekNumber: 3,
    title: 'Complete two 90-second micro-retake loops',
    description: 'Eliminate flagged citations in Attempt 2 and verify positive score delta across weak axes.',
    estimatedMinutes: 20,
    targetTopic: '90s Micro-Retakes',
    rehearsePath: '/debrief',
    sourceLabel: 'Score delta loop',
    completed: completedSet.has(w3Id1),
  });

  const w3Id2 = 'w3-full-timed-mock';
  week3Tasks.push({
    id: w3Id2,
    weekNumber: 3,
    title: 'Run full 3-question timed mock under Bar-Raiser pacing',
    description: 'Target 115-155 WPM, zero filler spikes, and >= 76/100 Hire calibration across all 3 prompts.',
    estimatedMinutes: 35,
    targetTopic: 'Timed Full Mock',
    rehearsePath: '/workbench',
    sourceLabel: 'Final readiness check',
    completed: completedSet.has(w3Id2),
  });

  const phases: RoadmapPhase[] = [
    {
      weekNumber: 1,
      heading: 'Week 1: Core Gaps',
      focusSummary: 'Close unverified JD requirements, missing metrics, and ownership framing.',
      tasks: week1Tasks,
    },
    {
      weekNumber: 2,
      heading: 'Week 2: Depth & Trade-offs',
      focusSummary: 'Build architectural reasoning, rejected-option clarity, and probe resilience.',
      tasks: week2Tasks,
    },
    {
      weekNumber: 3,
      heading: 'Week 3: Timed Mocks',
      focusSummary: 'Lock in 90-second retake gains and full-round pacing before target interviews.',
      tasks: week3Tasks,
    },
  ];

  const allTasks = phases.flatMap((p) => p.tasks);
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const completionPercent =
    allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  return {
    sessionCount: allSessions.length,
    attemptCount: totalAttempts,
    recurringGaps: topGaps,
    phases,
    totalTasks: allTasks.length,
    completedTasks,
    completionPercent,
  };
}

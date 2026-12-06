import type { InterviewSessionRecord } from '@/domains/interview/types/interview.types';

export interface ReadinessBadge {
  id: string;
  label: string;
  criteria: string;
  earned: boolean;
  progressLabel: string;
}

export interface ReadinessMetrics {
  readinessScore: number; // 0-100
  xp: number;
  practiceStreakDays: number;
  completedDrills: number;
  retakeImprovementPoints: number;
  averageRoundScore: number;
  sessionsCompleted: number;
  badges: ReadinessBadge[];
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

function toLocalDayKey(isoString: string): string | null {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) {
    return null;
  }
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function computeStreakDays(dayKeys: string[]): number {
  if (dayKeys.length === 0) return 0;
  const uniqueDays = Array.from(new Set(dayKeys)).sort().reverse();
  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i += 1) {
    const prevKey = uniqueDays[i - 1];
    const currKey = uniqueDays[i];
    if (!prevKey || !currKey) break;
    const prevMs = Date.parse(`${prevKey}T00:00:00Z`);
    const currMs = Date.parse(`${currKey}T00:00:00Z`);
    const diffDays = Math.round((prevMs - currMs) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function computeReadinessMetrics(params: {
  sessions: InterviewSessionRecord[];
  activeSession: InterviewSessionRecord | null;
  completedTaskIds: string[];
  totalRoadmapTasks: number;
}): ReadinessMetrics {
  const allSessions = deduplicateSessions([
    ...(params.activeSession ? [params.activeSession] : []),
    ...params.sessions,
  ]);

  const allAttempts = allSessions.flatMap((s) => s.attempts);
  const allRetakeDeltas = allSessions.flatMap((s) => s.retakeDeltas);
  const sessionsWithAttempts = allSessions.filter((s) => s.attempts.length > 0);

  const latestScores: number[] = [];
  for (const session of sessionsWithAttempts) {
    for (const q of session.gapMatrix.roadmap) {
      const a2 = session.attempts.find((a) => a.questionId === q.id && a.attemptNumber === 2);
      const a1 = session.attempts.find((a) => a.questionId === q.id && a.attemptNumber === 1);
      const picked = a2 ?? a1;
      if (picked) {
        latestScores.push(picked.rubric.overallScore);
      }
    }
  }

  const averageRoundScore =
    latestScores.length > 0
      ? Math.round(latestScores.reduce((sum, s) => sum + s, 0) / latestScores.length)
      : 0;

  const retakeImprovementPoints = allRetakeDeltas.reduce(
    (sum, d) => sum + Math.max(0, d.overallDelta),
    0
  );

  const completedDrills = allAttempts.length + params.completedTaskIds.length;

  const dayKeys: string[] = [];
  for (const attempt of allAttempts) {
    const key = toLocalDayKey(attempt.submittedAt);
    if (key) dayKeys.push(key);
  }
  const practiceStreakDays = computeStreakDays(dayKeys);

  const totalTasks = Math.max(1, params.totalRoadmapTasks);
  const taskCompletionRatio = Math.min(1, params.completedTaskIds.length / totalTasks);
  const retakeMomentumScore = Math.min(100, retakeImprovementPoints * 5);

  const readinessScore =
    allAttempts.length === 0 && params.completedTaskIds.length === 0
      ? 0
      : Math.min(
          100,
          Math.round(
            averageRoundScore * 0.65 +
              taskCompletionRatio * 20 +
              (retakeMomentumScore / 100) * 15
          )
        );

  const hasMetricMastery = allAttempts.some((a) => {
    const axis = a.rubric.axes.find((ax) => ax.axisId === 'evidence-metrics');
    return (axis?.score ?? 0) >= 78;
  });

  const hasTradeoffMastery = allAttempts.some((a) => {
    const axis = a.rubric.axes.find((ax) => ax.axisId === 'tradeoffs');
    return (axis?.score ?? 0) >= 76;
  });

  const badges: ReadinessBadge[] = [
    {
      id: 'badge-first-attempt',
      label: 'First Scored Attempt',
      criteria: 'Submit and score at least 1 interview response',
      earned: allAttempts.length >= 1,
      progressLabel: `${Math.min(1, allAttempts.length)}/1`,
    },
    {
      id: 'badge-retake-climber',
      label: '90s Retake Climber',
      criteria: 'Improve an answer score via a 90-second micro-retake',
      earned: retakeImprovementPoints > 0,
      progressLabel: retakeImprovementPoints > 0 ? `+${retakeImprovementPoints} pts` : '0/1 retake',
    },
    {
      id: 'badge-metric-proof',
      label: 'Metric Evidence Anchor',
      criteria: 'Score 78+ on Evidence & Metrics in a real attempt',
      earned: hasMetricMastery,
      progressLabel: hasMetricMastery ? 'Earned' : 'Target 78+',
    },
    {
      id: 'badge-tradeoff-depth',
      label: 'Trade-off Reasoning',
      criteria: 'Score 76+ on Decision Trade-offs in a real attempt',
      earned: hasTradeoffMastery,
      progressLabel: hasTradeoffMastery ? 'Earned' : 'Target 76+',
    },
    {
      id: 'badge-roadmap-executor',
      label: 'Roadmap Executor',
      criteria: 'Complete 3 personalized roadmap drills',
      earned: params.completedTaskIds.length >= 3,
      progressLabel: `${Math.min(3, params.completedTaskIds.length)}/3`,
    },
  ];

  const earnedBadgeCount = badges.filter((b) => b.earned).length;
  const xp = completedDrills * 35 + retakeImprovementPoints * 4 + earnedBadgeCount * 50;

  return {
    readinessScore,
    xp,
    practiceStreakDays,
    completedDrills,
    retakeImprovementPoints,
    averageRoundScore,
    sessionsCompleted: sessionsWithAttempts.length,
    badges,
  };
}

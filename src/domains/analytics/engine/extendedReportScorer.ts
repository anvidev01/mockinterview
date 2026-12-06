import { splitSentences, tokenizeSignificantTerms } from '@/domains/interview/engine/gapAnalyzer';
import { getHireCalibration } from '@/domains/interview/engine/rubricScorer';
import type {
  AnswerAttempt,
  ExtendedRubricAxisId,
  GapMatrix,
  InterviewQuestion,
  InterviewSessionRecord,
  PracticeLocale,
  PresentationTelemetry,
  RubricAxisId,
} from '@/domains/interview/types/interview.types';

export interface ExtendedRubricAxisScore {
  axisId: ExtendedRubricAxisId;
  label: string;
  score: number;
  mappedPrimaryAxisId: RubricAxisId;
  summary: string;
}

export interface TimestampedSegmentView {
  id: string;
  speaker: 'interviewer' | 'candidate';
  timestampLabel: string;
  startOffsetMs: number;
  endOffsetMs: number;
  text: string;
  locale: PracticeLocale;
}

export interface TelemetrySummary {
  hasHardwareTelemetry: boolean;
  wpm: number;
  paceLabel: string;
  fillerCount: number;
  pauseCount: number;
  durationSeconds: number;
  cameraEnabled: boolean;
  lightingStatus: PresentationTelemetry['lightingStatus'];
  framingStatus: PresentationTelemetry['framingStatus'];
}

export interface ActionableNextStep {
  id: string;
  stepNumber: number;
  title: string;
  detail: string;
  targetAxisId: RubricAxisId;
  targetTopic: string;
  presetId: string | null;
  roadmapUrl: string;
}

export interface ImprovedAnswerEntry {
  questionId: string;
  questionPrompt: string;
  attemptNumber: 1 | 2;
  score: number;
  strongerRewrite: string;
  recommendedRetakeAxisLabel: string;
}

export interface DebriefPerformanceReport {
  sessionId: string;
  roleTitle: string;
  seniority: string;
  roundType: string;
  generatedAt: string;
  overallScore: number;
  hireCalibrationLabel: string;
  answeredCount: number;
  totalQuestions: number;
  retakeCount: number;
  averageExtendedAxes: ExtendedRubricAxisScore[];
  strengths: string[];
  weaknesses: string[];
  missedConcepts: string[];
  improvedAnswers: ImprovedAnswerEntry[];
  actionableNextSteps: ActionableNextStep[];
  activeAttemptExtendedAxes: ExtendedRubricAxisScore[];
  activeTelemetrySummary: TelemetrySummary;
  activeTimestampedSegments: TimestampedSegmentView[];
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function getAxisScore(attempt: AnswerAttempt, axisId: RubricAxisId): number {
  return attempt.rubric.axes.find((a) => a.axisId === axisId)?.score ?? attempt.rubric.overallScore;
}

export function formatOffsetTimestamp(offsetMs: number): string {
  const safeSeconds = Math.max(0, Math.floor(offsetMs / 1000));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `[${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}]`;
}

export function mapExtendedToPrimaryAxis(axisId: ExtendedRubricAxisId): RubricAxisId {
  switch (axisId) {
    case 'technical-correctness':
      return 'evidence-metrics';
    case 'depth':
      return 'tradeoffs';
    case 'jd-relevance':
      return 'relevance';
    case 'problem-solving':
      return 'tradeoffs';
    case 'communication':
      return 'conciseness';
    case 'structure':
    default:
      return 'star-structure';
  }
}

export function computeTelemetrySummary(attempt: AnswerAttempt): TelemetrySummary {
  const words = attempt.answerText.trim().split(/\s+/).filter(Boolean).length;
  const duration = Math.max(1, attempt.durationSeconds || 45);
  const estimatedWpm = Math.round((words / duration) * 60);

  if (attempt.telemetry) {
    const t = attempt.telemetry;
    const paceLabel =
      t.wpm > 175
        ? 'Fast delivery (slow down for clarity)'
        : t.wpm < 105
          ? 'Measured / deliberate pace'
          : 'Balanced speaking pace';

    return {
      hasHardwareTelemetry: true,
      wpm: t.wpm,
      paceLabel,
      fillerCount: t.fillerCount,
      pauseCount: t.pauseCount,
      durationSeconds: t.durationSeconds,
      cameraEnabled: t.cameraEnabled,
      lightingStatus: t.lightingStatus,
      framingStatus: t.framingStatus,
    };
  }

  const fillerMatches =
    attempt.answerText.match(/\b(basically|kind of|sort of|you know|actually|literally|like)\b/gi) ??
    [];

  return {
    hasHardwareTelemetry: false,
    wpm: estimatedWpm,
    paceLabel:
      estimatedWpm > 175
        ? 'Dense text/speech pace'
        : estimatedWpm < 90
          ? 'Concise / typed draft pace'
          : 'Balanced response pace',
    fillerCount: fillerMatches.length,
    pauseCount: 0,
    durationSeconds: attempt.durationSeconds,
    cameraEnabled: false,
    lightingStatus: 'off',
    framingStatus: 'off',
  };
}

export function buildTimestampedSegments(
  attempt: AnswerAttempt,
  questionPrompt?: string,
  locale: PracticeLocale = 'en-IN'
): TimestampedSegmentView[] {
  if (attempt.transcriptSegments && attempt.transcriptSegments.length > 0) {
    return attempt.transcriptSegments.map((seg) => ({
      id: seg.id,
      speaker: seg.speaker,
      timestampLabel: formatOffsetTimestamp(seg.startOffsetMs),
      startOffsetMs: seg.startOffsetMs,
      endOffsetMs: seg.endOffsetMs,
      text: seg.text,
      locale: seg.locale,
    }));
  }

  const segments: TimestampedSegmentView[] = [];
  if (questionPrompt) {
    segments.push({
      id: `${attempt.id}-prompt`,
      speaker: 'interviewer',
      timestampLabel: '[00:00]',
      startOffsetMs: 0,
      endOffsetMs: 4000,
      text: questionPrompt,
      locale,
    });
  }

  const sentences = splitSentences(attempt.answerText);
  const totalMs = Math.max(12000, (attempt.durationSeconds || 45) * 1000);
  const stepMs = sentences.length > 0 ? Math.floor(totalMs / sentences.length) : totalMs;

  sentences.forEach((sentence, idx) => {
    const startOffsetMs = (questionPrompt ? 4000 : 0) + idx * stepMs;
    const endOffsetMs = startOffsetMs + stepMs;
    segments.push({
      id: `${attempt.id}-seg-${idx}`,
      speaker: 'candidate',
      timestampLabel: formatOffsetTimestamp(startOffsetMs),
      startOffsetMs,
      endOffsetMs,
      text: sentence,
      locale,
    });
  });

  if (attempt.followUp && attempt.followUpAnswerText) {
    const baseMs = (questionPrompt ? 4000 : 0) + totalMs;
    segments.push({
      id: `${attempt.id}-followup-q`,
      speaker: 'interviewer',
      timestampLabel: formatOffsetTimestamp(baseMs),
      startOffsetMs: baseMs,
      endOffsetMs: baseMs + 4000,
      text: attempt.followUp.probeQuestion,
      locale,
    });
    segments.push({
      id: `${attempt.id}-followup-a`,
      speaker: 'candidate',
      timestampLabel: formatOffsetTimestamp(baseMs + 4000),
      startOffsetMs: baseMs + 4000,
      endOffsetMs: baseMs + 24000,
      text: attempt.followUpAnswerText,
      locale,
    });
  }

  return segments;
}

export function computeExtendedAxesForAttempt(
  attempt: AnswerAttempt,
  gapMatrix: GapMatrix,
  question?: InterviewQuestion
): ExtendedRubricAxisScore[] {
  const relevance = getAxisScore(attempt, 'relevance');
  const star = getAxisScore(attempt, 'star-structure');
  const evidence = getAxisScore(attempt, 'evidence-metrics');
  const tradeoffs = getAxisScore(attempt, 'tradeoffs');
  const conciseness = getAxisScore(attempt, 'conciseness');

  const combinedText = `${attempt.answerText} ${attempt.followUpAnswerText ?? ''}`.toLowerCase();
  const codingBonus =
    attempt.codingArtifact && attempt.codingArtifact.totalTests > 0
      ? Math.round((attempt.codingArtifact.passedTests / attempt.codingArtifact.totalTests) * 12) - 4
      : 0;
  const whiteboardBonus =
    attempt.whiteboardArtifact && attempt.whiteboardArtifact.nodes.length >= 3 ? 6 : 0;
  const followUpBonus = attempt.followUpAnswerText && attempt.followUpAnswerText.trim().length > 35 ? 6 : 0;
  const rambleCount = attempt.rubric.annotations.filter((a) => a.tag === 'ramble').length;
  const unverifiedCount = attempt.rubric.annotations.filter((a) => a.tag === 'unverified-claim').length;

  const hintTerms = question ? tokenizeSignificantTerms(question.expectedMetricsHint) : [];
  const hintHits = hintTerms.filter((t) => combinedText.includes(t)).length;
  const hintBonus = hintHits > 0 ? Math.min(8, hintHits * 3) : 0;

  const telemetry = computeTelemetrySummary(attempt);
  const fillerPenalty = Math.min(10, telemetry.fillerCount * 2);

  const technicalCorrectness = clamp(
    evidence * 0.55 + relevance * 0.35 + hintBonus + codingBonus - unverifiedCount * 5
  );
  const depth = clamp(tradeoffs * 0.6 + evidence * 0.25 + star * 0.15 + followUpBonus + whiteboardBonus);
  const jdRelevance = clamp(relevance * 0.78 + gapMatrix.matchCoveragePercent * 0.22);
  const problemSolving = clamp(tradeoffs * 0.5 + star * 0.3 + relevance * 0.2 + codingBonus + whiteboardBonus);
  const communication = clamp(conciseness * 0.65 + star * 0.35 - rambleCount * 6 - fillerPenalty);
  const structure = clamp(star * 0.72 + conciseness * 0.28 - rambleCount * 4);

  return [
    {
      axisId: 'technical-correctness',
      label: 'Technical Correctness',
      score: technicalCorrectness,
      mappedPrimaryAxisId: 'evidence-metrics',
      summary:
        technicalCorrectness >= 75
          ? 'Claims align with concrete engineering mechanics and verifiable outcomes.'
          : 'Tighten technical precision and back mechanisms with measured system proof.',
    },
    {
      axisId: 'depth',
      label: 'Depth',
      score: depth,
      mappedPrimaryAxisId: 'tradeoffs',
      summary:
        depth >= 75
          ? 'Explains architectural trade-offs and edge-case reasoning clearly.'
          : 'Probe deeper into constraints, failure modes, and rejected alternatives.',
    },
    {
      axisId: 'jd-relevance',
      label: 'JD Relevance',
      score: jdRelevance,
      mappedPrimaryAxisId: 'relevance',
      summary:
        jdRelevance >= 75
          ? 'Directly targets the role competencies highlighted in the job description.'
          : 'Anchor examples more explicitly to required JD stack and ownership expectations.',
    },
    {
      axisId: 'problem-solving',
      label: 'Problem-Solving',
      score: problemSolving,
      mappedPrimaryAxisId: 'tradeoffs',
      summary:
        problemSolving >= 75
          ? 'Demonstrates structured diagnosis, option evaluation, and execution.'
          : 'Show how you diagnosed root cause before choosing the final solution.',
    },
    {
      axisId: 'communication',
      label: 'Communication',
      score: communication,
      mappedPrimaryAxisId: 'conciseness',
      summary:
        communication >= 75
          ? 'Clear, concise phrasing with strong first-person ownership.'
          : 'Reduce filler phrasing and lead with direct ownership statements.',
    },
    {
      axisId: 'structure',
      label: 'Structure',
      score: structure,
      mappedPrimaryAxisId: 'star-structure',
      summary:
        structure >= 75
          ? 'Follows clean Context -> Action -> Trade-off -> Result progression.'
          : 'Separate setup from personal execution and end with an explicit result.',
    },
  ];
}

function getLatestAttemptPerQuestion(session: InterviewSessionRecord): AnswerAttempt[] {
  const latest: AnswerAttempt[] = [];
  for (const question of session.gapMatrix.roadmap) {
    const a2 = session.attempts.find(
      (a) => a.questionId === question.id && a.attemptNumber === 2
    );
    const a1 = session.attempts.find(
      (a) => a.questionId === question.id && a.attemptNumber === 1
    );
    const picked = a2 ?? a1;
    if (picked) {
      latest.push(picked);
    }
  }
  return latest;
}

export function buildDebriefPerformanceReport(
  session: InterviewSessionRecord,
  activeAttempt?: AnswerAttempt | null,
  activeQuestion?: InterviewQuestion | null
): DebriefPerformanceReport {
  const latestAttempts = getLatestAttemptPerQuestion(session);
  const scoredAttempts = latestAttempts.length > 0 ? latestAttempts : session.attempts;

  const overallScore =
    scoredAttempts.length > 0
      ? Math.round(
          scoredAttempts.reduce((sum, a) => sum + a.rubric.overallScore, 0) / scoredAttempts.length
        )
      : 0;

  const perAttemptExtended = scoredAttempts.map((attempt) => {
    const q = session.gapMatrix.roadmap.find((item) => item.id === attempt.questionId);
    return computeExtendedAxesForAttempt(attempt, session.gapMatrix, q);
  });

  const axisIds: ExtendedRubricAxisId[] = [
    'technical-correctness',
    'depth',
    'jd-relevance',
    'problem-solving',
    'communication',
    'structure',
  ];

  const averageExtendedAxes: ExtendedRubricAxisScore[] = axisIds.map((axisId) => {
    const matching = perAttemptExtended
      .map((axes) => axes.find((a) => a.axisId === axisId))
      .filter((item): item is ExtendedRubricAxisScore => Boolean(item));
    const avgScore =
      matching.length > 0
        ? Math.round(matching.reduce((sum, a) => sum + a.score, 0) / matching.length)
        : 0;
    const sample = matching[0];
    return {
      axisId,
      label: sample?.label ?? axisId,
      score: avgScore,
      mappedPrimaryAxisId: mapExtendedToPrimaryAxis(axisId),
      summary: sample?.summary ?? 'Computed from scored session attempts.',
    };
  });

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  for (const axis of averageExtendedAxes) {
    if (axis.score >= 76) {
      strengths.push(`${axis.label} (${axis.score}/100): ${axis.summary}`);
    } else if (axis.score < 68 && axis.score > 0) {
      weaknesses.push(`${axis.label} (${axis.score}/100): ${axis.summary}`);
    }
  }

  const strongAnnotations = scoredAttempts.flatMap((a) =>
    a.rubric.annotations.filter((ann) => ann.tag === 'strong-ownership')
  );
  if (strongAnnotations.length > 0 && strengths.length < 3) {
    strengths.push(
      `Clear personal ownership cited ${strongAnnotations.length} ${strongAnnotations.length === 1 ? 'time' : 'times'} across your responses.`
    );
  }

  if (session.retakeDeltas.some((d) => d.overallDelta > 0)) {
    const bestDelta = Math.max(...session.retakeDeltas.map((d) => d.overallDelta));
    strengths.push(`Demonstrated measurable coaching response (+${bestDelta} pts on micro-retake).`);
  }

  if (strengths.length === 0 && scoredAttempts.length > 0) {
    const topAxis = [...averageExtendedAxes].sort((a, b) => b.score - a.score)[0];
    if (topAxis) {
      strengths.push(`Highest relative baseline in ${topAxis.label} (${topAxis.score}/100).`);
    }
  }

  const negativeTagCounts = new Map<string, number>();
  for (const attempt of scoredAttempts) {
    for (const ann of attempt.rubric.annotations) {
      if (ann.tag !== 'strong-ownership') {
        negativeTagCounts.set(ann.label, (negativeTagCounts.get(ann.label) ?? 0) + 1);
      }
    }
  }
  for (const [label, count] of negativeTagCounts.entries()) {
    if (weaknesses.length < 5) {
      weaknesses.push(`${label} flagged ${count} ${count === 1 ? 'time' : 'times'} in transcript citations.`);
    }
  }

  if (weaknesses.length === 0 && scoredAttempts.length > 0) {
    const lowestAxis = [...averageExtendedAxes].sort((a, b) => a.score - b.score)[0];
    if (lowestAxis) {
      weaknesses.push(`Primary upside lies in ${lowestAxis.label} (${lowestAxis.score}/100).`);
    }
  }

  const combinedAnswersText = scoredAttempts
    .map((a) => `${a.answerText} ${a.followUpAnswerText ?? ''}`)
    .join(' ')
    .toLowerCase();

  const missedConceptsSet = new Set<string>();
  for (const item of session.gapMatrix.items) {
    if (item.category === 'missing-jd-requirement' || item.category === 'under-leveraged-resume') {
      const terms = tokenizeSignificantTerms(item.skillOrTheme);
      const covered = terms.length > 0 && terms.every((t) => combinedAnswersText.includes(t));
      if (!covered) {
        missedConceptsSet.add(`${item.skillOrTheme}: ${item.probeAngle}`);
      }
    }
  }
  for (const attempt of scoredAttempts) {
    if (attempt.rubric.missedResumeOpportunity) {
      missedConceptsSet.add(attempt.rubric.missedResumeOpportunity);
    }
  }
  const missedConcepts = Array.from(missedConceptsSet).slice(0, 6);

  const improvedAnswers: ImprovedAnswerEntry[] = scoredAttempts.map((attempt) => {
    const q = session.gapMatrix.roadmap.find((item) => item.id === attempt.questionId);
    const axisLabel =
      attempt.rubric.axes.find((a) => a.axisId === attempt.rubric.recommendedRetakeAxis)?.label ??
      attempt.rubric.recommendedRetakeAxis;
    return {
      questionId: attempt.questionId,
      questionPrompt: q?.prompt ?? 'Interview question',
      attemptNumber: attempt.attemptNumber,
      score: attempt.rubric.overallScore,
      strongerRewrite: attempt.rubric.strongerRewrite,
      recommendedRetakeAxisLabel: axisLabel,
    };
  });

  const sortedPrimaryWeakAxes = Array.from(
    scoredAttempts
      .flatMap((a) => a.rubric.axes)
      .reduce((acc, axis) => {
        const entry = acc.get(axis.axisId) ?? { label: axis.label, total: 0, count: 0 };
        entry.total += axis.score;
        entry.count += 1;
        acc.set(axis.axisId, entry);
        return acc;
      }, new Map<RubricAxisId, { label: string; total: number; count: number }>())
      .entries()
  )
    .map(([axisId, info]) => ({
      axisId,
      label: info.label,
      avg: Math.round(info.total / Math.max(1, info.count)),
    }))
    .sort((a, b) => a.avg - b.avg);

  const actionableNextSteps: ActionableNextStep[] = [];
  for (const weakAxis of sortedPrimaryWeakAxes.slice(0, 2)) {
    const topic = weakAxis.label;
    actionableNextSteps.push({
      id: `step-axis-${weakAxis.axisId}`,
      stepNumber: actionableNextSteps.length + 1,
      title: `Drill ${weakAxis.label} (current avg ${weakAxis.avg}/100)`,
      detail: `Complete a 90-second constrained retake focused on ${weakAxis.label.toLowerCase()} using explicit resume baselines.`,
      targetAxisId: weakAxis.axisId,
      targetTopic: topic,
      presetId: session.profile.presetId,
      roadmapUrl: `/roadmap?topic=${encodeURIComponent(topic)}`,
    });
  }

  for (const item of session.gapMatrix.items
    .filter((g) => g.category !== 'matched-evidence')
    .slice(0, 2)) {
    actionableNextSteps.push({
      id: `step-gap-${item.id}`,
      stepNumber: actionableNextSteps.length + 1,
      title: `Close gap: ${item.skillOrTheme}`,
      detail: item.probeAngle,
      targetAxisId: 'evidence-metrics',
      targetTopic: item.skillOrTheme,
      presetId: session.profile.presetId,
      roadmapUrl: `/roadmap?topic=${encodeURIComponent(item.skillOrTheme)}`,
    });
  }

  const focusAttempt = activeAttempt ?? scoredAttempts[0] ?? null;
  const focusQuestion =
    activeQuestion ??
    (focusAttempt
      ? session.gapMatrix.roadmap.find((q) => q.id === focusAttempt.questionId) ?? null
      : null);

  const activeAttemptExtendedAxes = focusAttempt
    ? computeExtendedAxesForAttempt(focusAttempt, session.gapMatrix, focusQuestion ?? undefined)
    : averageExtendedAxes;

  const activeTelemetrySummary: TelemetrySummary = focusAttempt
    ? computeTelemetrySummary(focusAttempt)
    : {
        hasHardwareTelemetry: false,
        wpm: 0,
        paceLabel: 'No attempt selected',
        fillerCount: 0,
        pauseCount: 0,
        durationSeconds: 0,
        cameraEnabled: false,
        lightingStatus: 'off',
        framingStatus: 'off',
      };

  const activeTimestampedSegments = focusAttempt
    ? buildTimestampedSegments(
        focusAttempt,
        focusQuestion?.prompt,
        session.profile.practiceLocale ?? 'en-IN'
      )
    : [];

  return {
    sessionId: session.id,
    roleTitle: session.profile.roleTitle,
    seniority: session.profile.seniority,
    roundType: session.profile.roundType,
    generatedAt: new Date().toISOString(),
    overallScore,
    hireCalibrationLabel: getHireCalibration(overallScore).label,
    answeredCount: scoredAttempts.length,
    totalQuestions: session.gapMatrix.roadmap.length,
    retakeCount: session.retakeDeltas.length,
    averageExtendedAxes,
    strengths,
    weaknesses,
    missedConcepts,
    improvedAnswers,
    actionableNextSteps,
    activeAttemptExtendedAxes,
    activeTelemetrySummary,
    activeTimestampedSegments,
  };
}

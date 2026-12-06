import type {
  DifficultyLevel,
  InterviewFormatId,
} from '@/domains/interview/types/interview.types';

export interface DifficultyConfig {
  id: DifficultyLevel;
  label: string;
  order: number;
  description: string;
  targetSeconds: number;
  escalationTag: string;
}

export const DIFFICULTY_LEVELS: readonly DifficultyConfig[] = [
  {
    id: 'foundation',
    label: 'Foundation',
    order: 0,
    description: 'Clear core concepts, single-service scenarios, and guided structure prompts.',
    targetSeconds: 90,
    escalationTag: 'Core fundamentals',
  },
  {
    id: 'standard',
    label: 'Standard',
    order: 1,
    description: 'Production trade-offs, individual ownership checks, and baseline-to-delta metrics.',
    targetSeconds: 120,
    escalationTag: 'Production baseline',
  },
  {
    id: 'stretch',
    label: 'Stretch',
    order: 2,
    description: 'Multi-constraint failure modes, tail latency pressure, and rejected alternatives.',
    targetSeconds: 150,
    escalationTag: 'Constraint pressure',
  },
  {
    id: 'bar-raiser',
    label: 'Bar-Raiser',
    order: 3,
    description: 'Principal-level ambiguity, adversarial scale edge cases, and crisp SLA proof.',
    targetSeconds: 180,
    escalationTag: 'Bar-raiser calibration',
  },
] as const;

const ORDER_TO_LEVEL: readonly DifficultyLevel[] = [
  'foundation',
  'standard',
  'stretch',
  'bar-raiser',
];

export const ESCALATE_THRESHOLD_SCORE = 78;
export const EASE_THRESHOLD_SCORE = 54;

export interface DifficultyTransition {
  previousDifficulty: DifficultyLevel;
  nextDifficulty: DifficultyLevel;
  direction: 'escalated' | 'eased' | 'held';
  reason: string;
}

export function getDifficultyConfig(level: DifficultyLevel): DifficultyConfig {
  return DIFFICULTY_LEVELS.find((d) => d.id === level) ?? DIFFICULTY_LEVELS[1]!;
}

export function computeNextDifficulty(
  current: DifficultyLevel,
  priorScore: number | null
): DifficultyTransition {
  const currentConfig = getDifficultyConfig(current);
  if (priorScore === null || Number.isNaN(priorScore)) {
    return {
      previousDifficulty: current,
      nextDifficulty: current,
      direction: 'held',
      reason: `Holding ${currentConfig.label} calibration for opening turn.`,
    };
  }

  if (priorScore >= ESCALATE_THRESHOLD_SCORE) {
    const nextOrder = Math.min(ORDER_TO_LEVEL.length - 1, currentConfig.order + 1);
    const nextLevel = ORDER_TO_LEVEL[nextOrder]!;
    if (nextLevel !== current) {
      return {
        previousDifficulty: current,
        nextDifficulty: nextLevel,
        direction: 'escalated',
        reason: `Prior answer scored ${priorScore}/100 (>= ${ESCALATE_THRESHOLD_SCORE}); escalating to ${getDifficultyConfig(nextLevel).label}.`,
      };
    }
    return {
      previousDifficulty: current,
      nextDifficulty: current,
      direction: 'held',
      reason: `Prior answer scored ${priorScore}/100; holding ceiling at Bar-Raiser.`,
    };
  }

  if (priorScore < EASE_THRESHOLD_SCORE) {
    const prevOrder = Math.max(0, currentConfig.order - 1);
    const prevLevel = ORDER_TO_LEVEL[prevOrder]!;
    if (prevLevel !== current) {
      return {
        previousDifficulty: current,
        nextDifficulty: prevLevel,
        direction: 'eased',
        reason: `Prior answer scored ${priorScore}/100 (< ${EASE_THRESHOLD_SCORE}); easing to ${getDifficultyConfig(prevLevel).label} to rebuild clarity.`,
      };
    }
    return {
      previousDifficulty: current,
      nextDifficulty: current,
      direction: 'held',
      reason: `Prior answer scored ${priorScore}/100; holding baseline at Foundation.`,
    };
  }

  return {
    previousDifficulty: current,
    nextDifficulty: current,
    direction: 'held',
    reason: `Prior answer scored ${priorScore}/100; holding ${currentConfig.label} calibration.`,
  };
}

export function applyDifficultyFraming(
  basePrompt: string,
  difficulty: DifficultyLevel,
  formatId?: InterviewFormatId
): string {
  if (difficulty === 'foundation') {
    return `${basePrompt} Focus on walking clearly through the core steps and your specific role.`;
  }
  if (difficulty === 'stretch') {
    const extra =
      formatId === 'system-design' || formatId === 'technical'
        ? ' Include what happens at 5x peak traffic and which alternative you rejected.'
        : ' Explain the hardest constraint you hit and the measurable before-after delta.';
    return `${basePrompt}${extra}`;
  }
  if (difficulty === 'bar-raiser') {
    return `${basePrompt} Defend your decision under strict SLA, cost, and failure-recovery constraints with exact metrics.`;
  }
  return basePrompt;
}

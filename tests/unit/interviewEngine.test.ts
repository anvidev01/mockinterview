import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { StudioEngineProvider } from '@/app/StudioEngineProvider';
import {
  mapApiGapMatrixDto,
  mapApiRubricDto,
  mapSseFollowUpEvent,
} from '@/domains/interview/adapters/interviewDto.adapter';
import { createLocalAdaptiveInterviewer } from '@/domains/interview/engine/adaptiveFollowUp';
import { createLocalGapAnalyzer } from '@/domains/interview/engine/gapAnalyzer';
import {
  createLocalRubricEvaluator,
  evaluateRequirementCoverage,
  getHireCalibration,
} from '@/domains/interview/engine/rubricScorer';
import { useInterviewSession } from '@/domains/interview/hooks/useInterviewSession';
import { useMicroRetake, type SubmitRetakeResult } from '@/domains/interview/hooks/useMicroRetake';
import { useSpeechDictation } from '@/domains/interview/hooks/useSpeechDictation';
import { useStudioWorkspace } from '@/domains/interview/hooks/useStudioWorkspace';
import {
  ACTIVE_SESSION_STORAGE_KEY,
  createLocalSessionRepository,
} from '@/domains/interview/repositories/localSessionRepository';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import type { CandidateProfile } from '@/domains/interview/types/interview.types';

function wrapper({ children }: { children: ReactNode }) {
  return createElement(StudioEngineProvider, null, children);
}

describe('ROLE_PRESETS', () => {
  it('provides 3 grounded presets without banned AI-slop buzzwords', () => {
    expect(ROLE_PRESETS).toHaveLength(3);
    expect(ROLE_PRESETS.map((p) => p.id)).toEqual([
      'backend-systems',
      'growth-pm',
      'data-analyst',
    ]);

    const bannedBuzzwords = /\b(supercharge|unleash|revolutionize|elevate|empower|seamless|next-gen)\b/i;
    for (const preset of ROLE_PRESETS) {
      expect(preset.resumeText.length).toBeGreaterThan(80);
      expect(preset.jobDescriptionText.length).toBeGreaterThan(80);
      expect(preset.heroSampleWeakAnswer.length).toBeGreaterThan(40);
      expect(preset.heroSampleStrongAnswer.length).toBeGreaterThan(80);
      expect(preset.resumeText).not.toMatch(bannedBuzzwords);
      expect(preset.jobDescriptionText).not.toMatch(bannedBuzzwords);
    }
  });
});

describe('createLocalGapAnalyzer', () => {
  const gapAnalyzer = createLocalGapAnalyzer();

  it('classifies matched evidence, missing JD gaps, and under-leveraged resume bullets for backend-systems preset', async () => {
    const backend = ROLE_PRESETS[0]!;
    const matrix = await gapAnalyzer.analyzeProfile({
      presetId: backend.id,
      roleTitle: backend.title,
      seniority: backend.seniority,
      roundType: backend.roundType,
      resumeText: backend.resumeText,
      jobDescriptionText: backend.jobDescriptionText,
    });

    expect(matrix.matchedCount).toBeGreaterThanOrEqual(2);
    expect(matrix.missingCount).toBeGreaterThanOrEqual(1);
    expect(matrix.underLeveragedCount).toBeGreaterThanOrEqual(1);
    expect(matrix.matchCoveragePercent).toBeGreaterThan(25);
    expect(matrix.matchCoveragePercent).toBeLessThan(95);
    expect(matrix.roadmap).toHaveLength(3);

    const missingThemes = matrix.items
      .filter((i) => i.category === 'missing-jd-requirement')
      .map((i) => i.jdRequirement.toLowerCase())
      .join(' ');
    expect(missingThemes).toMatch(/multi-region|kafka/);
  });

  it('dynamically parses arbitrary custom resume and JD text without static stub output', async () => {
    const customProfile: CandidateProfile = {
      presetId: null,
      roleTitle: 'Embedded Firmware Engineer',
      seniority: 'mid-senior',
      roundType: 'technical',
      resumeText: [
        '- Wrote bare-metal STM32 CAN-bus telemetry drivers reducing packet drops by 44% across 1,200 field sensors.',
        '- Built deterministic FreeRTOS watchdog recovery loops cutting cold-boot latency from 900ms to 140ms.',
      ].join('\n'),
      jobDescriptionText: [
        '- Design bare-metal STM32 CAN-bus firmware with deterministic RTOS scheduling.',
        '- Implement Zephyr BLE GATT over-the-air cryptographic bootloader signing.',
      ].join('\n'),
    };

    const matrix = await gapAnalyzer.analyzeProfile(customProfile);
    expect(matrix.matchedCount).toBeGreaterThanOrEqual(1);
    expect(matrix.missingCount).toBeGreaterThanOrEqual(1);
    expect(matrix.roadmap).toHaveLength(3);

    const joinedPrompts = matrix.roadmap.map((q) => `${q.prompt} ${q.resumeAnchorSnippet}`).join(' ');
    expect(joinedPrompts.toLowerCase()).toMatch(/stm32|can-bus|zephyr|freertos/);
  });

  it('produces low coverage when custom resume and JD are completely unrelated', async () => {
    const matrix = await gapAnalyzer.analyzeProfile({
      presetId: null,
      roleTitle: 'Kubernetes SRE',
      seniority: 'mid-senior',
      roundType: 'technical',
      resumeText: '- Managed sourdough fermentation schedules and pastry lamination for 450 daily loaves.',
      jobDescriptionText:
        '- Architect multi-cluster Kubernetes service mesh with Envoy mTLS and Prometheus alerting.',
    });

    expect(matrix.matchedCount).toBe(0);
    expect(matrix.missingCount).toBe(1);
    expect(matrix.matchCoveragePercent).toBeLessThan(20);
  });

  it('skips role-tenure header lines when extracting resume anchors and preserves readable theme labels', async () => {
    const preset = ROLE_PRESETS[0]!;
    const matrix = await gapAnalyzer.analyzeProfile({
      presetId: preset.id,
      roleTitle: preset.title,
      seniority: preset.seniority,
      roundType: preset.roundType,
      resumeText: preset.resumeText,
      jobDescriptionText: preset.jobDescriptionText,
    });

    const underLeveragedThemes = matrix.items
      .filter((item) => item.category === 'under-leveraged-resume')
      .map((item) => item.resumeEvidence ?? '');
    expect(underLeveragedThemes.some((line) => line.includes('2022-Present'))).toBe(false);
    expect(underLeveragedThemes.some((line) => line.includes('Ledger & API Platform'))).toBe(false);
    expect(matrix.roadmap[1]?.prompt).not.toContain('Software Ledger API Platform');
  });

  it('produces clean theme labels without dangling connectors or trailing verbs and emits zero em-dashes', async () => {
    const danglingEndings = /\b(and|or|with|to|for|of|in|on|via|such|as|implemented|built|designed|peak|distributed)$/i;

    for (const preset of ROLE_PRESETS) {
      expect(preset.resumeText).not.toContain('—');
      expect(preset.jobDescriptionText).not.toContain('—');
      expect(preset.heroSampleWeakAnswer).not.toContain('—');
      expect(preset.heroSampleStrongAnswer).not.toContain('—');

      const matrix = await gapAnalyzer.analyzeProfile({
        presetId: preset.id,
        roleTitle: preset.title,
        seniority: preset.seniority,
        roundType: preset.roundType,
        resumeText: preset.resumeText,
        jobDescriptionText: preset.jobDescriptionText,
      });

      for (const item of matrix.items) {
        expect(item.skillOrTheme).not.toMatch(danglingEndings);
        expect(item.skillOrTheme).not.toContain('—');
        expect(item.jdRequirement).not.toContain('—');
        expect(item.probeAngle).not.toContain('—');
      }

      for (const q of matrix.roadmap) {
        expect(q.prompt).not.toContain('—');
        expect(q.rationale).not.toContain('—');
        expect(q.expectedMetricsHint).not.toContain('—');
        expect(q.resumeAnchorSnippet).not.toContain('—');
      }
    }
  });
});

describe('createLocalAdaptiveInterviewer', () => {
  const gapAnalyzer = createLocalGapAnalyzer();
  const interviewer = createLocalAdaptiveInterviewer();

  it('flags surface-level short answers, collective we framing, and missing metrics', async () => {
    const preset = ROLE_PRESETS[0]!;
    const profile: CandidateProfile = {
      presetId: preset.id,
      roleTitle: preset.title,
      seniority: preset.seniority,
      roundType: preset.roundType,
      resumeText: preset.resumeText,
      jobDescriptionText: preset.jobDescriptionText,
    };
    const gapMatrix = await gapAnalyzer.analyzeProfile(profile);
    const question = gapMatrix.roadmap[0]!;

    const shortProbe = await interviewer.generateFollowUp({
      question,
      answerText: 'We optimized Redis caching and fixed the slow database queries.',
      profile,
      gapMatrix,
    });
    expect(shortProbe.triggerReason.toLowerCase()).toMatch(/surface-level|words/);

    const weOnlyProbe = await interviewer.generateFollowUp({
      question,
      answerText:
        'At our company we had slow checkout traffic during peak hours. Our team investigated the database locks and we decided to introduce Redis caching alongside connection pooling so our system stayed fast and our merchants did not see timeouts.',
      profile,
      gapMatrix,
    });
    expect(weOnlyProbe.triggerReason.toLowerCase()).toContain('collective "we"');
    expect(weOnlyProbe.probeQuestion).not.toContain('*you*');

    const noMetricProbe = await interviewer.generateFollowUp({
      question,
      answerText:
        'When checkout traffic spiked during a busy holiday window, I diagnosed lock contention on the ledger table and I redesigned the idempotency layer with Redis Lua scripts and PostgreSQL advisory locks instead of distributed transactions so retries stayed safe and merchants stopped seeing timeouts.',
      profile,
      gapMatrix,
    });
    expect(noMetricProbe.triggerReason.toLowerCase()).toContain('no quantitative result metric');
  });
});

describe('createLocalRubricEvaluator & computeRetakeDelta', () => {
  const gapAnalyzer = createLocalGapAnalyzer();
  const evaluator = createLocalRubricEvaluator();

  it('scores strong answers higher than weak answers, flags missed resume metrics, and computes positive retake deltas', async () => {
    const preset = ROLE_PRESETS[0]!;
    const profile: CandidateProfile = {
      presetId: preset.id,
      roleTitle: preset.title,
      seniority: preset.seniority,
      roundType: preset.roundType,
      resumeText: preset.resumeText,
      jobDescriptionText: preset.jobDescriptionText,
    };
    const gapMatrix = await gapAnalyzer.analyzeProfile(profile);
    const question = gapMatrix.roadmap[1]!;

    const weakRubric = await evaluator.evaluateAnswer({
      question,
      answerText: preset.heroSampleWeakAnswer,
      profile,
      gapMatrix,
    });

    const strongRubric = await evaluator.evaluateAnswer({
      question,
      answerText: preset.heroSampleStrongAnswer,
      profile,
      gapMatrix,
    });

    expect(strongRubric.overallScore).toBeGreaterThan(weakRubric.overallScore + 20);
    expect(weakRubric.axes).toHaveLength(5);
    expect(weakRubric.missedResumeOpportunity).toBeTruthy();
    expect(weakRubric.annotations.some((a) => a.tag === 'forgot-resume-metric')).toBe(true);
    expect(weakRubric.strongerRewrite.length).toBeGreaterThan(50);

    const delta = evaluator.computeRetakeDelta({
      questionId: question.id,
      attempt1: {
        id: 'a1',
        questionId: question.id,
        attemptNumber: 1,
        answerText: preset.heroSampleWeakAnswer,
        durationSeconds: 70,
        submittedAt: new Date().toISOString(),
        followUp: null,
        rubric: weakRubric,
      },
      attempt2: {
        id: 'a2',
        questionId: question.id,
        attemptNumber: 2,
        answerText: preset.heroSampleStrongAnswer,
        durationSeconds: 78,
        submittedAt: new Date().toISOString(),
        followUp: null,
        rubric: strongRubric,
      },
    });

    expect(delta.overallDelta).toBeGreaterThan(20);
    expect(delta.axisDeltas).toHaveLength(5);
    expect(delta.resolvedTags.length).toBeGreaterThanOrEqual(1);
  });

  it('boosts score when followUpAnswerText supplies missing quantitative evidence', async () => {
    const preset = ROLE_PRESETS[1]!;
    const profile: CandidateProfile = {
      presetId: preset.id,
      roleTitle: preset.title,
      seniority: preset.seniority,
      roundType: preset.roundType,
      resumeText: preset.resumeText,
      jobDescriptionText: preset.jobDescriptionText,
    };
    const gapMatrix = await gapAnalyzer.analyzeProfile(profile);
    const question = gapMatrix.roadmap[0]!;

    const baseRubric = await evaluator.evaluateAnswer({
      question,
      answerText:
        'I redesigned our onboarding template flow because new users were stalling before inviting teammates.',
      profile,
      gapMatrix,
    });

    const withFollowUp = await evaluator.evaluateAnswer({
      question,
      answerText:
        'I redesigned our onboarding template flow because new users were stalling before inviting teammates.',
      followUpAnswerText:
        'I moved teammate invites after the first saved artifact instead of gating signup, which lifted Day-7 activation from 31% to 50% and added $1.8M ARR.',
      profile,
      gapMatrix,
    });

    expect(withFollowUp.overallScore).toBeGreaterThan(baseRubric.overallScore);
  });

  it('produces natural first-person rewrites without robotic templates or em-dashes across engine outputs', async () => {
    const interviewer = createLocalAdaptiveInterviewer();

    for (const preset of ROLE_PRESETS) {
      const profile: CandidateProfile = {
        presetId: preset.id,
        roleTitle: preset.title,
        seniority: preset.seniority,
        roundType: preset.roundType,
        resumeText: preset.resumeText,
        jobDescriptionText: preset.jobDescriptionText,
      };
      const gapMatrix = await gapAnalyzer.analyzeProfile(profile);
      const question = gapMatrix.roadmap[0]!;

      const [followUp, rubric] = await Promise.all([
        interviewer.generateFollowUp({
          question,
          answerText: preset.heroSampleWeakAnswer,
          profile,
          gapMatrix,
        }),
        evaluator.evaluateAnswer({
          question,
          answerText: preset.heroSampleWeakAnswer,
          profile,
          gapMatrix,
        }),
      ]);

      expect(followUp.triggerReason).not.toContain('—');
      expect(followUp.probeQuestion).not.toContain('—');
      expect(rubric.strongerRewrite).not.toContain('—');
      expect(rubric.strongerRewrite).not.toContain('Personal Action & Anchor');
      expect(rubric.strongerRewrite).not.toContain('Context:');
      expect(rubric.strongerRewrite).not.toContain('Trade-off & Result:');
      expect(rubric.strongerRewrite).not.toContain('Drawing directly on my work');
      expect(rubric.strongerRewrite).toMatch(/\bI\b/);
      expect(rubric.retakeConstraintPrompt).not.toContain('—');

      for (const ann of rubric.annotations) {
        expect(ann.coachingNote).not.toContain('—');
      }
    }
  });

  it('evaluates live 4-step requirement coverage and hire calibration bands', () => {
    const weakPreset = ROLE_PRESETS[0]!;
    const weakCoverage = evaluateRequirementCoverage(weakPreset.heroSampleWeakAnswer);
    const strongCoverage = evaluateRequirementCoverage(weakPreset.heroSampleStrongAnswer);

    expect(weakCoverage.filter((s) => s.covered).length).toBeLessThan(
      strongCoverage.filter((s) => s.covered).length
    );
    expect(strongCoverage.every((s) => s.covered)).toBe(true);

    expect(getHireCalibration(88).label).toBe('Strong Hire');
    expect(getHireCalibration(76).label).toBe('Hire');
    expect(getHireCalibration(65).label).toBe('Leaning Hire');
    expect(getHireCalibration(52).label).toBe('Leaning No Hire');
    expect(getHireCalibration(35).label).toBe('No Hire');
  });
});

describe('createLocalSessionRepository', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists, loads, clears active sessions and recovers from corrupted storage', async () => {
    const repo = createLocalSessionRepository();
    const gapAnalyzer = createLocalGapAnalyzer();
    const preset = ROLE_PRESETS[2]!;
    const profile: CandidateProfile = {
      presetId: preset.id,
      roleTitle: preset.title,
      seniority: preset.seniority,
      roundType: preset.roundType,
      resumeText: preset.resumeText,
      jobDescriptionText: preset.jobDescriptionText,
    };
    const gapMatrix = await gapAnalyzer.analyzeProfile(profile);

    await repo.saveActiveSession({
      id: 'sess-1',
      profile,
      gapMatrix,
      currentQuestionIndex: 0,
      attempts: [],
      retakeDeltas: [],
      status: 'in-progress',
      updatedAt: new Date().toISOString(),
    });

    const loaded = await repo.loadActiveSession();
    expect(loaded?.id).toBe('sess-1');

    await repo.clearActiveSession();
    expect(await repo.loadActiveSession()).toBeNull();

    window.localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, '{not-valid-json');
    expect(await repo.loadActiveSession()).toBeNull();
  });
});

describe('interviewDto.adapter', () => {
  it('maps Phase 2 snake_case GapMatrix, RubricBreakdown, and SSE events cleanly', () => {
    const matrix = mapApiGapMatrixDto({
      id: 'm-1',
      created_at: '2026-12-06T00:00:00Z',
      role_title: 'Staff Backend Engineer',
      match_coverage_percent: 74.6,
      matched_count: 2,
      missing_count: 1,
      under_leveraged_count: 1,
      items: [
        {
          id: 'g-1',
          category: 'missing-jd-requirement',
          skill_or_theme: 'Multi-region Failover',
          resume_evidence: null,
          jd_requirement: 'Active-active failover across regions',
          probe_angle: 'Probe split-brain mitigation',
        },
      ],
      roadmap: [
        {
          id: 'q-1',
          order: 1,
          prompt: 'How do you prevent split-brain writes?',
          rationale: 'Missing multi-region proof',
          target_gap_id: 'g-1',
          expected_metrics_hint: 'RPO/RTO bounds',
          resume_anchor_snippet: '85ms p99 idempotency layer',
        },
      ],
    });

    expect(matrix.matchCoveragePercent).toBe(75);
    expect(matrix.roadmap[0]?.targetGapId).toBe('g-1');

    const rubric = mapApiRubricDto({
      overall_score: 84,
      axes: [
        {
          axis_id: 'evidence-metrics',
          label: 'Evidence & Metrics',
          score: 88,
          summary: 'Concrete numbers provided',
        },
      ],
      annotations: [
        {
          id: 'ann-1',
          tag: 'strong-ownership',
          label: 'Strong Ownership',
          sentence_index: 0,
          excerpt: 'I led the migration.',
          coaching_note: 'Clear ownership.',
          axis_id: 'star-structure',
        },
      ],
      missed_resume_opportunity: null,
      stronger_rewrite: 'Context and result.',
      recommended_retake_axis: 'tradeoffs',
      retake_constraint_prompt: 'Name rejected alternative.',
    });

    expect(rubric.overallScore).toBe(84);
    expect(rubric.annotations[0]?.sentenceIndex).toBe(0);

    const sse = mapSseFollowUpEvent(
      'data: {"type":"follow_up_chunk","delta":"What alternative did you reject?"}'
    );
    expect(sse.eventType).toBe('follow_up_chunk');
    expect(sse.chunk).toBe('What alternative did you reject?');
  });
});

describe('Interview Hooks & StudioEngineProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('supports full workspace -> session -> adaptive follow-up -> micro-retake flow', async () => {
    const { result: workspace } = renderHook(() => useStudioWorkspace(), { wrapper });

    await waitFor(() => {
      expect(workspace.current.gapMatrix).not.toBeNull();
    });

    await act(async () => {
      await workspace.current.selectPreset('growth-pm');
    });
    expect(workspace.current.profile.presetId).toBe('growth-pm');

    await act(async () => {
      await workspace.current.startNewSession();
    });
    expect(workspace.current.activeSession?.status).toBe('in-progress');

    const { result: sessionHook } = renderHook(() => useInterviewSession(), { wrapper });
    await waitFor(() => {
      expect(sessionHook.current.session).not.toBeNull();
      expect(sessionHook.current.currentQuestion).not.toBeNull();
    });

    const qId = sessionHook.current.currentQuestion!.id;
    const growthPreset = ROLE_PRESETS[1]!;

    await act(async () => {
      await sessionHook.current.submitPrimaryAnswer({
        answerText: growthPreset.heroSampleWeakAnswer,
        durationSeconds: 45,
      });
    });

    expect(sessionHook.current.streamStatus).toBe('ready');
    expect(sessionHook.current.currentAttempt?.followUp).not.toBeNull();

    await act(async () => {
      await sessionHook.current.submitFollowUpAnswer({
        followUpAnswerText:
          'I personally ran 11 A/B tests that lifted Day-7 activation from 31% to 50% and added $1.8M ARR.',
      });
    });

    expect(sessionHook.current.currentAttempt?.followUpAnswerText).toContain('$1.8M ARR');

    const { result: retakeHook } = renderHook(() => useMicroRetake(), { wrapper });
    let retakeResult: SubmitRetakeResult | null = null;
    await act(async () => {
      retakeResult = await retakeHook.current.submitRetake({
        questionId: qId,
        answerText: growthPreset.heroSampleStrongAnswer,
        durationSeconds: 82,
      });
    });

    expect(retakeResult).not.toBeNull();
    const resolvedRetake = retakeResult as SubmitRetakeResult | null;
    expect(resolvedRetake?.attempt2.attemptNumber).toBe(2);
    expect(resolvedRetake?.delta.questionId).toBe(qId);

    await act(async () => {
      await sessionHook.current.advanceQuestion();
      await sessionHook.current.advanceQuestion();
      await sessionHook.current.advanceQuestion();
    });

    expect(sessionHook.current.session?.status).toBe('completed');
  });

  it('useSpeechDictation reports unsupported cleanly without throwing', () => {
    const { result } = renderHook(() => useSpeechDictation());
    expect(result.current.isSupported).toBe(false);
    expect(result.current.isListening).toBe(false);

    act(() => {
      result.current.startListening();
    });
    expect(result.current.error).toMatch(/unavailable/i);
    expect(result.current.isListening).toBe(false);
  });

  it('prevents hydrateWorkspace from overwriting user/tracker updates made before mount resolution', async () => {
    const preset = ROLE_PRESETS[0]!;
    const matrix = await createLocalGapAnalyzer().analyzeProfile({
      presetId: preset.id,
      roleTitle: preset.title,
      seniority: preset.seniority,
      roundType: preset.roundType,
      resumeText: preset.resumeText,
      jobDescriptionText: preset.jobDescriptionText,
    });
    await createLocalSessionRepository().saveActiveSession({
      id: 'existing-1',
      profile: {
        presetId: preset.id,
        roleTitle: preset.title,
        seniority: preset.seniority,
        roundType: preset.roundType,
        resumeText: preset.resumeText,
        jobDescriptionText: preset.jobDescriptionText,
      },
      gapMatrix: matrix,
      currentQuestionIndex: 0,
      attempts: [],
      retakeDeltas: [],
      status: 'in-progress',
      updatedAt: new Date().toISOString(),
    });

    const { result } = renderHook(() => useStudioWorkspace(), { wrapper });
    act(() => {
      result.current.updateProfile({
        presetId: null,
        roleTitle: 'Backend SDE-1 (CRED)',
        targetCompany: 'CRED',
      });
    });

    await waitFor(() => {
      expect(result.current.activeSession?.id).toBe('existing-1');
    });
    expect(result.current.profile.roleTitle).toBe('Backend SDE-1 (CRED)');
    expect(result.current.profile.targetCompany).toBe('CRED');
  });

  it('scores crisp single-turn 90s micro-retakes fairly without false Unverified Claim tags', async () => {
    const preset = ROLE_PRESETS[0]!;
    const profile: CandidateProfile = {
      presetId: preset.id,
      roleTitle: preset.title,
      seniority: preset.seniority,
      roundType: preset.roundType,
      resumeText: preset.resumeText,
      jobDescriptionText: preset.jobDescriptionText,
    };
    const gapMatrix = await createLocalGapAnalyzer().analyzeProfile(profile);
    const question = gapMatrix.roadmap[0]!;
    const evaluator = createLocalRubricEvaluator();

    const attempt1 = await evaluator.evaluateAnswer({
      question,
      answerText:
        'When checkout traffic hit 18,000 req/s, our team hit row-lock contention. I added Redis Lua idempotency checks and PostgreSQL advisory locks.',
      followUpAnswerText: 'We chose bounded TTLs over 2PC so latency dropped from 420ms to 85ms.',
      profile,
      gapMatrix,
    });

    const attempt2 = await evaluator.evaluateAnswer({
      question,
      answerText:
        'When checkout traffic hit 18,000 req/s, we faced 420ms p99 tail latency from row locks. I redesigned the idempotency layer with Redis Lua scripts and PostgreSQL advisory locks, cutting p99 latency to 85ms across $2.4M/day volume. Instead of distributed 2PC, I accepted bounded 45ms Redis TTL risk with database unique-key fallback.',
      profile,
      gapMatrix,
      isMicroRetake: true,
    });

    expect(attempt2.overallScore).toBeGreaterThanOrEqual(attempt1.overallScore);
    expect(attempt2.annotations.some((a) => a.tag === 'unverified-claim')).toBe(false);
  });
});

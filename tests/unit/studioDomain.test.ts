import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioEngineProvider } from '@/app/StudioEngineProvider';
import {
  FORMAT_CATALOG,
  framePromptForFormat,
  getFormatConfig,
} from '@/domains/studio/catalog/formatCatalog';
import {
  LOCALE_CATALOG,
  getLocaleCoachingDisplay,
  getSpeechRecognitionLang,
} from '@/domains/studio/catalog/localeCatalog';
import {
  PERSONALITY_CATALOG,
  applyPersonalityProbeFraming,
} from '@/domains/studio/catalog/personalityCatalog';
import {
  DATA_SAVER_ACTIVE_NOTICE,
  detectBandwidthState,
} from '@/domains/studio/engine/bandwidthDetector';
import {
  CODING_CHALLENGES,
  runCodingChallenge,
} from '@/domains/studio/engine/codingSandboxRunner';
import {
  DIFFICULTY_LEVELS,
  computeNextDifficulty,
} from '@/domains/studio/engine/difficultyEngine';
import {
  analyzeTextTelemetry,
  analyzeVideoFrameMetrics,
  countFillerWords,
} from '@/domains/studio/engine/telemetryAnalyzer';
import {
  formatOffsetTimestamp,
  useLiveCaptions,
} from '@/domains/studio/hooks/useLiveCaptions';
import { usePresentationTelemetry } from '@/domains/studio/hooks/usePresentationTelemetry';
import { useStudioSession } from '@/domains/studio/hooks/useStudioSession';
import { CodingSandboxPanel } from '@/features/session/CodingSandboxPanel';
import { InterviewerStage } from '@/features/session/InterviewerStage';
import { SystemDesignWhiteboard } from '@/features/session/SystemDesignWhiteboard';
import type {
  InterviewFormatId,
  InterviewerPersonality,
  PracticeLocale,
} from '@/domains/interview/types/interview.types';

function wrapper({ children }: { children: ReactNode }) {
  return createElement(StudioEngineProvider, null, children);
}

describe('Studio Catalogs (12 Formats, 4 Personalities, 8 Locales)', () => {
  it('provides all 12 InterviewFormatId entries with framing and rubric emphasis', () => {
    const expectedIds: InterviewFormatId[] = [
      'hr',
      'behavioral',
      'technical',
      'managerial',
      'coding',
      'dsa',
      'system-design',
      'company-specific',
      'internship',
      'campus-placement',
      'experienced',
      'general',
    ];
    expect(FORMAT_CATALOG).toHaveLength(12);
    expect(FORMAT_CATALOG.map((f) => f.id)).toEqual(expectedIds);
    for (const fmt of FORMAT_CATALOG) {
      expect(fmt.questionFraming.length).toBeGreaterThan(20);
      expect(fmt.rubricEmphasis.length).toBeGreaterThanOrEqual(2);
      expect(fmt.label).not.toContain('—');
    }

    const framed = framePromptForFormat(
      'Design an idempotent payment API.',
      'company-specific',
      'Razorpay'
    );
    expect(framed).toContain('[Razorpay Loop]');
    expect(getFormatConfig('system-design').supportsWhiteboard).toBe(true);
  });

  it('provides all 4 InterviewerPersonality entries and frames probes distinctly', () => {
    const expectedPersonalities: InterviewerPersonality[] = [
      'supportive-mentor',
      'direct-bar-raiser',
      'curious-architect',
      'rapid-fire-hr',
    ];
    expect(PERSONALITY_CATALOG.map((p) => p.id)).toEqual(expectedPersonalities);

    const mentor = applyPersonalityProbeFraming('What metric improved?', 'supportive-mentor');
    const barRaiser = applyPersonalityProbeFraming('What metric improved?', 'direct-bar-raiser');
    const architect = applyPersonalityProbeFraming('What metric improved?', 'curious-architect');
    const rapidHr = applyPersonalityProbeFraming('What metric improved?', 'rapid-fire-hr');

    expect(mentor).toContain('Helpful nudge');
    expect(barRaiser).toContain('Bar-raiser check');
    expect(architect).toContain('Architecture probe');
    expect(rapidHr).toContain('45-second follow-up');
  });

  it('provides all 8 PracticeLocale entries with BCP-47 speech codes and bilingual toggle', () => {
    const expectedLocales: PracticeLocale[] = [
      'en-IN',
      'hi-IN',
      'hinglish',
      'ta-IN',
      'te-IN',
      'mr-IN',
      'bn-IN',
      'kn-IN',
    ];
    expect(LOCALE_CATALOG).toHaveLength(8);
    expect(LOCALE_CATALOG.map((l) => l.id)).toEqual(expectedLocales);

    expect(getSpeechRecognitionLang('hinglish')).toBe('en-IN');
    expect(getSpeechRecognitionLang('hinglish', true)).toBe('hi-IN');
    expect(getSpeechRecognitionLang('ta-IN')).toBe('ta-IN');

    const bilingual = getLocaleCoachingDisplay('hi-IN', 'bilingual-coaching');
    expect(bilingual.comprehensionHint).toContain('Hindi coaching hint');

    const strict = getLocaleCoachingDisplay('hi-IN', 'strict-english');
    expect(strict.comprehensionHint).toBeNull();
    expect(strict.modeLabel).toBe('Strict English Evaluation');
  });
});

describe('Difficulty Engine & Bandwidth Detector', () => {
  it('escalates and eases difficulty dynamically across turns', () => {
    expect(DIFFICULTY_LEVELS.map((d) => d.id)).toEqual([
      'foundation',
      'standard',
      'stretch',
      'bar-raiser',
    ]);

    const escalated = computeNextDifficulty('standard', 84);
    expect(escalated.nextDifficulty).toBe('stretch');
    expect(escalated.direction).toBe('escalated');

    const eased = computeNextDifficulty('stretch', 42);
    expect(eased.nextDifficulty).toBe('standard');
    expect(eased.direction).toBe('eased');

    const held = computeNextDifficulty('bar-raiser', 92);
    expect(held.nextDifficulty).toBe('bar-raiser');
    expect(held.direction).toBe('held');
  });

  it('detects Data-Saver and constrained network conditions', () => {
    const normal = detectBandwidthState(false, {
      connection: { saveData: false, effectiveType: '4g', downlink: 12 },
    });
    expect(normal.isLowBandwidth).toBe(false);
    expect(normal.statusNotice).toBeNull();

    const saveData = detectBandwidthState(false, {
      connection: { saveData: true, effectiveType: '4g', downlink: 10 },
    });
    expect(saveData.isLowBandwidth).toBe(true);
    expect(saveData.statusNotice).toBe(DATA_SAVER_ACTIVE_NOTICE);

    const slow3g = detectBandwidthState(false, {
      connection: { saveData: false, effectiveType: '3g', downlink: 0.7 },
    });
    expect(slow3g.isLowBandwidth).toBe(true);

    const manual = detectBandwidthState(true, null);
    expect(manual.isLowBandwidth).toBe(true);
    expect(manual.statusNotice).toBe(DATA_SAVER_ACTIVE_NOTICE);
  });
});

describe('Telemetry Analyzer & Presentation Telemetry Hook', () => {
  it('counts filler words, WPM, pause count, and video frame luminance/framing', () => {
    const text =
      'Um, basically I actually rebuilt the queue, you know, like reducing p99 latency from 420ms to 95ms...';
    const fillers = countFillerWords(text);
    expect(fillers.breakdown.um).toBe(1);
    expect(fillers.breakdown.basically).toBe(1);
    expect(fillers.breakdown.actually).toBe(1);
    expect(fillers.breakdown['you know']).toBe(1);
    expect(fillers.breakdown.like).toBe(1);
    expect(fillers.total).toBe(5);

    const telemetry = analyzeTextTelemetry({
      text,
      durationSeconds: 30,
      micActive: true,
      cameraEnabled: true,
      lightingStatus: 'good',
      framingStatus: 'centered',
    });
    expect(telemetry.wpm).toBeGreaterThan(25);
    expect(telemetry.fillerCount).toBe(5);
    expect(telemetry.pauseCount).toBeGreaterThanOrEqual(1);

    // Bright centered pixels (64x48 RGBA)
    const width = 32;
    const height = 24;
    const brightPixels = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i += 1) {
      brightPixels[i * 4] = 180;
      brightPixels[i * 4 + 1] = 180;
      brightPixels[i * 4 + 2] = 180;
      brightPixels[i * 4 + 3] = 255;
    }
    const goodFrame = analyzeVideoFrameMetrics(brightPixels, width, height);
    expect(goodFrame.lightingStatus).toBe('good');
    expect(goodFrame.framingStatus).toBe('centered');

    // Dim off-center pixels
    const dimPixels = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const idx = (y * width + x) * 4;
        const val = x < 4 ? 40 : 2;
        dimPixels[idx] = val;
        dimPixels[idx + 1] = val;
        dimPixels[idx + 2] = val;
        dimPixels[idx + 3] = 255;
      }
    }
    const dimFrame = analyzeVideoFrameMetrics(dimPixels, width, height);
    expect(dimFrame.lightingStatus).toBe('dim');
    expect(dimFrame.framingStatus).toBe('off-center');
  });

  it('stops camera MediaStream tracks when low-bandwidth activates or on unmount', async () => {
    const stopTrack = vi.fn();
    const mockStream = {
      getTracks: () => [{ stop: stopTrack }],
    } as unknown as MediaStream;

    const getUserMediaMock = vi.fn().mockResolvedValue(mockStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    const { result, rerender, unmount } = renderHook(
      ({ isLowBandwidth }: { isLowBandwidth: boolean }) =>
        usePresentationTelemetry({
          text: 'I designed a cache invalidation layer.',
          durationSeconds: 20,
          micActive: false,
          isLowBandwidth,
        }),
      { initialProps: { isLowBandwidth: false } }
    );

    await act(async () => {
      await result.current.toggleCamera();
    });
    expect(result.current.cameraActive).toBe(true);
    expect(getUserMediaMock).toHaveBeenCalledTimes(1);

    rerender({ isLowBandwidth: true });
    await waitFor(() => {
      expect(result.current.cameraActive).toBe(false);
    });
    expect(stopTrack).toHaveBeenCalledTimes(1);

    unmount();
  });

  it('handles denied camera permission gracefully without throwing', async () => {
    const deniedErr = new Error('Permission denied');
    deniedErr.name = 'NotAllowedError';
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(deniedErr) },
    });

    const { result } = renderHook(() =>
      usePresentationTelemetry({
        text: 'Hello',
        durationSeconds: 10,
        micActive: false,
        isLowBandwidth: false,
      })
    );

    await act(async () => {
      await result.current.toggleCamera();
    });

    expect(result.current.cameraActive).toBe(false);
    expect(result.current.cameraError).toMatch(/permission denied/i);
  });
});

describe('Coding Sandbox Runner & Live Captions', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('executes all 3 DSA starter challenges and passes visible tests', async () => {
    expect(CODING_CHALLENGES).toHaveLength(3);
    for (const challenge of CODING_CHALLENGES) {
      const result = await runCodingChallenge({
        challenge,
        code: `${challenge.starterCode}\nconsole.log("checked ${challenge.id}");`,
      });
      expect(result.timedOut).toBe(false);
      expect(result.error).toBeNull();
      expect(result.passedTests).toBe(challenge.tests.length);
      expect(result.totalTests).toBe(challenge.tests.length);
      expect(result.stdout[0]).toContain(`checked ${challenge.id}`);
    }
  });

  it('terminates hung workers when execution exceeds timeout guard', async () => {
    const terminateMock = vi.fn();
    class HungWorkerMock {
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      postMessage() {
        // Intentionally never responds to simulate infinite loop
      }
      terminate = terminateMock;
    }

    vi.stubGlobal('Worker', HungWorkerMock);
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-worker'),
      revokeObjectURL: vi.fn(),
    });

    const result = await runCodingChallenge({
      challenge: CODING_CHALLENGES[0]!,
      code: 'function twoSum() { while(true){} }',
      timeoutMs: 30,
    });

    expect(result.timedOut).toBe(true);
    expect(terminateMock).toHaveBeenCalledTimes(1);
    expect(result.error).toContain('timed out');
  });

  it('records [MM:SS] timestamped transcript segments in useLiveCaptions', () => {
    expect(formatOffsetTimestamp(0)).toBe('[00:00]');
    expect(formatOffsetTimestamp(75000)).toBe('[01:15]');

    const { result } = renderHook(() => useLiveCaptions());
    act(() => {
      result.current.recordInterviewerSegment({
        text: 'Walk me through your cache eviction trade-off.',
        startOffsetMs: 12000,
        locale: 'en-IN',
      });
      result.current.recordCandidateSegment({
        text: 'I chose LRU with a 60s TTL to cut DB load by 48%.',
        startOffsetMs: 16000,
        endOffsetMs: 32000,
        locale: 'hinglish',
      });
    });

    expect(result.current.segments).toHaveLength(2);
    expect(result.current.segments[0]?.speaker).toBe('interviewer');
    expect(result.current.segments[1]?.startOffsetMs).toBe(16000);
    expect(result.current.segments[1]?.endOffsetMs).toBe(32000);
  });
});

describe('Studio Session UI Components', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders InterviewerStage with paused avatar notice in low-bandwidth mode', () => {
    render(
      createElement(InterviewerStage, {
        personality: PERSONALITY_CATALOG[0]!,
        deliveryMode: 'low-bandwidth',
        interviewerState: 'idle',
        activeCaption: 'Explain your idempotency strategy.',
        segments: [],
        speechSynthesisSupported: false,
        isSpeakingPrompt: false,
        onSpeakPrompt: () => undefined,
        onStopSpeaking: () => undefined,
        dataSaverNotice: DATA_SAVER_ACTIVE_NOTICE,
      })
    );

    expect(screen.getByText(DATA_SAVER_ACTIVE_NOTICE)).toBeInTheDocument();
    expect(screen.getByText(/Avatar paused \(low-bandwidth\)/i)).toBeInTheDocument();
  });

  it('allows running tests and attaching CodingArtifact in CodingSandboxPanel', async () => {
    const onAttach = vi.fn();
    render(
      createElement(CodingSandboxPanel, {
        attachedArtifact: null,
        onAttachArtifact: onAttach,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /Run Tests/i }));
    await waitFor(() => {
      expect(screen.getByText(/4\/4 visible tests passed/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Attach Code to Answer/i }));
    expect(onAttach).toHaveBeenCalledWith(
      expect.objectContaining({
        problemId: 'two-sum',
        passedTests: 4,
        totalTests: 4,
      })
    );
  });

  it('supports adding nodes and attaching WhiteboardArtifact in SystemDesignWhiteboard', () => {
    const onAttach = vi.fn();
    render(
      createElement(SystemDesignWhiteboard, {
        attachedArtifact: null,
        onAttachArtifact: onAttach,
        isLowBandwidth: false,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /Queue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Attach Whiteboard to Answer/i }));

    expect(onAttach).toHaveBeenCalledTimes(1);
    const artifact = onAttach.mock.calls[0]?.[0];
    expect(artifact.nodes.some((n: { kind: string }) => n.kind === 'Queue')).toBe(true);
    expect(artifact.edges.length).toBeGreaterThanOrEqual(3);
  });

  it('useStudioSession provides default config and manual Data-Saver switch', () => {
    const { result } = renderHook(() => useStudioSession(null), { wrapper });
    expect(result.current.studioConfig.formatId).toBe('behavioral');
    expect(result.current.effectiveDeliveryMode).toBe('avatar');

    act(() => {
      result.current.setManualDataSaver(true);
    });
    expect(result.current.effectiveDeliveryMode).toBe('low-bandwidth');
    expect(result.current.bandwidthState.statusNotice).toBe(DATA_SAVER_ACTIVE_NOTICE);
  });
});

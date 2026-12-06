import type { PresentationTelemetry } from '@/domains/interview/types/interview.types';

export const TRACKED_FILLER_WORDS = [
  'um',
  'uh',
  'like',
  'basically',
  'actually',
  'you know',
] as const;

export type TrackedFillerWord = (typeof TRACKED_FILLER_WORDS)[number];

export interface FillerAnalysis {
  total: number;
  breakdown: Record<TrackedFillerWord, number>;
}

const FILLER_PATTERNS: Array<{ term: TrackedFillerWord; regex: RegExp }> = [
  { term: 'um', regex: /\bum+\b/gi },
  { term: 'uh', regex: /\buh+\b/gi },
  { term: 'like', regex: /\blike\b/gi },
  { term: 'basically', regex: /\bbasically\b/gi },
  { term: 'actually', regex: /\bactually\b/gi },
  { term: 'you know', regex: /\byou know\b/gi },
];

export function countFillerWords(text: string): FillerAnalysis {
  const breakdown: Record<TrackedFillerWord, number> = {
    um: 0,
    uh: 0,
    like: 0,
    basically: 0,
    actually: 0,
    'you know': 0,
  };

  if (!text.trim()) {
    return { total: 0, breakdown };
  }

  let total = 0;
  for (const { term, regex } of FILLER_PATTERNS) {
    const matches = text.match(regex);
    const count = matches ? matches.length : 0;
    breakdown[term] = count;
    total += count;
  }

  return { total, breakdown };
}

export function computeWordsPerMinute(text: string, durationSeconds: number): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) {
    return 0;
  }
  const effectiveSeconds = Math.max(5, durationSeconds);
  return Math.round((words / effectiveSeconds) * 60);
}

export function estimatePauseCount(
  text: string,
  durationSeconds: number,
  explicitPauseEvents = 0
): number {
  const ellipsisMatches = (text.match(/\.{3}|\[pause\]/gi) ?? []).length;
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const expectedSpeechSeconds = wordCount > 0 ? Math.round((wordCount / 135) * 60) : 0;
  const silenceDelta = Math.max(0, durationSeconds - expectedSpeechSeconds);
  const cadencePauses = silenceDelta >= 4 ? Math.floor(silenceDelta / 4) : 0;
  return explicitPauseEvents + ellipsisMatches + cadencePauses;
}

export function analyzeTextTelemetry(params: {
  text: string;
  durationSeconds: number;
  micActive: boolean;
  cameraEnabled: boolean;
  lightingStatus?: 'good' | 'dim' | 'off';
  framingStatus?: 'centered' | 'off-center' | 'off';
  pauseEvents?: number;
}): PresentationTelemetry {
  const fillers = countFillerWords(params.text);
  const wpm = computeWordsPerMinute(params.text, params.durationSeconds);
  const pauseCount = estimatePauseCount(
    params.text,
    params.durationSeconds,
    params.pauseEvents ?? 0
  );

  return {
    wpm,
    fillerCount: fillers.total,
    pauseCount,
    durationSeconds: Math.max(0, Math.round(params.durationSeconds)),
    micActive: params.micActive,
    cameraEnabled: params.cameraEnabled,
    lightingStatus: params.cameraEnabled ? (params.lightingStatus ?? 'good') : 'off',
    framingStatus: params.cameraEnabled ? (params.framingStatus ?? 'centered') : 'off',
  };
}

export interface VideoFrameAnalysis {
  lightingStatus: 'good' | 'dim';
  framingStatus: 'centered' | 'off-center';
  avgLuminance: number;
  centerOffsetRatio: number;
}

export function analyzeVideoFrameMetrics(
  pixels: Uint8ClampedArray,
  width: number,
  height: number
): VideoFrameAnalysis {
  if (width <= 0 || height <= 0 || pixels.length < 4) {
    return {
      lightingStatus: 'dim',
      framingStatus: 'off-center',
      avgLuminance: 0,
      centerOffsetRatio: 1,
    };
  }

  let luminanceSum = 0;
  let weightedXSum = 0;
  let totalWeight = 0;
  let sampleCount = 0;

  const stride = Math.max(1, Math.floor((width * height) / 1600));
  for (let idx = 0; idx < width * height; idx += stride) {
    const offset = idx * 4;
    if (offset + 2 >= pixels.length) {
      break;
    }
    const r = pixels[offset] ?? 0;
    const g = pixels[offset + 1] ?? 0;
    const b = pixels[offset + 2] ?? 0;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    luminanceSum += lum;
    sampleCount += 1;

    const x = idx % width;
    // Emphasize bright/active foreground pixels for coarse subject framing center-of-mass
    const weight = Math.max(1, lum);
    weightedXSum += x * weight;
    totalWeight += weight;
  }

  const avgLuminance = sampleCount > 0 ? luminanceSum / sampleCount : 0;
  const centerOfMassX = totalWeight > 0 ? weightedXSum / totalWeight : width / 2;
  const normalizedCenterOffset = Math.abs(centerOfMassX - width / 2) / (width / 2);

  return {
    lightingStatus: avgLuminance >= 58 ? 'good' : 'dim',
    framingStatus: normalizedCenterOffset <= 0.28 ? 'centered' : 'off-center',
    avgLuminance: Math.round(avgLuminance),
    centerOffsetRatio: Number(normalizedCenterOffset.toFixed(2)),
  };
}

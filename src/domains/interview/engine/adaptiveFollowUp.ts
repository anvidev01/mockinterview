import type { IAdaptiveInterviewerService } from '@/domains/interview/contracts/interview-service.contract';
import {
  extractMetricsFromText,
  tokenizeSignificantTerms,
} from '@/domains/interview/engine/gapAnalyzer';
import type { AdaptiveFollowUp } from '@/domains/interview/types/interview.types';

const FIRST_PERSON_I_REGEX = /\b(i|my|mine|i'd|i've|i'm|personally)\b/gi;
const COLLECTIVE_WE_REGEX = /\b(we|our|ours|the team|our team|we'd|we've)\b/gi;
const TRADEOFF_REGEX =
  /\b(trade-?off|instead of|rather than|alternative|rejected|downside|risk|constraint|versus|vs\.?|mitigated|fallback|bottleneck)\b/i;

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function findUnmentionedMetricFromResume(answerText: string, resumeAnchor: string, fullResume: string): string | null {
  const answerMetrics = new Set(extractMetricsFromText(answerText).map((m) => m.toLowerCase()));
  const anchorMetrics = extractMetricsFromText(resumeAnchor);
  for (const m of anchorMetrics) {
    if (!answerMetrics.has(m.toLowerCase())) {
      return m;
    }
  }
  const resumeMetrics = extractMetricsFromText(fullResume);
  for (const m of resumeMetrics) {
    if (!answerMetrics.has(m.toLowerCase())) {
      return m;
    }
  }
  return null;
}

export function createLocalAdaptiveInterviewer(): IAdaptiveInterviewerService {
  return {
    async generateFollowUp({ question, answerText, profile, gapMatrix }): Promise<AdaptiveFollowUp> {
      const trimmed = answerText.trim();
      const wordCount = countWords(trimmed);
      const answerMetrics = extractMetricsFromText(trimmed);
      const iMatches = trimmed.match(FIRST_PERSON_I_REGEX) ?? [];
      const weMatches = trimmed.match(COLLECTIVE_WE_REGEX) ?? [];
      const hasTradeoff = TRADEOFF_REGEX.test(trimmed);

      const targetGapItem =
        gapMatrix.items.find((item) => item.id === question.targetGapId) ??
        gapMatrix.items.find((item) => item.category === 'missing-jd-requirement') ??
        gapMatrix.items[0];

      const missingGapItem = gapMatrix.items.find((item) => item.category === 'missing-jd-requirement');
      const answerTermSet = new Set(tokenizeSignificantTerms(trimmed));
      const missingGapMentioned = missingGapItem
        ? tokenizeSignificantTerms(missingGapItem.skillOrTheme).some((t) => answerTermSet.has(t))
        : true;

      const unmentionedResumeMetric = findUnmentionedMetricFromResume(
        trimmed,
        question.resumeAnchorSnippet,
        profile.resumeText
      );

      const focusedGap = targetGapItem?.skillOrTheme ?? profile.roleTitle;
      const followUpId = `fu-${question.id}-${wordCount}`;

      // 1. Short / surface-level answer
      if (wordCount < 25) {
        return {
          id: followUpId,
          focusedGap,
          triggerReason: `Surface-level summary (${wordCount} words) without execution mechanics or verified impact`,
          probeQuestion: `That stays high-level around ${focusedGap}. Walk me step-by-step through the exact bottleneck you diagnosed, what you personally changed, and the before-and-after numbers that proved it worked.`,
        };
      }

      // 2. Vague "we" framing without personal "I" ownership
      if (weMatches.length >= 2 && iMatches.length === 0) {
        return {
          id: followUpId,
          focusedGap,
          triggerReason: `Used collective "we" (${weMatches.length} times) with zero personal "I" ownership markers`,
          probeQuestion: `You described what the team did, but what specific technical or product decision did you personally own on ${focusedGap}, and where did you have to overrule or convince someone else?`,
        };
      }

      // 3. Missing quantitative results / metrics (especially when resume has concrete numbers)
      if (answerMetrics.length === 0) {
        const resumeHint = unmentionedResumeMetric
          ? ` (your resume notes ${unmentionedResumeMetric})`
          : '';
        return {
          id: followUpId,
          focusedGap,
          triggerReason: `No quantitative result metric cited in response${resumeHint}`,
          probeQuestion: unmentionedResumeMetric
            ? `You explained the approach, but left out measurable proof. Your background cites ${unmentionedResumeMetric}. What was the baseline before your work, what changed afterward, and how did you verify the gain?`
            : `What concrete metrics moved because of this work (${question.expectedMetricsHint})? Give the baseline, final number, and timeframe.`,
        };
      }

      // 4. Unaddressed missing JD gap
      if (missingGapItem && !missingGapMentioned) {
        return {
          id: followUpId,
          focusedGap: missingGapItem.skillOrTheme,
          triggerReason: `Target JD prioritizes "${missingGapItem.skillOrTheme}", which hasn't been addressed yet`,
          probeQuestion: `Your numbers are clear, yet this role specifically requires "${missingGapItem.jdRequirement}". How would you adapt what you built to satisfy "${missingGapItem.skillOrTheme}" under production constraints?`,
        };
      }

      // 5. Missing trade-offs even if metrics exist
      if (!hasTradeoff) {
        return {
          id: followUpId,
          focusedGap,
          triggerReason: 'Strong metrics cited, but rejected alternatives and failure modes are unstated',
          probeQuestion: `Those outcomes (${answerMetrics.slice(0, 2).join(', ')}) are concrete. What alternative architecture or strategy did you reject to get there, and what failure mode or downside did your chosen path introduce?`,
        };
      }

      // 6. Strong baseline -> deeper stress test
      return {
        id: followUpId,
        focusedGap,
        triggerReason: 'Solid ownership, metrics, and trade-offs: probing scale and edge-case resilience',
        probeQuestion: `Given the trade-off you described on ${focusedGap}, what breaks first at 5x scale or during a partial dependency outage, and what guardrail would you instrument before shipping?`,
      };
    },
  };
}

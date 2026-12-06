import type { IRubricEvaluatorService } from '@/domains/interview/contracts/interview-service.contract';
import {
  extractMetricsFromText,
  splitSentences,
  tokenizeSignificantTerms,
} from '@/domains/interview/engine/gapAnalyzer';
import type {
  CitationTagKind,
  CitedAnnotation,
  RetakeDelta,
  RubricAxisId,
  RubricAxisScore,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';

const SITUATION_MARKERS =
  /\b(when|at my|during|facing|spiked|stalled|bottleneck|problem|challenge|before|previously|prior to|initially|needed to|legacy)\b/gi;

const ACTION_VERBS =
  /\b(built|designed|redesigned|implemented|diagnosed|refactored|scoped|paired|chose|chosen|migrated|instrumented|analyzed|audited|launched|negotiated|aligned|owned|led|introduced|wrote|automated|mitigated|isolated)\b/gi;

const RESULT_MARKERS =
  /\b(cut|cutting|reduced|lowered|lifted|raised|increased|improved|saved|preserved|drove|driving|resulting|resulted|achieved|grew|accelerated|eliminated|zero|retained)\b/gi;

const FIRST_PERSON_I = /\b(i|my|mine|i'd|i've|i'm|personally)\b/gi;
const COLLECTIVE_WE = /\b(we|our|ours|the team|our team|we'd|we've)\b/gi;

const TRADEOFF_MARKERS =
  /\b(trade-?off|instead of|rather than|alternative|rejected|downside|risk|constraint|versus|vs\.?|mitigated|fallback|bottleneck|in exchange for|cost|latency|bias|over)\b/gi;

const FILLER_PHRASES =
  /\b(basically|kind of|sort of|you know|actually|literally|like|stuff|things|nice|nicely|very|really|a lot|everyone liked|much faster)\b/gi;

const VAGUE_IMPACT_PHRASES =
  /\b(much faster|more reliable|went up|improved|saved.*money|worked well|helped|better|faster|nicely|optimized)\b/i;

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function countMatches(text: string, regex: RegExp): number {
  return (text.match(regex) ?? []).length;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function findUnmentionedResumeMetrics(
  combinedAnswerText: string,
  resumeAnchorSnippet: string,
  fullResumeText: string
): string[] {
  const answerMetrics = new Set(
    extractMetricsFromText(combinedAnswerText).map((m) => m.toLowerCase())
  );
  const anchorMetrics = extractMetricsFromText(resumeAnchorSnippet);
  const allResumeMetrics = extractMetricsFromText(fullResumeText);
  const ordered = [...anchorMetrics, ...allResumeMetrics];
  const unmentioned: string[] = [];
  const seen = new Set<string>();

  for (const metric of ordered) {
    const key = metric.toLowerCase();
    if (!answerMetrics.has(key) && !seen.has(key)) {
      seen.add(key);
      unmentioned.push(metric);
    }
  }
  return unmentioned;
}

function buildConstraintPrompt(
  lowestAxis: RubricAxisId,
  missedMetrics: string[],
  resumeAnchorSnippet: string
): string {
  const metricCue =
    missedMetrics.length > 0
      ? `explicitly cite ${missedMetrics.slice(0, 2).join(' and ')} from your resume`
      : `cite a concrete baseline-to-result delta`;

  switch (lowestAxis) {
    case 'evidence-metrics':
      return `Re-answer in under 90 seconds: lead with "I" instead of "we", ${metricCue}, and state how you verified the outcome.`;
    case 'tradeoffs':
      return `Re-answer in under 90 seconds: spend 30 seconds naming the alternative approach you rejected, the downside you accepted, and how you mitigated risk.`;
    case 'star-structure':
      return `Re-answer in 4 crisp sentences (Context -> Personal Action -> Trade-off -> Measured Result), anchored to: "${resumeAnchorSnippet}".`;
    case 'conciseness':
      return `Tighten your answer to 90-140 words in under 90 seconds: drop filler words ("basically", "kind of") and open directly with the bottleneck and your personal fix.`;
    case 'relevance':
    default:
      return `Re-answer in under 90 seconds: tie your work directly to the target role requirement and ${metricCue}.`;
  }
}

function lowercaseLeadingWord(text: string): string {
  const firstWord = text.split(/\s+/)[0] ?? '';
  if (!firstWord) return text;
  // Preserve acronyms (SQL, AWS, CUPED) and proper tools (PgBouncer, Redis, Amplitude).
  if (firstWord === firstWord.toUpperCase() || /[A-Z].*[A-Z]/.test(firstWord)) {
    return text;
  }
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function normalizeAnchorAction(anchorClause: string): string {
  const cleaned = anchorClause
    .replace(/^\s*[-*•]+\s*/, '')
    .replace(/\.+$/, '')
    .trim();
  if (!cleaned) {
    return 'I isolated the root cause myself and shipped a targeted fix.';
  }

  const startsWithPastAction =
    /^(redesigned|built|diagnosed|mentored|scaled|partnered|analyzed|evaluated|created|wrote|led|migrated|implemented|refactored|optimized|automated|launched|audited|reduced|cut|drove)\b/i.test(
      cleaned
    );

  if (startsWithPastAction) {
    return `To fix the bottleneck directly, I ${lowercaseLeadingWord(cleaned)}.`;
  }

  if (/^i\s+/i.test(cleaned)) {
    return `${cleaned}.`;
  }

  return `Drawing on my hands-on work with ${lowercaseLeadingWord(cleaned)}, I diagnosed the bottleneck myself and owned the fix end to end.`;
}

function buildStrongerRewrite(params: {
  answerText: string;
  resumeAnchorSnippet: string;
  missedMetrics: string[];
  roleTitle: string;
  expectedMetricsHint: string;
}): string {
  const { answerText, resumeAnchorSnippet, missedMetrics, roleTitle } = params;
  const sentences = splitSentences(answerText);
  const rawFirst = sentences[0] ?? '';
  const hasWeakFillerOpener =
    !rawFirst ||
    rawFirst.split(/\s+/).length < 6 ||
    /\b(basically|kind of|sort of|stuff|things|i guess|our team talked|a lot)\b/i.test(rawFirst);

  let situationSentence: string;
  if (hasWeakFillerOpener) {
    situationSentence = `In my ${roleTitle || 'previous'} role, a core production bottleneck was holding back key reliability and conversion targets, so I stepped in to own the diagnosis.`;
  } else {
    const cleanedOpener = rawFirst
      .replace(/^(at my last company|in my current role|at our company),?\s*/i, '')
      .replace(/^(we|our team)\s+/i, 'when I stepped into the project, I saw that we ')
      .replace(/\.+$/, '')
      .trim();
    const capitalized = cleanedOpener.charAt(0).toUpperCase() + cleanedOpener.slice(1);
    situationSentence = `${capitalized}.`;
  }

  const actionSentence = normalizeAnchorAction(resumeAnchorSnippet);

  const isProductOrAnalytics = /\b(product|growth|pm|analyst|analytics|marketing|design)\b/i.test(
    roleTitle
  );
  const anchorLower = resumeAnchorSnippet.toLowerCase();
  const unembeddedMetrics = missedMetrics
    .filter((metric) => !anchorLower.includes(metric.toLowerCase()))
    .slice(0, 2);

  const metricOutcome =
    unembeddedMetrics.length > 0
      ? `delivering verified gains of ${unembeddedMetrics.join(' and ')}`
      : 'verifying the before-and-after impact directly in production';

  const tradeoffSentence = isProductOrAnalytics
    ? `Rather than shipping a broad, unmeasured change, I prioritized the highest-leverage funnel trade-off and accepted slower rollout on secondary paths, ${metricOutcome}.`
    : `Instead of adding brittle complexity, I accepted a deliberate operational trade-off with clear fallback safeguards, ${metricOutcome}.`;

  return `${situationSentence} ${actionSentence} ${tradeoffSentence}`;
}

export interface RequirementCoverageStep {
  id: 'context' | 'mechanics' | 'tradeoffs' | 'result';
  label: 'Context' | 'Mechanics' | 'Trade-offs' | 'Quantified Result';
  covered: boolean;
}

export interface HireCalibration {
  label: 'Strong Hire' | 'Hire' | 'Leaning Hire' | 'Leaning No Hire' | 'No Hire';
  tone: 'forest' | 'amber' | 'crimson';
}

export function evaluateRequirementCoverage(
  answerText: string,
  followUpAnswerText?: string
): RequirementCoverageStep[] {
  const combined = followUpAnswerText?.trim()
    ? `${answerText.trim()}\n${followUpAnswerText.trim()}`
    : answerText.trim();
  const wordCount = countWords(combined);
  const sentences = splitSentences(combined);

  return [
    {
      id: 'context',
      label: 'Context',
      covered:
        wordCount >= 12 &&
        (countMatches(combined, SITUATION_MARKERS) > 0 || sentences.length >= 2),
    },
    {
      id: 'mechanics',
      label: 'Mechanics',
      covered:
        countMatches(combined, FIRST_PERSON_I) > 0 &&
        countMatches(combined, ACTION_VERBS) > 0,
    },
    {
      id: 'tradeoffs',
      label: 'Trade-offs',
      covered: countMatches(combined, TRADEOFF_MARKERS) > 0,
    },
    {
      id: 'result',
      label: 'Quantified Result',
      covered: extractMetricsFromText(combined).length > 0,
    },
  ];
}

export function getHireCalibration(score: number): HireCalibration {
  if (score >= 85) {
    return { label: 'Strong Hire', tone: 'forest' };
  }
  if (score >= 74) {
    return { label: 'Hire', tone: 'forest' };
  }
  if (score >= 62) {
    return { label: 'Leaning Hire', tone: 'amber' };
  }
  if (score >= 48) {
    return { label: 'Leaning No Hire', tone: 'crimson' };
  }
  return { label: 'No Hire', tone: 'crimson' };
}

export function createLocalRubricEvaluator(): IRubricEvaluatorService {
  return {
    async evaluateAnswer({
      question,
      answerText,
      followUpAnswerText,
      profile,
      gapMatrix,
      isMicroRetake,
    }): Promise<RubricBreakdown> {
      const primaryTrimmed = answerText.trim();
      const followUpTrimmed = followUpAnswerText?.trim() ?? '';
      const combinedText = followUpTrimmed
        ? `${primaryTrimmed}\n${followUpTrimmed}`
        : primaryTrimmed;

      const primarySentences = splitSentences(primaryTrimmed);
      const wordCount = countWords(primaryTrimmed);
      const combinedWords = countWords(combinedText);

      // 1. Relevance score
      const promptAndJdTerms = new Set([
        ...tokenizeSignificantTerms(question.prompt),
        ...tokenizeSignificantTerms(question.resumeAnchorSnippet),
        ...tokenizeSignificantTerms(profile.jobDescriptionText).slice(0, 24),
        ...gapMatrix.items.flatMap((i) => tokenizeSignificantTerms(i.skillOrTheme)),
      ]);
      const answerTerms = tokenizeSignificantTerms(combinedText);
      const matchedTermsCount = answerTerms.filter((t) => promptAndJdTerms.has(t)).length;
      const relevanceRatio =
        promptAndJdTerms.size > 0
          ? matchedTermsCount / Math.min(10, Math.max(4, promptAndJdTerms.size * 0.35))
          : 0.5;
      const lengthFloorPenalty = combinedWords < 20 ? -30 : combinedWords < 35 ? -14 : 0;
      const relevanceScore = clamp(32 + relevanceRatio * 62 + lengthFloorPenalty);

      // 2. STAR Structure score
      const hasSituation = countMatches(combinedText, SITUATION_MARKERS) > 0;
      const actionCount = countMatches(combinedText, ACTION_VERBS);
      const resultCount = countMatches(combinedText, RESULT_MARKERS);
      const metrics = extractMetricsFromText(combinedText);
      const iCount = countMatches(combinedText, FIRST_PERSON_I);
      const weCount = countMatches(combinedText, COLLECTIVE_WE);
      const tradeoffCount = countMatches(combinedText, TRADEOFF_MARKERS);
      const hasStrongRetakeParity =
        Boolean(isMicroRetake) &&
        metrics.length >= 2 &&
        iCount >= 1 &&
        tradeoffCount >= 1;

      const sentenceDepthBonus =
        primarySentences.length >= 4 ? 18 : primarySentences.length >= 2 ? 10 : 0;
      const starRaw =
        22 +
        (hasSituation ? 18 : 0) +
        Math.min(26, actionCount * 7) +
        Math.min(20, resultCount * 8) +
        sentenceDepthBonus +
        (followUpTrimmed || hasStrongRetakeParity ? 6 : 0);
      const starScore = clamp(starRaw);

      // 3. Evidence & Metrics score
      const ownershipBonus =
        iCount >= 3 ? 22 : iCount >= 1 ? 14 : weCount >= 2 ? -8 : 2;
      const metricPoints =
        metrics.length >= 3 ? 52 : metrics.length === 2 ? 44 : metrics.length === 1 ? 30 : 0;
      const evidenceScore = clamp(
        22 +
          metricPoints +
          ownershipBonus +
          ((followUpTrimmed && extractMetricsFromText(followUpTrimmed).length > 0) ||
          hasStrongRetakeParity
            ? 8
            : 0)
      );

      // 4. Trade-offs score
      const causalConnectors = countMatches(
        combinedText,
        /\b(because|therefore|so that|to prevent|to avoid|which meant)\b/gi
      );
      const seniorityTarget =
        profile.seniority === 'staff-lead' ? 3 : profile.seniority === 'mid-senior' ? 2 : 1;
      const tradeoffScore = clamp(
        24 +
          Math.min(48, (tradeoffCount / seniorityTarget) * 32) +
          Math.min(20, causalConnectors * 8) +
          (combinedWords < 30 ? -15 : 0)
      );

      // 5. Conciseness score
      const fillerCount = countMatches(primaryTrimmed, FILLER_PHRASES);
      let lengthScore = 88;
      if (wordCount === 0) {
        lengthScore = 0;
      } else if (wordCount < 25) {
        lengthScore = 38;
      } else if (wordCount < 50) {
        lengthScore = 62;
      } else if (wordCount <= 190) {
        lengthScore = 92;
      } else if (wordCount <= 250) {
        lengthScore = 76;
      } else {
        lengthScore = Math.max(35, 76 - Math.round((wordCount - 250) * 0.25));
      }
      const fillerPenalty = Math.min(30, fillerCount * 7);
      const concisenessScore = clamp(lengthScore - fillerPenalty);

      const axes: RubricAxisScore[] = [
        {
          axisId: 'relevance',
          label: 'Relevance',
          score: relevanceScore,
          summary:
            relevanceScore >= 75
              ? 'Directly addresses the target JD theme and question prompt.'
              : 'Touches the topic broadly but misses specific JD requirements.',
        },
        {
          axisId: 'star-structure',
          label: 'STAR Structure',
          score: starScore,
          summary:
            starScore >= 75
              ? 'Clear progression from situation and personal action to verified outcome.'
              : 'Needs clearer separation between context, individual action, and final result.',
        },
        {
          axisId: 'evidence-metrics',
          label: 'Evidence & Metrics',
          score: evidenceScore,
          summary:
            metrics.length > 0
              ? `Backed by ${metrics.length} quantitative metric${metrics.length > 1 ? 's' : ''} (${metrics.slice(0, 2).join(', ')}).`
              : 'Claims improvement without citing verifiable before/after numbers.',
        },
        {
          axisId: 'tradeoffs',
          label: 'Trade-offs',
          score: tradeoffScore,
          summary:
            tradeoffScore >= 75
              ? 'Articulates alternatives rejected, downsides, and risk mitigation.'
              : 'Missing explicit alternative comparisons, constraints, or failure modes.',
        },
        {
          axisId: 'conciseness',
          label: 'Conciseness',
          score: concisenessScore,
          summary:
            concisenessScore >= 75
              ? `Tight ${wordCount}-word pacing with minimal filler.`
              : wordCount < 50
                ? `Too brief (${wordCount} words) to establish decision depth.`
                : `Wordiness or filler phrases diluted signal (${wordCount} words).`,
        },
      ];

      const overallScore = clamp(
        relevanceScore * 0.2 +
          starScore * 0.2 +
          evidenceScore * 0.25 +
          tradeoffScore * 0.2 +
          concisenessScore * 0.15
      );

      // Build sentence-level CitedAnnotations
      const annotations: CitedAnnotation[] = [];
      const unmentionedResumeMetrics = findUnmentionedResumeMetrics(
        combinedText,
        question.resumeAnchorSnippet,
        profile.resumeText
      );

      primarySentences.forEach((sentence, idx) => {
        const sentenceMetrics = extractMetricsFromText(sentence);
        const hasI = countMatches(sentence, FIRST_PERSON_I) > 0;
        const hasWe = countMatches(sentence, COLLECTIVE_WE) > 0;
        const hasAction = countMatches(sentence, ACTION_VERBS) > 0;
        const sentenceWords = countWords(sentence);
        const sentenceFillers = countMatches(sentence, FILLER_PHRASES);

        if (hasI && hasAction && (sentenceMetrics.length > 0 || countMatches(sentence, TRADEOFF_MARKERS) > 0)) {
          annotations.push({
            id: `ann-${idx}-ownership`,
            tag: 'strong-ownership',
            label: 'Strong Ownership',
            sentenceIndex: idx,
            excerpt: sentence,
            coachingNote:
              sentenceMetrics.length > 0
                ? `Clear first-person ownership backed by concrete proof (${sentenceMetrics[0]}).`
                : 'Strong personal decision ownership and explicit trade-off reasoning.',
            axisId: 'star-structure',
          });
          return;
        }

        if (sentenceFillers >= 2 || sentenceWords > 42) {
          annotations.push({
            id: `ann-${idx}-ramble`,
            tag: 'ramble',
            label: 'Ramble / Low Signal',
            sentenceIndex: idx,
            excerpt: sentence,
            coachingNote:
              sentenceFillers >= 2
                ? 'Hedge/filler phrasing ("basically", "nice", "a lot") weakens executive signal. Replace with exact action and delta.'
                : `Long ${sentenceWords}-word sentence; split context from outcome so the result lands cleanly.`,
            axisId: 'conciseness',
          });
        }

        if (sentenceMetrics.length === 0 && VAGUE_IMPACT_PHRASES.test(sentence)) {
          annotations.push({
            id: `ann-${idx}-missing-metric`,
            tag: 'missing-result-metric',
            label: 'Missing Result Metric',
            sentenceIndex: idx,
            excerpt: sentence,
            coachingNote:
              'Claims qualitative improvement without a baseline or target number. Quantify the before/after delta.',
            axisId: 'evidence-metrics',
          });
          return;
        }

        if (hasWe && !hasI && (iCount === 0 || (metrics.length === 0 && sentenceWords >= 12))) {
          annotations.push({
            id: `ann-${idx}-unverified`,
            tag: 'unverified-claim',
            label: 'Unverified Claim',
            sentenceIndex: idx,
            excerpt: sentence,
            coachingNote:
              'Collective "we" leaves your individual contribution ambiguous. Clarify what you personally decided or built.',
            axisId: 'tradeoffs',
          });
        }
      });

      // Flag unmentioned resume metrics with a citation on the most relevant sentence
      if (unmentionedResumeMetrics.length > 0 && primarySentences.length > 0) {
        const targetIndex = Math.max(0, primarySentences.length - 1);
        annotations.push({
          id: `ann-${targetIndex}-forgot-resume`,
          tag: 'forgot-resume-metric',
          label: 'Forgot Resume Metric',
          sentenceIndex: targetIndex,
          excerpt: primarySentences[targetIndex] ?? primaryTrimmed,
          coachingNote: `Your resume includes ${unmentionedResumeMetrics.slice(0, 2).join(' and ')}. Weave that verified outcome into your answer.`,
          axisId: 'evidence-metrics',
        });
      }

      // Ensure at least one annotation exists if answer was non-empty
      if (annotations.length === 0 && primarySentences.length > 0) {
        const fallbackSentence = primarySentences[0]!;
        if (metrics.length === 0) {
          annotations.push({
            id: 'ann-0-missing-metric-fallback',
            tag: 'missing-result-metric',
            label: 'Missing Result Metric',
            sentenceIndex: 0,
            excerpt: fallbackSentence,
            coachingNote: `Add a concrete outcome metric (${question.expectedMetricsHint}) so the answer is verifiable.`,
            axisId: 'evidence-metrics',
          });
        } else {
          annotations.push({
            id: 'ann-0-ownership-fallback',
            tag: 'strong-ownership',
            label: 'Strong Ownership',
            sentenceIndex: 0,
            excerpt: fallbackSentence,
            coachingNote: 'Grounded response with concrete technical or product specifics.',
            axisId: 'relevance',
          });
        }
      }

      const missedResumeOpportunity =
        unmentionedResumeMetrics.length > 0
          ? `Your resume documents "${question.resumeAnchorSnippet}" (${unmentionedResumeMetrics.slice(0, 2).join(', ')}), which wasn't cited in your response.`
          : null;

      const sortedByLowest = [...axes].sort((a, b) => a.score - b.score);
      const recommendedRetakeAxis = sortedByLowest[0]?.axisId ?? 'evidence-metrics';

      const strongerRewrite = buildStrongerRewrite({
        answerText: primaryTrimmed,
        resumeAnchorSnippet: question.resumeAnchorSnippet,
        missedMetrics: unmentionedResumeMetrics,
        roleTitle: profile.roleTitle,
        expectedMetricsHint: question.expectedMetricsHint,
      });

      const retakeConstraintPrompt = buildConstraintPrompt(
        recommendedRetakeAxis,
        unmentionedResumeMetrics,
        question.resumeAnchorSnippet
      );

      return {
        overallScore,
        axes,
        annotations,
        missedResumeOpportunity,
        strongerRewrite,
        recommendedRetakeAxis,
        retakeConstraintPrompt,
      };
    },

    computeRetakeDelta({ questionId, attempt1, attempt2 }): RetakeDelta {
      const attempt1Score = attempt1.rubric.overallScore;
      const attempt2Score = attempt2.rubric.overallScore;
      const overallDelta = attempt2Score - attempt1Score;

      const axisDeltas = attempt1.rubric.axes.map((axis1) => {
        const axis2 = attempt2.rubric.axes.find((a) => a.axisId === axis1.axisId);
        const after = axis2 ? axis2.score : axis1.score;
        return {
          axisId: axis1.axisId,
          label: axis1.label,
          before: axis1.score,
          after,
          delta: after - axis1.score,
        };
      });

      const negativeTags: ReadonlySet<CitationTagKind> = new Set([
        'missing-result-metric',
        'unverified-claim',
        'forgot-resume-metric',
        'ramble',
      ]);

      const attempt1NegativeTags = new Set<CitationTagKind>(
        attempt1.rubric.annotations
          .map((a) => a.tag)
          .filter((tag) => negativeTags.has(tag))
      );
      const attempt2Tags = new Set<CitationTagKind>(
        attempt2.rubric.annotations.map((a) => a.tag)
      );

      const resolvedTags: CitationTagKind[] = [];
      for (const tag of attempt1NegativeTags) {
        if (!attempt2Tags.has(tag)) {
          resolvedTags.push(tag);
        }
      }

      return {
        questionId,
        attempt1Score,
        attempt2Score,
        overallDelta,
        axisDeltas,
        resolvedTags,
      };
    },
  };
}

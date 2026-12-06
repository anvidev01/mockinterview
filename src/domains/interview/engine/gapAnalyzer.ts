import type { IGapAnalyzerService } from '@/domains/interview/contracts/interview-service.contract';
import type {
  CandidateProfile,
  CandidateSeniority,
  GapItem,
  GapMatrix,
  InterviewQuestion,
  InterviewRoundType,
} from '@/domains/interview/types/interview.types';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'by', 'can', 'could',
  'did', 'do', 'does', 'during', 'each', 'for', 'from', 'had', 'has', 'have', 'he',
  'her', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'just', 'like',
  'may', 'me', 'more', 'most', 'my', 'new', 'no', 'not', 'of', 'on', 'or', 'other',
  'our', 'out', 'over', 'per', 'she', 'should', 'so', 'some', 'such', 'than', 'that',
  'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'to', 'too', 'under', 'up', 'use', 'using', 'very', 'was', 'we', 'were', 'what',
  'when', 'where', 'which', 'while', 'who', 'why', 'will', 'with', 'within', 'without',
  'would', 'you', 'your', 'role', 'team', 'teams', 'work', 'working', 'years', 'year',
  'experience', 'including', 'across', 'around', 'ensure', 'strong', 'ability', 'build',
  'built', 'own', 'owned', 'drive', 'drove', 'led', 'lead', 'design', 'designed',
  'manage', 'managed', 'create', 'created', 'develop', 'developed', 'company', 'last',
  'current', 'present', 'senior', 'engineer', 'manager', 'analyst', 'product',
]);

const SHORT_DOMAIN_TOKENS = new Set([
  'ai', 'ml', 'bi', 'qa', 'ui', 'ux', 'db', 'go', 'r', 's3', 'k8', 'ci', 'cd', 'io',
]);

const METRIC_REGEX =
  /(?:\$[\d,.]+(?:\s?[kKmMbB])?(?:\/(?:day|wk|mo|yr|year|month))?|\b\d+(?:\.\d+)?%|\b\d+(?:,\d{3})+(?:\.\d+)?\s*(?:req\/s|rps|qps|users|accounts|events|rows|ms|s|sec|hours|hrs|days|weeks)?|\b\d+(?:\.\d+)?\s*(?:ms|sec|hours|hrs|x|×|req\/s|rps|qps|k|m|b)\b)/gi;

export function extractMetricsFromText(text: string): string[] {
  const matches = text.match(METRIC_REGEX) ?? [];
  const seen = new Set<string>();
  const results: string[] = [];
  for (const raw of matches) {
    const cleaned = raw.trim();
    const key = cleaned.toLowerCase();
    if (cleaned && !seen.has(key)) {
      seen.add(key);
      results.push(cleaned);
    }
  }
  return results;
}

export function splitSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) {
    return [];
  }
  // Protect decimal numbers (e.g. 99.98%, $2.4M, 6.4) and common abbreviations before splitting.
  const protectedText = trimmed.replace(/(\d)\.(\d)/g, '$1__DOT__$2');
  const rawParts = protectedText.split(/(?<=[.!?])\s+|\n+/);
  return rawParts
    .map((part) => part.replace(/__DOT__/g, '.').trim())
    .filter((part) => part.length > 0);
}

export function normalizeStem(token: string): string {
  const lower = token.toLowerCase().replace(/[^a-z0-9/+.-]/g, '');
  if (lower.length <= 3) {
    return lower;
  }
  if (lower.endsWith('ies') && lower.length > 5) {
    return `${lower.slice(0, -3)}y`;
  }
  if (lower.endsWith('ing') && lower.length > 6) {
    return lower.slice(0, -3);
  }
  if (lower.endsWith('ed') && lower.length > 5) {
    return lower.slice(0, -2);
  }
  if (lower.endsWith('es') && lower.length > 5 && !lower.endsWith('ses')) {
    return lower.slice(0, -2);
  }
  if (lower.endsWith('s') && !lower.endsWith('ss') && lower.length > 4) {
    return lower.slice(0, -1);
  }
  return lower;
}

export function tokenizeSignificantTerms(text: string): string[] {
  const rawTokens = text
    .toLowerCase()
    .replace(/[()[\]{}",:;!?]/g, ' ')
    .split(/\s+/);

  const terms: string[] = [];
  const seen = new Set<string>();

  for (const raw of rawTokens) {
    const cleaned = raw.replace(/^\.+|\.+$/g, '').replace(/^[-–—]+|[-–—]+$/g, '');
    if (!cleaned) {
      continue;
    }
    // Split hyphenated compounds into both compound and parts for richer matching.
    const parts = cleaned.includes('-') ? [cleaned, ...cleaned.split('-')] : [cleaned];
    for (const part of parts) {
      if (!part) {
        continue;
      }
      if (STOPWORDS.has(part)) {
        continue;
      }
      if (part.length < 3 && !SHORT_DOMAIN_TOKENS.has(part)) {
        continue;
      }
      if (/^\d+$/.test(part)) {
        continue;
      }
      const stem = normalizeStem(part);
      if (!STOPWORDS.has(stem) && !seen.has(stem)) {
        seen.add(stem);
        terms.push(stem);
      }
    }
  }
  return terms;
}

function cleanLine(line: string): string {
  return line
    .replace(/^\s*[-*•◦▪‣]+\s*/, '')
    .replace(/^\s*\d+[.)]\s*/, '')
    .trim();
}

function isHeaderOnlyLine(line: string): boolean {
  const lower = line.toLowerCase();
  if (lower.startsWith('role:') && line.length < 85) {
    return true;
  }
  if (/^(?:certifications|skills|education|coursework|achievements|summary)\s*:/i.test(line)) {
    return true;
  }
  if (/^[a-z\s/&]+:\s*$/i.test(line)) {
    return true;
  }
  if (/^(?:b\.?tech|b\.?e\.?|m\.?tech|bca|mca|b\.?sc)\b/i.test(line) && /\b(?:cgpa|backlogs?|batch|202\d)\b/i.test(line)) {
    return true;
  }
  // Skip role/tenure header lines like "Senior Software Engineer | Ledger & API Platform (2022-Present)"
  if (
    /\((?:19|20)\d{2}\s*[–-]\s*(?:present|current|(?:19|20)\d{2})\)/i.test(line) &&
    extractMetricsFromText(line).length === 0
  ) {
    return true;
  }
  const hasHeaderDelimiter =
    line.includes(' | ') || line.includes(' - ') || line.includes('—') || line.includes('–');
  if (
    line.length < 85 &&
    !line.includes('.') &&
    extractMetricsFromText(line).length === 0 &&
    hasHeaderDelimiter
  ) {
    return true;
  }
  return false;
}

function extractSubstantiveLines(text: string): string[] {
  const rawLines = text
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((line) => line.length >= 10 && !isHeaderOnlyLine(line));

  if (rawLines.length >= 2) {
    return rawLines;
  }

  // Fallback for single-paragraph custom inputs without newlines.
  const sentences = splitSentences(text).map(cleanLine).filter((s) => s.length >= 10);
  if (sentences.length > 0) {
    return sentences;
  }

  const trimmed = cleanLine(text);
  return trimmed ? [trimmed] : [];
}

const TITLE_LOWERCASE_CONNECTORS = new Set(['and', 'or', 'with', 'to', 'for', 'of', 'in', 'on', 'via']);
const LEADING_FILLER_VERBS = new Set([
  'built', 'build', 'designed', 'design', 'redesigned', 'redesign',
  'own', 'owned', 'drive', 'drove', 'lead', 'led', 'mentored', 'mentor',
  'created', 'create', 'evaluated', 'evaluate', 'analyzed', 'analyze',
  'scaled', 'scale', 'partner', 'partnered', 'write', 'wrote', 'apply', 'applied',
  'operate', 'operated', 'architect', 'architected', 'diagnosed', 'diagnose',
  'implemented', 'implement', 'align', 'aligned', 'develop', 'developed',
  'manage', 'managed', 'establish', 'established', 'maintain', 'maintained',
]);
const SKIPPED_LABEL_FILLERS = new Set([
  'a', 'an', 'the', 'closely', 'directly', 'effectively', 'separately', 'specifically',
  'clean', 'clear', 'tested', 'new', 'key', 'various',
]);
const TRAILING_DANGLING_WORDS = new Set([
  ...TITLE_LOWERCASE_CONNECTORS,
  'across',
  'into',
  'through',
  'between',
  'under',
  'around',
  'against',
  'from',
  'by',
  'as',
  'such',
  'during',
  'while',
  'where',
  'when',
  'that',
  'which',
  'using',
  'including',
  'handling',
  'tracking',
  'replacing',
  'driving',
  'cutting',
  'saving',
  'raising',
  'lifting',
  'preserving',
  'maintaining',
  'implemented',
  'built',
  'designed',
  'distributed',
  'peak',
]);
const PRESERVE_LOWERCASE_TERMS = new Set(['dbt', 'iOS', 'macOS', 'gRPC', 'p99', 'p95', 'e2e']);

function formatThemeWord(word: string, index: number): string {
  const lower = word.toLowerCase();
  if (index > 0 && TITLE_LOWERCASE_CONNECTORS.has(lower)) {
    return lower;
  }
  if (PRESERVE_LOWERCASE_TERMS.has(word) || PRESERVE_LOWERCASE_TERMS.has(lower)) {
    return word;
  }
  if (word === word.toUpperCase() && word.length >= 2) {
    return word;
  }
  if (/[A-Z].*[A-Z]/.test(word)) {
    return word;
  }
  if (word.includes('-') && !word.includes('/')) {
    return word
      .split('-')
      .map((part) => {
        if (!part) return part;
        if (part === part.toUpperCase() && part.length >= 2) return part;
        return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
      })
      .join('-');
  }
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function buildThemeLabel(line: string, fallbackIndex: number): string {
  const primaryClause = line
    .replace(/^[a-z]+\s*:\s*/i, '')
    .split(/;|\s+[|—–]\s+/)[0] ?? line;

  const cleaned = primaryClause
    .replace(/[,.;:!?()[\]{}>]+/g, ' ')
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  const trimmedWords = [...words];

  // Strip leading generic action verbs/connectors when at least 2 substantive words remain.
  while (
    trimmedWords.length > 2 &&
    (TITLE_LOWERCASE_CONNECTORS.has(trimmedWords[0]?.toLowerCase() ?? '') ||
      SKIPPED_LABEL_FILLERS.has(trimmedWords[0]?.toLowerCase() ?? '') ||
      LEADING_FILLER_VERBS.has(trimmedWords[0]?.toLowerCase() ?? ''))
  ) {
    trimmedWords.shift();
  }

  const picked: string[] = [];
  for (const word of trimmedWords) {
    const lower = word.toLowerCase();
    if (SKIPPED_LABEL_FILLERS.has(lower)) {
      continue;
    }
    if (/^\$?[\d,.]+[%kKmMbB+×x]?$/.test(word)) {
      continue;
    }
    if (picked.length === 0 && TITLE_LOWERCASE_CONNECTORS.has(lower)) {
      continue;
    }
    if (
      picked.length >= 2 &&
      (lower === 'such' || lower === 'including' || lower === 'using' || lower === 'handling')
    ) {
      break;
    }
    picked.push(word);
    const maxWords = picked.some((w) => TITLE_LOWERCASE_CONNECTORS.has(w.toLowerCase())) ? 5 : 4;
    if (picked.length >= maxWords) {
      break;
    }
  }

  while (
    picked.length > 1 &&
    TRAILING_DANGLING_WORDS.has(picked[picked.length - 1]?.toLowerCase() ?? '')
  ) {
    picked.pop();
  }

  const finalWords = picked.length > 0 ? picked : words.slice(0, 4);
  if (finalWords.length === 0) {
    return `Requirement ${fallbackIndex + 1}`;
  }

  return finalWords.map((word, index) => formatThemeWord(word, index)).join(' ');
}

function hashText(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).slice(0, 6);
}

interface LineMatch {
  jdLine: string;
  jdTerms: string[];
  bestResumeLine: string | null;
  bestResumeIndex: number;
  sharedTerms: string[];
  score: number;
}

function scoreLineMatch(jdTerms: string[], resumeTerms: string[]): { shared: string[]; score: number } {
  if (jdTerms.length === 0 || resumeTerms.length === 0) {
    return { shared: [], score: 0 };
  }
  const resumeSet = new Set(resumeTerms);
  const shared = jdTerms.filter((term) => resumeSet.has(term));
  const jdCoverage = shared.length / Math.max(1, Math.min(jdTerms.length, 6));
  const minRequiredShared = jdTerms.length <= 2 ? 1 : 2;
  if (shared.length < minRequiredShared) {
    return { shared, score: shared.length * 0.12 };
  }
  return { shared, score: jdCoverage };
}

function roundModifierLabel(roundType: InterviewRoundType, seniority: CandidateSeniority): string {
  const seniorityText =
    seniority === 'staff-lead'
      ? 'cross-team architectural scope and org-level trade-offs'
      : seniority === 'mid-senior'
        ? 'system constraints, ownership, and measurable trade-offs'
        : 'execution rigor, debugging steps, and verified outcomes';

  if (roundType === 'behavioral') {
    return `stakeholder alignment, conflict resolution, and ${seniorityText}`;
  }
  if (roundType === 'managerial') {
    return `team prioritization, delegation, and ${seniorityText}`;
  }
  return `failure modes, bottlenecks, and ${seniorityText}`;
}

export function createLocalGapAnalyzer(): IGapAnalyzerService {
  return {
    async analyzeProfile(profile: CandidateProfile): Promise<GapMatrix> {
      const resumeLines = extractSubstantiveLines(profile.resumeText);
      const jdLines = extractSubstantiveLines(profile.jobDescriptionText);
      const resumeTermLists = resumeLines.map((line) => tokenizeSignificantTerms(line));
      const usedResumeIndices = new Set<number>();

      const items: GapItem[] = [];
      const lineMatches: LineMatch[] = jdLines.map((jdLine) => {
        const jdTerms = tokenizeSignificantTerms(jdLine);
        let bestResumeLine: string | null = null;
        let bestResumeIndex = -1;
        let bestShared: string[] = [];
        let bestScore = 0;

        resumeTermLists.forEach((rTerms, idx) => {
          const { shared, score } = scoreLineMatch(jdTerms, rTerms);
          if (score > bestScore) {
            bestScore = score;
            bestShared = shared;
            bestResumeLine = resumeLines[idx] ?? null;
            bestResumeIndex = idx;
          }
        });

        return {
          jdLine,
          jdTerms,
          bestResumeLine,
          bestResumeIndex,
          sharedTerms: bestShared,
          score: bestScore,
        };
      });

      const MATCH_THRESHOLD = 0.28;

      lineMatches.forEach((match, idx) => {
        const theme = buildThemeLabel(match.jdLine, idx);
        if (match.score >= MATCH_THRESHOLD && match.bestResumeLine) {
          usedResumeIndices.add(match.bestResumeIndex);
          const resumeMetrics = extractMetricsFromText(match.bestResumeLine);
          items.push({
            id: `gap-matched-${idx + 1}`,
            category: 'matched-evidence',
            skillOrTheme: theme,
            resumeEvidence: match.bestResumeLine,
            jdRequirement: match.jdLine,
            probeAngle:
              resumeMetrics.length > 0
                ? `Verify personal ownership behind ${resumeMetrics[0]} and test depth against "${theme}".`
                : `Probe concrete implementation details and measurable outcomes for "${theme}".`,
          });
        } else {
          items.push({
            id: `gap-missing-${idx + 1}`,
            category: 'missing-jd-requirement',
            skillOrTheme: theme,
            resumeEvidence: null,
            jdRequirement: match.jdLine,
            probeAngle: `Resume lacks direct evidence for "${theme}"; test transferable mechanics and first-principles plan.`,
          });
        }
      });

      // Surface high-signal resume bullets (especially metric-bearing ones) not foregrounded in matched JD items.
      resumeLines.forEach((rLine, idx) => {
        if (usedResumeIndices.has(idx)) {
          return;
        }
        const metrics = extractMetricsFromText(rLine);
        const theme = buildThemeLabel(rLine, idx);
        items.push({
          id: `gap-under-${idx + 1}`,
          category: 'under-leveraged-resume',
          skillOrTheme: theme,
          resumeEvidence: rLine,
          jdRequirement:
            jdLines[0] ?? `Core ${profile.roleTitle || 'role'} impact & execution bar`,
          probeAngle:
            metrics.length > 0
              ? `Strong resume metric (${metrics[0]}) sits outside primary JD keywords; coach candidate to connect it to role impact.`
              : `Unexplored resume project around "${theme}"; surface concrete scope and before/after impact.`,
        });
      });

      // Guarantee at least one under-leveraged item when resume has multiple lines and every line matched.
      const hasUnderLeveraged = items.some((i) => i.category === 'under-leveraged-resume');
      if (!hasUnderLeveraged && resumeLines.length > 1) {
        const metricResumeLine =
          resumeLines.find((line) => extractMetricsFromText(line).length > 0) ??
          resumeLines[resumeLines.length - 1]!;
        const metrics = extractMetricsFromText(metricResumeLine);
        const theme = buildThemeLabel(metricResumeLine, resumeLines.length - 1);
        items.push({
          id: `gap-under-extra`,
          category: 'under-leveraged-resume',
          skillOrTheme: theme,
          resumeEvidence: metricResumeLine,
          jdRequirement: jdLines[jdLines.length - 1] ?? `Role impact for ${profile.roleTitle}`,
          probeAngle:
            metrics.length > 0
              ? `Ensure your ${metrics[0]} outcome is explicitly tied to the target role's priorities.`
              : `Connect "${theme}" directly to measurable business or reliability outcomes.`,
        });
      }

      const matchedItems = items.filter((i) => i.category === 'matched-evidence');
      const missingItems = items.filter((i) => i.category === 'missing-jd-requirement');
      const underLeveragedItems = items.filter((i) => i.category === 'under-leveraged-resume');

      const totalJdCount = Math.max(1, jdLines.length);
      const partialCredit = lineMatches.reduce(
        (sum, m) => sum + (m.score < MATCH_THRESHOLD && m.sharedTerms.length > 0 ? 0.25 : 0),
        0
      );
      const rawCoverage =
        jdLines.length === 0 || resumeLines.length === 0
          ? 0
          : Math.round(((matchedItems.length + partialCredit) / totalJdCount) * 100);
      const matchCoveragePercent =
        rawCoverage === 0 ? 0 : Math.max(12, Math.min(96, rawCoverage));

      const defaultAnchor =
        resumeLines[0] ?? 'Resume context provided in workbench (add bullet metrics for sharper anchors).';

      // Build 3 tailored questions grounded in actual extracted themes and resume anchors.
      const q1Target = missingItems[0] ?? matchedItems[0] ?? items[0];
      const q1Anchor =
        matchedItems[0]?.resumeEvidence ??
        underLeveragedItems[0]?.resumeEvidence ??
        defaultAnchor;

      const q2Target = underLeveragedItems[0] ?? matchedItems[1] ?? matchedItems[0] ?? items[0];
      const q2Anchor = q2Target?.resumeEvidence ?? defaultAnchor;
      const q2Metrics = extractMetricsFromText(q2Anchor);

      const q3Target = missingItems[1] ?? matchedItems[matchedItems.length - 1] ?? items[0];
      const q3Anchor =
        matchedItems[matchedItems.length - 1]?.resumeEvidence ??
        underLeveragedItems[0]?.resumeEvidence ??
        defaultAnchor;

      const matrixSeed = hashText(`${profile.roleTitle}|${profile.resumeText}|${profile.jobDescriptionText}`);
      const roundLens = roundModifierLabel(profile.roundType, profile.seniority);

      const roadmap: InterviewQuestion[] = [
        {
          id: `q-1-${matrixSeed}`,
          order: 1,
          prompt:
            q1Target?.category === 'missing-jd-requirement'
              ? `The target JD calls for "${q1Target.jdRequirement}", which isn't explicit on your resume. Drawing from your work (${q1Anchor}), how would you design and validate that capability in your first 60 days?`
              : `Walk me through how your experience in "${q1Target?.skillOrTheme ?? profile.roleTitle}" prepares you for "${q1Target?.jdRequirement ?? profile.roleTitle}". What concrete constraints did you handle?`,
          rationale:
            q1Target?.category === 'missing-jd-requirement'
              ? `Targets a primary Resume-vs-JD gap ("${q1Target.skillOrTheme}") so you practice bridging adjacent experience without hand-waving.`
              : `Verifies depth on the highest-priority JD requirement ("${q1Target?.skillOrTheme ?? 'core requirement'}").`,
          targetGapId: q1Target?.id ?? 'gap-1',
          expectedMetricsHint:
            q1Target?.category === 'missing-jd-requirement'
              ? `State concrete target thresholds (SLA, latency, conversion %, or error budget) and the first verification metric you would instrument.`
              : `Cite baseline-to-result metrics and personal decision ownership.`,
          resumeAnchorSnippet: q1Anchor,
        },
        {
          id: `q-2-${matrixSeed}`,
          order: 2,
          prompt: `Tell me about the work behind "${q2Target?.skillOrTheme ?? 'your key resume project'}". What was broken or underperforming when you started, what specific decision did you personally own, and what changed measurably afterward?`,
          rationale:
            q2Target?.category === 'under-leveraged-resume'
              ? `Surfaces an under-leveraged resume achievement ("${q2Target.skillOrTheme}") that carries concrete proof interviewers will expect you to quantify.`
              : `Tests whether you recall and defend your strongest resume evidence under follow-up scrutiny.`,
          targetGapId: q2Target?.id ?? 'gap-2',
          expectedMetricsHint:
            q2Metrics.length > 0
              ? `Anchor your outcome with verifiable numbers from your resume (such as ${q2Metrics.slice(0, 2).join(', ')}) and name the trade-off.`
              : `Quantify the before-and-after delta (%, time saved, revenue, or reliability) and state what you owned individually.`,
          resumeAnchorSnippet: q2Anchor,
        },
        {
          id: `q-3-${matrixSeed}`,
          order: 3,
          prompt:
            profile.roundType === 'behavioral'
              ? `Describe a high-stakes disagreement or pivot around "${q3Target?.skillOrTheme ?? profile.roleTitle}" (${profile.seniority}). How did you align skeptical stakeholders and measure whether your call was right?`
              : profile.roundType === 'managerial'
                ? `How would you structure team ownership, quality bars, and delivery trade-offs for "${q3Target?.skillOrTheme ?? profile.roleTitle}" at a ${profile.seniority} level when deadlines and reliability collide?`
                : `Looking at "${q3Target?.jdRequirement ?? profile.roleTitle}", walk through an architectural or analytical trade-off you made: what alternative did you reject, and what failure mode kept you up at night?`,
          rationale: `Calibrated for a ${profile.seniority} ${profile.roundType} round, probing ${roundLens}.`,
          targetGapId: q3Target?.id ?? 'gap-3',
          expectedMetricsHint: `Explicitly contrast two alternatives, state the downside you accepted, and tie the decision to a measurable outcome.`,
          resumeAnchorSnippet: q3Anchor,
        },
      ];

      return {
        id: `matrix-${matrixSeed}`,
        createdAt: new Date().toISOString(),
        roleTitle: profile.roleTitle || 'Target Role',
        matchCoveragePercent,
        matchedCount: matchedItems.length,
        missingCount: missingItems.length,
        underLeveragedCount: underLeveragedItems.length,
        items,
        roadmap,
      };
    },
  };
}

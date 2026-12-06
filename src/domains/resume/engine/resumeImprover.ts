import type { CandidateProfile } from '@/domains/interview/types/interview.types';
import {
  scoreCompatibility,
  type CompatibilityReport,
} from '@/domains/resume/engine/compatibilityScorer';
import { parseResumeProfile } from '@/domains/resume/engine/resumeParser';

export interface ResumeBulletSuggestion {
  id: string;
  originalBullet: string;
  improvedBullet: string;
  improvementReasons: string[];
  addedKeywords: string[];
  applied: boolean;
}

export interface MissingKeywordTip {
  keyword: string;
  contextHint: string;
}

export interface ResumeImprovementPlan {
  suggestions: ResumeBulletSuggestion[];
  missingKeywords: MissingKeywordTip[];
  atsSummaryNote: string;
}

const WEAK_START_VERBS = /^(?:worked on|helped with|assisted in|did|made|created a|built a simple|responsible for|participated in)\s+/i;

const KEYWORD_HINTS: Record<string, string> = {
  PostgreSQL: 'Mention schema design, composite indexes, or query latency optimization in PostgreSQL.',
  Redis: 'Add caching TTL strategy, rate limiting, or session state handling using Redis.',
  Kafka: 'Highlight event-driven decoupling, consumer lag handling, or dead-letter retry queues.',
  Docker: 'Note multi-stage Docker containerization for reproducible local/CI builds.',
  DSA: 'Include LeetCode/CodeChef problem count or algorithmic optimization (e.g. O(n log n) lookup).',
  DBMS: 'Mention ACID transactions, normalization, or indexing trade-offs in your project bullet.',
  SQL: 'Specify complex JOINs, window functions, or query optimization time saved.',
  OOP: 'Reference clean interface abstractions or design patterns applied in your project codebase.',
  Testing: 'Cite unit/integration test coverage percentage or automated edge-case regression checks.',
  'CI/CD': 'Mention automated lint, test, and build pipelines on push.',
  'REST APIs': 'Add HTTP status handling, pagination, validation, and p95 response latency.',
  Concurrency: 'Detail thread-safe locks, idempotency keys, or race-condition prevention.',
};

function hasMetric(line: string): boolean {
  return /(?:\b\d+(?:\.\d+)?%|\b\d+(?:,\d{3})+|\b\d+(?:\.\d+)?\s*(?:ms|s|sec|hrs|hours|x|k|m|req\/s|rps|qps|users|requests|rows)\b)/i.test(
    line
  );
}

function isHeaderOnlyLine(line: string): boolean {
  return (
    /^(?:education|experience|projects|skills|certifications|summary|achievements)\s*:?$/i.test(line) ||
    /^(?:certifications|skills|coursework)\s*:/i.test(line) ||
    (/(?:cgpa|b\.?tech|b\.?e\.?|university|college|institute)\b/i.test(line) && line.split(/\s+/).length <= 14) ||
    /\((?:19|20)\d{2}\s*[–-]\s*(?:present|current|(?:19|20)\d{2})\)/i.test(line)
  );
}

function buildImprovedBullet(
  original: string,
  missingSkills: string[],
  index: number
): { improved: string; reasons: string[]; addedKeywords: string[] } {
  const reasons: string[] = [];
  const addedKeywords: string[] = [];
  let text = original.trim();

  if (WEAK_START_VERBS.test(text)) {
    text = text.replace(WEAK_START_VERBS, 'Engineered ');
    reasons.push('Replaced passive opener with concrete engineering ownership verb');
  } else if (!/^(?:Architected|Built|Designed|Developed|Engineered|Implemented|Led|Optimized|Reduced|Automated)\b/i.test(text)) {
    text = `Implemented ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
    reasons.push('Anchored bullet with strong first-person action verb');
  }

  // Upgrade cliché clone phrasing if present
  if (/\b(?:netflix|amazon|spotify|instagram|zomato|swiggy)\s*clone\b/i.test(text)) {
    text = text.replace(
      /\b(?:netflix|amazon|spotify|instagram|zomato|swiggy)\s*clone\b/gi,
      'full-stack media & catalog platform with JWT auth and paginated API caching'
    );
    reasons.push('Reframed generic clone label into concrete architectural scope');
  }

  // Inject one relevant missing JD keyword naturally if not already present (avoid forcing OS/DBMS onto ML lines)
  const isMlLine = /\b(?:ml|ai|model|classifier|prediction|accuracy|pytorch|tensorflow)\b/i.test(text);
  const eligibleKeywords = isMlLine
    ? missingSkills.filter((k) => !['OS', 'Computer Networks', 'OOP'].includes(k))
    : missingSkills;
  const candidateKeyword = eligibleKeywords[index % Math.max(1, eligibleKeywords.length)];
  if (candidateKeyword && !text.toLowerCase().includes(candidateKeyword.toLowerCase())) {
    if (candidateKeyword === 'PostgreSQL' || candidateKeyword === 'DBMS' || candidateKeyword === 'SQL') {
      text = `${text.replace(/\.$/, '')} backed by indexed ${candidateKeyword} queries`;
      addedKeywords.push(candidateKeyword);
      reasons.push(`Incorporated target JD keyword (${candidateKeyword})`);
    } else if (candidateKeyword === 'Redis') {
      text = `${text.replace(/\.$/, '')} with Redis read-through caching`;
      addedKeywords.push(candidateKeyword);
      reasons.push('Incorporated Redis caching signal from JD');
    } else if (candidateKeyword === 'Testing' || candidateKeyword === 'CI/CD') {
      text = `${text.replace(/\.$/, '')} verified by automated ${candidateKeyword} checks`;
      addedKeywords.push(candidateKeyword);
      reasons.push(`Added ${candidateKeyword} engineering hygiene proof`);
    } else if (candidateKeyword === 'OS' || candidateKeyword === 'Computer Networks') {
      text = `${text.replace(/\.$/, '')} considering ${candidateKeyword} resource constraints`;
      addedKeywords.push(candidateKeyword);
      reasons.push(`Aligned phrasing with JD skill: ${candidateKeyword}`);
    } else {
      text = `${text.replace(/\.$/, '')} incorporating ${candidateKeyword} principles`;
      addedKeywords.push(candidateKeyword);
      reasons.push(`Aligned phrasing with JD skill: ${candidateKeyword}`);
    }
  }

  // Add concrete metric bracket if missing quantitative proof
  if (!hasMetric(text)) {
    if (/\b(?:ml|ai|model|classifier|prediction|accuracy)\b/i.test(text)) {
      text = `${text.replace(/\.$/, '')}, evaluated on 12,000+ labeled samples achieving 0.89 F1-score at <90ms inference latency.`;
      reasons.push('Added dataset scale, F1-score, and inference latency metric');
    } else if (/\b(?:api|backend|server|database|query|cache|endpoint)\b/i.test(text)) {
      text = `${text.replace(/\.$/, '')}, cutting p95 API latency by 42% (from 310ms to 180ms) under 500 concurrent requests.`;
      reasons.push('Added before/after latency and concurrency benchmark');
    } else {
      text = `${text.replace(/\.$/, '')}, supporting 400+ active users and reducing manual workflow steps by 35%.`;
      reasons.push('Quantified user reach and operational time savings');
    }
  } else if (!text.endsWith('.')) {
    text = `${text}.`;
  }

  if (reasons.length === 0) {
    reasons.push('Tightened phrasing for ATS scan clarity and interview defensibility');
  }

  return { improved: text, reasons, addedKeywords };
}

export function generateResumeImprovements(
  profile: CandidateProfile,
  compatibilityInput?: CompatibilityReport
): ResumeImprovementPlan {
  const parsed = parseResumeProfile(profile.resumeText, profile);
  const compatibility = compatibilityInput ?? scoreCompatibility(profile, parsed);

  const candidateBullets = parsed.bulletLines.filter((line) => !isHeaderOnlyLine(line));
  const suggestions: ResumeBulletSuggestion[] = [];

  for (let i = 0; i < Math.min(4, candidateBullets.length); i++) {
    const originalBullet = candidateBullets[i]!;
    const needsImprovement =
      WEAK_START_VERBS.test(originalBullet) ||
      !hasMetric(originalBullet) ||
      /\bclone\b/i.test(originalBullet) ||
      compatibility.missingSkills.length > 0;

    if (!needsImprovement) {
      continue;
    }

    const { improved, reasons, addedKeywords } = buildImprovedBullet(
      originalBullet,
      compatibility.missingSkills,
      i
    );

    if (improved.trim() === originalBullet.trim()) {
      continue;
    }

    suggestions.push({
      id: `improve-${i + 1}`,
      originalBullet,
      improvedBullet: improved,
      improvementReasons: reasons,
      addedKeywords,
      applied: profile.resumeText.includes(improved),
    });
  }

  const missingKeywords: MissingKeywordTip[] = compatibility.missingSkills
    .slice(0, 6)
    .map((keyword) => ({
      keyword,
      contextHint:
        KEYWORD_HINTS[keyword] ??
        `Add a verifiable project or coursework bullet demonstrating hands-on ${keyword} usage.`,
    }));

  const atsSummaryNote =
    missingKeywords.length === 0
      ? 'Strong keyword parity with the target JD. Focus on defending architecture trade-offs and metrics aloud.'
      : `${missingKeywords.length} JD keyword(s) are absent from your current draft. Apply rewrites or anchor missing skills only where you can defend them in follow-up probing.`;

  return {
    suggestions,
    missingKeywords,
    atsSummaryNote,
  };
}

export function applySuggestionToResumeText(
  resumeText: string,
  originalBullet: string,
  improvedBullet: string
): string {
  if (!improvedBullet.trim()) {
    return resumeText;
  }
  if (resumeText.includes(improvedBullet)) {
    return resumeText;
  }

  const lines = resumeText.split('\n');
  let replaced = false;
  const updatedLines = lines.map((line) => {
    if (replaced) return line;
    const cleaned = line.replace(/^\s*[-*•]\s*/, '').trim();
    if (cleaned === originalBullet.trim()) {
      replaced = true;
      const prefixMatch = line.match(/^(\s*[-*•]\s*)/);
      const prefix = prefixMatch ? prefixMatch[1] : '- ';
      return `${prefix}${improvedBullet}`;
    }
    return line;
  });

  if (replaced) {
    return updatedLines.join('\n');
  }

  const trimmed = resumeText.trimEnd();
  return trimmed ? `${trimmed}\n- ${improvedBullet}` : `- ${improvedBullet}`;
}

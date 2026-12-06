import type { CandidateProfile } from '@/domains/interview/types/interview.types';
import {
  parseResumeProfile,
  type ParsedResumeProfile,
} from '@/domains/resume/engine/resumeParser';

export type CredibilityFlagCategory =
  | 'toy-crud-clone'
  | 'unverified-ai-ml'
  | 'missing-ownership'
  | 'unquantified-impact'
  | 'branch-switch-probe'
  | 'certificate-padding';

export interface CredibilityFlag {
  id: string;
  severity: 'high' | 'medium' | 'watch';
  category: CredibilityFlagCategory;
  title: string;
  excerpt: string;
  whyFlagged: string;
  interviewerQuestion: string;
  howToDefend: string;
}

export interface ClaimCredibilityReport {
  credibilityScore: number;
  highRiskCount: number;
  mediumRiskCount: number;
  flags: CredibilityFlag[];
  branchSwitchSummary: string | null;
}

const TOY_CLONE_REGEX =
  /\b(?:netflix\s*clone|amazon\s*clone|spotify\s*clone|instagram\s*clone|uber\s*clone|zomato\s*clone|swiggy\s*clone|to-?do\s*(?:app|list)|weather\s*app|calculator\s*app|basic\s*crud|simple\s*blog)\b/i;

const AI_CLAIM_REGEX =
  /\b(?:built\s+(?:an?\s+)?(?:ai|ml|machine learning|deep learning)\s*model|ai\s*chatbot|trained\s+(?:a\s+)?model|9[5-9](?:\.\d+)?%\s*accuracy|100%\s*accuracy|using\s+chatgpt\s+api)\b/i;

const AI_EVIDENCE_REGEX =
  /\b(?:dataset|rows|samples|f1|precision|recall|auc|rmse|confusion matrix|baseline|cross-validation|latency|token)\b/i;

const COLLECTIVE_OR_PASSIVE_REGEX =
  /^(?:worked on|helped with|assisted in|part of a team|collaborated on|we built|we developed|our team)\b/i;

const VAGUE_IMPACT_REGEX =
  /\b(?:improved performance|scalable|high performance|fast api|optimized queries|better user experience|efficiently|responsive ui)\b/i;

const METRIC_REGEX =
  /(?:\b\d+(?:\.\d+)?%|\b\d+(?:,\d{3})+|\b\d+(?:\.\d+)?\s*(?:ms|s|sec|hrs|hours|x|k|m|req\/s|rps|qps|users|requests|rows)\b)/i;

export function checkClaimCredibility(
  profile: CandidateProfile,
  parsedInput?: ParsedResumeProfile
): ClaimCredibilityReport {
  const parsed = parsedInput ?? parseResumeProfile(profile.resumeText, profile);
  const flags: CredibilityFlag[] = [];
  let idx = 1;

  for (const line of parsed.bulletLines) {
    if (TOY_CLONE_REGEX.test(line)) {
      flags.push({
        id: `cred-${idx++}`,
        severity: 'high',
        category: 'toy-crud-clone',
        title: 'Cliché Clone / Toy CRUD Project Detected',
        excerpt: line,
        whyFlagged:
          'Interviewers see hundreds of identical tutorial clones. Without non-trivial backend constraints, they assume copy-pasted code.',
        interviewerQuestion:
          'What specific concurrency, caching, or state-management problem did you solve here beyond standard tutorial CRUD routes?',
        howToDefend:
          'Rename around the engineering problem solved (e.g., JWT refresh rotation, rate limiting, optimistic UI) and state one concrete bottleneck you fixed.',
      });
    }

    if (AI_CLAIM_REGEX.test(line) && !AI_EVIDENCE_REGEX.test(line)) {
      flags.push({
        id: `cred-${idx++}`,
        severity: 'high',
        category: 'unverified-ai-ml',
        title: 'Unverified AI / Accuracy Claim Without Dataset or Eval Metrics',
        excerpt: line,
        whyFlagged:
          'Claiming an AI/ML model or 98%+ accuracy without dataset size, class balance, or baseline comparison triggers immediate scepticism.',
        interviewerQuestion:
          'How many rows were in your train/validation split, what was your naive baseline, and how did you prevent data leakage?',
        howToDefend:
          'Specify exact dataset size, train/test split, precision/recall or F1 alongside accuracy, and inference latency.',
      });
    }

    if (COLLECTIVE_OR_PASSIVE_REGEX.test(line)) {
      flags.push({
        id: `cred-${idx++}`,
        severity: 'medium',
        category: 'missing-ownership',
        title: 'Unclear Individual Ownership ("Worked on / Assisted / We")',
        excerpt: line,
        whyFlagged:
          'Campus team projects often hide who wrote the core logic versus who prepared the slides.',
        interviewerQuestion:
          'Which exact module, schema, or API endpoint in this project did you personally design and debug from scratch?',
        howToDefend:
          'Lead with a first-person ownership verb (Architected, Implemented, Debugged) and isolate your module boundary.',
      });
    }

    if (VAGUE_IMPACT_REGEX.test(line) && !METRIC_REGEX.test(line)) {
      flags.push({
        id: `cred-${idx++}`,
        severity: 'medium',
        category: 'unquantified-impact',
        title: 'Unquantified Performance / Scale Claim',
        excerpt: line,
        whyFlagged:
          'Phrases like "improved performance" or "scalable" without before/after numbers fail technical bar-raiser scrutiny.',
        interviewerQuestion:
          'How did you measure that performance gain, and what were the exact before and after numbers under load?',
        howToDefend:
          'Attach a concrete measurement: p95 latency reduction, SQL query time drop, bundle size delta, or concurrent request count.',
      });
    }
  }

  // Branch switch probe for ECE / EEE / MECH / CIVIL targeting software/product roles
  let branchSwitchSummary: string | null = null;
  const isNonCsBranch = Boolean(
    parsed.branch && ['ECE', 'EEE', 'MECH', 'CIVIL'].includes(parsed.branch)
  );
  const targetsSoftware = /\b(?:software|sde|backend|frontend|full[- ]stack|developer|engineer|data|product)\b/i.test(
    `${profile.roleTitle} ${profile.jobDescriptionText}`
  );

  if (isNonCsBranch && targetsSoftware) {
    branchSwitchSummary = `${parsed.branch} candidate targeting a software/product role. Panels will probe core CS depth (DBMS, OS, Networks) and transition intent.`;
    const hasCoreCs =
      parsed.techStackTokens.includes('DBMS') &&
      (parsed.techStackTokens.includes('OS') || parsed.techStackTokens.includes('Computer Networks'));

    flags.push({
      id: `cred-${idx++}`,
      severity: hasCoreCs ? 'watch' : 'high',
      category: 'branch-switch-probe',
      title: `${parsed.branch}-to-SWE Branch Switch Verification`,
      excerpt: `Branch: ${parsed.branch} | Target: ${profile.roleTitle}`,
      whyFlagged: hasCoreCs
        ? 'Even with CS electives listed, interviewers test whether your non-CS degree left gaps in OS/DBMS internals.'
        : 'Resume lacks explicit OS, DBMS, or Computer Networks proof while switching from a core engineering branch.',
      interviewerQuestion:
        `Coming from ${parsed.branch}, what drew you to software engineering, and how do database transactions and OS process scheduling work under the hood?`,
      howToDefend:
        'Connect one core-branch debugging habit (state machines, signal timing, hardware constraints) to software systems, and back it with solid DBMS/OS fundamentals.',
    });
  }

  // Certification padding check
  if (parsed.certifications.length >= 3 && parsed.academicProjects.length <= 1 && parsed.internships.length === 0) {
    flags.push({
      id: `cred-${idx++}`,
      severity: 'watch',
      category: 'certificate-padding',
      title: 'High Certificate-to-Project Ratio',
      excerpt: `Certifications listed: ${parsed.certifications.join(', ')}`,
      whyFlagged:
        'Listing multiple course certificates without deployed code or measurable projects signals passive learning.',
      interviewerQuestion:
        'Which single concept from your certifications did you apply in a live repository without following a step-by-step course?',
      howToDefend:
        'Condense MOOCs to one line and expand two real projects with architecture choices and trade-offs.',
    });
  }

  const highRiskCount = flags.filter((f) => f.severity === 'high').length;
  const mediumRiskCount = flags.filter((f) => f.severity === 'medium').length;
  const watchCount = flags.filter((f) => f.severity === 'watch').length;

  const rawScore = 94 - highRiskCount * 18 - mediumRiskCount * 10 - watchCount * 5;
  const credibilityScore = Math.max(18, Math.min(98, rawScore));

  return {
    credibilityScore,
    highRiskCount,
    mediumRiskCount,
    flags,
    branchSwitchSummary,
  };
}

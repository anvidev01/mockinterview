import type { CandidateProfile } from '@/domains/interview/types/interview.types';

export type CgpaBand = '<6.5' | '6.5-7.5' | '7.5-8.5' | '8.5+';

export type EngineeringBranch =
  | 'CSE'
  | 'IT'
  | 'ECE'
  | 'EEE'
  | 'MECH'
  | 'CIVIL'
  | 'AI-DS'
  | 'OTHER';

export interface ParsedCgpaInfo {
  raw: string;
  normalizedTenScale: number;
  isPercentage: boolean;
  band: CgpaBand;
}

export interface ParsedProjectItem {
  title: string;
  rawBullet: string;
  techTokens: string[];
  hasMetrics: boolean;
}

export interface ParsedInternshipItem {
  roleOrOrg: string;
  rawBullet: string;
  durationHint: string | null;
  hasMetrics: boolean;
}

export interface ParsedResumeProfile {
  cgpa: ParsedCgpaInfo | null;
  effectiveCgpaBand: CgpaBand | null;
  branch: EngineeringBranch | null;
  activeBacklogs: boolean;
  graduationYear: string | null;
  academicProjects: ParsedProjectItem[];
  internships: ParsedInternshipItem[];
  certifications: string[];
  techStackTokens: string[];
  bulletLines: string[];
  wordCount: number;
}

const KNOWN_TECH_TOKENS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bjava\b/i, label: 'Java' },
  { pattern: /\bpython\b/i, label: 'Python' },
  { pattern: /\b(?:c\+\+|cpp)\b/i, label: 'C++' },
  { pattern: /\b(?:javascript|js)\b/i, label: 'JavaScript' },
  { pattern: /\b(?:typescript|ts)\b/i, label: 'TypeScript' },
  { pattern: /\b(?:golang|\bgo\b)\b/i, label: 'Go' },
  { pattern: /\bsql\b/i, label: 'SQL' },
  { pattern: /\bpostgresql|postgres\b/i, label: 'PostgreSQL' },
  { pattern: /\bmysql\b/i, label: 'MySQL' },
  { pattern: /\bmongodb|mongo\b/i, label: 'MongoDB' },
  { pattern: /\bredis\b/i, label: 'Redis' },
  { pattern: /\bkafka\b/i, label: 'Kafka' },
  { pattern: /\breact(?:\.js)?\b/i, label: 'React' },
  { pattern: /\bnext(?:\.js)?\b/i, label: 'Next.js' },
  { pattern: /\bnode(?:\.js)?\b/i, label: 'Node.js' },
  { pattern: /\bexpress(?:\.js)?\b/i, label: 'Express' },
  { pattern: /\bspring\s*boot\b/i, label: 'Spring Boot' },
  { pattern: /\bdjango\b/i, label: 'Django' },
  { pattern: /\bfastapi\b/i, label: 'FastAPI' },
  { pattern: /\bdocker\b/i, label: 'Docker' },
  { pattern: /\bkubernetes|k8s\b/i, label: 'Kubernetes' },
  { pattern: /\baws\b/i, label: 'AWS' },
  { pattern: /\bazure\b/i, label: 'Azure' },
  { pattern: /\bgcp|google cloud\b/i, label: 'GCP' },
  { pattern: /\bgit\b/i, label: 'Git' },
  { pattern: /\brest(?:\s*api)?s?\b/i, label: 'REST APIs' },
  { pattern: /\bgraphql\b/i, label: 'GraphQL' },
  { pattern: /\bdsa|data structures\b/i, label: 'DSA' },
  { pattern: /\bdbms\b/i, label: 'DBMS' },
  { pattern: /\boops?\b/i, label: 'OOP' },
  { pattern: /\bos|operating systems\b/i, label: 'OS' },
  { pattern: /\bcomputer networks|cn\b/i, label: 'Computer Networks' },
  { pattern: /\bsystem design\b/i, label: 'System Design' },
  { pattern: /\bpytorch\b/i, label: 'PyTorch' },
  { pattern: /\btensorflow\b/i, label: 'TensorFlow' },
  { pattern: /\bscikit-learn|sklearn\b/i, label: 'scikit-learn' },
  { pattern: /\btailwind\b/i, label: 'Tailwind CSS' },
  { pattern: /\bverilog|vhdl|fpga|embedded|stm32|rtos|arduino\b/i, label: 'Embedded / VLSI' },
];

const CERTIFICATION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\baws\s+certified[^\n,;.]*/i, label: 'AWS Certified' },
  { pattern: /\bazure\s+(?:fundamentals|developer|administrator|az-\d+)[^\n,;.]*/i, label: 'Microsoft Azure' },
  { pattern: /\bnptel[^\n,;.]*/i, label: 'NPTEL Certification' },
  { pattern: /\boracle\s+certified[^\n,;.]*/i, label: 'Oracle Certified' },
  { pattern: /\bsmart india hackathon|sih\b/i, label: 'Smart India Hackathon' },
  { pattern: /\bicpc\b/i, label: 'ICPC' },
  { pattern: /\bleetcode\b[^\n,;.]*/i, label: 'LeetCode Problem Solving' },
  { pattern: /\bcodechef\b[^\n,;.]*/i, label: 'CodeChef' },
  { pattern: /\bcodeforces\b[^\n,;.]*/i, label: 'Codeforces' },
  { pattern: /\bcoursera\b[^\n,;.]*/i, label: 'Coursera' },
  { pattern: /\budemy\b[^\n,;.]*/i, label: 'Udemy' },
  { pattern: /\bgate\b(?:\s+\d{4})?/i, label: 'GATE' },
];

const METRIC_CHECK_REGEX =
  /(?:\b\d+(?:\.\d+)?%|\b\d+(?:,\d{3})+|\b\d+(?:\.\d+)?\s*(?:ms|s|sec|hrs|hours|x|k|m|lpa|req\/s|rps|qps|users|requests|records|rows|queries)\b|INR\s*[\d,.]+|\$[\d,.]+)/i;

export function scoreToCgpaBand(tenScale: number): CgpaBand {
  if (tenScale >= 8.5) return '8.5+';
  if (tenScale >= 7.5) return '7.5-8.5';
  if (tenScale >= 6.5) return '6.5-7.5';
  return '<6.5';
}

export function extractCgpaInfo(text: string): ParsedCgpaInfo | null {
  // Match "8.4 CGPA", "CGPA: 8.4/10", "CGPA 8.42", "GPA: 8.1"
  const cgpaBefore = text.match(/\b(\d(?:\.\d{1,2})?)\s*(?:\/\s*10\s*)?(?:cgpa|gpa)\b/i);
  const cgpaAfter = text.match(/\b(?:cgpa|gpa)\s*[:=-]?\s*(\d(?:\.\d{1,2})?)(?:\s*\/\s*10)?\b/i);
  const cgpaMatch = cgpaBefore ?? cgpaAfter;

  if (cgpaMatch?.[1]) {
    const val = Number.parseFloat(cgpaMatch[1]);
    if (!Number.isNaN(val) && val > 0 && val <= 10) {
      const rounded = Math.round(val * 100) / 100;
      return {
        raw: cgpaMatch[0].trim(),
        normalizedTenScale: rounded,
        isPercentage: false,
        band: scoreToCgpaBand(rounded),
      };
    }
  }

  // Match percentage in academic context e.g. "84%", "84.5% B.Tech", "Percentage: 82.4%"
  const pctMatch =
    text.match(/\b(?:b\.?tech|b\.?e\.?|degree|aggregate|academic|percentage|score)\b[^.\n]{0,30}?(\d{2}(?:\.\d{1,2})?)\s*%/i) ??
    text.match(/\b(\d{2}(?:\.\d{1,2})?)\s*%\s*(?:aggregate|b\.?tech|b\.?e\.?|overall|cgpa)\b/i);

  if (pctMatch?.[1]) {
    const pct = Number.parseFloat(pctMatch[1]);
    if (!Number.isNaN(pct) && pct >= 40 && pct <= 100) {
      const normalized = Math.min(10, Math.round((pct / 9.5) * 100) / 100);
      return {
        raw: `${pct}%`,
        normalizedTenScale: normalized,
        isPercentage: true,
        band: scoreToCgpaBand(normalized),
      };
    }
  }

  return null;
}

export function extractBranch(text: string): EngineeringBranch | null {
  if (/\b(?:ai\s*[&/]\s*ds|artificial intelligence\s*(?:and|&)\s*data science|ai-ds)\b/i.test(text)) {
    return 'AI-DS';
  }
  if (/\b(?:cse|computer science(?:\s*(?:and|&)\s*engineering)?)\b/i.test(text)) {
    return 'CSE';
  }
  if (/\b(?:information technology|b\.?tech\s+it|branch\s*[:=-]?\s*it)\b/i.test(text)) {
    return 'IT';
  }
  if (/\b(?:ece|electronics\s*(?:and|&)\s*communication(?:\s*engineering)?)\b/i.test(text)) {
    return 'ECE';
  }
  if (/\b(?:eee|electrical\s*(?:and|&)\s*electronics(?:\s*engineering)?)\b/i.test(text)) {
    return 'EEE';
  }
  if (/\b(?:mech|mechanical(?:\s*engineering)?)\b/i.test(text)) {
    return 'MECH';
  }
  if (/\b(?:civil(?:\s*engineering)?)\b/i.test(text)) {
    return 'CIVIL';
  }
  return null;
}

export function normalizeBranchLabel(branch?: string | null): EngineeringBranch | null {
  if (!branch) return null;
  const upper = branch.trim().toUpperCase();
  if (upper === 'CSE' || upper === 'IT' || upper === 'ECE' || upper === 'EEE' || upper === 'MECH' || upper === 'CIVIL' || upper === 'AI-DS') {
    return upper;
  }
  return extractBranch(branch) ?? 'OTHER';
}

export function extractTechStackTokens(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const token of KNOWN_TECH_TOKENS) {
    if (token.pattern.test(text) && !seen.has(token.label)) {
      seen.add(token.label);
      found.push(token.label);
    }
  }
  return found;
}

function detectActiveBacklogs(text: string, profileBacklogs?: boolean): boolean {
  if (/\b(?:0|zero|no)\s+(?:active\s+)?backlogs?\b/i.test(text)) {
    return profileBacklogs ?? false;
  }
  if (/\b(?:\d+\s+(?:active\s+)?backlogs?|active\s+backlog|pending\s+kt)\b/i.test(text)) {
    return true;
  }
  return profileBacklogs ?? false;
}

function extractBulletLines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter((line) => line.length >= 12);
}

export function parseResumeProfile(
  resumeText: string,
  profile?: Partial<CandidateProfile>
): ParsedResumeProfile {
  const trimmed = resumeText.trim();
  const cgpa = extractCgpaInfo(trimmed);
  const effectiveCgpaBand = profile?.cgpaBand ?? cgpa?.band ?? null;
  const branch = normalizeBranchLabel(profile?.branch) ?? extractBranch(trimmed);
  const activeBacklogs = detectActiveBacklogs(trimmed, profile?.activeBacklogs);

  const gradMatch = trimmed.match(/\b(?:batch\s+of\s+|class\s+of\s+|b\.?tech\s+|20)(2[2-9])\b/i);
  const gradDigit = gradMatch?.[1];
  const graduationYear = gradDigit ? (gradDigit.length === 2 ? `20${gradDigit}` : gradDigit) : null;

  const bulletLines = extractBulletLines(trimmed);
  const techStackTokens = extractTechStackTokens(trimmed);

  const certifications: string[] = [];
  const certSeen = new Set<string>();
  for (const cert of CERTIFICATION_PATTERNS) {
    const m = trimmed.match(cert.pattern);
    if (m) {
      const cleaned = m[0].trim();
      const label = cleaned.length <= 42 ? cleaned : cert.label;
      if (!certSeen.has(label.toLowerCase())) {
        certSeen.add(label.toLowerCase());
        certifications.push(label);
      }
    }
  }

  const internships: ParsedInternshipItem[] = [];
  const academicProjects: ParsedProjectItem[] = [];

  for (const line of bulletLines) {
    const hasMetrics = METRIC_CHECK_REGEX.test(line);
    const lineTech = extractTechStackTokens(line);
    const isInternship = /\b(?:intern|internship|trainee|apprentice|sde intern|summer analyst)\b/i.test(line);

    if (isInternship) {
      const durationMatch = line.match(/\b(\d+\s*(?:weeks?|wks?|months?|mos?)|may\s*-\s*jul|jun\s*-\s*aug)\b/i);
      const titleSnippet = line.split(/[|:,]/)[0]?.trim() || line.slice(0, 56);
      internships.push({
        roleOrOrg: titleSnippet.slice(0, 64),
        rawBullet: line,
        durationHint: durationMatch ? durationMatch[0] : null,
        hasMetrics,
      });
      continue;
    }

    const isProject =
      /\b(?:project|built|developed|created|engineered|designed|architected|clone|app|platform|portal|system|dashboard|model|classifier|chatbot)\b/i.test(
        line
      ) && !/^(?:education|b\.?tech|skills|certifications|achievements)\b/i.test(line);

    if (isProject) {
      const colonIdx = line.indexOf(':');
      const title =
        colonIdx > 3 && colonIdx < 48
          ? line.slice(0, colonIdx).trim()
          : line.split(/\s+/).slice(0, 6).join(' ');
      academicProjects.push({
        title,
        rawBullet: line,
        techTokens: lineTech,
        hasMetrics,
      });
    }
  }

  const words = trimmed ? trimmed.split(/\s+/).length : 0;

  return {
    cgpa,
    effectiveCgpaBand,
    branch,
    activeBacklogs,
    graduationYear,
    academicProjects,
    internships,
    certifications,
    techStackTokens,
    bulletLines,
    wordCount: words,
  };
}

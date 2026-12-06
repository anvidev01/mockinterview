import type {
  InterviewFormatId,
  InterviewRoundType,
} from '@/domains/interview/types/interview.types';

export interface FormatCatalogEntry {
  id: InterviewFormatId;
  label: string;
  shortLabel: string;
  mappedRoundType: InterviewRoundType;
  questionFraming: string;
  rubricEmphasis: string[];
  recommendedMinutes: number;
  supportsCodingSandbox: boolean;
  supportsWhiteboard: boolean;
  exampleFocus: string;
}

export const FORMAT_CATALOG: readonly FormatCatalogEntry[] = [
  {
    id: 'hr',
    label: 'HR Screening',
    shortLabel: 'HR',
    mappedRoundType: 'behavioral',
    questionFraming:
      'Frame responses concisely around role motivation, career transitions, and verifiable work preferences.',
    rubricEmphasis: ['Clarity & Conciseness', 'Role Alignment', 'Direct Communication'],
    recommendedMinutes: 15,
    supportsCodingSandbox: false,
    supportsWhiteboard: false,
    exampleFocus: 'Motivation, notice period, compensation expectations, team collaboration',
  },
  {
    id: 'behavioral',
    label: 'Behavioral (STAR)',
    shortLabel: 'Behavioral',
    mappedRoundType: 'behavioral',
    questionFraming:
      'Anchor every claim in a concrete Situation, your individual Action, rejected alternatives, and measured Result.',
    rubricEmphasis: ['Individual Ownership', 'STAR Completeness', 'Quantified Impact'],
    recommendedMinutes: 30,
    supportsCodingSandbox: false,
    supportsWhiteboard: false,
    exampleFocus: 'Conflict resolution, ownership under ambiguity, post-incident recovery',
  },
  {
    id: 'technical',
    label: 'Technical Deep Dive',
    shortLabel: 'Technical',
    mappedRoundType: 'technical',
    questionFraming:
      'Explain internals, failure modes, instrumentation, and why your chosen design beat simpler alternatives.',
    rubricEmphasis: ['Technical Correctness', 'Trade-off Depth', 'Production Evidence'],
    recommendedMinutes: 45,
    supportsCodingSandbox: true,
    supportsWhiteboard: true,
    exampleFocus: 'Concurrency, database indexing, API contracts, observability',
  },
  {
    id: 'managerial',
    label: 'Engineering / Product Managerial',
    shortLabel: 'Managerial',
    mappedRoundType: 'managerial',
    questionFraming:
      'Highlight scope prioritization, cross-functional alignment, risk mitigation, and team leverage.',
    rubricEmphasis: ['Cross-Team Leverage', 'Strategic Trade-offs', 'Outcome Accountability'],
    recommendedMinutes: 45,
    supportsCodingSandbox: false,
    supportsWhiteboard: true,
    exampleFocus: 'Roadmap trade-offs, stakeholder pushback, hiring & mentoring',
  },
  {
    id: 'coding',
    label: 'Live Coding',
    shortLabel: 'Coding',
    mappedRoundType: 'technical',
    questionFraming:
      'State invariants and edge cases first, narrate your implementation cleanly, and test boundary inputs.',
    rubricEmphasis: ['Correctness & Edge Cases', 'Code Cleanliness', 'Complexity Proof'],
    recommendedMinutes: 45,
    supportsCodingSandbox: true,
    supportsWhiteboard: false,
    exampleFocus: 'Clean modular JS/TS functions, test-driven boundary verification',
  },
  {
    id: 'dsa',
    label: 'DSA & Algorithms',
    shortLabel: 'DSA',
    mappedRoundType: 'technical',
    questionFraming:
      'Start with brute force baseline, derive optimal time/space bounds, and dry-run tricky inputs.',
    rubricEmphasis: ['Optimal Complexity', 'Invariant Proof', 'Edge Case Coverage'],
    recommendedMinutes: 45,
    supportsCodingSandbox: true,
    supportsWhiteboard: false,
    exampleFocus: 'Hash maps, sliding windows, stacks, trees, graph traversals',
  },
  {
    id: 'system-design',
    label: 'System Design',
    shortLabel: 'System Design',
    mappedRoundType: 'technical',
    questionFraming:
      'Clarify QPS and latency budgets, map component boundaries on the whiteboard, and examine bottlenecks.',
    rubricEmphasis: ['Capacity Estimation', 'Data & Failure Modeling', 'Bottleneck Mitigation'],
    recommendedMinutes: 50,
    supportsCodingSandbox: false,
    supportsWhiteboard: true,
    exampleFocus: 'Caching tiers, queues, sharding keys, idempotency, read/write paths',
  },
  {
    id: 'company-specific',
    label: 'Company-Specific Loop',
    shortLabel: 'Company Loop',
    mappedRoundType: 'technical',
    questionFraming:
      'Tailor engineering choices and leadership principles directly to the target company domain and scale.',
    rubricEmphasis: ['Company Domain Fit', 'JD Gap Closure', 'Bar-Raising Evidence'],
    recommendedMinutes: 45,
    supportsCodingSandbox: true,
    supportsWhiteboard: true,
    exampleFocus: 'Target company stack, domain constraints, leadership bar',
  },
  {
    id: 'internship',
    label: 'Internship Screening',
    shortLabel: 'Internship',
    mappedRoundType: 'behavioral',
    questionFraming:
      'Spotlight academic or hackathon projects, debugging discipline, and how fast you absorb unfamiliar codebases.',
    rubricEmphasis: ['Project Ownership', 'Core Fundamentals', 'Learning Velocity'],
    recommendedMinutes: 25,
    supportsCodingSandbox: true,
    supportsWhiteboard: false,
    exampleFocus: 'Campus projects, debugging stories, CS fundamentals, coachability',
  },
  {
    id: 'campus-placement',
    label: 'Campus Placement Drive',
    shortLabel: 'Campus Drive',
    mappedRoundType: 'technical',
    questionFraming:
      'Balance CS core concepts (OS, DBMS, CN, OOP), resume project walkthroughs, and concise spoken clarity.',
    rubricEmphasis: ['CS Core Accuracy', 'Project Walkthrough', 'Structured Clarity'],
    recommendedMinutes: 30,
    supportsCodingSandbox: true,
    supportsWhiteboard: false,
    exampleFocus: 'Final-year project depth, SQL/DBMS normalization, DSA basics',
  },
  {
    id: 'experienced',
    label: 'Experienced Lateral',
    shortLabel: 'Experienced',
    mappedRoundType: 'technical',
    questionFraming:
      'Demonstrate architecture ownership, production incident leadership, and measurable business outcomes.',
    rubricEmphasis: ['Production Ownership', 'Architecture Trade-offs', 'Measured Business Delta'],
    recommendedMinutes: 45,
    supportsCodingSandbox: true,
    supportsWhiteboard: true,
    exampleFocus: 'Migration risk, SLA reliability, cross-service debugging, mentorship',
  },
  {
    id: 'general',
    label: 'General Readiness',
    shortLabel: 'General',
    mappedRoundType: 'behavioral',
    questionFraming:
      'Maintain a crisp, structured narrative linking resume evidence to role expectations without rambling.',
    rubricEmphasis: ['Relevance to JD', 'Narrative Structure', 'Conciseness'],
    recommendedMinutes: 25,
    supportsCodingSandbox: false,
    supportsWhiteboard: false,
    exampleFocus: 'Balanced behavioral and role-fit rehearsal',
  },
] as const;

export function getFormatConfig(formatId: InterviewFormatId): FormatCatalogEntry {
  return FORMAT_CATALOG.find((item) => item.id === formatId) ?? FORMAT_CATALOG[1]!;
}

export function framePromptForFormat(
  basePrompt: string,
  formatId: InterviewFormatId,
  targetCompany?: string
): string {
  const format = getFormatConfig(formatId);
  const companyPrefix =
    formatId === 'company-specific' && targetCompany?.trim()
      ? `[${targetCompany.trim()} Loop] `
      : `[${format.shortLabel}] `;
  return `${companyPrefix}${basePrompt}`;
}

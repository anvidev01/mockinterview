export type InterviewRoundType = 'behavioral' | 'technical' | 'managerial';
export type CandidateSeniority = 'internship' | 'early-career' | 'mid-senior' | 'staff-lead';

export type CitationTagKind =
  | 'strong-ownership'
  | 'missing-result-metric'
  | 'unverified-claim'
  | 'forgot-resume-metric'
  | 'ramble';

export type RubricAxisId =
  | 'relevance'
  | 'star-structure'
  | 'evidence-metrics'
  | 'tradeoffs'
  | 'conciseness';

export interface RolePreset {
  id: string;
  title: string;
  companyContext: string;
  seniority: CandidateSeniority;
  roundType: InterviewRoundType;
  resumeText: string;
  jobDescriptionText: string;
  heroSampleWeakAnswer: string;
  heroSampleStrongAnswer: string;
}

export interface CandidateProfile {
  presetId: string | null;
  roleTitle: string;
  seniority: CandidateSeniority;
  roundType: InterviewRoundType;
  resumeText: string;
  jobDescriptionText: string;
}

export interface GapItem {
  id: string;
  category: 'matched-evidence' | 'missing-jd-requirement' | 'under-leveraged-resume';
  skillOrTheme: string;
  resumeEvidence: string | null;
  jdRequirement: string;
  probeAngle: string;
}

export interface InterviewQuestion {
  id: string;
  order: number;
  prompt: string;
  rationale: string;
  targetGapId: string;
  expectedMetricsHint: string;
  resumeAnchorSnippet: string;
}

export interface GapMatrix {
  id: string;
  createdAt: string;
  roleTitle: string;
  matchCoveragePercent: number;
  matchedCount: number;
  missingCount: number;
  underLeveragedCount: number;
  items: GapItem[];
  roadmap: InterviewQuestion[];
}

export interface CitedAnnotation {
  id: string;
  tag: CitationTagKind;
  label: string;
  sentenceIndex: number;
  excerpt: string;
  coachingNote: string;
  axisId: RubricAxisId;
}

export interface RubricAxisScore {
  axisId: RubricAxisId;
  label: string;
  score: number; // 0 to 100
  summary: string;
}

export interface RubricBreakdown {
  overallScore: number; // 0 to 100
  axes: RubricAxisScore[];
  annotations: CitedAnnotation[];
  missedResumeOpportunity: string | null;
  strongerRewrite: string;
  recommendedRetakeAxis: RubricAxisId;
  retakeConstraintPrompt: string;
}

export interface AdaptiveFollowUp {
  id: string;
  triggerReason: string;
  probeQuestion: string;
  focusedGap: string;
}

export interface AnswerAttempt {
  id: string;
  questionId: string;
  attemptNumber: 1 | 2;
  answerText: string;
  durationSeconds: number;
  submittedAt: string;
  followUp: AdaptiveFollowUp | null;
  followUpAnswerText?: string;
  rubric: RubricBreakdown;
}

export interface RetakeDelta {
  questionId: string;
  attempt1Score: number;
  attempt2Score: number;
  overallDelta: number;
  axisDeltas: Array<{
    axisId: RubricAxisId;
    label: string;
    before: number;
    after: number;
    delta: number;
  }>;
  resolvedTags: CitationTagKind[];
}

export interface InterviewSessionRecord {
  id: string;
  profile: CandidateProfile;
  gapMatrix: GapMatrix;
  currentQuestionIndex: number;
  attempts: AnswerAttempt[];
  retakeDeltas: RetakeDelta[];
  status: 'idle' | 'in-progress' | 'completed';
  updatedAt: string;
}

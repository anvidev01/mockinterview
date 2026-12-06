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
  formatId?: InterviewFormatId;
  targetCompany?: string;
  practiceLocale?: PracticeLocale;
  cgpaBand?: '<6.5' | '6.5-7.5' | '7.5-8.5' | '8.5+';
  branch?: string;
  activeBacklogs?: boolean;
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
  difficultyAtTurn?: DifficultyLevel;
  transcriptSegments?: TranscriptSegment[];
  telemetry?: PresentationTelemetry;
  codingArtifact?: CodingArtifact;
  whiteboardArtifact?: WhiteboardArtifact;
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
  studioConfig?: SessionStudioConfig;
}

// --- Full-Platform Extension Contracts (Milestone 2.0) ---

export type InterviewFormatId =
  | 'hr'
  | 'behavioral'
  | 'technical'
  | 'managerial'
  | 'coding'
  | 'dsa'
  | 'system-design'
  | 'company-specific'
  | 'internship'
  | 'campus-placement'
  | 'experienced'
  | 'general';

export type InterviewerPersonality =
  | 'supportive-mentor'
  | 'direct-bar-raiser'
  | 'curious-architect'
  | 'rapid-fire-hr';

export type DifficultyLevel = 'foundation' | 'standard' | 'stretch' | 'bar-raiser';

export type SessionDeliveryMode = 'avatar' | 'voice' | 'audio-only' | 'text' | 'low-bandwidth';

export type PracticeLocale =
  | 'en-IN'
  | 'hi-IN'
  | 'hinglish'
  | 'ta-IN'
  | 'te-IN'
  | 'mr-IN'
  | 'bn-IN'
  | 'kn-IN';

export type ExtendedRubricAxisId =
  | 'technical-correctness'
  | 'depth'
  | 'jd-relevance'
  | 'problem-solving'
  | 'communication'
  | 'structure';

export type ApplicationStage =
  | 'saved'
  | 'applied'
  | 'oa'
  | 'interview'
  | 'offer'
  | 'rejected';

export interface SessionStudioConfig {
  formatId: InterviewFormatId;
  personality: InterviewerPersonality;
  difficulty: DifficultyLevel;
  deliveryMode: SessionDeliveryMode;
  locale: PracticeLocale;
  bilingualEvalMode?: 'bilingual-coaching' | 'strict-english';
  targetCompany?: string;
}

export interface TranscriptSegment {
  id: string;
  speaker: 'interviewer' | 'candidate';
  text: string;
  startOffsetMs: number;
  endOffsetMs: number;
  locale: PracticeLocale;
}

export interface PresentationTelemetry {
  wpm: number;
  fillerCount: number;
  pauseCount: number;
  durationSeconds: number;
  micActive: boolean;
  cameraEnabled: boolean;
  lightingStatus: 'good' | 'dim' | 'off';
  framingStatus: 'centered' | 'off-center' | 'off';
}

export interface CodingArtifact {
  language: 'javascript' | 'typescript-pseudo';
  problemId: string;
  problemTitle: string;
  code: string;
  passedTests: number;
  totalTests: number;
  complexityNote: string;
}

export interface WhiteboardArtifact {
  nodes: Array<{ id: string; label: string; kind: string; x: number; y: number }>;
  edges: Array<{ id: string; from: string; to: string; label?: string }>;
  scaleNotes: string;
}

export interface CandidateProfilePlatformPatch {
  formatId?: InterviewFormatId;
  targetCompany?: string;
  practiceLocale?: PracticeLocale;
  cgpaBand?: '<6.5' | '6.5-7.5' | '7.5-8.5' | '8.5+';
  branch?: string;
  activeBacklogs?: boolean;
}

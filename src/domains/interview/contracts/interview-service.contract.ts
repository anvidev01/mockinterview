import type {
  AdaptiveFollowUp,
  AnswerAttempt,
  CandidateProfile,
  GapMatrix,
  InterviewQuestion,
  InterviewSessionRecord,
  RetakeDelta,
  RolePreset,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';

export type EngineStreamStatus = 'idle' | 'analyzing' | 'streaming' | 'ready' | 'error';

export interface IGapAnalyzerService {
  analyzeProfile(profile: CandidateProfile): Promise<GapMatrix>;
}

export interface IAdaptiveInterviewerService {
  generateFollowUp(params: {
    question: InterviewQuestion;
    answerText: string;
    profile: CandidateProfile;
    gapMatrix: GapMatrix;
  }): Promise<AdaptiveFollowUp>;
}

export interface IRubricEvaluatorService {
  evaluateAnswer(params: {
    question: InterviewQuestion;
    answerText: string;
    followUpAnswerText?: string;
    profile: CandidateProfile;
    gapMatrix: GapMatrix;
    isMicroRetake?: boolean;
  }): Promise<RubricBreakdown>;

  computeRetakeDelta(params: {
    questionId: string;
    attempt1: AnswerAttempt;
    attempt2: AnswerAttempt;
  }): RetakeDelta;
}

export const STORAGE_KEYS = {
  activeSession: 'mocklingo_active_session_v1',
  sessionHistory: 'mocklingo_session_history_v1',
  resumeAudit: 'mocklingo_resume_audit_v1',
  jobTracker: 'mocklingo_job_tracker_v1',
  roadmap: 'mocklingo_roadmap_v1',
  placement: 'mocklingo_placement_v1',
  privacyPrefs: 'mocklingo_privacy_prefs_v1',
} as const;

export interface ISessionRepository {
  listPresets(): Promise<RolePreset[]>;
  loadActiveSession(): Promise<InterviewSessionRecord | null>;
  saveActiveSession(session: InterviewSessionRecord): Promise<void>;
  clearActiveSession(): Promise<void>;
  listSessionHistory?(): Promise<InterviewSessionRecord[]>;
  appendSessionHistory?(session: InterviewSessionRecord): Promise<void>;
  clearAllStudioStorage?(): Promise<void>;
}

export interface StudioEngineServices {
  mode: 'phase1-local-simulation' | 'phase2-live-api';
  gapAnalyzer: IGapAnalyzerService;
  adaptiveInterviewer: IAdaptiveInterviewerService;
  rubricEvaluator: IRubricEvaluatorService;
  sessionRepository: ISessionRepository;
}

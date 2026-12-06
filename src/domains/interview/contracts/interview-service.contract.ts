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
  }): Promise<RubricBreakdown>;

  computeRetakeDelta(params: {
    questionId: string;
    attempt1: AnswerAttempt;
    attempt2: AnswerAttempt;
  }): RetakeDelta;
}

export interface ISessionRepository {
  listPresets(): Promise<RolePreset[]>;
  loadActiveSession(): Promise<InterviewSessionRecord | null>;
  saveActiveSession(session: InterviewSessionRecord): Promise<void>;
  clearActiveSession(): Promise<void>;
}

export interface StudioEngineServices {
  mode: 'phase1-local-simulation' | 'phase2-live-api';
  gapAnalyzer: IGapAnalyzerService;
  adaptiveInterviewer: IAdaptiveInterviewerService;
  rubricEvaluator: IRubricEvaluatorService;
  sessionRepository: ISessionRepository;
}

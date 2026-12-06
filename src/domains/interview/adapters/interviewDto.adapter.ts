import type {
  AdaptiveFollowUp,
  CitationTagKind,
  CitedAnnotation,
  GapItem,
  GapMatrix,
  InterviewQuestion,
  RubricAxisId,
  RubricAxisScore,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';

export interface ApiGapItemDto {
  id: string;
  category: 'matched-evidence' | 'missing-jd-requirement' | 'under-leveraged-resume';
  skill_or_theme: string;
  resume_evidence: string | null;
  jd_requirement: string;
  probe_angle: string;
}

export interface ApiQuestionDto {
  id: string;
  order: number;
  prompt: string;
  rationale: string;
  target_gap_id: string;
  expected_metrics_hint: string;
  resume_anchor_snippet: string;
}

export interface ApiGapMatrixDto {
  id: string;
  created_at: string;
  role_title: string;
  match_coverage_percent: number;
  matched_count: number;
  missing_count: number;
  under_leveraged_count: number;
  items: ApiGapItemDto[];
  roadmap: ApiQuestionDto[];
}

export interface ApiRubricAxisDto {
  axis_id: RubricAxisId;
  label: string;
  score: number;
  summary: string;
}

export interface ApiAnnotationDto {
  id: string;
  tag: CitationTagKind;
  label: string;
  sentence_index: number;
  excerpt: string;
  coaching_note: string;
  axis_id: RubricAxisId;
}

export interface ApiRubricBreakdownDto {
  overall_score: number;
  axes: ApiRubricAxisDto[];
  annotations: ApiAnnotationDto[];
  missed_resume_opportunity: string | null;
  stronger_rewrite: string;
  recommended_retake_axis: RubricAxisId;
  retake_constraint_prompt: string;
}

export interface ApiAdaptiveFollowUpDto {
  id: string;
  trigger_reason: string;
  probe_question: string;
  focused_gap: string;
}

export type SseFollowUpEventDto =
  | {
      type: 'gap_detected';
      focused_gap: string;
      trigger_reason: string;
    }
  | {
      type: 'follow_up_chunk';
      delta: string;
    }
  | {
      type: 'follow_up_complete';
      follow_up: ApiAdaptiveFollowUpDto;
    }
  | {
      type: 'rubric_evaluated';
      rubric: ApiRubricBreakdownDto;
    };

export interface NormalizedSseFollowUpEvent {
  eventType: SseFollowUpEventDto['type'] | 'unknown';
  focusedGap?: string;
  triggerReason?: string;
  chunk?: string;
  followUp?: AdaptiveFollowUp;
  rubric?: RubricBreakdown;
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function mapApiGapMatrixDto(dto: ApiGapMatrixDto): GapMatrix {
  const items: GapItem[] = dto.items.map((item) => ({
    id: item.id,
    category: item.category,
    skillOrTheme: item.skill_or_theme,
    resumeEvidence: item.resume_evidence,
    jdRequirement: item.jd_requirement,
    probeAngle: item.probe_angle,
  }));

  const roadmap: InterviewQuestion[] = dto.roadmap
    .map((q) => ({
      id: q.id,
      order: q.order,
      prompt: q.prompt,
      rationale: q.rationale,
      targetGapId: q.target_gap_id,
      expectedMetricsHint: q.expected_metrics_hint,
      resumeAnchorSnippet: q.resume_anchor_snippet,
    }))
    .sort((a, b) => a.order - b.order);

  return {
    id: dto.id,
    createdAt: dto.created_at,
    roleTitle: dto.role_title,
    matchCoveragePercent: clampScore(dto.match_coverage_percent),
    matchedCount: dto.matched_count,
    missingCount: dto.missing_count,
    underLeveragedCount: dto.under_leveraged_count,
    items,
    roadmap,
  };
}

export function mapApiRubricDto(dto: ApiRubricBreakdownDto): RubricBreakdown {
  const axes: RubricAxisScore[] = dto.axes.map((axis) => ({
    axisId: axis.axis_id,
    label: axis.label,
    score: clampScore(axis.score),
    summary: axis.summary,
  }));

  const annotations: CitedAnnotation[] = dto.annotations.map((ann) => ({
    id: ann.id,
    tag: ann.tag,
    label: ann.label,
    sentenceIndex: Math.max(0, Math.floor(ann.sentence_index)),
    excerpt: ann.excerpt,
    coachingNote: ann.coaching_note,
    axisId: ann.axis_id,
  }));

  return {
    overallScore: clampScore(dto.overall_score),
    axes,
    annotations,
    missedResumeOpportunity: dto.missed_resume_opportunity,
    strongerRewrite: dto.stronger_rewrite,
    recommendedRetakeAxis: dto.recommended_retake_axis,
    retakeConstraintPrompt: dto.retake_constraint_prompt,
  };
}

export function mapApiAdaptiveFollowUpDto(dto: ApiAdaptiveFollowUpDto): AdaptiveFollowUp {
  return {
    id: dto.id,
    triggerReason: dto.trigger_reason,
    probeQuestion: dto.probe_question,
    focusedGap: dto.focused_gap,
  };
}

export function mapSseFollowUpEvent(
  rawEvent: string | SseFollowUpEventDto
): NormalizedSseFollowUpEvent {
  let parsed: SseFollowUpEventDto | null = null;

  if (typeof rawEvent === 'string') {
    const cleaned = rawEvent.trim().replace(/^data:\s*/i, '');
    if (!cleaned) {
      return { eventType: 'unknown' };
    }
    try {
      parsed = JSON.parse(cleaned) as SseFollowUpEventDto;
    } catch {
      return { eventType: 'unknown' };
    }
  } else {
    parsed = rawEvent;
  }

  if (!parsed || typeof parsed !== 'object' || !('type' in parsed)) {
    return { eventType: 'unknown' };
  }

  switch (parsed.type) {
    case 'gap_detected':
      return {
        eventType: 'gap_detected',
        focusedGap: parsed.focused_gap,
        triggerReason: parsed.trigger_reason,
      };
    case 'follow_up_chunk':
      return {
        eventType: 'follow_up_chunk',
        chunk: parsed.delta,
      };
    case 'follow_up_complete':
      return {
        eventType: 'follow_up_complete',
        followUp: mapApiAdaptiveFollowUpDto(parsed.follow_up),
      };
    case 'rubric_evaluated':
      return {
        eventType: 'rubric_evaluated',
        rubric: mapApiRubricDto(parsed.rubric),
      };
    default:
      return { eventType: 'unknown' };
  }
}

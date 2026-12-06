import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type {
  TelemetrySummary,
  TimestampedSegmentView,
} from '@/domains/analytics/engine/extendedReportScorer';
import { splitSentences } from '@/domains/interview/engine/gapAnalyzer';
import type {
  AdaptiveFollowUp,
  CitedAnnotation,
  RubricAxisId,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';
import { TranscriptTag } from '@/shared/ui/TranscriptTag';
import { cn } from '@/shared/ui/cn';

interface CitedTranscriptViewerProps {
  answerText: string;
  followUp?: AdaptiveFollowUp | null;
  followUpAnswerText?: string;
  rubric: RubricBreakdown;
  selectedAxisId: RubricAxisId | null;
  onSelectAxis?: (axisId: RubricAxisId | null) => void;
  timestampedSegments?: TimestampedSegmentView[];
  telemetrySummary?: TelemetrySummary;
}

export function CitedTranscriptViewer({
  answerText,
  followUp,
  followUpAnswerText,
  rubric,
  selectedAxisId,
  onSelectAxis,
  timestampedSegments,
  telemetrySummary,
}: CitedTranscriptViewerProps) {
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  const sentences = useMemo(() => splitSentences(answerText), [answerText]);
  const candidateSegments = useMemo(
    () => (timestampedSegments ?? []).filter((seg) => seg.speaker === 'candidate'),
    [timestampedSegments]
  );

  const annotationsBySentence = useMemo(() => {
    const map = new Map<number, CitedAnnotation[]>();
    for (const ann of rubric.annotations) {
      let targetIdx =
        ann.sentenceIndex >= 0 && ann.sentenceIndex < sentences.length ? ann.sentenceIndex : -1;
      if (targetIdx === -1 && ann.excerpt) {
        targetIdx = sentences.findIndex((s) =>
          s.toLowerCase().includes(ann.excerpt.toLowerCase().slice(0, 24))
        );
      }
      if (targetIdx === -1) {
        targetIdx = 0;
      }
      const existing = map.get(targetIdx) ?? [];
      existing.push(ann);
      map.set(targetIdx, existing);
    }
    return map;
  }, [rubric.annotations, sentences]);

  const activeAnnotation = useMemo(() => {
    if (selectedAnnotationId) {
      const explicit = rubric.annotations.find((a) => a.id === selectedAnnotationId);
      if (explicit) return explicit;
    }
    if (selectedAxisId) {
      const byAxis = rubric.annotations.find((a) => a.axisId === selectedAxisId);
      if (byAxis) return byAxis;
    }
    return rubric.annotations[0] ?? null;
  }, [rubric.annotations, selectedAnnotationId, selectedAxisId]);

  const handleTagClick = (annotation: CitedAnnotation) => {
    const isSame = selectedAnnotationId === annotation.id;
    setSelectedAnnotationId(isSame ? null : annotation.id);
    if (onSelectAxis) {
      onSelectAxis(isSame ? null : annotation.axisId);
    }
  };

  const handleCopyRewrite = async () => {
    try {
      await navigator.clipboard.writeText(rubric.strongerRewrite);
      setCopiedRewrite(true);
      window.setTimeout(() => setCopiedRewrite(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; fail silently.
    }
  };

  return (
    <div className="space-y-5">
      {/* Annotated Transcript Flat Frame */}
      <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-surface px-5 py-3.5">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
              Cited Transcript Review
            </span>
            <p className="text-xs text-muted mt-0.5">
              Click any citation tag to inspect its rubric note or filter by axis.
            </p>
          </div>
          <span className="font-mono text-[11px] text-subtle tabular-nums">
            {rubric.annotations.length}{' '}
            {rubric.annotations.length === 1 ? 'citation' : 'citations'}
          </span>
        </div>

        {telemetrySummary ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-hairline bg-paper">
            <div className="px-4 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                {telemetrySummary.hasHardwareTelemetry ? 'Speaking Pace' : 'Est. Text Pace'}
              </div>
              <div className="font-mono text-xs font-semibold text-ink tabular-nums mt-0.5">
                {telemetrySummary.wpm} WPM
              </div>
            </div>
            <div className="px-4 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Filler Markers
              </div>
              <div className="font-mono text-xs font-semibold text-ink tabular-nums mt-0.5">
                {telemetrySummary.fillerCount}
              </div>
            </div>
            <div className="px-4 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Duration
              </div>
              <div className="font-mono text-xs font-semibold text-ink tabular-nums mt-0.5">
                {telemetrySummary.durationSeconds}s
              </div>
            </div>
            <div className="px-4 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Camera / Framing
              </div>
              <div className="font-mono text-xs font-semibold text-ink mt-0.5">
                {telemetrySummary.hasHardwareTelemetry
                  ? telemetrySummary.cameraEnabled
                    ? `${telemetrySummary.lightingStatus} / ${telemetrySummary.framingStatus}`
                    : 'Mic only'
                  : 'Not recorded'}
              </div>
            </div>
          </div>
        ) : null}

        {sentences.length === 0 ? (
          <p className="font-editorial italic text-muted p-5">No transcript sentences recorded.</p>
        ) : (
          <div className="divide-y divide-hairline">
            {sentences.map((sentence, idx) => {
              const sentenceAnnotations = annotationsBySentence.get(idx) ?? [];
              const matchingSegment = candidateSegments[idx];
              const matchesSelectedAxis =
                selectedAxisId !== null &&
                sentenceAnnotations.some((ann) => ann.axisId === selectedAxisId);
              const matchesSelectedAnnotation =
                activeAnnotation !== null &&
                sentenceAnnotations.some((ann) => ann.id === activeAnnotation.id);

              return (
                <div
                  key={`${idx}-${sentence.slice(0, 18)}`}
                  className={cn(
                    'px-5 py-3.5 transition-colors duration-100 border-l-2',
                    matchesSelectedAxis || matchesSelectedAnnotation
                      ? 'border-l-terracotta bg-accent-soft'
                      : 'border-l-transparent'
                  )}
                >
                  <div className="flex items-baseline gap-2.5">
                    {matchingSegment ? (
                      <span className="font-mono text-[11px] text-subtle tabular-nums shrink-0">
                        {matchingSegment.timestampLabel}
                      </span>
                    ) : null}
                    <p className="font-editorial text-[17px] leading-[1.68] text-ink">{sentence}</p>
                  </div>
                  {sentenceAnnotations.length > 0 ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {sentenceAnnotations.map((ann) => {
                        const isFocused =
                          activeAnnotation?.id === ann.id ||
                          (selectedAxisId !== null && ann.axisId === selectedAxisId);
                        return (
                          <TranscriptTag
                            key={ann.id}
                            tag={ann.tag}
                            label={ann.label}
                            active={isFocused}
                            onClick={() => handleTagClick(ann)}
                          />
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        {/* Active Citation Note */}
        {activeAnnotation ? (
          <div className="bg-surface px-5 py-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <TranscriptTag
                tag={activeAnnotation.tag}
                label={activeAnnotation.label}
                active
              />
              <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Axis:{' '}
                {rubric.axes.find((a) => a.axisId === activeAnnotation.axisId)?.label ??
                  activeAnnotation.axisId}
              </span>
            </div>
            {activeAnnotation.excerpt ? (
              <p className="font-editorial italic text-sm text-muted">
                &ldquo;{activeAnnotation.excerpt}&rdquo;
              </p>
            ) : null}
            <p className="text-sm leading-relaxed text-ink">{activeAnnotation.coachingNote}</p>
          </div>
        ) : null}

        {/* Optional Adaptive Follow-Up Exchange */}
        {followUp ? (
          <div className="bg-paper px-5 py-4 space-y-2.5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-subtle">
              Adaptive Follow-Up Asked
            </div>
            <p className="font-editorial text-base text-ink">{followUp.probeQuestion}</p>
            {followUpAnswerText ? (
              <div className="border-l-2 border-l-hairline-strong pl-3.5 space-y-1">
                <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                  Your Follow-Up Response
                </div>
                <p className="font-editorial text-[15px] leading-relaxed text-ink">
                  {followUpAnswerText}
                </p>
              </div>
            ) : (
              <p className="font-mono text-xs text-subtle">
                Follow-up was skipped before scoring.
              </p>
            )}
          </div>
        ) : null}
      </section>

      {/* Missed Resume Opportunity Callout */}
      {rubric.missedResumeOpportunity ? (
        <section className="border border-hairline-strong border-l-4 border-l-terracotta bg-surface rounded-[4px] p-5 space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-medium">
            Missed Resume Evidence
          </div>
          <p className="text-sm leading-relaxed text-ink">{rubric.missedResumeOpportunity}</p>
        </section>
      ) : null}

      {/* Stronger Resume-Grounded Rewrite */}
      <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-surface px-5 py-3.5">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-forest font-medium">
              Stronger Resume-Grounded Version
            </span>
            <p className="text-xs text-muted mt-0.5">
              Synthesized strictly from bullets already present on your resume. Zero invented claims.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyRewrite}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1 font-mono text-[11px] text-ink hover:bg-surface-raised transition-colors cursor-pointer"
          >
            {copiedRewrite ? (
              <>
                <Check className="h-3.5 w-3.5 text-forest" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-subtle" />
                Copy rewrite
              </>
            )}
          </button>
        </div>
        <blockquote className="font-editorial text-[17px] leading-[1.68] text-ink p-5">
          &ldquo;{rubric.strongerRewrite}&rdquo;
        </blockquote>
      </section>
    </div>
  );
}

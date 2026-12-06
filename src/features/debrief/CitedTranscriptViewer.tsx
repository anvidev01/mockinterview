import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { splitSentences } from '@/domains/interview/engine/gapAnalyzer';
import type {
  AdaptiveFollowUp,
  CitedAnnotation,
  RubricAxisId,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { TranscriptTag } from '@/shared/ui/TranscriptTag';
import { cn } from '@/shared/ui/cn';

interface CitedTranscriptViewerProps {
  answerText: string;
  followUp?: AdaptiveFollowUp | null;
  followUpAnswerText?: string;
  rubric: RubricBreakdown;
  selectedAxisId: RubricAxisId | null;
  onSelectAxis?: (axisId: RubricAxisId | null) => void;
}

export function CitedTranscriptViewer({
  answerText,
  followUp,
  followUpAnswerText,
  rubric,
  selectedAxisId,
  onSelectAxis,
}: CitedTranscriptViewerProps) {
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  const sentences = useMemo(() => splitSentences(answerText), [answerText]);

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
      {/* Annotated Transcript Panel */}
      <HairlinePanel tone="raised" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Cited Transcript Review
            </span>
            <p className="text-xs text-muted mt-0.5">
              Click any citation tag to inspect its rubric note or filter by axis.
            </p>
          </div>
          <span className="font-mono text-[11px] text-muted tabular-nums">
            {rubric.annotations.length}{' '}
            {rubric.annotations.length === 1 ? 'citation' : 'citations'}
          </span>
        </div>

        {sentences.length === 0 ? (
          <p className="font-editorial italic text-muted">No transcript sentences recorded.</p>
        ) : (
          <div className="space-y-3">
            {sentences.map((sentence, idx) => {
              const sentenceAnnotations = annotationsBySentence.get(idx) ?? [];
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
                    'rounded-sm px-3 py-2 transition-colors duration-100 border-l-2',
                    matchesSelectedAxis || matchesSelectedAnnotation
                      ? 'border-l-terracotta bg-terracotta/6'
                      : 'border-l-transparent'
                  )}
                >
                  <p className="font-editorial text-[17px] leading-[1.68] text-ink">
                    {sentence}
                  </p>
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
          <div className="border-t border-hairline pt-4">
            <div className="rounded-sm border border-hairline-strong bg-surface p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TranscriptTag
                    tag={activeAnnotation.tag}
                    label={activeAnnotation.label}
                    active
                  />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Axis:{' '}
                    {rubric.axes.find((a) => a.axisId === activeAnnotation.axisId)?.label ??
                      activeAnnotation.axisId}
                  </span>
                </div>
              </div>
              {activeAnnotation.excerpt ? (
                <p className="font-editorial italic text-sm text-muted">
                  “{activeAnnotation.excerpt}”
                </p>
              ) : null}
              <p className="text-sm leading-relaxed text-ink">{activeAnnotation.coachingNote}</p>
            </div>
          </div>
        ) : null}

        {/* Optional Adaptive Follow-Up Exchange */}
        {followUp ? (
          <div className="border-t border-hairline pt-4 space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Adaptive Follow-Up Asked
            </div>
            <p className="font-editorial text-base text-ink">{followUp.probeQuestion}</p>
            {followUpAnswerText ? (
              <div className="rounded-sm border border-hairline bg-paper px-3.5 py-2.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
                  Your Follow-Up Response
                </div>
                <p className="font-editorial text-[15px] leading-relaxed text-ink/90">
                  {followUpAnswerText}
                </p>
              </div>
            ) : (
              <p className="font-mono text-xs text-muted">
                Follow-up was skipped before scoring.
              </p>
            )}
          </div>
        ) : null}
      </HairlinePanel>

      {/* Missed Resume Opportunity Callout */}
      {rubric.missedResumeOpportunity ? (
        <HairlinePanel tone="surface" className="border-l-4 border-l-terracotta space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
            Missed Resume Evidence
          </div>
          <p className="text-sm leading-relaxed text-ink">{rubric.missedResumeOpportunity}</p>
        </HairlinePanel>
      ) : null}

      {/* Stronger Resume-Grounded Rewrite */}
      <HairlinePanel tone="raised" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-forest">
              Stronger Resume-Grounded Version
            </span>
            <p className="text-xs text-muted mt-0.5">
              Synthesized strictly from bullets already present on your resume—no invented claims.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyRewrite}
            className="inline-flex items-center gap-1.5 rounded-sm border border-hairline-strong bg-surface px-2.5 py-1 font-mono text-[11px] text-ink hover:bg-hairline/55 transition-colors cursor-pointer"
          >
            {copiedRewrite ? (
              <>
                <Check className="h-3.5 w-3.5 text-forest" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-muted" />
                Copy rewrite
              </>
            )}
          </button>
        </div>
        <blockquote className="font-editorial text-[17px] leading-[1.68] text-ink">
          “{rubric.strongerRewrite}”
        </blockquote>
      </HairlinePanel>
    </div>
  );
}

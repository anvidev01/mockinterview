import { useMemo } from 'react';
import {
  buildDebriefPerformanceReport,
  type DebriefPerformanceReport,
} from '@/domains/analytics/engine/extendedReportScorer';
import {
  buildJsonReport,
  buildMarkdownReport,
  triggerFileDownload,
  triggerPrintReport,
} from '@/domains/analytics/engine/reportExporter';
import type {
  AnswerAttempt,
  InterviewQuestion,
  InterviewSessionRecord,
} from '@/domains/interview/types/interview.types';

export interface UseDebriefReportResult {
  report: DebriefPerformanceReport | null;
  exportMarkdown: () => boolean;
  exportJson: () => boolean;
  printPdf: () => boolean;
}

export function useDebriefReport(params: {
  session: InterviewSessionRecord | null;
  activeAttempt: AnswerAttempt | null;
  activeQuestion: InterviewQuestion | null;
}): UseDebriefReportResult {
  const { session, activeAttempt, activeQuestion } = params;

  const report = useMemo<DebriefPerformanceReport | null>(() => {
    if (!session || session.attempts.length === 0) {
      return null;
    }
    return buildDebriefPerformanceReport(session, activeAttempt, activeQuestion);
  }, [session, activeAttempt, activeQuestion]);

  const safeSlug = useMemo(() => {
    if (!session) return 'mocklingo-debrief';
    return session.profile.roleTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'mocklingo-debrief';
  }, [session]);

  const exportMarkdown = () => {
    if (!report || !session) return false;
    const md = buildMarkdownReport(report, session);
    return triggerFileDownload(`${safeSlug}-debrief.md`, md, 'text/markdown;charset=utf-8');
  };

  const exportJson = () => {
    if (!report || !session) return false;
    const json = buildJsonReport(report, session);
    return triggerFileDownload(`${safeSlug}-debrief.json`, json, 'application/json;charset=utf-8');
  };

  const printPdf = () => {
    if (!report) return false;
    return triggerPrintReport();
  };

  return {
    report,
    exportMarkdown,
    exportJson,
    printPdf,
  };
}

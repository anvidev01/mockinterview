import type { DebriefPerformanceReport } from '@/domains/analytics/engine/extendedReportScorer';
import type { InterviewSessionRecord } from '@/domains/interview/types/interview.types';

export function buildMarkdownReport(
  report: DebriefPerformanceReport,
  session: InterviewSessionRecord
): string {
  const lines: string[] = [
    `# Mocklingo Debrief Performance Report`,
    ``,
    `- **Role**: ${report.roleTitle} (${report.seniority}, ${report.roundType})`,
    `- **Hire Calibration**: ${report.hireCalibrationLabel}`,
    `- **Overall Score**: ${report.overallScore}/100`,
    `- **Questions Scored**: ${report.answeredCount}/${report.totalQuestions}`,
    `- **Micro-Retakes Completed**: ${report.retakeCount}`,
    `- **Generated**: ${report.generatedAt}`,
    ``,
    `## 6-Axis Extended Competency Breakdown`,
    ``,
    `| Axis | Score | Summary |`,
    `| --- | ---: | --- |`,
    ...report.averageExtendedAxes.map(
      (axis) => `| ${axis.label} | ${axis.score}/100 | ${axis.summary} |`
    ),
    ``,
    `## Presentation Telemetry (Active Question)`,
    ``,
    `- **Pace**: ${report.activeTelemetrySummary.wpm} WPM (${report.activeTelemetrySummary.paceLabel})`,
    `- **Duration**: ${report.activeTelemetrySummary.durationSeconds}s`,
    `- **Filler Markers**: ${report.activeTelemetrySummary.fillerCount}`,
    `- **Camera / Lighting**: ${
      report.activeTelemetrySummary.hasHardwareTelemetry
        ? `${report.activeTelemetrySummary.cameraEnabled ? 'Active' : 'Off'} (${report.activeTelemetrySummary.lightingStatus}, ${report.activeTelemetrySummary.framingStatus})`
        : 'Not recorded (text/local evaluation mode)'
    }`,
    ``,
    `## Strengths`,
    ``,
    ...(report.strengths.length > 0
      ? report.strengths.map((s) => `- ${s}`)
      : ['- Complete at least one scored question to populate strengths.']),
    ``,
    `## Weaknesses`,
    ``,
    ...(report.weaknesses.length > 0
      ? report.weaknesses.map((w) => `- ${w}`)
      : ['- No weaknesses flagged yet.']),
    ``,
    `## Missed Concepts & Resume Opportunities`,
    ``,
    ...(report.missedConcepts.length > 0
      ? report.missedConcepts.map((m) => `- ${m}`)
      : ['- No unaddressed gap items detected.']),
    ``,
    `## Actionable Next Steps`,
    ``,
    ...report.actionableNextSteps.map(
      (step) => `${step.stepNumber}. **${step.title}**: ${step.detail}`
    ),
    ``,
    `## Stronger Resume-Grounded Rewrites`,
    ``,
  ];

  for (const item of report.improvedAnswers) {
    lines.push(`### ${item.questionPrompt}`);
    lines.push(`- **Attempt ${item.attemptNumber} Score**: ${item.score}/100`);
    lines.push(`- **Primary Drill Axis**: ${item.recommendedRetakeAxisLabel}`);
    lines.push(``);
    lines.push(`> ${item.strongerRewrite}`);
    lines.push(``);
  }

  if (report.activeTimestampedSegments.length > 0) {
    lines.push(`## Active Question Timestamped Transcript`);
    lines.push(``);
    for (const seg of report.activeTimestampedSegments) {
      const speakerLabel = seg.speaker === 'interviewer' ? 'Interviewer' : 'Candidate';
      lines.push(`- \`${seg.timestampLabel}\` **${speakerLabel}**: ${seg.text}`);
    }
    lines.push(``);
  }

  lines.push(`---`);
  lines.push(`Session ID: ${session.id}`);

  return lines.join('\n');
}

export function buildJsonReport(
  report: DebriefPerformanceReport,
  session: InterviewSessionRecord
): string {
  const payload = {
    schema: 'mocklingo-debrief-v1',
    exportedAt: new Date().toISOString(),
    session: {
      id: session.id,
      status: session.status,
      updatedAt: session.updatedAt,
      profile: {
        roleTitle: session.profile.roleTitle,
        seniority: session.profile.seniority,
        roundType: session.profile.roundType,
        presetId: session.profile.presetId,
        targetCompany: session.profile.targetCompany ?? null,
        branch: session.profile.branch ?? null,
      },
    },
    summary: {
      overallScore: report.overallScore,
      hireCalibrationLabel: report.hireCalibrationLabel,
      answeredCount: report.answeredCount,
      totalQuestions: report.totalQuestions,
      retakeCount: report.retakeCount,
      averageExtendedAxes: report.averageExtendedAxes,
      strengths: report.strengths,
      weaknesses: report.weaknesses,
      missedConcepts: report.missedConcepts,
      actionableNextSteps: report.actionableNextSteps,
      improvedAnswers: report.improvedAnswers,
    },
    activeQuestionDetail: {
      telemetry: report.activeTelemetrySummary,
      timestampedSegments: report.activeTimestampedSegments,
    },
    attempts: session.attempts,
    retakeDeltas: session.retakeDeltas,
  };

  return JSON.stringify(payload, null, 2);
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function triggerPrintReport(): boolean {
  if (typeof window === 'undefined' || typeof window.print !== 'function') {
    return false;
  }
  window.print();
  return true;
}

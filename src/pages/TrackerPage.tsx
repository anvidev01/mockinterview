import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { useJobTracker } from '@/domains/resume/hooks/useJobTracker';
import type {
  CreateJobApplicationInput,
  JobApplicationRecord,
} from '@/domains/resume/repositories/applicationTrackerRepository';
import { ApplicationFormDrawer } from '@/features/tracker/ApplicationFormDrawer';
import { ApplicationPipelineBoard } from '@/features/tracker/ApplicationPipelineBoard';
import { PageShell } from '@/shared/layout/PageShell';

export function TrackerPage() {
  const navigate = useNavigate();
  const { sessionRepository } = useStudioEngine();
  const {
    applications,
    stageCounts,
    createApplication,
    updateApplication,
    updateStage,
    removeApplication,
    linkSession,
    resetSeeds,
  } = useJobTracker();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<JobApplicationRecord | null>(null);
  const [activeSessionSummary, setActiveSessionSummary] = useState<{
    id: string;
    score: number;
    roleTitle: string;
  } | null>(null);

  useEffect(() => {
    void sessionRepository.loadActiveSession().then((session) => {
      if (!session || session.attempts.length === 0) {
        setActiveSessionSummary(null);
        return;
      }
      const avg = Math.round(
        session.attempts.reduce((sum, a) => sum + a.rubric.overallScore, 0) /
          session.attempts.length
      );
      setActiveSessionSummary({
        id: session.id,
        score: avg,
        roleTitle: session.profile.roleTitle,
      });
    });
  }, [sessionRepository]);

  const handleSave = (input: CreateJobApplicationInput, editingId?: string) => {
    if (editingId) {
      updateApplication(editingId, input);
      return;
    }
    createApplication(input);
  };

  const handleLaunchMock = (app: JobApplicationRecord) => {
    navigate(`/workbench?appId=${encodeURIComponent(app.id)}`);
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-8">
        <header className="border-b border-hairline pb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
                Job Application Pipeline
              </span>
              <span className="text-hairline-strong">·</span>
              <span className="font-mono text-[11px] text-subtle">
                Local browser persistence · Campus &amp; Off-Campus
              </span>
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-ink leading-[1.06]">
              Track every drive from saved JD to offer.
            </h1>
            <p className="max-w-2xl text-sm sm:text-[15px] leading-relaxed text-muted">
              Manage campus placement slots and off-campus applications, track CTC or stipend bands,
              link mock readiness scores, and launch a tailored interview round in one click.
            </p>
          </div>
        </header>

        <ApplicationPipelineBoard
          applications={applications}
          stageCounts={stageCounts}
          activeSessionSummary={activeSessionSummary}
          onUpdateStage={updateStage}
          onLaunchMock={handleLaunchMock}
          onLinkActiveSession={
            activeSessionSummary
              ? (appId) =>
                  linkSession(appId, activeSessionSummary.id, activeSessionSummary.score)
              : undefined
          }
          onEdit={(app) => {
            setEditingRecord(app);
            setDrawerOpen(true);
          }}
          onDelete={removeApplication}
          onOpenCreate={() => {
            setEditingRecord(null);
            setDrawerOpen(true);
          }}
          onResetSeeds={resetSeeds}
        />

        <ApplicationFormDrawer
          open={drawerOpen}
          editingRecord={editingRecord}
          onClose={() => {
            setDrawerOpen(false);
            setEditingRecord(null);
          }}
          onSave={handleSave}
        />
      </div>
    </PageShell>
  );
}

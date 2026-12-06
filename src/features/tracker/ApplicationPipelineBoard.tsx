import { useState } from 'react';
import { Link2, Pencil, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { ApplicationStage } from '@/domains/interview/types/interview.types';
import type {
  ApplicationSource,
  JobApplicationRecord,
} from '@/domains/resume/repositories/applicationTrackerRepository';
import { Button } from '@/shared/ui/Button';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { cn } from '@/shared/ui/cn';

interface ApplicationPipelineBoardProps {
  applications: JobApplicationRecord[];
  stageCounts: Record<ApplicationStage, number>;
  activeSessionSummary?: { id: string; score: number; roleTitle: string } | null;
  onUpdateStage: (id: string, stage: ApplicationStage) => void;
  onLaunchMock: (app: JobApplicationRecord) => void;
  onLinkActiveSession?: (appId: string) => void;
  onEdit: (app: JobApplicationRecord) => void;
  onDelete: (id: string) => void;
  onOpenCreate: () => void;
  onResetSeeds: () => void;
}

const STAGE_META: Array<{
  id: ApplicationStage;
  label: string;
  tone: string;
}> = [
  { id: 'saved', label: 'Saved', tone: 'border-hairline-strong bg-surface text-ink' },
  { id: 'applied', label: 'Applied', tone: 'border-hairline-strong bg-paper text-ink' },
  { id: 'oa', label: 'OA / Test', tone: 'border-amber/35 bg-amber-soft text-amber' },
  { id: 'interview', label: 'Interview', tone: 'border-terracotta/35 bg-accent-soft text-terracotta' },
  { id: 'offer', label: 'Offer', tone: 'border-forest/35 bg-forest-soft text-forest' },
  { id: 'rejected', label: 'Rejected', tone: 'border-crimson/35 bg-crimson-soft text-crimson' },
];

const SOURCE_LABELS: Record<ApplicationSource, { label: string; tone: string }> = {
  'campus-drive': {
    label: 'Campus Drive',
    tone: 'border-terracotta/35 bg-accent-soft text-terracotta',
  },
  'off-campus': {
    label: 'Off-Campus',
    tone: 'border-hairline-strong bg-surface text-ink',
  },
  referral: {
    label: 'Referral',
    tone: 'border-forest/35 bg-forest-soft text-forest',
  },
};

export function ApplicationPipelineBoard({
  applications,
  stageCounts,
  activeSessionSummary,
  onUpdateStage,
  onLaunchMock,
  onLinkActiveSession,
  onEdit,
  onDelete,
  onOpenCreate,
  onResetSeeds,
}: ApplicationPipelineBoardProps) {
  const [stageFilter, setStageFilter] = useState<'all' | ApplicationStage>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | ApplicationSource>('all');

  const filtered = applications.filter((app) => {
    const matchesStage = stageFilter === 'all' || app.stage === stageFilter;
    const matchesSource = sourceFilter === 'all' || app.source === sourceFilter;
    return matchesStage && matchesSource;
  });

  return (
    <div className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
      {/* Pipeline Strip */}
      <div className="grid grid-cols-2 divide-y divide-x divide-hairline bg-paper sm:grid-cols-6 sm:divide-y-0">
        {STAGE_META.map((stage) => {
          const isSelected = stageFilter === stage.id;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() =>
                setStageFilter((prev) => (prev === stage.id ? 'all' : stage.id))
              }
              aria-pressed={isSelected}
              className={cn(
                'p-3.5 text-left transition-colors cursor-pointer',
                isSelected ? 'bg-accent-soft' : 'hover:bg-surface'
              )}
            >
              <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                {stage.label}
              </span>
              <span className="mt-1 block font-mono text-2xl font-semibold tabular-nums text-ink">
                {stageCounts[stage.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter & Action Toolbar */}
      <div className="px-4 py-3 sm:px-5 bg-surface flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by source">
          <button
            type="button"
            onClick={() => {
              setStageFilter('all');
              setSourceFilter('all');
            }}
            className={cn(
              'rounded-[4px] border px-2.5 py-1 font-mono text-xs transition-colors cursor-pointer',
              stageFilter === 'all' && sourceFilter === 'all'
                ? 'border-ink bg-ink text-paper'
                : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
            )}
          >
            All ({applications.length})
          </button>
          {(['campus-drive', 'off-campus', 'referral'] as ApplicationSource[]).map((src) => {
            const active = sourceFilter === src;
            return (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter((prev) => (prev === src ? 'all' : src))}
                className={cn(
                  'rounded-[4px] border px-2.5 py-1 font-mono text-xs transition-colors cursor-pointer',
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
                )}
              >
                {SOURCE_LABELS[src].label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onResetSeeds}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore Samples</span>
          </Button>
          <Button variant="primary" size="sm" onClick={onOpenCreate}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Application</span>
          </Button>
        </div>
      </div>

      {/* Flat Application Ledger */}
      {filtered.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <p className="text-sm text-muted">
            No applications match the current stage or source filter.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setStageFilter('all');
              setSourceFilter('all');
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-hairline">
          {filtered.map((app) => {
            const sourceMeta = SOURCE_LABELS[app.source];
            const stageMeta = STAGE_META.find((s) => s.id === app.stage) ?? STAGE_META[0]!;

            return (
              <article
                key={app.id}
                className="p-4 sm:px-5 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center hover:bg-paper/60 transition-colors"
              >
                {/* Role & Company */}
                <div className="lg:col-span-4 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-semibold text-base text-ink">
                      {app.company}
                    </span>
                    <span
                      className={cn(
                        'rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] uppercase',
                        sourceMeta.tone
                      )}
                    >
                      {sourceMeta.label}
                    </span>
                    <span
                      className={cn(
                        'rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] uppercase',
                        stageMeta.tone
                      )}
                    >
                      {stageMeta.label}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-ink">{app.roleTitle}</p>
                  <p className="font-mono text-[11px] tabular-nums text-muted">
                    {app.ctcOrStipend} · {app.location} · Target {app.targetDate}
                  </p>
                  {app.notes ? (
                    <p className="text-xs leading-relaxed text-subtle line-clamp-2">{app.notes}</p>
                  ) : null}
                </div>

                {/* Stage Selector & Readiness */}
                <div className="lg:col-span-4 grid grid-cols-2 gap-3 items-center">
                  <div className="space-y-1">
                    <label
                      htmlFor={`stage-${app.id}`}
                      className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle"
                    >
                      Pipeline Stage
                    </label>
                    <select
                      id={`stage-${app.id}`}
                      value={app.stage}
                      onChange={(e) =>
                        onUpdateStage(app.id, e.target.value as ApplicationStage)
                      }
                      className="w-full h-9 rounded-[4px] border border-hairline-strong bg-paper px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none cursor-pointer"
                    >
                      {STAGE_META.map((stage) => (
                        <option key={stage.id} value={stage.id}>
                          {stage.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                      Readiness
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {app.linkedReadinessScore !== null ? (
                        <ScoreBadge score={app.linkedReadinessScore} />
                      ) : (
                        <span className="font-mono text-xs text-subtle">Not calibrated</span>
                      )}
                      {activeSessionSummary && onLinkActiveSession ? (
                        <button
                          type="button"
                          onClick={() => onLinkActiveSession(app.id)}
                          title={`Link score (${activeSessionSummary.score}/100) from ${activeSessionSummary.roleTitle}`}
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-terracotta hover:underline cursor-pointer"
                        >
                          <Link2 className="h-3 w-3" aria-hidden="true" />
                          <span>Link session</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="lg:col-span-4 flex flex-wrap items-center gap-2 lg:justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onLaunchMock(app)}
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Launch Mock for Role</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(app)}
                    aria-label={`Edit ${app.company} ${app.roleTitle}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(app.id)}
                    aria-label={`Delete ${app.company} ${app.roleTitle}`}
                    className="text-crimson hover:bg-crimson-soft hover:text-crimson"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

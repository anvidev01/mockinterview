import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import type { PersonalizedRoadmapPlan } from '@/domains/analytics/engine/roadmapEngine';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

interface PersonalizedRoadmapBoardProps {
  plan: PersonalizedRoadmapPlan;
  onToggleTask: (taskId: string) => void;
  onResetProgress: () => void;
}

export function PersonalizedRoadmapBoard({
  plan,
  onToggleTask,
  onResetProgress,
}: PersonalizedRoadmapBoardProps) {
  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="3-week personalized learning roadmap"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
            Phased Practice Schedule
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            3-Week Personalized Drill Plan
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs text-ink font-semibold tabular-nums">
            {plan.completedTasks}/{plan.totalTasks} tasks ({plan.completionPercent}%)
          </span>
          {plan.completedTasks > 0 ? (
            <button
              type="button"
              onClick={onResetProgress}
              className="font-mono text-[11px] text-muted hover:text-ink underline cursor-pointer"
            >
              Reset checklist
            </button>
          ) : null}
        </div>
      </div>

      <div className="divide-y divide-hairline">
        {plan.phases.map((phase) => {
          const phaseDone = phase.tasks.filter((t) => t.completed).length;

          return (
            <div key={phase.weekNumber} className="divide-y divide-hairline">
              <div className="flex flex-wrap items-baseline justify-between gap-2 bg-paper px-5 py-3 sm:px-6">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">{phase.heading}</h3>
                  <p className="text-xs text-muted">{phase.focusSummary}</p>
                </div>
                <span className="font-mono text-[11px] text-subtle tabular-nums">
                  {phaseDone}/{phase.tasks.length} complete
                </span>
              </div>

              <div className="divide-y divide-hairline">
                {phase.tasks.map((task) => (
                  <div
                    key={task.id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6 transition-colors',
                      task.completed ? 'bg-forest-soft/30' : 'bg-surface-raised'
                    )}
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                        onClick={() => onToggleTask(task.id)}
                        className={cn(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border transition-colors cursor-pointer',
                          task.completed
                            ? 'border-forest bg-forest text-paper'
                            : 'border-hairline-strong bg-paper hover:border-ink'
                        )}
                      >
                        {task.completed ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                      </button>

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'text-sm font-semibold',
                              task.completed ? 'line-through text-muted' : 'text-ink'
                            )}
                          >
                            {task.title}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-wider border border-hairline bg-surface px-1.5 py-0.5 rounded-[2px] text-subtle">
                            {task.sourceLabel}
                          </span>
                          <span className="font-mono text-[10px] text-subtle tabular-nums">
                            {task.estimatedMinutes} min
                          </span>
                        </div>
                        <p className="text-xs text-muted leading-relaxed">{task.description}</p>
                      </div>
                    </div>

                    <Link to={task.rehearsePath} className="shrink-0">
                      <Button variant="secondary" size="sm">
                        Rehearse this weak topic
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

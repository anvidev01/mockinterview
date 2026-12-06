import { useState } from 'react';
import { Check, Play, RotateCcw, Terminal } from 'lucide-react';
import {
  CODING_CHALLENGES,
  DEFAULT_SANDBOX_TIMEOUT_MS,
  getCodingChallenge,
  runCodingChallenge,
  type SandboxRunResult,
} from '@/domains/studio/engine/codingSandboxRunner';
import type { CodingArtifact } from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

interface CodingSandboxPanelProps {
  attachedArtifact: CodingArtifact | null;
  onAttachArtifact: (artifact: CodingArtifact | null) => void;
}

export function CodingSandboxPanel({
  attachedArtifact,
  onAttachArtifact,
}: CodingSandboxPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(
    attachedArtifact?.problemId ?? CODING_CHALLENGES[0]!.id
  );
  const challenge = getCodingChallenge(selectedId);

  const [codeByProblem, setCodeByProblem] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const item of CODING_CHALLENGES) {
      initial[item.id] = item.starterCode;
    }
    if (attachedArtifact?.problemId && attachedArtifact.code) {
      initial[attachedArtifact.problemId] = attachedArtifact.code;
    }
    return initial;
  });

  const [complexityNote, setComplexityNote] = useState<string>(
    attachedArtifact?.complexityNote ?? challenge.expectedComplexity
  );
  const [runResult, setRunResult] = useState<SandboxRunResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const currentCode = codeByProblem[challenge.id] ?? challenge.starterCode;

  const handleSelectChallenge = (nextId: string) => {
    const nextChallenge = getCodingChallenge(nextId);
    setSelectedId(nextId);
    setComplexityNote(nextChallenge.expectedComplexity);
    setRunResult(null);
  };

  const handleResetCode = () => {
    setCodeByProblem((prev) => ({
      ...prev,
      [challenge.id]: challenge.starterCode,
    }));
    setRunResult(null);
  };

  const handleRunTests = async () => {
    setIsRunning(true);
    try {
      const result = await runCodingChallenge({
        challenge,
        code: currentCode,
        timeoutMs: DEFAULT_SANDBOX_TIMEOUT_MS,
      });
      setRunResult(result);
    } finally {
      setIsRunning(false);
    }
  };

  const handleAttach = () => {
    const passedTests = runResult ? runResult.passedTests : 0;
    const totalTests = runResult ? runResult.totalTests : challenge.tests.length;
    onAttachArtifact({
      language: 'javascript',
      problemId: challenge.id,
      problemTitle: challenge.title,
      code: currentCode,
      passedTests,
      totalTests,
      complexityNote: complexityNote.trim() || challenge.expectedComplexity,
    });
  };

  const isAttachedToCurrent =
    attachedArtifact !== null && attachedArtifact.problemId === challenge.id;

  return (
    <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
      {/* Header & Challenge Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-terracotta" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-medium">
            Isolated JS Coding Sandbox ({DEFAULT_SANDBOX_TIMEOUT_MS}ms Worker Guard)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CODING_CHALLENGES.map((item) => {
            const active = item.id === challenge.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectChallenge(item.id)}
                className={cn(
                  'rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
                  active
                    ? 'border-terracotta bg-accent-soft text-terracotta font-semibold'
                    : 'border-hairline-strong bg-paper text-muted hover:text-ink'
                )}
              >
                {item.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Problem Brief */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] divide-y lg:divide-y-0 lg:divide-x divide-hairline bg-paper">
        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-ink">
              {challenge.title}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider border border-hairline bg-surface px-1.5 py-0.5 rounded-[2px] text-subtle">
              {challenge.difficulty}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-muted">{challenge.prompt}</p>
        </div>

        <div className="p-4 sm:p-5 space-y-1 bg-surface">
          <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
            Target Complexity
          </div>
          <div className="font-mono text-xs text-ink font-medium">
            {challenge.expectedComplexity}
          </div>
          <div className="text-[11px] text-muted">
            Entry point: <code className="font-mono text-ink">{challenge.functionName}()</code>
          </div>
        </div>
      </div>

      {/* Editor */}
      <div className="p-4 sm:p-5 space-y-3 bg-surface-raised">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="coding-sandbox-editor"
            className="font-mono text-[10px] uppercase tracking-wider text-subtle"
          >
            JavaScript Implementation
          </label>
          <button
            type="button"
            onClick={handleResetCode}
            className="inline-flex items-center gap-1 font-mono text-[11px] text-muted hover:text-ink cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Starter
          </button>
        </div>

        <textarea
          id="coding-sandbox-editor"
          rows={11}
          spellCheck={false}
          value={currentCode}
          onChange={(e) =>
            setCodeByProblem((prev) => ({
              ...prev,
              [challenge.id]: e.target.value,
            }))
          }
          className="w-full rounded-[4px] border border-hairline-strong bg-paper p-3.5 font-mono text-[13px] leading-relaxed text-ink focus:border-terracotta focus:outline-none"
        />

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2.5 items-end">
          <div className="space-y-1">
            <label
              htmlFor="coding-complexity-note"
              className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
            >
              Time &amp; Space Complexity Checklist
            </label>
            <input
              id="coding-complexity-note"
              type="text"
              value={complexityNote}
              onChange={(e) => setComplexityNote(e.target.value)}
              placeholder="e.g. O(n) time using hash map, O(n) space"
              className="w-full rounded-[4px] border border-hairline-strong bg-paper px-3 py-2 font-mono text-xs text-ink focus:border-terracotta focus:outline-none"
            />
          </div>

          <Button
            variant="secondary"
            size="md"
            onClick={() => void handleRunTests()}
            disabled={isRunning}
          >
            <Play className="h-3.5 w-3.5" />
            {isRunning ? 'Running Worker...' : 'Run Tests'}
          </Button>

          <Button variant="primary" size="md" onClick={handleAttach}>
            <Check className="h-3.5 w-3.5" />
            {isAttachedToCurrent ? 'Update Attached Run' : 'Attach Code to Answer'}
          </Button>
        </div>
      </div>

      {/* Results Ledger */}
      {runResult ? (
        <div className="divide-y divide-hairline bg-paper">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 bg-surface">
            <span
              className={cn(
                'font-mono text-xs font-semibold tabular-nums',
                runResult.timedOut || runResult.error
                  ? 'text-crimson'
                  : runResult.passedTests === runResult.totalTests
                    ? 'text-forest'
                    : 'text-amber'
              )}
            >
              {runResult.timedOut
                ? 'Timed Out (1500ms limit exceeded)'
                : runResult.error
                  ? `Execution Error: ${runResult.error}`
                  : `${runResult.passedTests}/${runResult.totalTests} visible tests passed`}
            </span>
            <span className="font-mono text-[11px] text-subtle tabular-nums">
              Runtime: {runResult.runtimeMs}ms
            </span>
          </div>

          {runResult.testResults.length > 0 ? (
            <div className="divide-y divide-hairline">
              {runResult.testResults.map((test) => (
                <div
                  key={test.name}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] border',
                        test.passed
                          ? 'border-forest/30 bg-forest-soft text-forest'
                          : 'border-crimson/30 bg-crimson-soft text-crimson'
                      )}
                    >
                      {test.passed ? 'Pass' : 'Fail'}
                    </span>
                    <span className="font-medium text-ink">{test.name}</span>
                  </div>
                  <div className="font-mono text-[11px] text-muted tabular-nums">
                    Expected {test.expected} | Got {test.error ? test.error : test.actual}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {runResult.stdout.length > 0 ? (
            <div className="px-5 py-3 bg-surface space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Captured Stdout
              </div>
              <pre className="font-mono text-xs text-ink whitespace-pre-wrap">
                {runResult.stdout.join('\n')}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

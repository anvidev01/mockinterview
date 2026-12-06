export interface CodingChallengeTestCase {
  name: string;
  args: unknown[];
  expected: unknown;
}

export interface CodingChallenge {
  id: 'two-sum' | 'rate-limiter' | 'valid-parentheses';
  title: string;
  difficulty: 'Easy' | 'Medium';
  functionName: string;
  prompt: string;
  starterCode: string;
  expectedComplexity: string;
  tests: CodingChallengeTestCase[];
}

export interface CodingTestResult {
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
}

export interface SandboxRunResult {
  problemId: string;
  passedTests: number;
  totalTests: number;
  runtimeMs: number;
  stdout: string[];
  timedOut: boolean;
  error: string | null;
  testResults: CodingTestResult[];
}

export const CODING_CHALLENGES: readonly CodingChallenge[] = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    functionName: 'twoSum',
    prompt:
      'Given an array of integers nums and an integer target, return the two indices [i, j] (i < j) such that nums[i] + nums[j] === target.',
    expectedComplexity: 'O(n) time, O(n) space',
    starterCode: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i += 1) {
    const complement = target - nums[i];
    if (seen.has(complement)) {
      return [seen.get(complement), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
    tests: [
      { name: 'Basic pair', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { name: 'Unsorted pair', args: [[3, 2, 4], 6], expected: [1, 2] },
      { name: 'Duplicate values', args: [[3, 3], 6], expected: [0, 1] },
      { name: 'Negative integers', args: [[-4, 1, 8, 12], 4], expected: [0, 2] },
    ],
  },
  {
    id: 'rate-limiter',
    title: 'Rate Limiter Sliding Window',
    difficulty: 'Medium',
    functionName: 'allowRequests',
    prompt:
      'Given sorted request timestamps in ms, windowMs, and limit, return a boolean array indicating whether each request is allowed within the inclusive sliding window [t - windowMs + 1, t].',
    expectedComplexity: 'O(n) time, O(limit) space',
    starterCode: `function allowRequests(timestamps, windowMs, limit) {
  const queue = [];
  let head = 0;
  const results = [];

  for (const ts of timestamps) {
    const windowStart = ts - windowMs + 1;
    while (head < queue.length && queue[head] < windowStart) {
      head += 1;
    }
    const activeCount = queue.length - head;
    if (activeCount < limit) {
      queue.push(ts);
      results.push(true);
    } else {
      results.push(false);
    }
  }
  return results;
}`,
    tests: [
      {
        name: 'Burst capped at 2 per 1000ms',
        args: [[100, 200, 300, 1100], 1000, 2],
        expected: [true, true, false, true],
      },
      {
        name: 'Window boundary inclusive',
        args: [[0, 500, 999, 1000], 1000, 2],
        expected: [true, true, false, true],
      },
      {
        name: 'Zero limit blocks all',
        args: [[10, 20], 500, 0],
        expected: [false, false],
      },
      {
        name: 'Empty input stream',
        args: [[], 1000, 3],
        expected: [],
      },
    ],
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    functionName: 'isValidBrackets',
    prompt:
      'Given a string containing (), [], and {}, determine if every opening bracket is closed in the exact matching order.',
    expectedComplexity: 'O(n) time, O(n) space',
    starterCode: `function isValidBrackets(s) {
  const stack = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (pairs[ch]) {
      if (stack.pop() !== pairs[ch]) {
        return false;
      }
    }
  }
  return stack.length === 0;
}`,
    tests: [
      { name: 'Nested valid brackets', args: ['{[()]}'], expected: true },
      { name: 'Sequential pairs', args: ['()[]{}'], expected: true },
      { name: 'Mismatched order', args: ['([)]'], expected: false },
      { name: 'Unclosed opener', args: ['((('], expected: false },
    ],
  },
] as const;

export function getCodingChallenge(id: string): CodingChallenge {
  return CODING_CHALLENGES.find((c) => c.id === id) ?? CODING_CHALLENGES[0]!;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((val, idx) => deepEqual(val, b[idx]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a as Record<string, unknown>);
    const keysB = Object.keys(b as Record<string, unknown>);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) =>
      deepEqual(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k]
      )
    );
  }
  return false;
}

function formatValue(val: unknown): string {
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function buildWorkerSource(
  code: string,
  functionName: string,
  tests: CodingChallengeTestCase[]
): string {
  const serializedTests = JSON.stringify(tests);
  return `
self.onmessage = function() {
  const logs = [];
  const origLog = console.log;
  console.log = function(...args) {
    logs.push(args.map((item) => {
      try { return typeof item === 'string' ? item : JSON.stringify(item); }
      catch { return String(item); }
    }).join(' '));
  };
  const start = performance.now();
  try {
    const factory = new Function(
      ${JSON.stringify(code)} + '\\nreturn typeof ' + ${JSON.stringify(functionName)} + ' === "function" ? ' + ${JSON.stringify(functionName)} + ' : null;'
    );
    const fn = factory();
    if (typeof fn !== 'function') {
      self.postMessage({
        error: 'Expected function "' + ${JSON.stringify(functionName)} + '" to be defined.',
        stdout: logs,
        runtimeMs: Math.round(performance.now() - start),
        results: []
      });
      return;
    }
    const tests = ${serializedTests};
    const results = tests.map((t) => {
      try {
        const clonedArgs = JSON.parse(JSON.stringify(t.args));
        const actual = fn(...clonedArgs);
        return { name: t.name, expected: t.expected, actual };
      } catch (err) {
        return {
          name: t.name,
          expected: t.expected,
          actual: undefined,
          error: err instanceof Error ? err.message : String(err)
        };
      }
    });
    self.postMessage({
      error: null,
      stdout: logs,
      runtimeMs: Math.max(1, Math.round(performance.now() - start)),
      results
    });
  } catch (err) {
    self.postMessage({
      error: err instanceof Error ? err.message : String(err),
      stdout: logs,
      runtimeMs: Math.round(performance.now() - start),
      results: []
    });
  } finally {
    console.log = origLog;
  }
};
`;
}

function runInlineFallback(
  challenge: CodingChallenge,
  code: string
): SandboxRunResult {
  const stdout: string[] = [];
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const origLog = console.log;
  console.log = (...args: unknown[]) => {
    stdout.push(
      args
        .map((item) => {
          try {
            return typeof item === 'string' ? item : JSON.stringify(item);
          } catch {
            return String(item);
          }
        })
        .join(' ')
    );
  };

  try {
    const factory = new Function(
      `${code}\nreturn typeof ${challenge.functionName} === "function" ? ${challenge.functionName} : null;`
    ) as () => ((...args: unknown[]) => unknown) | null;
    const fn = factory();
    if (typeof fn !== 'function') {
      return {
        problemId: challenge.id,
        passedTests: 0,
        totalTests: challenge.tests.length,
        runtimeMs: 1,
        stdout,
        timedOut: false,
        error: `Expected function "${challenge.functionName}" to be defined.`,
        testResults: [],
      };
    }

    const testResults: CodingTestResult[] = challenge.tests.map((testCase) => {
      try {
        const clonedArgs = JSON.parse(JSON.stringify(testCase.args)) as unknown[];
        const actual = fn(...clonedArgs);
        const passed = deepEqual(actual, testCase.expected);
        return {
          name: testCase.name,
          passed,
          expected: formatValue(testCase.expected),
          actual: formatValue(actual),
        };
      } catch (err) {
        return {
          name: testCase.name,
          passed: false,
          expected: formatValue(testCase.expected),
          actual: 'threw error',
          error: err instanceof Error ? err.message : String(err),
        };
      }
    });

    const elapsed =
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;

    return {
      problemId: challenge.id,
      passedTests: testResults.filter((r) => r.passed).length,
      totalTests: testResults.length,
      runtimeMs: Math.max(1, Math.round(elapsed)),
      stdout,
      timedOut: false,
      error: null,
      testResults,
    };
  } catch (err) {
    return {
      problemId: challenge.id,
      passedTests: 0,
      totalTests: challenge.tests.length,
      runtimeMs: 1,
      stdout,
      timedOut: false,
      error: err instanceof Error ? err.message : String(err),
      testResults: [],
    };
  } finally {
    console.log = origLog;
  }
}

export const DEFAULT_SANDBOX_TIMEOUT_MS = 1500;

export async function runCodingChallenge(params: {
  challenge: CodingChallenge;
  code: string;
  timeoutMs?: number;
}): Promise<SandboxRunResult> {
  const { challenge, code, timeoutMs = DEFAULT_SANDBOX_TIMEOUT_MS } = params;

  const canUseWorker =
    typeof Worker !== 'undefined' &&
    typeof Blob !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function';

  if (!canUseWorker) {
    return runInlineFallback(challenge, code);
  }

  let objectUrl: string | null = null;
  let worker: Worker | null = null;

  try {
    const source = buildWorkerSource(code, challenge.functionName, challenge.tests);
    const blob = new Blob([source], { type: 'application/javascript' });
    objectUrl = URL.createObjectURL(blob);
    worker = new Worker(objectUrl);
  } catch {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
    return runInlineFallback(challenge, code);
  }

  return new Promise<SandboxRunResult>((resolve) => {
    let settled = false;
    const cleanup = () => {
      if (worker) {
        try {
          worker.terminate();
        } catch {
          // Ignore worker terminate errors.
        }
      }
      if (objectUrl) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore URL revoke errors.
        }
      }
    };

    const timer = globalThis.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        problemId: challenge.id,
        passedTests: 0,
        totalTests: challenge.tests.length,
        runtimeMs: timeoutMs,
        stdout: [],
        timedOut: true,
        error: `Execution timed out after ${timeoutMs}ms (infinite loop guard triggered).`,
        testResults: [],
      });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent<{
      error: string | null;
      stdout: string[];
      runtimeMs: number;
      results: Array<{
        name: string;
        expected: unknown;
        actual: unknown;
        error?: string;
      }>;
    }>) => {
      if (settled) return;
      settled = true;
      globalThis.clearTimeout(timer);
      cleanup();

      const payload = event.data;
      const testResults: CodingTestResult[] = (payload.results ?? []).map((item) => {
        const passed = !item.error && deepEqual(item.actual, item.expected);
        return {
          name: item.name,
          passed,
          expected: formatValue(item.expected),
          actual: item.error ? 'threw error' : formatValue(item.actual),
          error: item.error,
        };
      });

      resolve({
        problemId: challenge.id,
        passedTests: testResults.filter((r) => r.passed).length,
        totalTests: challenge.tests.length,
        runtimeMs: payload.runtimeMs ?? 1,
        stdout: payload.stdout ?? [],
        timedOut: false,
        error: payload.error ?? null,
        testResults,
      });
    };

    worker.onerror = (event: ErrorEvent) => {
      if (settled) return;
      settled = true;
      globalThis.clearTimeout(timer);
      cleanup();
      resolve({
        problemId: challenge.id,
        passedTests: 0,
        totalTests: challenge.tests.length,
        runtimeMs: 1,
        stdout: [],
        timedOut: false,
        error: event.message || 'Worker execution failed.',
        testResults: [],
      });
    };

    worker.postMessage('run');
  });
}

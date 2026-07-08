import vm from "node:vm";

export type TestResult = {
  name: string;
  passed: boolean;
  error?: string;
};

export type ScriptContext = {
  variables: Record<string, string>;
  request: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body: string;
  };
  response?: {
    status: number | null;
    body: string;
    headers: Record<string, string>;
  };
};

function createExpect(actual: unknown) {
  return {
    to: {
      equal(expected: unknown) {
        if (actual !== expected) {
          throw new Error(`Expected ${JSON.stringify(actual)} to equal ${JSON.stringify(expected)}`);
        }
      },
      be: {
        above(n: number) {
          if (typeof actual !== "number" || actual <= n) {
            throw new Error(`Expected ${actual} to be above ${n}`);
          }
        },
        below(n: number) {
          if (typeof actual !== "number" || actual >= n) {
            throw new Error(`Expected ${actual} to be below ${n}`);
          }
        },
        oneOf(values: unknown[]) {
          if (!values.includes(actual)) {
            throw new Error(`Expected ${JSON.stringify(actual)} to be one of ${JSON.stringify(values)}`);
          }
        },
      },
      include(substr: string) {
        if (typeof actual !== "string" || !actual.includes(substr)) {
          throw new Error(`Expected ${String(actual)} to include ${substr}`);
        }
      },
    },
    eql(expected: unknown) {
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(`Expected ${JSON.stringify(actual)} to deeply equal ${JSON.stringify(expected)}`);
      }
    },
  };
}

export function runScript(
  script: string,
  ctx: ScriptContext,
  phase: "prerequest" | "test",
): { variables: Record<string, string>; tests: TestResult[]; logs: string[] } {
  if (!script?.trim()) {
    return { variables: { ...ctx.variables }, tests: [], logs: [] };
  }

  const variables = { ...ctx.variables };
  const tests: TestResult[] = [];
  const logs: string[] = [];

  const af = {
    environment: {
      get: (key: string) => variables[key],
      set: (key: string, value: string) => {
        variables[key] = String(value);
      },
    },
    variables: {
      get: (key: string) => variables[key],
      set: (key: string, value: string) => {
        variables[key] = String(value);
      },
    },
    request: {
      method: ctx.request.method,
      url: ctx.request.url,
      headers: ctx.request.headers,
      body: ctx.request.body,
    },
    response: ctx.response
      ? {
          status: ctx.response.status,
          body: ctx.response.body,
          headers: ctx.response.headers,
          json: () => {
            try {
              return JSON.parse(ctx.response!.body);
            } catch {
              throw new Error("Response body is not valid JSON");
            }
          },
          text: () => ctx.response!.body,
        }
      : undefined,
    test: (name: string, fn: () => void) => {
      try {
        fn();
        tests.push({ name, passed: true });
      } catch (err) {
        tests.push({
          name,
          passed: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    },
    expect: (actual: unknown) => createExpect(actual),
  };

  const sandbox: vm.Context = {
    af,
    console: {
      log: (...args: unknown[]) => logs.push(args.map(String).join(" ")),
    },
  };

  try {
    const wrapped = phase === "test"
      ? `(function() { ${script} })()`
      : `(function() { ${script} })()`;
    vm.runInNewContext(wrapped, sandbox, {
      timeout: 5000,
      displayErrors: true,
    });
  } catch (err) {
    if (phase === "test") {
      tests.push({
        name: "Script execution",
        passed: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } else {
      throw new Error(`Pre-request script failed: ${err instanceof Error ? err.message : err}`);
    }
  }

  return { variables, tests, logs };
}

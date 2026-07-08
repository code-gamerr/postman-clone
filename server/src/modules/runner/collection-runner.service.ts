import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { RunnerService, ExecuteRequestDto } from "./runner.service";

export type CollectionRunRequest = {
  requests: ExecuteRequestDto[];
  iterations?: number;
  delay_ms?: number;
  variables?: Record<string, string>;
  collection_name?: string;
};

@Injectable()
export class CollectionRunnerService {
  constructor(private readonly runner: RunnerService) {}

  async runCollection(dto: CollectionRunRequest) {
    const runId = randomUUID();
    const iterations = dto.iterations ?? 1;
    const delayMs = dto.delay_ms ?? 0;
    let variables = { ...dto.variables };

    const results: Array<{
      name: string;
      method: string;
      url: string;
      iteration: number;
      status: number | null;
      time_ms: number;
      error: string | null;
      tests: { name: string; passed: boolean; error?: string }[];
      test_passed: number;
      test_failed: number;
    }> = [];

    for (let i = 0; i < iterations; i++) {
      for (const [idx, req] of dto.requests.entries()) {
        const result = await this.runner.execute({
          ...req,
          variables,
        });

        variables = result.variables;

        const passed = result.tests.filter((t) => t.passed).length;
        const failed = result.tests.filter((t) => !t.passed).length;

        results.push({
          name: req.name ?? `Request ${idx + 1}`,
          method: req.method,
          url: req.url,
          iteration: i + 1,
          status: result.status,
          time_ms: result.time_ms,
          error: result.error,
          tests: result.tests,
          test_passed: passed,
          test_failed: failed,
        });

        if (delayMs > 0) {
          await new Promise((r) => setTimeout(r, delayMs));
        }
      }
    }

    const totalTests = results.reduce((s, r) => s + r.test_passed + r.test_failed, 0);
    const passedTests = results.reduce((s, r) => s + r.test_passed, 0);
    const failedTests = results.reduce((s, r) => s + r.test_failed, 0);
    const avgMs =
      results.length > 0
        ? Math.round(results.reduce((s, r) => s + r.time_ms, 0) / results.length)
        : 0;

    return {
      run_id: runId,
      collection_name: dto.collection_name ?? "Collection",
      results,
      summary: {
        requests: results.length,
        iterations,
        tests_total: totalTests,
        tests_passed: passedTests,
        tests_failed: failedTests,
        avg_time_ms: avgMs,
        failed_requests: results.filter((r) => r.error || (r.status && r.status >= 400)).length,
      },
    };
  }
}

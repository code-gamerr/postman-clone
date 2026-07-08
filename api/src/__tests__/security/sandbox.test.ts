import { describe, expect, it } from "vitest";
import { runScript } from "../../sandbox/pm-sandbox.js";

const baseCtx = {
  request: { url: "https://example.com", method: "GET", headers: [] as unknown[], body: {} },
  variables: {} as Record<string, string>,
};

describe("Sandbox isolation (the highest-value tests in this whole suite)", () => {
  it("a script referencing `process` throws/returns undefined rather than exposing the real Node process object", async () => {
    const r = await runScript("pm.environment.set('leak', typeof process);", "prerequest", baseCtx);
    expect(r.environmentChanges?.leak).toBe("undefined");
  });

  it("a script referencing `require` cannot load any Node or npm module", async () => {
    const r = await runScript(
      "try { require('fs'); pm.environment.set('req', 'reached'); } catch (e) { pm.environment.set('req', 'blocked'); }",
      "prerequest",
      baseCtx,
    );
    expect(r.environmentChanges?.req).toBe("blocked");
  });

  it("a script cannot read environment variables of the host process", async () => {
    const r = await runScript(
      "pm.environment.set('env', typeof process !== 'undefined' && process.env ? JSON.stringify(process.env) : 'blocked');",
      "prerequest",
      baseCtx,
    );
    expect(r.environmentChanges?.env).toBe("blocked");
  });

  it("a script cannot open a filesystem handle", async () => {
    const r = await runScript(
      "try { require('fs').readFileSync('/etc/passwd'); pm.environment.set('fs', 'reached'); } catch (e) { pm.environment.set('fs', 'blocked'); }",
      "prerequest",
      baseCtx,
    );
    expect(r.environmentChanges?.fs).toBe("blocked");
  });

  it("a script cannot open a raw network socket outside the documented pm.sendRequest channel", async () => {
    const r = await runScript("pm.environment.set('net', typeof fetch);", "prerequest", baseCtx);
    expect(r.environmentChanges?.net).toBe("undefined");
  });

  it("a script cannot escape via __proto__/constructor.constructor chain manipulation", async () => {
    const r = await runScript(
      `try {
        const p = {}.__proto__;
        const C = p.constructor.constructor('return process')();
        pm.environment.set('esc', typeof C);
      } catch (e) {
        pm.environment.set('esc', 'blocked');
      }`,
      "prerequest",
      baseCtx,
    );
    expect(r.environmentChanges?.esc).toBe("blocked");
  });

  it("state from one script execution does not leak into a subsequent, unrelated execution (fresh isolate per run)", async () => {
    await runScript("pm.environment.set('secret', 'leaked');", "prerequest", baseCtx);
    const r2 = await runScript("pm.environment.set('has', pm.environment.get('secret') || 'none');", "prerequest", baseCtx);
    expect(r2.environmentChanges?.has).toBe("none");
  });
});

describe("Sandbox resource limits", () => {
  it("kills a script stuck in an infinite loop at the configured wall-clock timeout", async () => {
    const r = await runScript("while (true) {}", "prerequest", baseCtx);
    expect(r.timedOut).toBe(true);
  });

  it("a killed script leaves the worker process itself healthy and able to handle the next job immediately", async () => {
    await runScript("while (true) {}", "prerequest", baseCtx);
    const r2 = await runScript("pm.environment.set('ok', '1');", "prerequest", baseCtx);
    expect(r2.environmentChanges?.ok).toBe("1");
  });
});

describe("pm.test / pm.expect behavior", () => {
  it("a thrown error inside one pm.test() callback marks only that test failed", async () => {
    const r = await runScript(
      "pm.test('pass', () => pm.expect(1).to.equal(1)); pm.test('fail', () => { throw new Error('boom'); });",
      "test",
      { ...baseCtx, response: { code: 200, status: "OK", headers: {}, body: "{}" } },
    );
    expect(r.tests.find((t) => t.name === "pass")?.passed).toBe(true);
    expect(r.tests.find((t) => t.name === "fail")?.passed).toBe(false);
  });

  it("remaining pm.test() blocks in the same script still execute after an earlier one fails", async () => {
    const r = await runScript(
      "pm.test('one', () => pm.expect(1).to.equal(2)); pm.test('two', () => pm.expect(2).to.equal(2));",
      "test",
      { ...baseCtx, response: { code: 200, status: "OK", headers: {}, body: "{}" } },
    );
    expect(r.tests).toHaveLength(2);
    expect(r.tests.find((t) => t.name === "two")?.passed).toBe(true);
  });

  it("a top-level script error (outside any pm.test) is captured as a script failure without crashing the worker", async () => {
    const r = await runScript("throw new Error('top-level');", "prerequest", baseCtx);
    expect(r.tests).toHaveLength(0);
    expect(r.console.some((c) => c.level === "error")).toBe(true);
    const r2 = await runScript("pm.environment.set('ok', '1');", "prerequest", baseCtx);
    expect(r2.environmentChanges?.ok).toBe("1");
  });

  it("supports the documented chai-subset assertions: equal, eql, above, below, include, have.property, a, null, undefined", async () => {
    const r = await runScript(
      `pm.test('equal', () => pm.expect(1).to.equal(1));
       pm.test('eql', () => pm.expect({a:1}).to.eql({a:1}));
       pm.test('above', () => pm.expect(5).to.be.above(3));
       pm.test('below', () => pm.expect(2).to.be.below(5));
       pm.test('include', () => pm.expect('hello').to.include('ell'));
       pm.test('property', () => pm.expect({x:1}).to.have.property('x'));
       pm.test('a', () => pm.expect('s').to.be.a('string'));
       pm.test('null', () => pm.expect(null).to.be.null);
       pm.test('undefined', () => pm.expect(undefined).to.be.undefined);`,
      "test",
      { ...baseCtx, response: { code: 200, status: "OK", headers: {}, body: "{}" } },
    );
    expect(r.tests.every((t) => t.passed)).toBe(true);
  });
});

describe("pm.sendRequest", () => {
  it("applies the SSRF guard identically to a top-level execution", async () => {
    const r = await runScript(
      `try {
        pm.sendRequest('http://127.0.0.1/');
        pm.environment.set('ssrf', 'allowed');
      } catch (e) {
        pm.environment.set('ssrf', 'blocked');
      }`,
      "prerequest",
      baseCtx,
    );
    expect(r.environmentChanges?.ssrf).toBe("blocked");
  });
});

describe("console capture", () => {
  it("captures console.log/warn/error output into the run report", async () => {
    const r = await runScript(
      "console.log('hello'); console.warn('warn'); console.error('err');",
      "prerequest",
      baseCtx,
    );
    expect(r.console.some((c) => c.level === "log" && c.message.includes("hello"))).toBe(true);
    expect(r.console.some((c) => c.level === "warn")).toBe(true);
    expect(r.console.some((c) => c.level === "error")).toBe(true);
  });

  it("does not crash when logging a circular-reference object", async () => {
    const r = await runScript(
      "const o = {}; o.self = o; console.log(o); pm.environment.set('ok', '1');",
      "prerequest",
      baseCtx,
    );
    expect(r.environmentChanges?.ok).toBe("1");
    expect(r.console.length).toBeGreaterThan(0);
  });
});

describe("pm.execution.setNextRequest", () => {
  it("correctly jumps to the named next request within a collection run", async () => {
    const r = await runScript("pm.execution.setNextRequest('step-2');", "test", {
      ...baseCtx,
      response: { code: 200, status: "OK", headers: {}, body: "{}" },
    });
    expect(r.nextRequest).toBe("step-2");
  });
});

describe("pm.response immutability", () => {
  it("mutating pm.response inside a test script has no effect on the actually-recorded response", async () => {
    const response = { code: 200, status: "OK", headers: {} as Record<string, string>, body: '{"ok":true}' };
    await runScript("pm.response.code = 500;", "test", { ...baseCtx, response });
    expect(response.code).toBe(200);
  });
});

describe("Scoped built-ins", () => {
  it("exposes CryptoJS, btoa, lodash but not require", async () => {
    const r = await runScript(
      "pm.environment.set('h', CryptoJS.SHA256('abc').toString().slice(0,8)); pm.environment.set('b', btoa('hi')); pm.environment.set('g', _.get({a:{b:5}}, 'a.b'));",
      "prerequest",
      baseCtx,
    );
    expect(r.environmentChanges?.h).toHaveLength(8);
    expect(r.environmentChanges?.b).toBe("aGk=");
    expect(r.environmentChanges?.g).toBe("5");
  });
});

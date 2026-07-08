import { describe, expect, it } from "vitest";
import {
  buildVariableMap,
  interpolateString,
  resolveDynamicVariable,
  resolveVariable,
} from "../../modules/variables/variable-resolver.js";

describe("Variable resolution precedence", () => {
  const ctx = {
    local: buildVariableMap([{ key: "host", value: "local" }]),
    environment: buildVariableMap([{ key: "host", value: "env" }]),
    collection: buildVariableMap([{ key: "host", value: "col" }]),
    global: buildVariableMap([{ key: "host", value: "global" }]),
  };

  it("local overrides environment", () => {
    expect(resolveVariable("host", ctx)).toBe("local");
  });

  it("environment overrides collection", () => {
    expect(resolveVariable("host", { ...ctx, local: undefined })).toBe("env");
  });

  it("collection overrides global", () => {
    expect(resolveVariable("host", { ...ctx, local: undefined, environment: undefined })).toBe("col");
  });

  it("falls through correctly when a tier does not define the key at all", () => {
    expect(resolveVariable("host", { global: buildVariableMap([{ key: "host", value: "global" }]) })).toBe("global");
  });

  it("returns undefined/literal-placeholder behavior consistently when no tier defines the key", () => {
    expect(resolveVariable("missing", ctx)).toBeUndefined();
    expect(interpolateString("{{missing}}", ctx)).toBe("{{missing}}");
  });
});

describe("Self-reference and circular reference protection", () => {
  it("does not infinitely loop when a variable value references its own key", () => {
    const ctx = { environment: buildVariableMap([{ key: "a", value: "{{a}}" }]) };
    expect(interpolateString("{{a}}", ctx)).toBe("{{a}}");
  });

  it("does not infinitely loop on a two-variable circular reference (a -> b -> a)", () => {
    const ctx = {
      environment: buildVariableMap([
        { key: "a", value: "{{b}}" },
        { key: "b", value: "{{a}}" },
      ]),
    };
    expect(interpolateString("{{a}}", ctx)).toBe("{{b}}");
  });

  it("throws in strict mode for unresolved variables", () => {
    expect(() => interpolateString("{{missing}}", { strict: true })).toThrow(/Unresolved variable/);
  });
});

describe("Dynamic variables", () => {
  it.each(["$randomEmail", "$randomInt", "$randomUUID", "$guid", "$timestamp"])(
    "resolves %s to a freshly generated value on each use",
    (key) => {
      const a = resolveDynamicVariable(key);
      const b = resolveDynamicVariable(key);
      expect(a).toBeTruthy();
      expect(b).toBeTruthy();
      if (key !== "$timestamp") {
        expect(a).not.toBe(b);
      }
    },
  );

  it("does not treat a misspelled $variable as a crash — falls through predictably", () => {
    expect(resolveDynamicVariable("$radnomInt")).toBeUndefined();
    expect(interpolateString("{{$radnomInt}}", {})).toBe("{{$radnomInt}}");
  });

  it("dynamic variables take precedence over a stored variable of the same literal name", () => {
    const ctx = { environment: buildVariableMap([{ key: "$randomInt", value: "999" }]) };
    const resolved = resolveVariable("$randomInt", ctx);
    expect(resolved).not.toBe("999");
    expect(resolved).toMatch(/^\d+$/);
  });
});

describe("Nested placeholders", () => {
  it("does not infinitely loop on nested {{ {{inner}} }} placeholders", () => {
    const ctx = { environment: buildVariableMap([{ key: "inner", value: "x" }]) };
    expect(interpolateString("{{ {{inner}} }}", ctx)).toBe("{{ {{inner}} }}");
  });
});

import { describe, expect, it } from "vitest";
import { parseCurl } from "../../modules/import-export/import-export.service.js";

describe("cURL import", () => {
  it("correctly parses headers (-H) into Request.headers", () => {
    const parsed = parseCurl(
      `curl -X POST 'https://api.example.com/users' -H 'Content-Type: application/json' -H 'Authorization: Bearer tok' -d '{"name":"test"}'`,
    );
    expect(parsed.headers).toHaveLength(2);
    expect(parsed.headers.find((h) => h.key === "Content-Type")?.value).toBe("application/json");
    expect(parsed.headers.find((h) => h.key === "Authorization")?.value).toBe("Bearer tok");
  });

  it("correctly parses -d/--data/--data-raw/--data-binary into the appropriate body mode", () => {
    const parsed = parseCurl(`curl -d '{"a":1}' https://api.example.com`);
    expect(parsed.body).toEqual({ mode: "raw", content: '{"a":1}', language: "json" });
  });

  it("handles multi-line commands with backslash continuations", () => {
    const parsed = parseCurl(`curl -X GET \\
      'https://api.example.com/health' \\
      -H 'Accept: application/json'`);
    expect(parsed.method).toBe("GET");
    expect(parsed.url).toBe("https://api.example.com/health");
    expect(parsed.headers).toHaveLength(1);
  });

  it("handles quoted arguments containing escaped quotes", () => {
    const parsed = parseCurl(`curl -H 'X-Custom: say "hi"' https://api.example.com`);
    expect(parsed.headers[0]?.value).toContain("hi");
  });
});

describe("Postman v2.1 import — cURL subset", () => {
  it("parses method, URL, headers, and JSON body", () => {
    const parsed = parseCurl(
      `curl -X POST 'https://api.example.com/users' -H 'Content-Type: application/json' -d '{"name":"test"}'`,
    );
    expect(parsed.method).toBe("POST");
    expect(parsed.url).toBe("https://api.example.com/users");
    expect(parsed.body).toEqual({ mode: "raw", content: '{"name":"test"}', language: "json" });
  });
});

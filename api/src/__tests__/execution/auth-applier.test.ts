import { describe, expect, it } from "vitest";
import { applyAuth } from "../../execution/auth-applier.js";
import { AppError } from "../../common/errors.js";

const baseReq = {
  method: "GET",
  url: "https://example.com/api",
  headers: [] as { key: string; value: string; enabled: boolean }[],
  params: [] as { key: string; value: string; enabled: boolean }[],
  body: { mode: "none" as const },
};

describe("auth applier", () => {
  it("applies bearer token", () => {
    const result = applyAuth({ ...baseReq, authConfig: { type: "bearer", token: "abc123" } });
    expect(result.headers.some((h) => h.key === "Authorization" && h.value === "Bearer abc123")).toBe(true);
  });

  it("applies basic auth", () => {
    const result = applyAuth({ ...baseReq, authConfig: { type: "basic", username: "u", password: "p" } });
    const auth = result.headers.find((h) => h.key === "Authorization");
    expect(auth?.value).toBe(`Basic ${Buffer.from("u:p").toString("base64")}`);
  });

  it("applies api key in header", () => {
    const result = applyAuth({
      ...baseReq,
      authConfig: { type: "apikey", key: "X-Api-Key", value: "secret", in: "header" },
    });
    expect(result.headers.some((h) => h.key === "X-Api-Key" && h.value === "secret")).toBe(true);
  });

  it("signs awsv4 requests", () => {
    const result = applyAuth({
      ...baseReq,
      method: "GET",
      authConfig: {
        type: "awsv4",
        accessKey: "AKIAIOSFODNN7EXAMPLE",
        secretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
        region: "us-east-1",
        service: "s3",
      },
    });
    const auth = result.headers.find((h) => h.key === "Authorization");
    expect(auth?.value).toMatch(/^AWS4-HMAC-SHA256 Credential=/);
    expect(result.headers.some((h) => h.key === "x-amz-date")).toBe(true);
  });

  it("signs hawk requests", () => {
    const result = applyAuth({
      ...baseReq,
      authConfig: { type: "hawk", authId: "dh37fgj492je", authKey: "werx64565xf", algorithm: "sha256" },
    });
    const auth = result.headers.find((h) => h.key === "Authorization");
    expect(auth?.value).toMatch(/^Hawk id="dh37fgj492je"/);
  });

  it("fails loudly on unsupported oauth2", () => {
    expect(() =>
      applyAuth({
        ...baseReq,
        authConfig: { type: "oauth2", grantType: "client_credentials", accessTokenUrl: "https://x.com" },
      }),
    ).toThrow(AppError);
  });

  it("fails loudly on unsupported digest", () => {
    expect(() =>
      applyAuth({ ...baseReq, authConfig: { type: "digest", username: "u", password: "p" } }),
    ).toThrow(AppError);
  });

  it("fails loudly on unsupported ntlm", () => {
    expect(() =>
      applyAuth({ ...baseReq, authConfig: { type: "ntlm", username: "u", password: "p", domain: "CORP" } }),
    ).toThrow(AppError);
  });
});

import { describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import { readFileSync } from "node:fs";
import { generateKeyPairSync } from "node:crypto";
import { resolve } from "node:path";
import { verifyAccessToken } from "../../common/jwt.js";

const privateKey = readFileSync(resolve(process.cwd(), "keys/jwt-private.pem"), "utf8");

describe("JWT tampering", () => {
  it("rejects a token with an invalid signature", () => {
    const token = jwt.sign({ sub: "user123" }, privateKey, { algorithm: "RS256" });
    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(() => verifyAccessToken(tampered)).toThrow();
  });

  it("rejects a token asserting alg: none", () => {
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({ sub: "user123" })).toString("base64url");
    const token = `${header}.${payload}.`;
    expect(() => verifyAccessToken(token)).toThrow();
  });

  it("rejects a token signed with a different/unknown key", () => {
    const { privateKey: otherKey } = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    const token = jwt.sign({ sub: "user123" }, otherKey, { algorithm: "RS256" });
    expect(() => verifyAccessToken(token)).toThrow();
  });

  it("accepts a valid RS256 token", () => {
    const token = jwt.sign({ sub: "user123" }, privateKey, { algorithm: "RS256", expiresIn: "15m" });
    expect(verifyAccessToken(token).sub).toBe("user123");
  });
});

describe("JWT tampering — expired token", () => {
  it("rejects an expired access token", () => {
    const token = jwt.sign({ sub: "user123" }, privateKey, { algorithm: "RS256", expiresIn: -1 });
    expect(() => verifyAccessToken(token)).toThrow();
  });
});

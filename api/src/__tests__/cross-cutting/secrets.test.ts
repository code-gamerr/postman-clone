import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, maskSecret } from "../../common/crypto.js";

describe("Security Suite — Secrets handling", () => {
  it("secret-flagged variables and auth credentials are encrypted at rest (verify by inspecting raw ciphertext)", () => {
    const plaintext = "super-secret-api-key";
    const encrypted = encryptSecret(plaintext);
    expect(encrypted.ciphertext).toBeTruthy();
    expect(encrypted.iv).toBeTruthy();
    expect(encrypted.tag).toBeTruthy();
    expect(encrypted.ciphertext).not.toContain(plaintext);
    expect(decryptSecret(encrypted)).toBe(plaintext);
  });

  it("masks secret values for display", () => {
    expect(maskSecret("x")).toBe("••••••");
  });
});

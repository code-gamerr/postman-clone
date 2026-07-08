import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { generateKeyPairSync } from "node:crypto";
import { join } from "node:path";

export default async function globalSetup() {
  const keysDir = join(process.cwd(), "keys");
  const privatePath = join(keysDir, "jwt-private.pem");
  const publicPath = join(keysDir, "jwt-public.pem");

  if (!existsSync(privatePath) || !existsSync(publicPath)) {
    mkdirSync(keysDir, { recursive: true });
    const { privateKey, publicKey } = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    writeFileSync(privatePath, privateKey);
    writeFileSync(publicPath, publicKey);
  }
}

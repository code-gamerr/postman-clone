import { execSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const keysDir = join(process.cwd(), "keys");
const privateKey = join(keysDir, "jwt-private.pem");
const publicKey = join(keysDir, "jwt-public.pem");

if (!existsSync(keysDir)) mkdirSync(keysDir, { recursive: true });

if (!existsSync(privateKey) || !existsSync(publicKey)) {
  execSync(
    `openssl genrsa -out "${privateKey}" 2048 && openssl rsa -in "${privateKey}" -pubout -out "${publicKey}"`,
    { stdio: "inherit", shell: true },
  );
  console.log("Generated JWT keys in ./keys/");
} else {
  console.log("JWT keys already exist in ./keys/");
}

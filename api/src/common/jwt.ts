import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import jwt from "jsonwebtoken";
import { config } from "../config/index.js";

let privateKey: string | null = null;
let publicKey: string | null = null;

function loadKeys() {
  if (!privateKey || !publicKey) {
    const privatePath = resolve(process.cwd(), config.JWT_PRIVATE_KEY_PATH ?? "./keys/jwt-private.pem");
    const publicPath = resolve(process.cwd(), config.JWT_PUBLIC_KEY_PATH ?? "./keys/jwt-public.pem");
    privateKey = readFileSync(privatePath, "utf8");
    publicKey = readFileSync(publicPath, "utf8");
  }
  return { privateKey, publicKey };
}

export type AccessTokenPayload = {
  sub: string;
};

export function signAccessToken(userId: string) {
  const { privateKey: key } = loadKeys();
  return jwt.sign({ sub: userId } satisfies AccessTokenPayload, key, {
    algorithm: "RS256",
    expiresIn: config.JWT_ACCESS_EXPIRES as jwt.SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const { publicKey: key } = loadKeys();
  return jwt.verify(token, key, { algorithms: ["RS256"] }) as AccessTokenPayload;
}

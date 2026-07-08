/**
 * One-time migration: encrypt any plaintext secret variables and auth credentials
 * already stored in the database before encryption was wired into CRUD.
 *
 * Usage: npx tsx src/scripts/migrate-encrypt-secrets.ts
 */
import mongoose from "mongoose";
import { config } from "../config/index.js";
import { encryptAuthConfig, encryptVariables, isEncryptedPayload } from "../common/crypto.js";
import { Collection } from "../models/Collection.js";
import { Environment } from "../models/Environment.js";
import { Folder } from "../models/Folder.js";
import { Request } from "../models/Request.js";

type VariableRow = { key: string; value: string; isSecret?: boolean; description?: string };

function needsVariableEncryption(variables: VariableRow[]) {
  return variables.some((v) => v.isSecret && typeof v.value === "string" && !isEncryptedPayload(v.value));
}

function needsAuthEncryption(auth: Record<string, unknown> | null | undefined) {
  if (!auth) return false;
  const secretFields = ["password", "token", "secretKey", "clientSecret", "authKey", "sessionToken", "accessToken", "refreshToken", "value"];
  return secretFields.some((f) => typeof auth[f] === "string" && auth[f] && !isEncryptedPayload(auth[f]));
}

async function migrate() {
  await mongoose.connect(config.MONGODB_URI);
  let count = 0;

  for (const doc of await Collection.find().lean()) {
    const vars = doc.variables as VariableRow[];
    const auth = doc.authConfig as Record<string, unknown> | null;
    if (needsVariableEncryption(vars) || needsAuthEncryption(auth)) {
      await Collection.updateOne(
        { _id: doc._id },
        { $set: { variables: encryptVariables(vars), authConfig: encryptAuthConfig(auth) } },
      );
      count++;
    }
  }

  for (const doc of await Environment.find().lean()) {
    const vars = doc.variables as VariableRow[];
    if (needsVariableEncryption(vars)) {
      await Environment.updateOne({ _id: doc._id }, { $set: { variables: encryptVariables(vars) } });
      count++;
    }
  }

  for (const doc of await Folder.find().lean()) {
    const auth = doc.authConfig as Record<string, unknown> | null;
    if (needsAuthEncryption(auth)) {
      await Folder.updateOne({ _id: doc._id }, { $set: { authConfig: encryptAuthConfig(auth) } });
      count++;
    }
  }

  for (const doc of await Request.find().lean()) {
    const auth = doc.authConfig as Record<string, unknown> | null;
    if (needsAuthEncryption(auth)) {
      await Request.updateOne({ _id: doc._id }, { $set: { authConfig: encryptAuthConfig(auth) } });
      count++;
    }
  }

  console.log(`Migration complete. Updated ${count} documents.`);
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});

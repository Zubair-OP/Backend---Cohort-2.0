import crypto from "crypto";
import { promisify } from "util";

const scrypt = promisify(crypto.scrypt);

export function generateIntegrationApiKey() {
  return `snitch_${crypto.randomBytes(32).toString("base64url")}`;
}

export async function hashIntegrationApiKey(apiKey, salt = crypto.randomBytes(16).toString("hex")) {
  const derivedKey = await scrypt(apiKey, salt, 64);
  return {
    hash: derivedKey.toString("hex"),
    salt,
  };
}

export async function verifyIntegrationApiKey(apiKey, expectedHash, salt) {
  const { hash } = await hashIntegrationApiKey(apiKey, salt);
  const actual = Buffer.from(hash, "hex");
  const expected = Buffer.from(expectedHash, "hex");

  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function integrationKeyLookup(apiKey) {
  return crypto.createHash("sha256").update(apiKey).digest("hex");
}

/** Random secret for OAuth client secrets and authorization codes. */
export function randomToken(prefix, bytes = 32) {
  return `${prefix}${crypto.randomBytes(bytes).toString("base64url")}`;
}

/** Issues (or rotates) the API key a seller's connection to an app uses. Returns the plain key once. */
export async function issueIntegrationKey(IntegrationModel, { ownerId, name, appId }) {
  const apiKey = generateIntegrationApiKey();
  const { hash, salt } = await hashIntegrationApiKey(apiKey);
  const integration = await IntegrationModel.findOneAndUpdate(
    { ownerId, name },
    {
      $set: { keyHash: hash, keySalt: salt, keyLookup: integrationKeyLookup(apiKey), active: true, ...(appId ? { appId } : {}) },
      $setOnInsert: { ownerId, name },
    },
    { upsert: true, returnDocument: "after" },
  );
  return { apiKey, integration };
}

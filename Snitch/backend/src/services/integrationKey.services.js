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

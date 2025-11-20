import crypto from "crypto";
import speakeasy from "speakeasy";

const MASTER_KEY = Buffer.from(process.env.MASTER_KEY_HEX || "", "hex");

function deriveUserSecretBase32(userId: string) {
  const h = crypto
    .createHmac("sha1", MASTER_KEY)
    .update(String(userId))
    .digest();
  return h.toString("base64").replace(/=/g, "").slice(0, 32);
}

export function generateOtpForUser(userId: string) {
  const secret = deriveUserSecretBase32(userId);
  return speakeasy.totp({ secret, encoding: "base32", step: 180, digits: 6 });
}

export function verifyOtpForUser(userId: string, token: string) {
  const secret = deriveUserSecretBase32(userId);
  return speakeasy.totp.verify({
    secret,
    encoding: "base32",
    token,
    step: 180,
    digits: 6,
    window: 1,
  });
}

import jwt from "jsonwebtoken";
import "dotenv";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const DEFAULT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || undefined;

export interface JwtBasePayload {
  sub: string;
  phoneNumber: string;
  role: string;
  sessionId?: string;
}

export function signJwt(
  payload: JwtBasePayload,
  options?: { expiresIn?: string | number; noExpiry?: boolean }
): string {
  const signOptions: jwt.SignOptions = {};

  if (!options?.noExpiry) {
    if (options?.expiresIn || DEFAULT_EXPIRES_IN) {
      signOptions.expiresIn = (options?.expiresIn ??
        DEFAULT_EXPIRES_IN) as jwt.SignOptions["expiresIn"];
    }
  }

  return jwt.sign(payload, JWT_SECRET, signOptions);
}

export function verifyJwt(token: string): JwtBasePayload {
  return jwt.verify(token, JWT_SECRET) as JwtBasePayload;
}

export interface TokenPayload {
  sub: string;
  phoneNumber: string;
  role: string;
  sessionId: string;
}

export interface TokenGeneratorPort {
  generate(payload: TokenPayload): string;
}


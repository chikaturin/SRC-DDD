import { signJwt } from "../../../src/configs/jwt.config";
import {
  TokenGeneratorPort,
  TokenPayload,
} from "../ports/token-generator.port";

export class JwtTokenGeneratorService implements TokenGeneratorPort {
  constructor(private readonly options: { noExpiry?: boolean } = {}) {}

  generate(payload: TokenPayload): string {
    return signJwt(payload, this.options);
  }
}

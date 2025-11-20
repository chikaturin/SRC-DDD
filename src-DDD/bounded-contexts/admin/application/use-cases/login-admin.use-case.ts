import { randomUUID } from "crypto";
import { LoginAdminInput, LoginAdminResult } from "../dto/login-admin.dto";
import { AdminRepositoryPort } from "../ports/admin.repository.port";
import { PasswordHasherPort } from "../../../../shared-kernel/ports/password-hasher.port";
import { TokenGeneratorPort } from "../../../../shared-kernel/ports/token-generator.port";
import { SessionStorePort } from "../../../../shared-kernel/ports/session-store.port";
import {
  AdminNotFoundError,
  InvalidCredentialsError,
} from "../errors/admin-auth.errors";
import { ROLE_ENUM } from "../../../../../src/common/enums/role.enum";

export class LoginAdminUseCase {
  constructor(
    private readonly adminRepository: AdminRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
    private readonly tokenGenerator: TokenGeneratorPort,
    private readonly sessionStore: SessionStorePort
  ) {}

  async execute(input: LoginAdminInput): Promise<LoginAdminResult> {
    const admin = await this.adminRepository.findByPhoneNumber(
      input.phoneNumber
    );

    if (!admin) {
      throw new AdminNotFoundError();
    }

    const isPasswordValid = await this.passwordHasher.compare(
      input.password,
      admin.passwordHash
    );

    if (!isPasswordValid) {
      throw new InvalidCredentialsError();
    }

    const sessionId = randomUUID();
    await this.sessionStore.store(admin.id, sessionId);

    const accessToken = this.tokenGenerator.generate({
      sub: admin.id,
      phoneNumber: admin.phoneNumber,
      role: ROLE_ENUM.ADMIN,
      sessionId,
    });

    return { accessToken };
  }
}

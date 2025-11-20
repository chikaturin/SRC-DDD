import { CreateAdminInput, CreateAdminResult } from "../dto/create-admin.dto";
import { AdminRepositoryPort } from "../ports/admin.repository.port";
import { PasswordHasherPort } from "../../../../shared-kernel/ports/password-hasher.port";
import { AdminPhoneAlreadyExistsError } from "../errors/admin-auth.errors";

export class CreateAdminUseCase {
  constructor(
    private readonly adminRepository: AdminRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort
  ) {}

  async execute(input: CreateAdminInput): Promise<CreateAdminResult> {
    const existing = await this.adminRepository.findByPhoneNumber(
      input.phoneNumber
    );

    if (existing) {
      throw new AdminPhoneAlreadyExistsError();
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const admin = this.adminRepository.create({
      phoneNumber: input.phoneNumber,
      passwordHash,
    });

    const saved = await this.adminRepository.save(admin);

    return CreateAdminResult.fromRecord(saved);
  }
}

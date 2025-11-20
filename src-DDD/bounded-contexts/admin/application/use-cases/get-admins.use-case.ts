import { AdminRepositoryPort } from "../ports/admin.repository.port";
import { AdminRecord } from "../ports/admin.repository.port";

export class GetAdminsUseCase {
  constructor(private readonly adminRepository: AdminRepositoryPort) {}

  async execute(): Promise<AdminRecord[]> {
    return this.adminRepository.findAll();
  }
}

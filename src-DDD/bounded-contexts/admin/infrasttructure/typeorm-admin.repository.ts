import { Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructure/databases/data-source";
import { Admin } from "../../../infrastructure/databases/entities/Admin";
import {
  AdminRecord,
  AdminRepositoryPort,
} from "../application/ports/admin.repository.port";

export class TypeormAdminRepository implements AdminRepositoryPort {
  private readonly repository: Repository<Admin>;

  constructor() {
    this.repository = AppDataSource.getRepository(Admin);
  }

  async findAll(): Promise<AdminRecord[]> {
    return this.repository.find();
  }

  async findByPhoneNumber(phoneNumber: string): Promise<AdminRecord | null> {
    const admin = await this.repository.findOne({
      where: { phoneNumber },
      select: {
        id: true,
        phoneNumber: true,
        passwordHash: true,
      },
    });

    return admin ?? null;
  }

  create(input: { phoneNumber: string; passwordHash: string }): AdminRecord {
    return this.repository.create({
      phoneNumber: input.phoneNumber,
      passwordHash: input.passwordHash,
    });
  }

  async save(admin: AdminRecord): Promise<AdminRecord> {
    return this.repository.save(admin as Admin);
  }
}

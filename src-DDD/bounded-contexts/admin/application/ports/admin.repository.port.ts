export interface AdminRecord {
  id: string;
  phoneNumber: string;
  passwordHash: string;
}

export interface AdminRepositoryPort {
  findAll(): Promise<AdminRecord[]>;
  findByPhoneNumber(phoneNumber: string): Promise<AdminRecord | null>;
  create(input: { phoneNumber: string; passwordHash: string }): AdminRecord;
  save(admin: AdminRecord): Promise<AdminRecord>;
}

import { AdminRecord } from "../ports/admin.repository.port";

export class CreateAdminInput {
  constructor(
    public readonly phoneNumber: string,
    public readonly password: string
  ) {}

  static fromRequest(request: { phoneNumber: string; password: string }) {
    return new CreateAdminInput(request.phoneNumber, request.password);
  }
}

export class CreateAdminResult {
  constructor(
    public readonly id: string,
    public readonly phoneNumber: string
  ) {}

  static fromRecord(record: AdminRecord) {
    return new CreateAdminResult(record.id, record.phoneNumber);
  }
}

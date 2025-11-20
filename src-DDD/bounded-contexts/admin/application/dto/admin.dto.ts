import { AdminRecord } from "../ports/admin.repository.port";

export class AdminDto {

    id: string;
    phoneNumber: string;

  constructor(id: string, phoneNumber: string) {
    this.id = id;
    this.phoneNumber = phoneNumber;
  }

  static fromRecord(record: AdminRecord): AdminDto {
    return new AdminDto(record.id, record.phoneNumber);
  }
}

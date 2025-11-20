import bcrypt from "bcryptjs";
import { PasswordHasherPort } from "../ports/password-hasher.port";

export class BcryptPasswordHasherService implements PasswordHasherPort {
  constructor(private readonly saltRounds = 10) {}

  hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}

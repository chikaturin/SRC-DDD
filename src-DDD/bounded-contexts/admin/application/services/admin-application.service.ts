import {
  GetAdminsUseCase,
  LoginAdminUseCase,
  CreateAdminUseCase,
} from "../use-cases/index";

import { LoginAdminInput, CreateAdminInput } from "../dto/index";

export class AdminApplicationService {
  constructor(
    private readonly getAdminsUseCase: GetAdminsUseCase,
    private readonly loginAdminUseCase: LoginAdminUseCase,
    private readonly createAdminUseCase: CreateAdminUseCase
  ) {}

  getAdmins() {
    return this.getAdminsUseCase.execute();
  }

  loginAdmin(input: LoginAdminInput) {
    return this.loginAdminUseCase.execute(input);
  }

  createAdmin(input: CreateAdminInput) {
    return this.createAdminUseCase.execute(input);
  }
}

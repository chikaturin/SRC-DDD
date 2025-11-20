import { AdminAuthHttpController } from "./presentation/controllers/admin-auth.controller";
import { TypeormAdminRepository } from "./infrasttructure/typeorm-admin.repository";
import { BcryptPasswordHasherService } from "../../shared-kernel/services/bcrypt-password-hasher.service";
import { JwtTokenGeneratorService } from "../../shared-kernel/services/jwt-token-generator.service";
import { RedisSessionStoreService } from "../../shared-kernel/services/redis-session-store.service";
import { GetAdminsUseCase } from "./application/use-cases/get-admins.use-case";
import { LoginAdminUseCase } from "./application/use-cases/login-admin.use-case";
import { CreateAdminUseCase } from "./application/use-cases/create-admin.use-case";
import { AdminApplicationService } from "./application/services/admin-application.service";

const adminRepository = new TypeormAdminRepository();
const passwordHasher = new BcryptPasswordHasherService();
const tokenGenerator = new JwtTokenGeneratorService({ noExpiry: true });
const sessionStore = new RedisSessionStoreService();

const getAdminsUseCase = new GetAdminsUseCase(adminRepository);
const loginAdminUseCase = new LoginAdminUseCase(
  adminRepository,
  passwordHasher,
  tokenGenerator,
  sessionStore
);
const createAdminUseCase = new CreateAdminUseCase(
  adminRepository,
  passwordHasher
);

const adminApplicationService = new AdminApplicationService(
  getAdminsUseCase,
  loginAdminUseCase,
  createAdminUseCase
);

const adminAuthHttpController = new AdminAuthHttpController(
  adminApplicationService
);

export const adminAuthControllers = {
  getAdmins: adminAuthHttpController.getAdmins,
  loginAdmin: adminAuthHttpController.loginAdmin,
  createAdmin: adminAuthHttpController.createAdmin,
};

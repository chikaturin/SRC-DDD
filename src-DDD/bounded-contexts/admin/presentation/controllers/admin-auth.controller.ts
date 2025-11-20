import { Request, Response } from "express";
import { z } from "zod";
import {
  createAdminSchema,
  loginAdminSchema,
} from "../validators/admin-auth.schema";
import { AdminApplicationService } from "../../application/services/admin-application.service";
import { ApplicationError } from "../../application/errors/admin-auth.errors";
import { CreateAdminInput, LoginAdminInput } from "../../application/dto";

export class AdminAuthHttpController {
  constructor(private readonly adminService: AdminApplicationService) {}

  getAdmins = async (_req: Request, res: Response): Promise<void> => {
    try {
      const admins = await this.adminService.getAdmins();
      res.json({ data: admins });
    } catch (error) {
      this.handleError(res, error, "Failed to fetch admins");
    }
  };

  loginAdmin = async (req: Request, res: Response): Promise<void> => {
    try {
      const parseResult = loginAdminSchema.safeParse(req.body);
      if (!parseResult.success) {
        res.status(400).json({
          message: "Validation failed",
          errors: parseResult.error.flatten((issue) => issue.message),
        });
        return;
      }

      const dto = LoginAdminInput.fromRequest(parseResult.data);
      const result = await this.adminService.loginAdmin(dto);

      res
        .status(200)
        .json({ message: "Login success", accessToken: result.accessToken });
    } catch (error) {
      this.handleError(res, error, "Failed to login admin");
    }
  };

  createAdmin = async (req: Request, res: Response): Promise<void> => {
    try {
      const parseResult = createAdminSchema.safeParse(req.body);
      if (!parseResult.success) {
        res.status(400).json({
          message: "Validation failed",
          errors: parseResult.error.flatten((issue) => issue.message),
        });
        return;
      }

      const dto = CreateAdminInput.fromRequest(parseResult.data);
      const result = await this.adminService.createAdmin(dto);

      res.status(201).json({ data: result });
    } catch (error) {
      this.handleError(res, error, "Failed to create admin");
    }
  };

  private handleError(res: Response, error: unknown, fallbackMessage: string) {
    console.error(fallbackMessage, error);
    if (error instanceof ApplicationError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }

    res.status(500).json({ message: fallbackMessage });
  }
}

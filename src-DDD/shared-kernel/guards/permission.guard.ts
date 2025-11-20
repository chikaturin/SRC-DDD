import { NextFunction, Request, Response } from "express";
import { authGuard } from "./auth.guard";
import { ROLE_ENUM } from "../enums/role.enum";

export function permit(...roles: Array<ROLE_ENUM>) {
  return authGuard({ roles, requireAuth: true });
}

export const permitAdmin = permit(ROLE_ENUM.ADMIN);
export const permitManager = permit(ROLE_ENUM.MANAGER);
export const permitStaff = permit(ROLE_ENUM.STAFF);
export const permitCustomer = permit(ROLE_ENUM.CUSTOMER);

export const permitAdminOrManager = permit(ROLE_ENUM.ADMIN, ROLE_ENUM.MANAGER);
export const permitStaffOrManager = permit(ROLE_ENUM.STAFF, ROLE_ENUM.MANAGER);
export const permitAdminOrStaff = permit(ROLE_ENUM.ADMIN, ROLE_ENUM.STAFF);

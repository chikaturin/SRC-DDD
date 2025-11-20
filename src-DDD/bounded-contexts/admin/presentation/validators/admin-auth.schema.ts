import { z } from "zod";

export const createAdminSchema = z.object({
  phoneNumber: z
    .string()
    .min(9, { message: "Phone number must be at least 9 characters" })
    .max(20, { message: "Phone number must be at most 20 characters" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});

export const loginAdminSchema = z.object({
  phoneNumber: z
    .string()
    .min(9, { message: "Phone number must be at least 9 characters" })
    .max(20, { message: "Phone number must be at most 20 characters" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});

export type CreateAdminSchema = z.infer<typeof createAdminSchema>;
export type LoginAdminSchema = z.infer<typeof loginAdminSchema>;

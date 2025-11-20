import { Router } from "express";
import { permitAdmin } from "../../../../shared-kernel/guards/permission.guard";
import { adminAuthControllers } from "../..";

const adminRouter = Router();

/**
 * @openapi
 * /api/admin:
 *   get:
 *     summary: List admins
 *     tags:
 *       - admins
 *     responses:
 *       200:
 *         description: Successfully fetched admins
 *       401:
 *         description: Unauthorized - Access token is required
 *       403:
 *         description: Forbidden - Insufficient permissions
 *       500:
 *         description: Failed to get admins
 */
adminRouter.get("/", permitAdmin, adminAuthControllers.getAdmins);

/**
 * @openapi
 * /api/admin:
 *   post:
 *     summary: Create admin
 *     tags:
 *       - admins
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - password
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "0901234567"
 *               password:
 *                 type: string
 *                 example: "secret123"
 *     responses:
 *       201:
 *         description: Created successfully
 *       400:
 *         description: Validation failed
 *       409:
 *         description: Phone number already exists
 *       403:
 *         description: Forbidden - Insufficient permissions
 *       500:
 *         description: Failed to create admin
 */
adminRouter.post("/", permitAdmin, adminAuthControllers.createAdmin);

/**
 * @openapi
 * /api/admin/login:
 *   post:
 *     summary: Admin login
 *     tags:
 *       - admins
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - password
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "0901234567"
 *               password:
 *                 type: string
 *                 example: "secret123"
 *     responses:
 *       200:
 *         description: Login success
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Password is incorrect
 *       404:
 *         description: Admin not found
 */
adminRouter.post("/login", adminAuthControllers.loginAdmin);

export { adminRouter };

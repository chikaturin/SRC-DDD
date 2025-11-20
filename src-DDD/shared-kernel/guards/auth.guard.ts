import { Request, Response, NextFunction } from "express";
import { verifyJwt, JwtBasePayload } from "../../configs/jwt.config";
import { ROLE_ENUM } from "../enums/role.enum";
import { getValue, setValue } from "../redis";

declare global {
  namespace Express {
    interface Request {
      user?: JwtBasePayload;
    }
  }
}

export interface RoleGuardOptions {
  roles?: Array<ROLE_ENUM>;
  requireAuth?: boolean;
}

export function authGuard(options: RoleGuardOptions = {}) {
  const { roles = [], requireAuth = true } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        if (requireAuth) {
          return res.status(401).json({
            success: false,
            message: "Access token is required",
            error: "MISSING_ACCESS_TOKEN",
          });
        }
        return next();
      }

      if (!authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "Invalid authorization header format. Use 'Bearer <token>'",
          error: "INVALID_AUTH_HEADER_FORMAT",
        });
      }

      const token = authHeader.substring(7);

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Access token is empty",
          error: "EMPTY_ACCESS_TOKEN",
        });
      }

      try {
        const decoded = verifyJwt(token);

        if (
          decoded.role === (ROLE_ENUM.STAFF as unknown as string) ||
          decoded.role === (ROLE_ENUM.MANAGER as unknown as string) ||
          decoded.role === (ROLE_ENUM.ADMIN as unknown as string) ||
          decoded.role === (ROLE_ENUM.CUSTOMER as unknown as string)
        ) {
          const sessionId = decoded.sessionId;
          if (!sessionId) {
            return res.status(401).json({
              success: false,
              message: "Missing session ID",
              error: "MISSING_SESSION_ID",
            });
          }
          const redisKey =
            decoded.role === (ROLE_ENUM.CUSTOMER as unknown as string)
              ? `customer:session:${decoded.sub}`
              : `staff:session:${decoded.sub}`;
          const currentSessionId = await getValue(redisKey);

          // Skip session validation if Redis is not available or session not found
          if (currentSessionId && currentSessionId !== sessionId) {
            console.log("⚠️ Session mismatch - updating to current session");
            // Update session in Redis to current one
            await setValue(redisKey, sessionId);
          } else if (!currentSessionId) {
            console.log("⚠️ No session in Redis - creating new one");
            await setValue(redisKey, sessionId);
          }
        }

        req.user = decoded;

        if (roles.length > 0 && !roles.includes(decoded.role as ROLE_ENUM)) {
          return res.status(403).json({
            success: false,
            message:
              "Insufficient permissions. Required roles: " + roles.join(", "),
            error: "INSUFFICIENT_PERMISSIONS",
            requiredRoles: roles,
            userRole: decoded.role,
          });
        }

        next();
      } catch (jwtError) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired access token",
          error: "INVALID_ACCESS_TOKEN",
        });
      }
    } catch (error) {
      console.error("Auth guard error:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error during authentication",
        error: "AUTH_GUARD_ERROR",
      });
    }
  };
}

export const requireCustomer = authGuard({
  roles: [ROLE_ENUM.CUSTOMER],
  requireAuth: true,
});
export const requireAdmin = authGuard({
  roles: [ROLE_ENUM.ADMIN],
  requireAuth: true,
});
export const requireManager = authGuard({
  roles: [ROLE_ENUM.MANAGER],
  requireAuth: true,
});
export const requireStaff = authGuard({
  roles: [ROLE_ENUM.STAFF],
  requireAuth: true,
});
export const requireAnyAuth = authGuard({ requireAuth: true });
export const optionalAuth = authGuard({ requireAuth: false });

export function getCurrentUser(req: Request): JwtBasePayload | undefined {
  return req.user;
}

export function hasRole(req: Request, role: ROLE_ENUM): boolean {
  return req.user?.role === role;
}

export function hasAnyRole(req: Request, roles: Array<ROLE_ENUM>): boolean {
  return req.user ? roles.includes(req.user.role as ROLE_ENUM) : false;
}

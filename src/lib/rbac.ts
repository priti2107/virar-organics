import { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export class AuthorizationError extends Error {
  readonly status: 401 | 403;

  constructor(status: 401 | 403, message: string) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export class UnauthorizedError extends AuthorizationError {
  constructor(message = "Authentication required.") {
    super(401, message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends AuthorizationError {
  constructor(message = "You do not have permission to access this resource.") {
    super(403, message);
    this.name = "ForbiddenError";
  }
}

/**
 * Ensures the request has a valid authenticated session and returns the user
 * identity (`id`, `email`, `name`, `role`). Throws `UnauthorizedError` (401)
 * when unauthenticated.
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const session = await auth();
  const user = session?.user;

  if (!user?.id || !user.email || !user.role) {
    throw new UnauthorizedError();
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name ?? "",
    role: user.role,
  };
}

/**
 * Ensures the caller is authenticated AND holds one of `allowedRoles`.
 * Throws 401 if unauthenticated or 403 if the user's role is not permitted.
 */
export async function requireRole(
  allowedRoles: readonly Role[],
  existingUser?: AuthenticatedUser
): Promise<AuthenticatedUser> {
  const user = existingUser ?? (await requireAuth());

  if (!allowedRoles.includes(user.role)) {
    throw new ForbiddenError();
  }

  return user;
}

export function requireAdmin(existingUser?: AuthenticatedUser) {
  return requireRole([Role.ADMIN], existingUser);
}

export function requireStaff(existingUser?: AuthenticatedUser) {
  return requireRole([Role.ADMIN, Role.SALES_EXECUTIVE], existingUser);
}

/**
 * Verifies that `user` owns the resource (`user.id === resourceOwnerId`).
 * When `allowAdmin` is true (default), `ADMIN` is permitted to access it,
 * while `SALES_EXECUTIVE` and other `CUSTOMER`s are rejected with 403.
 */
export function requireOwnership(
  user: AuthenticatedUser,
  resourceOwnerId: string,
  options: { allowAdmin?: boolean } = {}
): void {
  const { allowAdmin = true } = options;

  if (allowAdmin && user.role === Role.ADMIN) {
    return;
  }

  if (user.id !== resourceOwnerId) {
    throw new ForbiddenError("You do not have access to this resource.");
  }
}

/**
 * Converts `UnauthorizedError` / `ForbiddenError` into a JSON HTTP response.
 * Returns `null` if the error is not an authorization error.
 */
export function authErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }
  return null;
}

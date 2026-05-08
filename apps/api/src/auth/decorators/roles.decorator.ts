import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';

/**
 * Attach one or more required roles to a route handler or controller.
 * Used in conjunction with RolesGuard.
 *
 * @example
 * @Roles(UserRole.ADMIN, UserRole.SITTER)
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

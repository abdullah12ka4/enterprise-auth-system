import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AuthorizationService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserPermissions(userId: string): Promise<string[]> {
    const assignments = await this.prisma.userRole.findMany({
      where: {
        userId,
        role: {
          isActive: true,
        },
      },
      select: {
        role: {
          select: {
            permissions: {
              select: {
                permission: {
                  select: {
                    resource: true,
                    action: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return [
      ...new Set(
        assignments.flatMap((assignment) =>
          assignment.role.permissions.map(
            ({ permission }) => `${permission.resource}.${permission.action}`,
          ),
        ),
      ),
    ];
  }

  async hasPermissions(
    userId: string,
    requiredPermissions: string[],
  ): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);

    return requiredPermissions.every((permission) =>
      permissions.includes(permission),
    );
  }
}

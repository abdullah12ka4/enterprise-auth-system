import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto, PermissionDto, RoleDto, UpdateUserDto } from './dto/admin.dto.js';

const RANK: Record<string, number> = { SUPER_ADMIN: 3, ADMIN: 2, MANAGER: 1 };
// Permissions the code itself checks: they cannot be renamed or removed.
const CORE = /^(users\.(read|create|update|delete)|roles\.(read|create|update|delete|assign)|permissions\.manage)$/;
const rolesInclude = { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } };
const key = (p: { resource: string; action: string }) => `${p.resource}.${p.action}`;
const deny = (message = 'You cannot manage an account or role at or above your level'): never => {
  throw new ForbiddenException(message);
};

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  private async load(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, include: rolesInclude, omit: { passwordHash: true } });
    if (!user) throw new NotFoundException('User not found');
    const active = user.roles.map((r) => r.role).filter((r) => r.isActive);
    return {
      user,
      rank: Math.max(0, ...active.map((r) => RANK[r.name] ?? 0)),
      perms: new Set(active.flatMap((r) => r.permissions.map((p) => key(p.permission)))),
    };
  }

  // Writes need a higher rank than the target and at least the target's permissions.
  private async target(actorId: string, id: string) {
    const [me, other] = await Promise.all([this.load(actorId), this.load(id)]);
    if (actorId === id) deny('Use your profile page for your own account');
    if (me.rank < 3 && (me.rank <= other.rank || [...other.perms].some((p) => !me.perms.has(p)))) deny();
    return me;
  }

  private async unique<T>(work: Promise<T>): Promise<T> {
    try {
      return await work;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw new ConflictException('That already exists');
      throw error;
    }
  }

  async users(actorId: string) {
    const me = await this.load(actorId);
    const all = await this.prisma.user.findMany({ include: rolesInclude, omit: { passwordHash: true }, orderBy: { createdAt: 'desc' } });
    return all.flatMap<object>(({ roles, ...u }) => {
      const names = roles.map((r) => r.role.name);
      const roleIds = roles.map((r) => r.roleId);
      if (me.rank >= 2) return [{ ...u, avatar: null, roles: names, roleIds }];
      // Managers: customers only, and only basic contact fields.
      if (names.some((n) => RANK[n])) return [];
      const { id, firstName, lastName, email, city, createdAt } = u;
      return [{ id, firstName, lastName, email, city, createdAt, roles: names, roleIds: [] }];
    });
  }

  async createUser({ password, ...data }: CreateUserDto) {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await this.unique(this.prisma.user.create({
      data: { ...data, passwordHash, roles: { create: { role: { connect: { name: 'CUSTOMER' } } } } },
    }));
  }

  async updateUser(actorId: string, id: string, data: UpdateUserDto) {
    await this.target(actorId, id);
    await this.unique(this.prisma.user.update({ where: { id }, data }));
  }

  async deleteUser(actorId: string, id: string) {
    await this.target(actorId, id);
    await this.prisma.user.delete({ where: { id } });
  }

  async assignRoles(actorId: string, id: string, ids: string[]) {
    const me = await this.target(actorId, id);
    const roles = await this.prisma.role.findMany({ where: { id: { in: ids } }, include: { permissions: { include: { permission: true } } } });
    for (const r of roles) {
      if (me.rank < 3 && ((RANK[r.name] ?? 0) >= me.rank || r.permissions.some((p) => !me.perms.has(key(p.permission))))) deny();
    }
    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId: id } }),
      this.prisma.userRole.createMany({ data: roles.map((r) => ({ userId: id, roleId: r.id, assignedBy: actorId })) }),
    ]);
  }

  async catalog() {
    const [roles, permissions] = await Promise.all([
      this.prisma.role.findMany({ include: { permissions: true }, orderBy: { name: 'asc' } }),
      this.prisma.permission.findMany({ orderBy: [{ resource: 'asc' }, { action: 'asc' }] }),
    ]);
    return { roles: roles.map((r) => ({ ...r, permissions: r.permissions.map((p) => p.permissionId) })), permissions };
  }

  async saveRole(actorId: string, { ids, name, description }: RoleDto, id?: string) {
    const me = await this.load(actorId);
    if (me.rank < 2) deny();
    const old = id ? await this.prisma.role.findUniqueOrThrow({ where: { id }, include: { permissions: { include: { permission: true } } } }) : null;
    if (old?.name === 'SUPER_ADMIN') deny('The administrator role is locked');
    if (old?.type === 'SYSTEM' && (me.rank < 3 || name !== old.name)) deny('System roles can be changed only by the administrator, and not renamed');
    const chosen = await this.prisma.permission.findMany({ where: { id: { in: ids } } });
    const touched = [...chosen, ...(old?.permissions.map((p) => p.permission) ?? [])];
    if (me.rank < 3 && touched.some((p) => !me.perms.has(key(p)))) deny('You can only manage permissions you hold');
    const links = chosen.map((p) => ({ permissionId: p.id }));
    await this.unique(id
      ? this.prisma.role.update({ where: { id }, data: { name, description, permissions: { deleteMany: {}, create: links } } })
      : this.prisma.role.create({ data: { name, description, permissions: { create: links } } }));
  }

  async deleteRole(actorId: string, id: string) {
    if ((await this.load(actorId)).rank < 2) deny();
    const role = await this.prisma.role.findUniqueOrThrow({ where: { id }, include: { _count: { select: { users: true } } } });
    if (role.type === 'SYSTEM') deny('System roles cannot be deleted');
    if (role._count.users) throw new ConflictException('Remove this role from its users first');
    await this.prisma.role.delete({ where: { id } });
  }

  async savePermission(actorId: string, data: PermissionDto, id?: string) {
    if ((await this.load(actorId)).rank < 3) deny('Only the administrator can change permissions');
    if (id && CORE.test(key(await this.prisma.permission.findUniqueOrThrow({ where: { id } })))) deny('Built-in permissions are locked');
    await this.unique(id
      ? this.prisma.permission.update({ where: { id }, data })
      : this.prisma.permission.create({ data }));
  }

  async deletePermission(actorId: string, id: string) {
    if ((await this.load(actorId)).rank < 3) deny('Only the administrator can change permissions');
    if (CORE.test(key(await this.prisma.permission.findUniqueOrThrow({ where: { id } })))) deny('Built-in permissions are locked');
    await this.prisma.permission.delete({ where: { id } });
  }
}

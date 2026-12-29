
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

// 1. Define the permission catalog
const permissions = [
  // User permissions
  { resource: 'users', action: 'read', description: 'View users' },
  { resource: 'users', action: 'create', description: 'Create users' },
  { resource: 'users', action: 'update', description: 'Update users' },
  { resource: 'users', action: 'delete', description: 'Delete users' },

  // Role permissions
  { resource: 'roles', action: 'read', description: 'View roles' },
  { resource: 'roles', action: 'create', description: 'Create roles' },
  { resource: 'roles', action: 'update', description: 'Update roles' },
  { resource: 'roles', action: 'delete', description: 'Delete roles' },
  { resource: 'roles', action: 'assign', description: 'Assign roles to users' },
  { resource: 'permissions', action: 'manage', description: 'Add, edit and remove permissions' },
];

// 2. Define protected system roles
const systemRoles = [
  {
    name: 'SUPER_ADMIN',
    description: 'Full system access and authorization management',
    type: 'SYSTEM' as const,
    isActive: true,
  },
  {
    name: 'ADMIN',
    description: 'Manages users and normal administrative operations',
    type: 'SYSTEM' as const,
    isActive: true,
  },
  { name: 'MANAGER', description: 'Views customer accounts', type: 'SYSTEM' as const, isActive: true },
  {
    name: 'CUSTOMER',
    description: 'Standard application user',
    type: 'SYSTEM' as const,
    isActive: true,
  },
];

// 3. Define permissions assigned to each role
const rolePermissionMap: Record<string, string[]> = {
  SUPER_ADMIN: permissions.map(
    (permission) =>
      `${permission.resource}:${permission.action}`,
  ),

  ADMIN: [
    'users:read',
    'users:create',
    'users:update',
    'roles:read',
    'roles:create',
    'roles:update',
    'roles:assign',
    'roles:delete',
    'users:delete',
  ],

  MANAGER: ['users:read'],

  CUSTOMER: [],
};

async function main() {
  console.log('Starting RBAC database initialization...');

  // STEP 1: Seed permissions
  for (const permission of permissions) {
    await prisma.permission.upsert({
      where: {
        resource_action: {
          resource: permission.resource,
          action: permission.action,
        },
      },
      update: {
        description: permission.description,
      },
      create: permission,
    });
  }

  console.log('Permissions initialized.');

  // STEP 2: Seed system roles
  for (const role of systemRoles) {
    await prisma.role.upsert({
      where: {
        name: role.name,
      },
      update: {
        description: role.description,
        type: role.type,
        isActive: true,
      },
      create: role,
    });
  }

  console.log('System roles initialized.');

  // STEP 3: Assign permissions to roles
  for (const [roleName, permissionNames] of Object.entries(
    rolePermissionMap,
  )) {
    const role = await prisma.role.findUniqueOrThrow({
      where: { name: roleName },
    });

    for (const permissionName of permissionNames) {
      const [resource, action] = permissionName.split(':');

      const permission = await prisma.permission.findUniqueOrThrow({
        where: {
          resource_action: {
            resource,
            action,
          },
        },
      });

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }
  }

  console.log('Role permissions initialized.');

  // STEP 4: Bootstrap the first SUPER_ADMIN
  // This runs only when explicitly enabled through environment variables.

  if (process.env.BOOTSTRAP_SUPER_ADMIN === 'true') {
    const email = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL;

    if (!email) {
      throw new Error(
        'BOOTSTRAP_SUPER_ADMIN_EMAIL is required.',
      );
    }

    // Find an existing, trusted user.
    // Assumes your User model has a unique email field.
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new Error(
        `No existing user found with email: ${email}. ` +
        'Create and verify the account before bootstrapping.',
      );
    }

    const superAdmin = await prisma.role.findUniqueOrThrow({
      where: { name: 'SUPER_ADMIN' },
    });

    // Assign SUPER_ADMIN without creating duplicate assignments.
    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: user.id,
          roleId: superAdmin.id,
        },
      },
      update: {},
      create: {
        userId: user.id,
        roleId: superAdmin.id,
      },
    });

    console.log(
      `SUPER_ADMIN successfully assigned to ${email}`,
    );
  } else {
    console.log('SUPER_ADMIN bootstrap skipped.');
  }

  console.log('RBAC initialization completed.');
}

main()
  .catch((error) => {
    console.error('RBAC initialization failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

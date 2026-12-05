// Konfigurasi skema Role-Based Access Control (RBAC)
export const ROLES = {
  PUSTAKAWAN: 'pustakawan',
  MEMBER: 'member'
};

export const PERMISSIONS = {
  BOOKS_READ: 'books:read',
  BOOKS_CREATE: 'books:create',
  BOOKS_UPDATE: 'books:update',
  BOOKS_DELETE: 'books:delete',
  LOANS_READ: 'loans:read',
  LOANS_CREATE: 'loans:create',
  LOANS_CANCEL: 'loans:cancel',
  MEMBERS_READ: 'members:read',
  MEMBERS_CREATE: 'members:create',
  MEMBERS_DELETE: 'members:delete',
  SYSTEM_STATUS: 'system:status',
  CHAT_USE: 'chat:use'
};

export const ROLE_PERMISSIONS = {
  [ROLES.PUSTAKAWAN]: [
    PERMISSIONS.BOOKS_READ,
    PERMISSIONS.BOOKS_CREATE,
    PERMISSIONS.BOOKS_UPDATE,
    PERMISSIONS.BOOKS_DELETE,
    PERMISSIONS.LOANS_READ,
    PERMISSIONS.LOANS_CREATE,
    PERMISSIONS.LOANS_CANCEL,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.MEMBERS_CREATE,
    PERMISSIONS.MEMBERS_DELETE,
    PERMISSIONS.SYSTEM_STATUS,
    PERMISSIONS.CHAT_USE
  ],
  [ROLES.MEMBER]: [
    PERMISSIONS.BOOKS_READ,
    PERMISSIONS.LOANS_READ,
    PERMISSIONS.LOANS_CREATE,
    PERMISSIONS.LOANS_CANCEL,
    PERMISSIONS.CHAT_USE
  ]
};

export function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes(permission);
}

export function getRolePermissions(role) {
  return ROLE_PERMISSIONS[role] || [];
}

export default {
  ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  hasPermission,
  getRolePermissions
};

export type PermissionCode =
  | 'catalogs:read'
  | 'customers:read'
  | 'customers:manage'
  | 'inventory:read'
  | 'inventory:manage'
  | 'rentals:read'
  | 'rentals:manage'
  | 'users:manage'
  | 'roles:manage';

export type RoleCode = 'ADMIN' | 'OPERATOR' | 'READ_ONLY';

export interface AuthenticatedUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: RoleCode;
  permissions: PermissionCode[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export type AuthResponse = AuthenticatedUser | { user: AuthenticatedUser };

export type AuthStatus = 'checking' | 'authenticated' | 'anonymous';

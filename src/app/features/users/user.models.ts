import { RoleCode } from '../../core/models/auth.models';

export type UserStatusCode = 'ACTIVE' | 'INACTIVE' | 'BLOCKED';

export interface UserResponse {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role_code: RoleCode;
  status_code: UserStatusCode;
  created_at: string;
  updated_at: string;
}

export interface UserCreateRequest {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role_code: RoleCode;
}

export interface UserRoleUpdateRequest {
  role_code: RoleCode;
}

export interface UserStatusUpdateRequest {
  status_code: UserStatusCode;
}

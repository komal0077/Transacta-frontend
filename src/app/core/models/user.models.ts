import { Role } from './enums';

export interface UserResponse {
  id: number;
  email: string;
  role: Role;
  enabled: boolean;
  createdAt: string;
}

export interface InviteUserRequest {
  email: string;
  role: Role;
  temporaryPassword: string;
}

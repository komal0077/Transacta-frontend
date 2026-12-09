import { Role } from './enums';

export interface RegisterRequest {
  companyName: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  tenantId: number;
  companyName: string;
  slug: string;
  adminEmail: string;
  message: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number; // seconds
}

export interface JwtClaims {
  sub: string; // email
  userId: number;
  tenantId: number;
  role: Role;
  exp: number;
  iat: number;
}

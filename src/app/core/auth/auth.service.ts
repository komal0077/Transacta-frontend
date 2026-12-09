import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, RegisterRequest, RegisterResponse, Role } from '../models';
import { decodeJwt, isTokenExpired } from './jwt.util';
import { TokenStorageService } from './token-storage.service';

export interface CurrentUser {
  email: string;
  role: Role;
  tenantId: number;
  userId: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly router = inject(Router);
  private readonly baseUrl = environment.apiBaseUrl;

  private readonly userSignal = signal<CurrentUser | null>(this.restoreUser());

  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.userSignal() !== null);
  readonly isAdmin = computed(() => {
    const role = this.userSignal()?.role;
    return role === 'ADMIN' || role === 'SUPER_ADMIN';
  });
  readonly isSuperAdmin = computed(() => this.userSignal()?.role === 'SUPER_ADMIN');

  private restoreUser(): CurrentUser | null {
    const token = this.tokenStorage.getToken();
    if (!token || isTokenExpired(token)) {
      return null;
    }
    return this.userFromToken(token);
  }

  private userFromToken(token: string): CurrentUser | null {
    const claims = decodeJwt(token);
    if (!claims) return null;
    return {
      email: claims.sub,
      role: claims.role,
      tenantId: claims.tenantId,
      userId: claims.userId
    };
  }

  register(payload: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.baseUrl}/auth/register`, payload);
  }

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/auth/login`, payload).pipe(
      tap((res) => {
        this.tokenStorage.setToken(res.accessToken);
        this.userSignal.set(this.userFromToken(res.accessToken));
      })
    );
  }

  logout(): void {
    this.tokenStorage.clearToken();
    this.userSignal.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.tokenStorage.getToken();
  }
}

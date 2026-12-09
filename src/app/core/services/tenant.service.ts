import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChangePlanRequest, TenantUsageResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/tenant`;

  getUsage(): Observable<TenantUsageResponse> {
    return this.http.get<TenantUsageResponse>(`${this.baseUrl}/usage`);
  }

  changePlan(payload: ChangePlanRequest): Observable<TenantUsageResponse> {
    return this.http.put<TenantUsageResponse>(`${this.baseUrl}/plan`, payload);
  }
}

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TenantSummaryResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/admin`;

  listTenants(): Observable<TenantSummaryResponse[]> {
    return this.http.get<TenantSummaryResponse[]>(`${this.baseUrl}/tenants`);
  }
}

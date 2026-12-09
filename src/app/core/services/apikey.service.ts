import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiKeyCreatedResponse, ApiKeyResponse, ApiUsageSummaryResponse, CreateApiKeyRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class ApiKeyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/keys`;

  list(): Observable<ApiKeyResponse[]> {
    return this.http.get<ApiKeyResponse[]>(this.baseUrl);
  }

  create(payload: CreateApiKeyRequest): Observable<ApiKeyCreatedResponse> {
    return this.http.post<ApiKeyCreatedResponse>(this.baseUrl, payload);
  }

  revoke(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  usage(id: number): Observable<ApiUsageSummaryResponse> {
    return this.http.get<ApiUsageSummaryResponse>(`${this.baseUrl}/${id}/usage`);
  }
}

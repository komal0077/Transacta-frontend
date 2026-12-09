import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AnalyticsUsageResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/analytics`;

  getUsage(): Observable<AnalyticsUsageResponse> {
    return this.http.get<AnalyticsUsageResponse>(`${this.baseUrl}/usage`);
  }
}

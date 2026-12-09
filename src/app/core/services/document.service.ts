import { HttpClient, HttpEvent, HttpRequest } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DocumentResponse } from '../models';
import { AuthService } from '../auth/auth.service';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiBaseUrl}/documents`;

  list(): Observable<DocumentResponse[]> {
    return this.http.get<DocumentResponse[]>(this.baseUrl);
  }

  upload(file: File): Observable<HttpEvent<DocumentResponse>> {
    const formData = new FormData();
    formData.append('file', file);
    const req = new HttpRequest('POST', this.baseUrl, formData, {
      reportProgress: true
    });
    return this.http.request<DocumentResponse>(req);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /**
   * Fetches the stored file as a blob (manual fetch, not HttpClient) and
   * opens it in a new tab. A plain <a href> or window.open can't carry the
   * Authorization header this endpoint requires, so the file must be
   * downloaded in-script first — same pattern as ChatService.streamAsk.
   */
  async openInNewTab(id: number): Promise<void> {
    const token = this.auth.getToken();
    const res = await fetch(`${this.baseUrl}/${id}/content`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    if (!res.ok) {
      throw new Error(`Failed to load document (status ${res.status})`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

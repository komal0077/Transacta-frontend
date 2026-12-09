import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChatMessageResponse,
  ChatMessageResponseRaw,
  ChatRequest,
  ChatResponse,
  ChatSessionResponse,
  ChatStreamDoneEvent,
  FeedbackRequest
} from '../models';
import { AuthService } from '../auth/auth.service';

export interface ChatStreamHandlers {
  onChunk: (text: string) => void;
  onDone: (payload: ChatStreamDoneEvent) => void;
  onError: (error: unknown) => void;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiBaseUrl}/chat`;

  ask(payload: ChatRequest): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(this.baseUrl, payload);
  }

  listSessions(): Observable<ChatSessionResponse[]> {
    return this.http.get<ChatSessionResponse[]>(`${this.baseUrl}/sessions`);
  }

  getMessages(sessionId: number): Observable<ChatMessageResponse[]> {
    return new Observable((subscriber) => {
      this.http
        .get<ChatMessageResponseRaw[]>(`${this.baseUrl}/sessions/${sessionId}/messages`)
        .subscribe({
          next: (raw) => {
            subscriber.next(raw.map(parseChatMessage));
            subscriber.complete();
          },
          error: (err) => subscriber.error(err)
        });
    });
  }

  giveFeedback(messageId: number, payload: FeedbackRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${messageId}/feedback`, payload);
  }

  /**
   * Manual SSE reader: the backend emits named "message" (text chunk) and
   * "done" (JSON payload) events, which Angular's HttpClient cannot parse —
   * EventSource can't send an Authorization header, so we read the fetch body manually.
   */
  streamAsk(
    question: string,
    sessionId: number | null,
    documentId: number | null,
    handlers: ChatStreamHandlers
  ): () => void {
    const controller = new AbortController();
    const params = new URLSearchParams({ question });
    if (sessionId != null) {
      params.set('sessionId', String(sessionId));
    }
    if (documentId != null) {
      params.set('documentId', String(documentId));
    }
    const token = this.auth.getToken();

    (async () => {
      try {
        const res = await fetch(`${this.baseUrl}/stream?${params.toString()}`, {
          method: 'GET',
          headers: {
            Accept: 'text/event-stream',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          signal: controller.signal
        });

        if (!res.ok || !res.body) {
          throw new Error(`Stream failed with status ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundary: number;
          while ((boundary = buffer.indexOf('\n\n')) !== -1) {
            const rawEvent = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            processSseEvent(rawEvent, handlers);
          }
        }
      } catch (err) {
        if ((err as DOMException)?.name !== 'AbortError') {
          handlers.onError(err);
        }
      }
    })();

    return () => controller.abort();
  }
}

function processSseEvent(rawEvent: string, handlers: ChatStreamHandlers): void {
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const line of rawEvent.split('\n')) {
    if (line.startsWith('event:')) {
      eventName = line.slice('event:'.length).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice('data:'.length).trimStart());
    }
  }

  const data = dataLines.join('\n');
  if (data === '') return;

  if (eventName === 'done') {
    try {
      handlers.onDone(JSON.parse(data) as ChatStreamDoneEvent);
    } catch (err) {
      handlers.onError(err);
    }
  } else {
    handlers.onChunk(data);
  }
}

function parseChatMessage(raw: ChatMessageResponseRaw): ChatMessageResponse {
  let sources = [];
  if (raw.sources) {
    try {
      sources = JSON.parse(raw.sources);
    } catch {
      sources = [];
    }
  }
  return {
    id: raw.id,
    role: raw.role,
    content: raw.content,
    sources,
    feedback: raw.feedback,
    createdAt: raw.createdAt
  };
}

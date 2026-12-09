import { MessageFeedback, MessageRole } from './enums';

export interface Citation {
  documentId: number;
  filename: string;
  snippet: string;
}

export interface ChatRequest {
  question: string;
  sessionId?: number | null;
  documentId?: number | null;
}

export interface ChatResponse {
  sessionId: number;
  messageId: number;
  answer: string;
  sources: Citation[];
}

export interface ChatSessionResponse {
  id: number;
  title: string;
  createdAt: string;
}

/** Raw shape from the API — `sources` is an un-parsed JSON string or null. */
export interface ChatMessageResponseRaw {
  id: number;
  role: MessageRole;
  content: string;
  sources: string | null;
  feedback: MessageFeedback | null;
  createdAt: string;
}

/** View-model shape used in components, after parsing `sources`. */
export interface ChatMessageResponse {
  id: number;
  role: MessageRole;
  content: string;
  sources: Citation[];
  feedback: MessageFeedback | null;
  createdAt: string;
}

export interface FeedbackRequest {
  feedback: MessageFeedback;
}

export interface PublicChatRequest {
  question: string;
}

export interface PublicChatResponse {
  answer: string;
  sources: Citation[];
}

/** Payload of the SSE "done" event on GET /api/chat/stream. */
export interface ChatStreamDoneEvent {
  sessionId: number;
  sources: Citation[];
  questionsToday: number;
  questionsLimit: number;
}

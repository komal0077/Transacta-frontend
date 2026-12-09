import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpEventType } from '@angular/common/http';
import { extractErrorMessage } from '../../core/http/error.util';
import { ChatMessageResponse, ChatSessionResponse, Citation, DocumentResponse, MessageFeedback } from '../../core/models';
import { ChatService } from '../../core/services/chat.service';
import { DocumentService } from '../../core/services/document.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon/icon';
import { MarkdownView } from '../../shared/components/markdown-view/markdown-view';

const ACCEPTED_TYPES = [
  'application/pdf',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

interface DisplayMessage {
  id: number | string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  sources: Citation[];
  feedback: MessageFeedback | null;
  streaming?: boolean;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [FormsModule, Icon, MarkdownView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chat.html',
  styleUrl: './chat.scss'
})
export class Chat implements OnInit, OnDestroy {
  private readonly chatService = inject(ChatService);
  private readonly documentService = inject(DocumentService);
  private readonly toast = inject(ToastService);

  @ViewChild('scrollAnchor') scrollAnchor?: ElementRef<HTMLDivElement>;
  @ViewChild('composerInput') composerInput?: ElementRef<HTMLTextAreaElement>;

  readonly sessions = signal<ChatSessionResponse[]>([]);
  readonly activeSessionId = signal<number | null>(null);
  readonly messages = signal<DisplayMessage[]>([]);
  readonly question = signal('');
  readonly sending = signal(false);
  readonly loadingMessages = signal(false);
  readonly sessionsLoading = signal(true);

  readonly documents = signal<DocumentResponse[]>([]);
  readonly documentsLoading = signal(true);
  readonly selectedDocumentId = signal<number | null>(null);
  readonly docPickerOpen = signal(false);
  readonly uploadingDoc = signal(false);
  readonly uploadProgress = signal(0);

  readonly readyDocuments = computed(() => this.documents().filter((d) => d.status === 'READY'));
  readonly selectedDocument = computed(
    () => this.documents().find((d) => d.id === this.selectedDocumentId()) ?? null
  );

  private stopStream: (() => void) | null = null;

  ngOnInit(): void {
    this.loadSessions();
    this.loadDocuments();
  }

  ngOnDestroy(): void {
    this.stopStream?.();
  }

  loadSessions(): void {
    this.sessionsLoading.set(true);
    this.chatService.listSessions().subscribe({
      next: (sessions) => {
        this.sessions.set(sessions);
        this.sessionsLoading.set(false);
      },
      error: () => this.sessionsLoading.set(false)
    });
  }

  loadDocuments(): void {
    this.documentsLoading.set(true);
    this.documentService.list().subscribe({
      next: (docs) => {
        this.documents.set(docs);
        this.documentsLoading.set(false);
      },
      error: () => this.documentsLoading.set(false)
    });
  }

  toggleDocPicker(): void {
    this.docPickerOpen.update((v) => !v);
  }

  closeDocPicker(): void {
    this.docPickerOpen.set(false);
  }

  selectDocument(id: number | null): void {
    this.selectedDocumentId.set(id);
    this.docPickerOpen.set(false);
  }

  onDocumentFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      this.toast.error(`${file.name}: unsupported file type. Use PDF, DOCX or TXT.`);
      return;
    }

    this.uploadingDoc.set(true);
    this.uploadProgress.set(0);

    this.documentService.upload(file).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress.set(Math.round((event.loaded / event.total) * 100));
        } else if (event.type === HttpEventType.Response) {
          this.uploadingDoc.set(false);
          this.toast.success(`${file.name} uploaded — processing started.`);
          this.loadDocuments();
        }
      },
      error: (err) => {
        this.uploadingDoc.set(false);
        this.toast.error(extractErrorMessage(err, 'Upload failed.'));
      }
    });
  }

  startNewChat(): void {
    this.stopStream?.();
    this.activeSessionId.set(null);
    this.messages.set([]);
    this.focusComposer();
  }

  openSession(session: ChatSessionResponse): void {
    if (this.activeSessionId() === session.id) return;
    this.stopStream?.();
    this.activeSessionId.set(session.id);
    this.loadingMessages.set(true);
    this.messages.set([]);

    this.chatService.getMessages(session.id).subscribe({
      next: (msgs) => {
        this.messages.set(
          msgs.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            sources: m.sources,
            feedback: m.feedback
          }))
        );
        this.loadingMessages.set(false);
        this.scrollToBottom();
      },
      error: () => this.loadingMessages.set(false)
    });
  }

  onComposerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  send(): void {
    const text = this.question().trim();
    if (!text || this.sending()) return;

    this.question.set('');
    const userMsg: DisplayMessage = {
      id: `local-${Date.now()}`,
      role: 'USER',
      content: text,
      sources: [],
      feedback: null
    };
    const assistantMsg: DisplayMessage = {
      id: `streaming-${Date.now()}`,
      role: 'ASSISTANT',
      content: '',
      sources: [],
      feedback: null,
      streaming: true
    };

    this.messages.update((list) => [...list, userMsg, assistantMsg]);
    this.sending.set(true);
    this.scrollToBottom();

    this.stopStream = this.chatService.streamAsk(text, this.activeSessionId(), this.selectedDocumentId(), {
      onChunk: (chunk) => {
        this.messages.update((list) =>
          list.map((m) => (m.id === assistantMsg.id ? { ...m, content: m.content + chunk } : m))
        );
        this.scrollToBottom();
      },
      onDone: (payload) => {
        this.activeSessionId.set(payload.sessionId);
        this.messages.update((list) =>
          list.map((m) => (m.id === assistantMsg.id ? { ...m, sources: payload.sources, streaming: false } : m))
        );
        this.sending.set(false);
        this.loadSessions();
        this.scrollToBottom();
      },
      onError: (err) => {
        this.sending.set(false);
        this.messages.update((list) =>
          list.map((m) =>
            m.id === assistantMsg.id
              ? { ...m, content: m.content || 'Something went wrong while streaming the answer.', streaming: false }
              : m
          )
        );
        this.toast.error(extractErrorMessage(err, 'Could not reach the assistant.'));
      }
    });
  }

  giveFeedback(message: DisplayMessage, feedback: MessageFeedback): void {
    if (typeof message.id !== 'number') return;
    const next = message.feedback === feedback ? null : feedback;

    this.messages.update((list) => list.map((m) => (m.id === message.id ? { ...m, feedback: next } : m)));

    if (next) {
      this.chatService.giveFeedback(message.id, { feedback: next }).subscribe({
        error: () => {
          this.messages.update((list) => list.map((m) => (m.id === message.id ? { ...m, feedback: message.feedback } : m)));
          this.toast.error('Could not save feedback.');
        }
      });
    }
  }

  private scrollToBottom(): void {
    queueMicrotask(() => {
      this.scrollAnchor?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }

  private focusComposer(): void {
    queueMicrotask(() => this.composerInput?.nativeElement.focus());
  }

  isPersisted(id: number | string): id is number {
    return typeof id === 'number';
  }
}

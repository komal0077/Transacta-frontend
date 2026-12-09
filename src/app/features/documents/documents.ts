import { DatePipe } from '@angular/common';
import { HttpEventType } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Subscription, interval } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { extractErrorMessage } from '../../core/http/error.util';
import { DocumentResponse } from '../../core/models';
import { DocumentService } from '../../core/services/document.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon/icon';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { FileSizePipe } from '../../shared/pipes/file-size.pipe';

const ACCEPTED_TYPES = [
  'application/pdf',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

interface UploadingItem {
  id: string;
  filename: string;
  progress: number;
  error: string | null;
}

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [StatusBadge, FileSizePipe, DatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './documents.html',
  styleUrl: './documents.scss'
})
export class Documents implements OnInit, OnDestroy {
  private readonly documentService = inject(DocumentService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly isAdmin = this.auth.isAdmin;
  readonly loading = signal(true);
  readonly documents = signal<DocumentResponse[]>([]);
  readonly uploads = signal<UploadingItem[]>([]);
  readonly dragOver = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly confirmDeleteId = signal<number | null>(null);
  readonly openingDocumentId = signal<number | null>(null);

  readonly hasProcessing = computed(() =>
    this.documents().some((d) => d.status === 'PENDING' || d.status === 'PROCESSING')
  );

  private pollSub: Subscription | null = null;

  ngOnInit(): void {
    this.load();
    this.pollSub = interval(4000).subscribe(() => {
      if (this.hasProcessing()) {
        this.load(true);
      }
    });
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
  }

  load(silent = false): void {
    if (!silent) this.loading.set(true);
    this.documentService.list().subscribe({
      next: (docs) => {
        this.documents.set(docs);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(true);
  }

  onDragLeave(): void {
    this.dragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    const files = event.dataTransfer?.files;
    if (files) this.uploadFiles(Array.from(files));
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.uploadFiles(Array.from(input.files));
      input.value = '';
    }
  }

  private uploadFiles(files: File[]): void {
    for (const file of files) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        this.toast.error(`${file.name}: unsupported file type. Use PDF, DOCX or TXT.`);
        continue;
      }
      this.uploadOne(file);
    }
  }

  private uploadOne(file: File): void {
    const id = `${file.name}-${Date.now()}-${Math.random()}`;
    const item: UploadingItem = { id, filename: file.name, progress: 0, error: null };
    this.uploads.update((list) => [...list, item]);

    this.documentService.upload(file).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          const progress = Math.round((event.loaded / event.total) * 100);
          this.updateUpload(id, { progress });
        } else if (event.type === HttpEventType.Response) {
          this.uploads.update((list) => list.filter((u) => u.id !== id));
          this.toast.success(`${file.name} uploaded — processing started.`);
          this.load(true);
        }
      },
      error: (err) => {
        this.updateUpload(id, { error: extractErrorMessage(err, 'Upload failed.') });
        setTimeout(() => this.uploads.update((list) => list.filter((u) => u.id !== id)), 5000);
      }
    });
  }

  private updateUpload(id: string, patch: Partial<UploadingItem>): void {
    this.uploads.update((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }

  async openDocument(doc: DocumentResponse): Promise<void> {
    if (doc.status !== 'READY' || this.openingDocumentId() !== null) return;

    this.openingDocumentId.set(doc.id);
    try {
      await this.documentService.openInNewTab(doc.id);
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Could not open this document.'));
    } finally {
      this.openingDocumentId.set(null);
    }
  }

  askDelete(id: number): void {
    this.confirmDeleteId.set(id);
  }

  cancelDelete(): void {
    this.confirmDeleteId.set(null);
  }

  confirmDelete(): void {
    const id = this.confirmDeleteId();
    if (id == null) return;
    this.deletingId.set(id);
    this.documentService.delete(id).subscribe({
      next: () => {
        this.documents.update((list) => list.filter((d) => d.id !== id));
        this.deletingId.set(null);
        this.confirmDeleteId.set(null);
        this.toast.success('Document deleted.');
      },
      error: (err) => {
        this.deletingId.set(null);
        this.confirmDeleteId.set(null);
        this.toast.error(extractErrorMessage(err, 'Could not delete document.'));
      }
    });
  }
}

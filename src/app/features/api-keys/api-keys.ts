import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { extractErrorMessage } from '../../core/http/error.util';
import { ApiKeyCreatedResponse, ApiKeyResponse, ApiUsageSummaryResponse } from '../../core/models';
import { ApiKeyService } from '../../core/services/apikey.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon/icon';

@Component({
  selector: 'app-api-keys',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './api-keys.html',
  styleUrl: './api-keys.scss'
})
export class ApiKeys implements OnInit {
  private readonly apiKeyService = inject(ApiKeyService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly keys = signal<ApiKeyResponse[]>([]);
  readonly createModalOpen = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly createdKey = signal<ApiKeyCreatedResponse | null>(null);
  readonly copied = signal(false);
  readonly revokeTargetId = signal<number | null>(null);
  readonly revoking = signal(false);

  readonly usagePanelKeyId = signal<number | null>(null);
  readonly usageData = signal<ApiUsageSummaryResponse | null>(null);
  readonly usageLoading = signal(false);

  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    allowedDomains: new FormControl('', { nonNullable: true })
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.apiKeyService.list().subscribe({
      next: (keys) => {
        this.keys.set(keys);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openCreateModal(): void {
    this.form.reset({ name: '', allowedDomains: '' });
    this.errorMessage.set(null);
    this.createdKey.set(null);
    this.copied.set(false);
    this.createModalOpen.set(true);
  }

  closeCreateModal(): void {
    this.createModalOpen.set(false);
    if (this.createdKey()) {
      this.load();
    }
  }

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    const domains = raw.allowedDomains
      .split(',')
      .map((d) => d.trim())
      .filter((d) => d.length > 0);

    this.apiKeyService.create({ name: raw.name, allowedDomains: domains.length > 0 ? domains : null }).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.createdKey.set(created);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(extractErrorMessage(err, 'Could not create API key.'));
      }
    });
  }

  copyKey(): void {
    const key = this.createdKey()?.apiKey;
    if (!key) return;
    navigator.clipboard
      .writeText(key)
      .then(() => {
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 2000);
      })
      .catch(() => this.toast.error('Could not copy to clipboard.'));
  }

  askRevoke(id: number): void {
    this.revokeTargetId.set(id);
  }

  cancelRevoke(): void {
    this.revokeTargetId.set(null);
  }

  confirmRevoke(): void {
    const id = this.revokeTargetId();
    if (id == null) return;
    this.revoking.set(true);
    this.apiKeyService.revoke(id).subscribe({
      next: () => {
        this.keys.update((list) => list.map((k) => (k.id === id ? { ...k, revoked: true } : k)));
        this.revoking.set(false);
        this.revokeTargetId.set(null);
        this.toast.success('API key revoked.');
      },
      error: (err) => {
        this.revoking.set(false);
        this.revokeTargetId.set(null);
        this.toast.error(extractErrorMessage(err, 'Could not revoke key.'));
      }
    });
  }

  toggleUsage(id: number): void {
    if (this.usagePanelKeyId() === id) {
      this.usagePanelKeyId.set(null);
      return;
    }
    this.usagePanelKeyId.set(id);
    this.usageData.set(null);
    this.usageLoading.set(true);
    this.apiKeyService.usage(id).subscribe({
      next: (data) => {
        this.usageData.set(data);
        this.usageLoading.set(false);
      },
      error: () => this.usageLoading.set(false)
    });
  }
}

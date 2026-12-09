import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DocumentStatus } from '../../../core/models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge" [class]="badgeClass()">
      @if (status() === 'PROCESSING' || status() === 'PENDING') {
        <span class="dot-spin"></span>
      }
      {{ label() }}
    </span>
  `,
  styles: [
    `
      .dot-spin {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
        animation: pulse 1s ease-in-out infinite;
      }
      @keyframes pulse {
        0%, 100% { opacity: 0.4; }
        50% { opacity: 1; }
      }
    `
  ]
})
export class StatusBadge {
  readonly status = input.required<DocumentStatus>();

  badgeClass(): string {
    switch (this.status()) {
      case 'READY':
        return 'badge-success';
      case 'FAILED':
        return 'badge-danger';
      case 'PROCESSING':
        return 'badge-info';
      default:
        return 'badge-warning';
    }
  }

  label(): string {
    switch (this.status()) {
      case 'READY':
        return 'Ready';
      case 'FAILED':
        return 'Failed';
      case 'PROCESSING':
        return 'Processing';
      default:
        return 'Pending';
    }
  }
}

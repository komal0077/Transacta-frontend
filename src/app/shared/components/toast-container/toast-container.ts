import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class]="toast.type">
          <app-icon [name]="iconFor(toast.type)" style="--icon-size: 16px" [style.color]="colorFor(toast.type)" />
          <span style="flex:1">{{ toast.message }}</span>
          <button class="btn-ghost" style="width:20px;height:20px;padding:0;border-radius:6px" (click)="toastService.dismiss(toast.id)">
            <app-icon name="close" style="--icon-size: 13px" />
          </button>
        </div>
      }
    </div>
  `
})
export class ToastContainer {
  readonly toastService = inject(ToastService);

  iconFor(type: string) {
    if (type === 'success') return 'check-circle' as const;
    if (type === 'error') return 'alert-circle' as const;
    return 'bell' as const;
  }

  colorFor(type: string) {
    if (type === 'success') return 'var(--success-500)';
    if (type === 'error') return 'var(--danger-500)';
    return 'var(--info-500)';
  }
}

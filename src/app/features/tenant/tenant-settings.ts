import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { extractErrorMessage } from '../../core/http/error.util';
import { TenantUsageResponse } from '../../core/models';
import { TenantService } from '../../core/services/tenant.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon/icon';

@Component({
  selector: 'app-tenant-settings',
  standalone: true,
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tenant-settings.html',
  styleUrl: './tenant-settings.scss'
})
export class TenantSettings implements OnInit {
  private readonly tenantService = inject(TenantService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly usage = signal<TenantUsageResponse | null>(null);
  readonly changingPlan = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.tenantService.getUsage().subscribe({
      next: (usage) => {
        this.usage.set(usage);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  changePlan(plan: 'FREE' | 'PRO'): void {
    if (this.usage()?.plan === plan || this.changingPlan()) return;
    this.changingPlan.set(true);
    this.tenantService.changePlan({ plan }).subscribe({
      next: (usage) => {
        this.usage.set(usage);
        this.changingPlan.set(false);
        this.toast.success(`Plan changed to ${plan}.`);
      },
      error: (err) => {
        this.changingPlan.set(false);
        this.toast.error(extractErrorMessage(err, 'Could not change plan.'));
      }
    });
  }

  percent(used: number, limit: number): number {
    if (limit <= 0) return 0;
    return Math.min(100, Math.round((used / limit) * 100));
  }
}

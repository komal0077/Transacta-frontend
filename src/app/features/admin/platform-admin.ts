import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminService } from '../../core/services/admin.service';
import { TenantSummaryResponse } from '../../core/models';
import { Icon } from '../../shared/components/icon/icon';

@Component({
  selector: 'app-platform-admin',
  standalone: true,
  imports: [DatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './platform-admin.html',
  styleUrl: './platform-admin.scss'
})
export class PlatformAdmin implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly loading = signal(true);
  readonly tenants = signal<TenantSummaryResponse[]>([]);

  readonly totalTenants = computed(() => this.tenants().length);
  readonly totalUsers = computed(() => this.tenants().reduce((sum, t) => sum + t.userCount, 0));
  readonly totalDocuments = computed(() => this.tenants().reduce((sum, t) => sum + t.documentCount, 0));
  readonly proTenants = computed(() => this.tenants().filter((t) => t.plan === 'PRO').length);

  ngOnInit(): void {
    this.adminService.listTenants().subscribe({
      next: (tenants) => {
        this.tenants.set(tenants);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}

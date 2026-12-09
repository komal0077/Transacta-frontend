import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChartConfiguration, ScriptableContext } from 'chart.js';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { DocumentService } from '../../core/services/document.service';
import { TenantService } from '../../core/services/tenant.service';
import { ToastService } from '../../core/services/toast.service';
import { extractErrorMessage } from '../../core/http/error.util';
import { AnalyticsUsageResponse, DocumentResponse, TenantUsageResponse } from '../../core/models';
import { AppChart } from '../../shared/components/chart/chart';
import { Icon } from '../../shared/components/icon/icon';
import { StatCard } from '../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { FileSizePipe } from '../../shared/pipes/file-size.pipe';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, StatCard, AppChart, StatusBadge, FileSizePipe, Icon, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit {
  private readonly tenantService = inject(TenantService);
  private readonly documentService = inject(DocumentService);
  private readonly analyticsService = inject(AnalyticsService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly isAdmin = this.auth.isAdmin;
  readonly loading = signal(true);
  readonly usage = signal<TenantUsageResponse | null>(null);
  readonly documents = signal<DocumentResponse[]>([]);
  readonly analytics = signal<AnalyticsUsageResponse | null>(null);
  readonly openingDocumentId = signal<number | null>(null);

  readonly recentDocuments = computed(() => this.documents().slice(0, 6));

  readonly readyCount = computed(() => this.documents().filter((d) => d.status === 'READY').length);
  readonly processingCount = computed(
    () => this.documents().filter((d) => d.status === 'PENDING' || d.status === 'PROCESSING').length
  );

  readonly chartConfig = computed<ChartConfiguration>(() => {
    const data = this.analytics()?.questionsPerDay ?? [];
    const labels = data.map((d) =>
      new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    );
    const values = data.map((d) => d.count);

    return {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Questions',
            data: values,
            borderColor: '#5b8cff',
            backgroundColor: (ctx: ScriptableContext<'line'>) => {
              const chart = ctx.chart;
              const { ctx: canvasCtx, chartArea } = chart;
              if (!chartArea) return 'rgba(91,140,255,0.15)';
              const gradient = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
              gradient.addColorStop(0, 'rgba(91,140,255,0.35)');
              gradient.addColorStop(1, 'rgba(91,140,255,0)');
              return gradient;
            },
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 4,
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#15171f',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            titleColor: '#9a9ea8',
            bodyColor: '#f3f4f6',
            padding: 10,
            displayColors: false
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#6b7080', font: { size: 11 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#6b7080', font: { size: 11 }, precision: 0 }
          }
        }
      }
    };
  });

  ngOnInit(): void {
    this.loadAll();
  }

  private loadAll(): void {
    this.loading.set(true);

    forkJoin({
      usage: this.tenantService.getUsage(),
      documents: this.documentService.list()
    }).subscribe({
      next: ({ usage, documents }) => {
        this.usage.set(usage);
        this.documents.set(documents);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });

    if (this.isAdmin()) {
      this.analyticsService.getUsage().subscribe({
        next: (data) => this.analytics.set(data),
        error: () => {
          /* non-critical widget — dashboard still renders without it */
        }
      });
    }
  }

  usagePercent(used: number, limit: number): number {
    if (limit <= 0) return 0;
    return Math.min(100, Math.round((used / limit) * 100));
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
}

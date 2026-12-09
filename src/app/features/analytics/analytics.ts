import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ChartConfiguration } from 'chart.js';
import { AnalyticsUsageResponse } from '../../core/models';
import { AnalyticsService } from '../../core/services/analytics.service';
import { AppChart } from '../../shared/components/chart/chart';
import { Icon } from '../../shared/components/icon/icon';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [AppChart, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './analytics.html',
  styleUrl: './analytics.scss'
})
export class Analytics implements OnInit {
  private readonly analyticsService = inject(AnalyticsService);

  readonly loading = signal(true);
  readonly data = signal<AnalyticsUsageResponse | null>(null);

  readonly maxTopCount = computed(() => Math.max(1, ...(this.data()?.mostAskedQuestions.map((q) => q.count) ?? [1])));
  readonly maxUnansweredCount = computed(() =>
    Math.max(1, ...(this.data()?.unansweredQuestions.map((q) => q.count) ?? [1]))
  );

  readonly feedbackPercent = computed(() => {
    const fb = this.data()?.feedback;
    if (!fb || fb.positiveRatio === null) return null;
    return Math.round(fb.positiveRatio * 100);
  });

  readonly chartConfig = computed<ChartConfiguration>(() => {
    const points = this.data()?.questionsPerDay ?? [];
    return {
      type: 'bar',
      data: {
        labels: points.map((p) => new Date(p.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
        datasets: [
          {
            label: 'Questions',
            data: points.map((p) => p.count),
            backgroundColor: '#3b6cf6',
            borderRadius: 4,
            maxBarThickness: 18
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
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
          x: { grid: { display: false }, ticks: { color: '#6b7080', font: { size: 11 } } },
          y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#6b7080', font: { size: 11 }, precision: 0 } }
        }
      }
    };
  });

  ngOnInit(): void {
    this.analyticsService.getUsage().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}

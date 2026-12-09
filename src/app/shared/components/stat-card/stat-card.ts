import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stat-card">
      <div class="stat-head">
        <span class="stat-icon"><app-icon [name]="icon()" style="--icon-size: 15px" /></span>
        <span class="stat-label">{{ label() }}</span>
      </div>
      <div class="stat-body">
        <span class="stat-sub">{{ sublabel() }}</span>
        <div class="stat-row">
          <span class="stat-value">{{ value() }}</span>
          @if (delta() !== null) {
            <span class="delta" [class.up]="delta()! >= 0" [class.down]="delta()! < 0">
              <app-icon [name]="delta()! >= 0 ? 'arrow-up' : 'arrow-down'" />
              {{ formattedDelta() }}
            </span>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host { display: block; }
      .stat-card {
        background: var(--bg-card);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-lg);
        padding: var(--space-5);
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
        height: 100%;
      }
      .stat-head {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        color: var(--text-secondary);
      }
      .stat-icon {
        width: 28px;
        height: 28px;
        border-radius: var(--radius-sm);
        background: var(--bg-chip);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--accent-400);
      }
      .stat-label {
        font-size: 13px;
        font-weight: 560;
      }
      .stat-sub {
        font-size: 11.5px;
        color: var(--text-tertiary);
        display: block;
        margin-bottom: 4px;
      }
      .stat-row {
        display: flex;
        align-items: baseline;
        gap: var(--space-2);
        flex-wrap: wrap;
      }
      .stat-value {
        font-size: 22px;
        font-weight: 700;
        color: var(--text-primary);
        letter-spacing: -0.01em;
      }
    `
  ]
})
export class StatCard {
  readonly label = input.required<string>();
  readonly sublabel = input<string>('');
  readonly value = input.required<string>();
  readonly icon = input.required<IconName>();
  readonly delta = input<number | null>(null);

  formattedDelta(): string {
    const d = this.delta();
    if (d === null) return '';
    return `${Math.abs(d).toFixed(1)}%`;
  }
}

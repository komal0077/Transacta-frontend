import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * Full-screen brand splash shown for a beat right after login, before the
 * dashboard mounts. Purely presentational: Login triggers it and owns the
 * timing (see Login.submit()).
 */
@Component({
  selector: 'app-splash-screen',
  standalone: true,
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="splash">
      <div class="splash-glow"></div>
      <div class="splash-content">
        <div class="splash-mark">
          <app-icon name="sparkle" style="--icon-size: 30px" />
        </div>
        <h1 class="splash-name">
          @for (letter of letters; track $index) {
            <span class="letter" [style.--i]="$index">{{ letter === ' ' ? ' ' : letter }}</span>
          }
        </h1>
        <p class="splash-sub">AI Knowledge Platform</p>
        <div class="splash-bar"><span></span></div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        position: fixed;
        inset: 0;
        z-index: 1000;
      }

      .splash {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--bg-app);
        overflow: hidden;
        animation: splash-fade-out 0.5s var(--ease-standard) both;
        animation-delay: 1.6s;
      }

      @keyframes splash-fade-out {
        to {
          opacity: 0;
          visibility: hidden;
        }
      }

      .splash-glow {
        position: absolute;
        width: 480px;
        height: 480px;
        border-radius: 50%;
        background: radial-gradient(circle, var(--accent-glow) 0%, transparent 70%);
        animation: glow-pulse 2.2s ease-in-out infinite;
      }

      @keyframes glow-pulse {
        0%, 100% { transform: scale(1); opacity: 0.6; }
        50% { transform: scale(1.15); opacity: 0.9; }
      }

      .splash-content {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
      }

      .splash-mark {
        width: 56px;
        height: 56px;
        border-radius: var(--radius-lg);
        background: linear-gradient(135deg, var(--accent-400), var(--accent-700));
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        box-shadow: var(--shadow-glow-accent);
        margin-bottom: var(--space-6);
        animation: mark-pop 0.5s var(--ease-standard) both;
      }

      @keyframes mark-pop {
        from { opacity: 0; transform: scale(0.5) rotate(-15deg); }
        to { opacity: 1; transform: scale(1) rotate(0); }
      }

      .splash-name {
        font-size: 34px;
        font-weight: 800;
        color: var(--text-primary);
        letter-spacing: -0.01em;
        margin: 0;
      }

      .letter {
        display: inline-block;
        opacity: 0;
        transform: translateY(16px);
        animation: letter-in 0.5s var(--ease-standard) both;
        animation-delay: calc(0.3s + var(--i, 0) * 0.045s);
      }

      @keyframes letter-in {
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .splash-sub {
        margin: var(--space-3) 0 0 0;
        color: var(--text-tertiary);
        font-size: 13px;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        opacity: 0;
        animation: fade-in 0.5s var(--ease-standard) both;
        animation-delay: 1s;
      }

      @keyframes fade-in {
        to { opacity: 1; }
      }

      .splash-bar {
        margin-top: var(--space-8);
        width: 140px;
        height: 3px;
        border-radius: var(--radius-full);
        background: var(--bg-chip);
        overflow: hidden;
        opacity: 0;
        animation: fade-in 0.4s var(--ease-standard) both;
        animation-delay: 1.1s;

        span {
          display: block;
          height: 100%;
          width: 40%;
          border-radius: var(--radius-full);
          background: linear-gradient(90deg, var(--accent-400), var(--accent-600));
          animation: bar-slide 1s ease-in-out infinite;
        }
      }

      @keyframes bar-slide {
        0% { transform: translateX(-120%); }
        100% { transform: translateX(350%); }
      }
    `
  ]
})
export class SplashScreen {
  readonly letters = 'Transacta'.split('');
}

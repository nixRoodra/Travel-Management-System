import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet, MatButtonModule, MatIconModule, MatTooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-layout">
      <button
        mat-icon-button
        type="button"
        class="auth-theme-toggle"
        (click)="themeService.toggle()"
        [attr.aria-label]="
          themeService.isDark() ? 'Switch to Light theme' : 'Switch to Dark theme'
        "
        [attr.aria-pressed]="themeService.isDark()"
        [matTooltip]="themeService.isDark() ? 'Switch to Light theme' : 'Switch to Dark theme'"
      >
        <mat-icon aria-hidden="true">{{
          themeService.isDark() ? 'light_mode' : 'dark_mode'
        }}</mat-icon>
      </button>
      <main class="auth-card-wrapper">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .auth-layout {
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      padding: var(--tms-space-6);
      background-color: var(--tms-bg-canvas);
      background-image:
        radial-gradient(circle at 18% 18%, rgba(100, 133, 232, 0.08), transparent 45%),
        radial-gradient(circle at 82% 82%, rgba(66, 198, 193, 0.06), transparent 45%);
      overflow-x: hidden;
    }

    .auth-theme-toggle {
      position: fixed;
      top: var(--tms-space-4);
      right: var(--tms-space-4);
      z-index: 10;
      min-width: 44px;
      min-height: 44px;
      border: 1px solid var(--tms-border-subtle);
      background-color: var(--tms-bg-surface);
      border-radius: var(--tms-radius-md);
      color: var(--tms-text-secondary);
    }

    .auth-card-wrapper {
      width: 100%;
      max-width: 440px;
    }

    @media (max-width: 599.98px) {
      .auth-layout {
        padding: var(--tms-space-4);
      }
    }
  `,
})
export class AuthLayout {
  protected readonly themeService = inject(ThemeService);
}

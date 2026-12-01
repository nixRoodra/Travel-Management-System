import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * Accessible inline error banner with optional title and retry trigger.
 * Uses semantic `--tms-status-rejected-*` tokens for Light & Dark WCAG AA contrast.
 */
@Component({
  selector: 'app-error-banner',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="error-banner" role="alert" aria-live="polite">
      <mat-icon class="error-icon" aria-hidden="true">error_outline</mat-icon>
      <div class="error-content">
        @if (title()) {
          <p class="error-title">{{ title() }}</p>
        }
        <p class="error-message">{{ message() }}</p>
      </div>
      @if (showRetry()) {
        <button
          mat-stroked-button
          type="button"
          class="retry-btn tms-btn-compact"
          (click)="retry.emit()"
        >
          <mat-icon aria-hidden="true">refresh</mat-icon>
          <span>{{ retryLabel() }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      max-width: 100%;
    }

    .error-banner {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--tms-space-3);
      max-width: 100%;
      padding: var(--tms-space-3) var(--tms-space-4);
      border-radius: var(--tms-radius-md);
      border: 1px solid var(--tms-status-rejected-border);
      background-color: var(--tms-status-rejected-bg);
      color: var(--tms-status-rejected-fg);
    }

    .error-icon {
      flex-shrink: 0;
      width: 20px;
      height: 20px;
      font-size: 20px;
      color: var(--tms-status-rejected-fg);
    }

    .error-content {
      flex: 1 1 220px;
      min-width: 0;
    }

    .error-title {
      margin: 0 0 var(--tms-space-1);
      font-size: 0.875rem;
      font-weight: 600;
      line-height: 1.5;
      color: var(--tms-status-rejected-fg);
      overflow-wrap: anywhere;
    }

    .error-message {
      margin: 0;
      font-size: 0.875rem;
      font-weight: 400;
      line-height: 1.5;
      color: var(--tms-status-rejected-fg);
      overflow-wrap: anywhere;
    }

    .retry-btn {
      flex-shrink: 0;
      margin-left: auto;
      white-space: nowrap;
      color: var(--tms-status-rejected-fg);
      border-color: var(--tms-status-rejected-border);
      background-color: var(--tms-bg-surface);
    }

    @media (max-width: 639.98px) {
      .error-banner {
        align-items: flex-start;
      }

      .retry-btn {
        margin-left: 0;
      }
    }
  `,
})
export class ErrorBanner {
  readonly message = input.required<string>();
  readonly title = input<string>('');
  readonly retryLabel = input<string>('Retry Request');
  readonly showRetry = input<boolean>(true);

  readonly retry = output<void>();
}

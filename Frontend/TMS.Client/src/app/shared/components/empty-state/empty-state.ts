import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Enterprise empty-state panel with Light/Dark surface contrast,
 * 20px heading, bounded guidance copy, and optional projected CTA slot.
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state tms-card" role="region" [attr.aria-label]="title()">
      <div class="icon-wrapper">
        <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
      </div>
      <h2 class="empty-title">{{ title() }}</h2>
      @if (message()) {
        <p class="empty-message">{{ message() }}</p>
      }
      <div class="empty-actions"><ng-content /></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: var(--tms-space-8) var(--tms-space-6);
    }

    .icon-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border-radius: var(--tms-radius-lg);
      border: 1px solid var(--tms-empty-icon-border, var(--tms-border-subtle));
      background-color: var(--tms-empty-icon-bg, var(--tms-bg-subtle));
      color: var(--tms-empty-icon-fg, var(--tms-text-secondary));
      margin-bottom: var(--tms-space-4);

      mat-icon {
        font-size: 24px;
        width: 24px;
        height: 24px;
      }
    }

    .empty-title {
      margin: 0 0 var(--tms-space-2);
      font-size: 1.25rem;
      font-weight: 600;
      line-height: 1.2;
      letter-spacing: -0.015em;
      color: var(--tms-text-primary);
      overflow-wrap: break-word;
    }

    .empty-message {
      margin: 0;
      max-width: 440px;
      font-size: 0.875rem;
      font-weight: 400;
      line-height: 1.5;
      color: var(--tms-text-secondary);
      overflow-wrap: break-word;
    }

    .empty-actions {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: var(--tms-space-2);
      margin-top: var(--tms-space-5);

      &:empty {
        display: none;
        margin-top: 0;
      }
    }
  `,
})
export class EmptyState {
  readonly icon = input<string>('inbox');
  readonly title = input.required<string>();
  readonly message = input<string>('');
}

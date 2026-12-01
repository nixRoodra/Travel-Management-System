import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

export type KpiDeltaTone = 'neutral' | 'positive' | 'warning' | 'danger';

/**
 * Reusable enterprise KPI metric card with tabular numerals, optional delta badge,
 * compact mobile density, and keyboard-accessible RouterLink or button drill-down.
 */
@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [MatIconModule, NgTemplateOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #cardBody>
      <div class="kpi-header">
        <span class="kpi-label">{{ label() }}</span>
        <span class="kpi-trailing">
          @if (icon()) {
            <span class="kpi-icon" aria-hidden="true">
              <mat-icon>{{ icon() }}</mat-icon>
            </span>
          }
          @if (routerLink() !== null) {
            <mat-icon class="kpi-arrow" aria-hidden="true">arrow_forward</mat-icon>
          }
        </span>
      </div>

      <div class="kpi-value" [class.tms-tabular]="tabular()">{{ value() }}</div>

      @if (subtitle() || delta()) {
        <div class="kpi-footer">
          @if (subtitle()) {
            <span class="kpi-subtitle">{{ subtitle() }}</span>
          }
          @if (delta()) {
            <span [class]="'kpi-delta kpi-delta--' + deltaTone()">{{ delta() }}</span>
          }
        </div>
      }
    </ng-template>

    @if (routerLink() !== null) {
      <a
        class="kpi-card tms-card tms-card--interactive"
        [class.kpi-card--compact]="compact()"
        [routerLink]="routerLink()"
        [queryParams]="queryParams()"
        (click)="cardClick.emit()"
      >
        <ng-container *ngTemplateOutlet="cardBody" />
      </a>
    } @else if (clickable()) {
      <button
        type="button"
        class="kpi-card kpi-card--button tms-card tms-card--interactive"
        [class.kpi-card--compact]="compact()"
        (click)="cardClick.emit()"
      >
        <ng-container *ngTemplateOutlet="cardBody" />
      </button>
    } @else {
      <div class="kpi-card tms-card" [class.kpi-card--compact]="compact()">
        <ng-container *ngTemplateOutlet="cardBody" />
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      height: 100%;
      min-width: 0;
    }

    .kpi-card {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-2);
      width: 100%;
      height: 100%;
      min-width: 0;
      padding: var(--tms-space-4);
      color: inherit;
      text-decoration: none;
      text-align: left;
      font: inherit;
    }

    .kpi-card--button {
      appearance: none;
      background-color: var(--tms-bg-surface);
      font-family: inherit;
    }

    .kpi-card--compact {
      padding: var(--tms-space-3);
      gap: var(--tms-space-1);
    }

    .kpi-card--interactive:focus-visible {
      outline: 2px solid var(--tms-brand-primary);
      outline-offset: 2px;
    }

    .kpi-card--interactive:hover .kpi-arrow {
      color: var(--tms-brand-primary);
      transform: translateX(2px);
    }

    .kpi-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--tms-space-2);
      min-width: 0;
    }

    .kpi-label {
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.4;
      color: var(--tms-text-secondary);
      overflow-wrap: break-word;
    }

    .kpi-trailing {
      display: inline-flex;
      align-items: center;
      gap: var(--tms-space-1);
      flex-shrink: 0;
    }

    .kpi-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border-radius: var(--tms-radius-sm);
      background-color: var(--tms-bg-subtle);
      color: var(--tms-text-secondary);

      mat-icon {
        width: 16px;
        height: 16px;
        font-size: 16px;
      }
    }

    .kpi-arrow {
      width: 16px;
      height: 16px;
      font-size: 16px;
      color: var(--tms-text-muted);
      transition:
        transform 150ms ease,
        color 150ms ease;
    }

    .kpi-value {
      font-size: 1.5rem;
      font-weight: 600;
      line-height: 1.2;
      letter-spacing: -0.02em;
      color: var(--tms-text-primary);
      overflow-wrap: anywhere;
    }

    .kpi-card--compact .kpi-value {
      font-size: 1.25rem;
    }

    @media (max-width: 599.98px) {
      .kpi-card--compact .kpi-icon {
        display: none;
      }
    }

    .kpi-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: var(--tms-space-2);
      margin-top: auto;
    }

    .kpi-subtitle {
      font-size: 0.75rem;
      font-weight: 400;
      line-height: 1.4;
      color: var(--tms-text-muted);
    }

    .kpi-delta {
      display: inline-flex;
      align-items: center;
      padding: 2px var(--tms-space-2);
      border-radius: var(--tms-radius-pill);
      border: 1px solid transparent;
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.4;
      white-space: nowrap;
    }

    .kpi-delta--neutral {
      background-color: var(--tms-bg-subtle);
      color: var(--tms-text-secondary);
      border-color: var(--tms-border-subtle);
    }

    .kpi-delta--positive {
      background-color: var(--tms-status-success-bg);
      color: var(--tms-status-success-fg);
      border-color: var(--tms-status-success-border);
    }

    .kpi-delta--warning {
      background-color: var(--tms-status-pending-bg);
      color: var(--tms-status-pending-fg);
      border-color: var(--tms-status-pending-border);
    }

    .kpi-delta--danger {
      background-color: var(--tms-status-rejected-bg);
      color: var(--tms-status-rejected-fg);
      border-color: var(--tms-status-rejected-border);
    }
  `,
})
export class KpiCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly subtitle = input<string>('');
  readonly icon = input<string>('');
  readonly delta = input<string>('');
  readonly deltaTone = input<KpiDeltaTone>('neutral');
  readonly routerLink = input<string | readonly unknown[] | null>(null);
  readonly queryParams = input<Record<string, unknown> | null>(null);
  readonly clickable = input<boolean>(false);
  readonly compact = input<boolean>(false);
  readonly tabular = input<boolean>(true);

  readonly cardClick = output<void>();
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { BreadcrumbItem } from '../../models/navigation.model';

/**
 * Page framing header with optional breadcrumb trail, 24px display title,
 * optional subtitle, and non-wrapping desktop contextual actions slot.
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-header">
      @if (breadcrumbs().length > 0) {
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          @for (crumb of breadcrumbs(); track crumb.label; let last = $last) {
            @if (crumb.route && !last) {
              <a [routerLink]="crumb.route" class="breadcrumb-link">{{ crumb.label }}</a>
            } @else {
              <span class="breadcrumb-current" [attr.aria-current]="last ? 'page' : null">
                {{ crumb.label }}
              </span>
            }
            @if (!last) {
              <mat-icon class="breadcrumb-separator" aria-hidden="true">chevron_right</mat-icon>
            }
          }
        </nav>
      }

      <div class="header-row">
        <div class="title-group">
          <h1 class="page-title">{{ title() }}</h1>
          @if (subtitle()) {
            <p class="page-subtitle">{{ subtitle() }}</p>
          }
        </div>
        <div class="header-actions"><ng-content /></div>
      </div>
    </header>
  `,
  styles: `
    :host {
      display: block;
    }

    .page-header {
      margin-bottom: var(--tms-space-6);
    }

    .breadcrumbs {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--tms-space-1);
      margin-bottom: var(--tms-space-2);
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.4;
      color: var(--tms-text-muted);
    }

    .breadcrumb-link {
      color: var(--tms-text-secondary);
      text-decoration: none;
      font-weight: 600;
      border-radius: var(--tms-radius-sm);

      &:hover {
        color: var(--tms-brand-primary);
        text-decoration: underline;
      }

      &:focus-visible {
        outline: 2px solid var(--tms-brand-primary);
        outline-offset: 2px;
      }
    }

    .breadcrumb-current {
      color: var(--tms-text-primary);
      font-weight: 600;
    }

    .breadcrumb-separator {
      flex-shrink: 0;
      font-size: 16px;
      width: 16px;
      height: 16px;
      line-height: 16px;
      color: var(--tms-text-muted);
    }

    .header-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--tms-space-4);
    }

    .title-group {
      min-width: 0;
      flex: 1 1 auto;
    }

    .page-title {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 600;
      line-height: 1.2;
      letter-spacing: -0.02em;
      color: var(--tms-text-primary);
      overflow-wrap: anywhere;
    }

    .page-subtitle {
      margin: var(--tms-space-1) 0 0;
      font-size: 0.875rem;
      font-weight: 400;
      line-height: 1.5;
      color: var(--tms-text-secondary);
      overflow-wrap: anywhere;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: var(--tms-space-2);
      flex-shrink: 0;
      white-space: nowrap;

      &:empty {
        display: none;
        margin: 0;
      }
    }

    @media (max-width: 767.98px) {
      .header-row {
        flex-wrap: wrap;
      }

      .header-actions {
        flex-wrap: wrap;
        white-space: normal;
        width: 100%;
      }
    }
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly breadcrumbs = input<readonly BreadcrumbItem[]>([]);
}

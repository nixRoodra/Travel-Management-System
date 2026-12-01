import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type SkeletonVariant = 'cards' | 'table' | 'detail';

/**
 * Accessible skeleton loading placeholder supporting cards, table, and detail layouts.
 * Honors `prefers-reduced-motion: reduce` by disabling pulse animations.
 */
@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="skeleton-loader" role="status" aria-busy="true" [attr.aria-label]="label()">
      @switch (variant()) {
        @case ('cards') {
          <div class="skeleton-cards-grid">
            @for (item of cardItems(); track item) {
              <div class="skeleton-card tms-card" aria-hidden="true">
                <div class="skeleton-bar skeleton-bar--label"></div>
                <div class="skeleton-bar skeleton-bar--value"></div>
                <div class="skeleton-bar skeleton-bar--meta"></div>
              </div>
            }
          </div>
        }
        @case ('table') {
          <div class="skeleton-table tms-card" aria-hidden="true">
            <div class="skeleton-table-header">
              <div class="skeleton-bar skeleton-bar--header"></div>
            </div>
            @for (row of rowItems(); track row) {
              <div class="skeleton-table-row">
                <div class="skeleton-bar skeleton-bar--cell-lg"></div>
                <div class="skeleton-bar skeleton-bar--cell-md"></div>
                <div class="skeleton-bar skeleton-bar--cell-sm"></div>
              </div>
            }
          </div>
        }
        @case ('detail') {
          <div class="skeleton-detail" aria-hidden="true">
            <div class="skeleton-detail-header tms-card">
              <div class="skeleton-bar skeleton-bar--title"></div>
              <div class="skeleton-bar skeleton-bar--subtitle"></div>
            </div>
            <div class="skeleton-detail-grid">
              <div class="skeleton-detail-main tms-card">
                <div class="skeleton-bar skeleton-bar--section"></div>
                <div class="skeleton-bar skeleton-bar--line"></div>
                <div class="skeleton-bar skeleton-bar--line-short"></div>
              </div>
              <div class="skeleton-detail-rail tms-card">
                <div class="skeleton-bar skeleton-bar--label"></div>
                <div class="skeleton-bar skeleton-bar--line"></div>
                <div class="skeleton-bar skeleton-bar--meta"></div>
              </div>
            </div>
          </div>
        }
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    @keyframes tms-skeleton-pulse {
      0%,
      100% {
        opacity: 1;
      }
      50% {
        opacity: 0.45;
      }
    }

    .skeleton-bar {
      height: 12px;
      border-radius: var(--tms-radius-sm);
      background-color: var(--tms-bg-subtle);
      animation: tms-skeleton-pulse 1.5s ease-in-out infinite;
    }

    .skeleton-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: var(--tms-space-4);
    }

    .skeleton-card {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-3);
      padding: var(--tms-space-4);
    }

    .skeleton-bar--label {
      width: 55%;
      height: 12px;
    }

    .skeleton-bar--value {
      width: 40%;
      height: 24px;
    }

    .skeleton-bar--meta {
      width: 70%;
      height: 12px;
    }

    .skeleton-table {
      overflow: hidden;
    }

    .skeleton-table-header {
      padding: var(--tms-space-3) var(--tms-space-4);
      background-color: var(--tms-bg-subtle);
      border-bottom: 1px solid var(--tms-border-subtle);
    }

    .skeleton-bar--header {
      width: 35%;
      height: 12px;
      background-color: var(--tms-bg-surface);
    }

    .skeleton-table-row {
      display: grid;
      grid-template-columns: 2fr 1.2fr 0.8fr;
      gap: var(--tms-space-4);
      padding: var(--tms-space-4);
      border-bottom: 1px solid var(--tms-border-subtle);

      &:last-child {
        border-bottom: none;
      }
    }

    .skeleton-bar--cell-lg {
      width: 85%;
    }

    .skeleton-bar--cell-md {
      width: 70%;
    }

    .skeleton-bar--cell-sm {
      width: 60%;
      justify-self: end;
    }

    .skeleton-detail {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-4);
    }

    .skeleton-detail-header,
    .skeleton-detail-main,
    .skeleton-detail-rail {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-3);
      padding: var(--tms-space-5);
    }

    .skeleton-detail-grid {
      display: grid;
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      gap: var(--tms-space-4);
    }

    .skeleton-bar--title {
      width: 45%;
      height: 20px;
    }

    .skeleton-bar--subtitle {
      width: 30%;
      height: 12px;
    }

    .skeleton-bar--section {
      width: 35%;
      height: 16px;
    }

    .skeleton-bar--line {
      width: 100%;
    }

    .skeleton-bar--line-short {
      width: 75%;
    }

    @media (max-width: 899.98px) {
      .skeleton-detail-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 639.98px) {
      .skeleton-cards-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--tms-space-3);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .skeleton-bar {
        animation: none;
      }
    }
  `,
})
export class SkeletonLoader {
  readonly variant = input<SkeletonVariant>('cards');
  readonly count = input<number>(4);
  readonly rows = input<number>(5);
  readonly label = input<string>('Loading content');

  protected readonly cardItems = computed(() =>
    Array.from({ length: Math.max(1, this.count()) }, (_, i) => i),
  );

  protected readonly rowItems = computed(() =>
    Array.from({ length: Math.max(1, this.rows()) }, (_, i) => i),
  );
}

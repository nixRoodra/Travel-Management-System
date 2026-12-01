import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';

/**
 * Segment descriptor for {@link StatusBreakdownBar}, backed by CSS custom property tokens.
 */
export interface StatusBreakdownSegment {
  key: string;
  label: string;
  count: number;
  colorVar: string;
}

/**
 * Lightweight CSS Flexbox proportional stacked bar and tabular legend using `--tms-*`
 * and `--tms-status-*` tokens with zero external charting dependencies.
 */
@Component({
  selector: 'app-status-breakdown-bar',
  standalone: true,
  imports: [MatTooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="breakdown-card tms-card" role="region" [attr.aria-label]="title()">
      <div class="breakdown-header">
        <h2 class="breakdown-title">{{ title() }}</h2>
        <span class="breakdown-total tms-tabular">{{ totalCount() }} {{ totalLabel() }}</span>
      </div>

      <div class="breakdown-track" aria-hidden="true">
        @for (seg of activeSegments(); track seg.key) {
          <span
            class="breakdown-segment"
            [style.flex-grow]="seg.count"
            [style.background-color]="seg.colorVar"
            [matTooltip]="seg.label + ': ' + seg.count + ' (' + percent(seg.count) + '%)'"
          ></span>
        }
      </div>

      <div class="breakdown-legend">
        @for (seg of segments(); track seg.key) {
          <span class="legend-item">
            <span
              class="legend-dot"
              [style.background-color]="seg.colorVar"
              aria-hidden="true"
            ></span>
            <span class="legend-label">{{ seg.label }}</span>
            <span class="legend-count tms-tabular">{{ seg.count }}</span>
          </span>
        }
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .breakdown-card {
      padding: var(--tms-space-4);
    }

    .breakdown-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--tms-space-3);
      margin-bottom: var(--tms-space-3);
    }

    .breakdown-title {
      margin: 0;
      font-size: 0.875rem;
      font-weight: 600;
      line-height: 1.5;
      color: var(--tms-text-primary);
    }

    .breakdown-total {
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.4;
      color: var(--tms-text-secondary);
      white-space: nowrap;
      flex-shrink: 0;
    }

    .breakdown-track {
      display: flex;
      align-items: stretch;
      gap: var(--tms-space-1);
      width: 100%;
      height: var(--tms-space-2);
      border-radius: var(--tms-radius-pill);
      overflow: hidden;
      background-color: var(--tms-bg-subtle);
    }

    .breakdown-segment {
      min-width: var(--tms-space-2);
      border-radius: var(--tms-radius-pill);
    }

    .breakdown-legend {
      margin-top: var(--tms-space-3);
      display: flex;
      flex-wrap: wrap;
      gap: var(--tms-space-2) var(--tms-space-4);
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: var(--tms-space-2);
    }

    .legend-dot {
      width: var(--tms-space-2);
      height: var(--tms-space-2);
      border-radius: var(--tms-radius-pill);
      flex-shrink: 0;
    }

    .legend-label {
      font-size: 0.75rem;
      font-weight: 400;
      line-height: 1.4;
      color: var(--tms-text-secondary);
    }

    .legend-count {
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.4;
      color: var(--tms-text-primary);
    }
  `,
})
export class StatusBreakdownBar {
  readonly title = input<string>('Travel Request Status Breakdown');
  readonly segments = input.required<readonly StatusBreakdownSegment[]>();
  readonly totalLabel = input<string>('Total requests');

  protected readonly totalCount = computed(() =>
    this.segments().reduce((sum, seg) => sum + Math.max(0, seg.count), 0),
  );

  protected readonly activeSegments = computed(() =>
    this.segments().filter((seg) => seg.count > 0),
  );

  protected percent(count: number): number {
    const total = this.totalCount();
    if (total <= 0) {
      return 0;
    }
    return Math.round((Math.max(0, count) / total) * 100);
  }
}

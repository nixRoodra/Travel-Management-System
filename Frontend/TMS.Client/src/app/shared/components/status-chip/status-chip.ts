import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { getStatusDisplayMeta, TmsStatus } from '../../models/status.model';

/**
 * Semantic workflow status badge pairing a Material icon, readable label,
 * and WCAG AA Light/Dark `.tms-status-badge--*` modifier class.
 */
@Component({
  selector: 'app-status-chip',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="tms-status-badge"
      [class]="meta().cssModifier"
      role="status"
      [attr.aria-label]="'Status: ' + meta().label"
    >
      <mat-icon class="status-icon" aria-hidden="true">{{ meta().icon }}</mat-icon>
      <span>{{ meta().label }}</span>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      max-width: 100%;
    }

    .tms-status-badge {
      align-items: center;
      white-space: nowrap;
      max-width: 100%;
    }

    .status-icon {
      flex-shrink: 0;
      font-size: 14px;
      width: 14px;
      height: 14px;
      line-height: 14px;
    }
  `,
})
export class StatusChip {
  readonly status = input.required<TmsStatus | string>();
  protected readonly meta = computed(() => getStatusDisplayMeta(this.status()));
}

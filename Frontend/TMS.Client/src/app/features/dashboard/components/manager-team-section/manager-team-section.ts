import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { KpiCard } from '../../../../shared/components/kpi-card/kpi-card';
import { StatusChip } from '../../../../shared/components/status-chip/status-chip';
import { TravelApprovalItemDto } from '../../../../shared/models/travel-approval.model';
import { formatInr } from '../../../../shared/utilities/currency.util';
import { parseDateOnly } from '../../../../shared/utilities/date.util';

/**
 * Manager team approvals workspace displaying live team KPIs and a top-5
 * preview queue linking directly to the manager approvals workspace.
 */
@Component({
  selector: 'app-manager-team-section',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatTableModule,
    KpiCard,
    StatusChip,
    EmptyState,
  ],
  templateUrl: './manager-team-section.html',
  styleUrl: './manager-team-section.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerTeamSection {
  readonly pendingApprovals = input.required<readonly TravelApprovalItemDto[]>();
  readonly historyApprovals = input.required<readonly TravelApprovalItemDto[]>();
  readonly isCompact = input<boolean>(false);

  protected readonly approvalColumns: readonly string[] = [
    'employee',
    'destination',
    'dates',
    'estimatedCost',
    'status',
    'action',
  ];

  protected readonly formatInr = formatInr;

  protected readonly pendingCount = computed(() => this.pendingApprovals().length);

  protected readonly pendingBudgetSum = computed(() =>
    this.pendingApprovals().reduce(
      (sum, item) => sum + item.travelRequest.estimatedCost,
      0,
    ),
  );

  protected readonly completedReviewCount = computed(() => this.historyApprovals().length);

  protected readonly previewPendingApprovals = computed(() =>
    this.pendingApprovals().slice(0, 5),
  );

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }
}

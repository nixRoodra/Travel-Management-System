import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { KpiCard } from '../../../../shared/components/kpi-card/kpi-card';
import { StatusChip } from '../../../../shared/components/status-chip/status-chip';
import {
  mapExpenseClaimStatus,
  mapReimbursementStatus,
} from '../../../../shared/models/tms-enums.model';
import { TravelApprovalItemDto } from '../../../../shared/models/travel-approval.model';
import { formatInr } from '../../../../shared/utilities/currency.util';
import { parseDateOnly } from '../../../../shared/utilities/date.util';
import { FinanceExpenseClaimQueueDto } from '../../../finance-expense-reviews/finance-expense-reviews.models';
import { FinanceReimbursementDto } from '../../../finance-reimbursements/finance-reimbursements.models';

/**
 * Finance operational workspace displaying 4 live KPIs and 3 actionable
 * priority queues across expense reviews, pending payouts, and travel approvals.
 */
@Component({
  selector: 'app-finance-dashboard-section',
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
  templateUrl: './finance-dashboard-section.html',
  styleUrl: './finance-dashboard-section.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinanceDashboardSection {
  readonly pendingApprovals = input.required<readonly TravelApprovalItemDto[]>();
  readonly submittedClaims = input.required<readonly FinanceExpenseClaimQueueDto[]>();
  readonly pendingReimbursements = input.required<readonly FinanceReimbursementDto[]>();
  readonly isCompact = input<boolean>(false);

  protected readonly approvalColumns: readonly string[] = [
    'employee',
    'destination',
    'dates',
    'estimatedCost',
    'status',
  ];

  protected readonly formatInr = formatInr;
  protected readonly toExpenseClaimStatus = mapExpenseClaimStatus;
  protected readonly toReimbursementStatus = mapReimbursementStatus;

  /** Total claimed INR amount across all submitted expense claims in the queue. */
  protected readonly totalClaimedAmount = computed(() =>
    this.submittedClaims().reduce((sum, item) => sum + item.totalClaimedAmount, 0),
  );

  /** Total payable INR amount across all pending reimbursement payouts. */
  protected readonly totalPayableAmount = computed(() =>
    this.pendingReimbursements().reduce((sum, item) => sum + item.amount, 0),
  );

  /** Up to 5 submitted expense claim items for dashboard preview. */
  protected readonly previewClaims = computed(() => this.submittedClaims().slice(0, 5));

  /** Up to 5 pending reimbursement items for dashboard preview. */
  protected readonly previewReimbursements = computed(() =>
    this.pendingReimbursements().slice(0, 5),
  );

  /** Up to 5 manager-approved travel requests awaiting finance review. */
  protected readonly previewApprovals = computed(() => this.pendingApprovals().slice(0, 5));

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }
}

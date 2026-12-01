import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { KpiCard } from '../../../../shared/components/kpi-card/kpi-card';
import { StatusChip } from '../../../../shared/components/status-chip/status-chip';
import {
  ReimbursementStatus,
  TravelRequestStatus,
  formatTravelMode,
  mapReimbursementStatus,
  mapTravelRequestStatus,
} from '../../../../shared/models/tms-enums.model';
import { formatInr } from '../../../../shared/utilities/currency.util';
import { parseDateOnly } from '../../../../shared/utilities/date.util';
import { EmployeeReimbursementDto } from '../../../reimbursements/reimbursement.models';
import { TravelRequestDto } from '../../../travel-requests/travel-request.models';

/**
 * Employee personal travel and reimbursement operational summary (DASH-01),
 * shared across Employee and Manager dashboards.
 */
@Component({
  selector: 'app-employee-dashboard-section',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    KpiCard,
    StatusChip,
    EmptyState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employee-dashboard-section.html',
  styleUrl: './employee-dashboard-section.scss',
})
export class EmployeeDashboardSection {
  readonly travelRequests = input.required<readonly TravelRequestDto[]>();
  readonly reimbursements = input.required<readonly EmployeeReimbursementDto[]>();
  readonly isCompact = input<boolean>(false);

  protected readonly draftCount = computed(
    () => this.travelRequests().filter((r) => r.status === TravelRequestStatus.Draft).length,
  );

  protected readonly pendingApprovalCount = computed(
    () =>
      this.travelRequests().filter(
        (r) =>
          r.status === TravelRequestStatus.PendingManagerApproval ||
          r.status === TravelRequestStatus.PendingFinanceApproval,
      ).length,
  );

  protected readonly approvedTripsCount = computed(
    () =>
      this.travelRequests().filter(
        (r) =>
          r.status === TravelRequestStatus.Approved ||
          r.status === TravelRequestStatus.Completed,
      ).length,
  );

  protected readonly pendingReimbursementAmount = computed(() =>
    this.reimbursements()
      .filter((r) => r.status === ReimbursementStatus.PendingPayment)
      .reduce((sum, r) => sum + r.amount, 0),
  );

  protected readonly recentRequests = computed(() => this.travelRequests().slice(0, 5));
  protected readonly recentReimbursements = computed(() => this.reimbursements().slice(0, 5));

  protected readonly requestColumns = ['destination', 'dates', 'estimatedCost', 'status'];
  protected readonly formatInr = formatInr;
  protected readonly formatMode = formatTravelMode;
  protected readonly toTravelStatus = mapTravelRequestStatus;
  protected readonly toReimbursementStatus = mapReimbursementStatus;

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }
}

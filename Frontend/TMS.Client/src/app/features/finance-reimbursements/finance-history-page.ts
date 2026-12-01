import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { KpiCard } from '../../shared/components/kpi-card/kpi-card';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { StatusChip } from '../../shared/components/status-chip/status-chip';
import { TmsStatus } from '../../shared/models/status.model';
import { ExpenseClaimStatus } from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { FinanceExpenseReviewsService } from '../finance-expense-reviews/finance-expense-reviews.service';
import {
  FinanceHistoryEntry,
  FinanceHistoryService,
  FinanceHistoryStatus,
} from './finance-history.service';
import { FinanceReimbursementsService } from './finance-reimbursements.service';

export type HistoryStatusFilter = 'ALL' | FinanceHistoryStatus;

@Component({
  selector: 'app-finance-history-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
    PageHeader,
    KpiCard,
    StatusChip,
    EmptyState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './finance-history-page.html',
  styleUrl: './finance-history-page.scss',
})
export class FinanceHistoryPage {
  private readonly historyService = inject(FinanceHistoryService);
  private readonly reimbursementsService = inject(FinanceReimbursementsService);
  private readonly reviewsService = inject(FinanceExpenseReviewsService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly paginator = viewChild(MatPaginator);

  protected readonly entries = this.historyService.entries;
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal<HistoryStatusFilter>('ALL');
  protected readonly lookupReimbId = signal('');
  protected readonly lookupClaimId = signal('');
  protected readonly isLookingUp = signal(false);
  protected readonly sortState = signal<Sort>({ active: 'recordedAtUtc', direction: 'desc' });
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);

  protected readonly formatAmount = formatInr;

  protected readonly approvedOrPaidCount = computed(
    () =>
      this.entries().filter((e) => e.status === 'Approved' || e.status === 'Paid').length,
  );

  protected readonly rejectedCount = computed(
    () => this.entries().filter((e) => e.status === 'Rejected').length,
  );

  protected readonly pendingCount = computed(
    () => this.entries().filter((e) => e.status === 'Pending').length,
  );

  protected readonly filteredEntries = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();

    return this.entries().filter((entry) => {
      if (status !== 'ALL' && entry.status !== status) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        entry.employeeName.toLowerCase().includes(query) ||
        entry.employeeCode.toLowerCase().includes(query) ||
        entry.destination.toLowerCase().includes(query) ||
        String(entry.expenseClaimId).includes(query) ||
        (entry.reimbursementId !== null && String(entry.reimbursementId).includes(query))
      );
    });
  });

  protected readonly sortedEntries = computed(() => {
    const items = this.filteredEntries();
    const { active, direction } = this.sortState();
    if (!active || !direction) {
      return items;
    }

    const factor = direction === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      switch (active) {
        case 'expenseClaimId':
          return (a.expenseClaimId - b.expenseClaimId) * factor;
        case 'employee':
          return a.employeeName.localeCompare(b.employeeName) * factor;
        case 'amount':
          return (a.amount - b.amount) * factor;
        case 'status':
          return a.status.localeCompare(b.status) * factor;
        case 'recordedAtUtc':
          return (Date.parse(a.recordedAtUtc) - Date.parse(b.recordedAtUtc)) * factor;
        default:
          return 0;
      }
    });
  });

  protected readonly pagedEntries = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.sortedEntries().slice(start, start + this.pageSize());
  });

  protected readonly displayedColumns = [
    'ids',
    'employee',
    'destination',
    'amount',
    'status',
    'recordedAtUtc',
    'notes',
    'actions',
  ];

  protected mapToTmsStatus(status: FinanceHistoryStatus): TmsStatus {
    switch (status) {
      case 'Approved':
        return 'Approved';
      case 'Rejected':
        return 'Rejected';
      case 'Paid':
        return 'Paid';
      case 'Pending':
        return 'PendingPayment';
    }
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.resetPage();
  }

  protected onStatusFilterChange(status: HistoryStatusFilter): void {
    this.statusFilter.set(status);
    this.resetPage();
  }

  protected onSortChange(sort: Sort): void {
    this.sortState.set(sort);
    this.resetPage();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  protected fetchReimbursementById(): void {
    const parsed = Number(this.lookupReimbId().trim());
    if (!Number.isInteger(parsed) || parsed <= 0) {
      this.notifications.error('Enter a valid positive reimbursement ID.');
      return;
    }
    this.isLookingUp.set(true);
    this.reimbursementsService
      .getById(parsed)
      .pipe(
        finalize(() => this.isLookingUp.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (detail) => {
          this.historyService.recordReimbursement(detail);
          this.lookupReimbId.set('');
          this.notifications.success(`Loaded Reimbursement #${detail.reimbursementId} into history.`);
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, `Reimbursement #${parsed} not found.`),
          );
        },
      });
  }

  protected fetchClaimById(): void {
    const parsed = Number(this.lookupClaimId().trim());
    if (!Number.isInteger(parsed) || parsed <= 0) {
      this.notifications.error('Enter a valid positive expense claim ID.');
      return;
    }
    this.isLookingUp.set(true);
    this.reviewsService
      .getClaimDetail(parsed)
      .pipe(
        finalize(() => this.isLookingUp.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (detail) => {
          const decision =
            detail.status === ExpenseClaimStatus.Rejected ? 'Rejected' : 'Approved';
          if (
            detail.status === ExpenseClaimStatus.Approved ||
            detail.status === ExpenseClaimStatus.Rejected
          ) {
            this.historyService.recordClaimDecision(detail, decision);
            this.lookupClaimId.set('');
            this.notifications.success(`Loaded Claim #${detail.expenseClaimId} into history.`);
          } else {
            this.notifications.info(
              `Claim #${detail.expenseClaimId} is not yet approved or rejected.`,
            );
          }
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, `Expense Claim #${parsed} not found.`),
          );
        },
      });
  }

  private resetPage(): void {
    this.pageIndex.set(0);
    this.paginator()?.firstPage();
  }
}

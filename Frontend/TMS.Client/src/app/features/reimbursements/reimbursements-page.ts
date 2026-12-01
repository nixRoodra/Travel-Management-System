import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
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
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { KpiCard } from '../../shared/components/kpi-card/kpi-card';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatusChip } from '../../shared/components/status-chip/status-chip';
import {
  ReimbursementStatus,
  mapReimbursementStatus,
} from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { parseDateOnly } from '../../shared/utilities/date.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { EmployeeReimbursementDto } from './reimbursement.models';
import { ReimbursementService } from './reimbursement.service';

type ReimbursementFilter = 'ALL' | ReimbursementStatus;

@Component({
  selector: 'app-reimbursements-page',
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
    SkeletonLoader,
    ErrorBanner,
    StatusChip,
    EmptyState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reimbursements-page.html',
  styleUrl: './reimbursements-page.scss',
})
export class ReimbursementsPage implements OnInit {
  private readonly reimbursementService = inject(ReimbursementService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly paginator = viewChild(MatPaginator);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly reimbursements = signal<EmployeeReimbursementDto[]>([]);
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal<ReimbursementFilter>('ALL');
  protected readonly sortState = signal<Sort>({ active: '', direction: '' });
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);

  protected readonly ReimbursementStatus = ReimbursementStatus;
  protected readonly toStatus = mapReimbursementStatus;
  protected readonly formatAmount = formatInr;

  protected readonly filterOptions: readonly { value: ReimbursementFilter; label: string }[] = [
    { value: 'ALL', label: 'All' },
    { value: ReimbursementStatus.PendingPayment, label: 'Pending Payment' },
    { value: ReimbursementStatus.Paid, label: 'Paid' },
  ];

  protected readonly totalPendingAmount = computed(() =>
    this.reimbursements()
      .filter((r) => r.status === ReimbursementStatus.PendingPayment)
      .reduce((sum, r) => sum + r.amount, 0),
  );

  protected readonly totalPaidAmount = computed(() =>
    this.reimbursements()
      .filter((r) => r.status === ReimbursementStatus.Paid)
      .reduce((sum, r) => sum + r.amount, 0),
  );

  protected readonly filteredReimbursements = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const filter = this.statusFilter();

    return this.reimbursements().filter((item) => {
      if (filter !== 'ALL' && item.status !== filter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.destination.toLowerCase().includes(query) ||
        item.purpose.toLowerCase().includes(query) ||
        (item.paymentReference ?? '').toLowerCase().includes(query)
      );
    });
  });

  protected readonly sortedReimbursements = computed(() => {
    const items = this.filteredReimbursements();
    const { active, direction } = this.sortState();
    if (!active || !direction) {
      return items;
    }

    const factor = direction === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      switch (active) {
        case 'trip':
          return a.destination.localeCompare(b.destination) * factor;
        case 'claimRef':
          return (a.reimbursementId - b.reimbursementId) * factor;
        case 'amount':
          return (a.amount - b.amount) * factor;
        case 'status':
          return (a.status - b.status) * factor;
        case 'createdAtUtc':
          return (this.getTimestamp(a.createdAtUtc) - this.getTimestamp(b.createdAtUtc)) * factor;
        case 'paidAtUtc':
          return (
            ((a.paidAtUtc ? this.getTimestamp(a.paidAtUtc) : 0) -
              (b.paidAtUtc ? this.getTimestamp(b.paidAtUtc) : 0)) *
            factor
          );
        case 'paymentReference':
          return (a.paymentReference ?? '').localeCompare(b.paymentReference ?? '') * factor;
        default:
          return 0;
      }
    });
  });

  protected readonly pagedReimbursements = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.sortedReimbursements().slice(start, start + this.pageSize());
  });

  protected readonly displayedColumns = [
    'trip',
    'claimRef',
    'amount',
    'status',
    'createdAtUtc',
    'paidAtUtc',
    'paymentReference',
  ];

  ngOnInit(): void {
    this.loadReimbursements();
  }

  protected loadReimbursements(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.reimbursementService
      .getMyReimbursements()
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.reimbursements.set(data),
        error: (error: unknown) => {
          this.errorMessage.set(
            extractApiErrorMessage(error, 'Unable to load reimbursements.'),
          );
        },
      });
  }

  protected formatDate(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.resetPage();
  }

  protected clearSearch(): void {
    this.onSearchChange('');
  }

  protected onFilterChange(filter: ReimbursementFilter): void {
    this.statusFilter.set(filter);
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

  private getTimestamp(value: string): number {
    return (parseDateOnly(value) ?? new Date(value)).getTime();
  }

  private resetPage(): void {
    this.pageIndex.set(0);
    this.paginator()?.firstPage();
  }
}

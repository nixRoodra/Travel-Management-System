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
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatusChip } from '../../shared/components/status-chip/status-chip';
import { mapExpenseClaimStatus } from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { parseDateOnly } from '../../shared/utilities/date.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { FinanceExpenseClaimQueueDto } from './finance-expense-reviews.models';
import { FinanceExpenseReviewsService } from './finance-expense-reviews.service';

@Component({
  selector: 'app-finance-expense-reviews-queue-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
    PageHeader,
    SkeletonLoader,
    ErrorBanner,
    StatusChip,
    EmptyState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './finance-expense-reviews-queue-page.html',
  styleUrl: './finance-expense-reviews-queue-page.scss',
})
export class FinanceExpenseReviewsQueuePage implements OnInit {
  private readonly reviewsService = inject(FinanceExpenseReviewsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly paginator = viewChild(MatPaginator);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly queue = signal<FinanceExpenseClaimQueueDto[]>([]);
  protected readonly searchTerm = signal('');
  protected readonly sortState = signal<Sort>({ active: '', direction: '' });
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);

  protected readonly toClaimStatus = mapExpenseClaimStatus;
  protected readonly formatAmount = formatInr;

  protected readonly filteredQueue = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    if (!query) {
      return this.queue();
    }
    return this.queue().filter(
      (item) =>
        item.employeeName.toLowerCase().includes(query) ||
        item.employeeCode.toLowerCase().includes(query) ||
        item.destination.toLowerCase().includes(query) ||
        item.purpose.toLowerCase().includes(query),
    );
  });

  protected readonly sortedQueue = computed(() => {
    const filtered = this.filteredQueue();
    const { active, direction } = this.sortState();
    if (!active || !direction) {
      return filtered;
    }

    const multiplier = direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (active) {
        case 'claimId':
          return (a.expenseClaimId - b.expenseClaimId) * multiplier;
        case 'employee':
          return a.employeeName.localeCompare(b.employeeName) * multiplier;
        case 'trip':
          return a.destination.localeCompare(b.destination) * multiplier;
        case 'dates':
          return a.departureDate.localeCompare(b.departureDate) * multiplier;
        case 'items':
          return (a.expenseItemCount - b.expenseItemCount) * multiplier;
        case 'total':
          return (a.totalClaimedAmount - b.totalClaimedAmount) * multiplier;
        case 'submitted':
          return (a.submittedAtUtc ?? '').localeCompare(b.submittedAtUtc ?? '') * multiplier;
        case 'status':
          return (a.status - b.status) * multiplier;
        default:
          return 0;
      }
    });
  });

  protected readonly pagedQueue = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.sortedQueue().slice(start, start + this.pageSize());
  });

  protected readonly displayedColumns = [
    'claimId',
    'employee',
    'trip',
    'dates',
    'items',
    'total',
    'submitted',
    'status',
    'actions',
  ];

  ngOnInit(): void {
    this.loadQueue();
  }

  protected loadQueue(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.reviewsService
      .getSubmittedQueue()
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.queue.set(data),
        error: (error: unknown) => {
          this.errorMessage.set(
            extractApiErrorMessage(error, 'Unable to load submitted expense claims.'),
          );
        },
      });
  }

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.pageIndex.set(0);
    this.paginator()?.firstPage();
  }

  protected clearSearch(): void {
    this.onSearchChange('');
  }

  protected onSortChange(sort: Sort): void {
    this.sortState.set(sort);
    this.pageIndex.set(0);
    this.paginator()?.firstPage();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }
}

import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  TravelMode,
  formatFlightClass,
  formatTrainClass,
  formatTravelMode,
  mapApprovalStatus,
} from '../../models/tms-enums.model';
import { TravelApprovalItemDto } from '../../models/travel-approval.model';
import { formatInr } from '../../utilities/currency.util';
import { parseDateOnly } from '../../utilities/date.util';
import { EmptyState } from '../empty-state/empty-state';
import { ErrorBanner } from '../error-banner/error-banner';
import { SkeletonLoader } from '../skeleton-loader/skeleton-loader';
import { StatusChip } from '../status-chip/status-chip';

@Component({
  selector: 'app-travel-approvals-queue',
  standalone: true,
  imports: [
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatSortModule,
    MatTableModule,
    MatTabsModule,
    MatTooltipModule,
    SkeletonLoader,
    ErrorBanner,
    StatusChip,
    EmptyState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './travel-approvals-queue.html',
  styleUrl: './travel-approvals-queue.scss',
})
export class TravelApprovalsQueue {
  private readonly pendingPaginator = viewChild<MatPaginator>('pendingPaginator');
  private readonly historyPaginator = viewChild<MatPaginator>('historyPaginator');

  readonly pending = input.required<readonly TravelApprovalItemDto[]>();
  readonly history = input.required<readonly TravelApprovalItemDto[]>();
  readonly isLoading = input<boolean>(false);
  readonly actingRequestId = input<number | null>(null);
  readonly errorMessage = input<string | null>(null);
  readonly emptyHistoryMessage = input<string>('Completed approval decisions will appear here.');

  readonly retry = output<void>();
  readonly approveClicked = output<TravelApprovalItemDto>();
  readonly rejectClicked = output<TravelApprovalItemDto>();

  protected readonly searchTerm = signal('');
  protected readonly pendingSortState = signal<Sort>({ active: '', direction: '' });
  protected readonly pendingPageIndex = signal(0);
  protected readonly pendingPageSize = signal(10);
  protected readonly historySortState = signal<Sort>({ active: '', direction: '' });
  protected readonly historyPageIndex = signal(0);
  protected readonly historyPageSize = signal(10);

  protected readonly toApprovalStatus = mapApprovalStatus;
  protected readonly formatMode = formatTravelMode;
  protected readonly formatAmount = formatInr;

  protected readonly filteredPending = computed(() =>
    this.filterItems(this.pending(), this.searchTerm()),
  );

  protected readonly sortedPending = computed(() =>
    this.sortItems(this.filteredPending(), this.pendingSortState()),
  );

  protected readonly pagedPending = computed(() => {
    const start = this.pendingPageIndex() * this.pendingPageSize();
    return this.sortedPending().slice(start, start + this.pendingPageSize());
  });

  protected readonly filteredHistory = computed(() =>
    this.filterItems(this.history(), this.searchTerm()),
  );

  protected readonly sortedHistory = computed(() =>
    this.sortItems(this.filteredHistory(), this.historySortState()),
  );

  protected readonly pagedHistory = computed(() => {
    const start = this.historyPageIndex() * this.historyPageSize();
    return this.sortedHistory().slice(start, start + this.historyPageSize());
  });

  protected readonly pendingColumns = [
    'employee',
    'trip',
    'dates',
    'mode',
    'estimatedCost',
    'submitted',
    'actions',
  ];

  protected readonly historyColumns = [
    'employee',
    'trip',
    'dates',
    'estimatedCost',
    'decision',
    'actionDate',
    'comments',
  ];

  protected formatTravelClass(item: TravelApprovalItemDto): string {
    return item.travelRequest.travelMode === TravelMode.Flight
      ? formatFlightClass(item.travelRequest.flightClass)
      : formatTrainClass(item.travelRequest.trainClass);
  }

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.pendingPageIndex.set(0);
    this.historyPageIndex.set(0);
    this.pendingPaginator()?.firstPage();
    this.historyPaginator()?.firstPage();
  }

  protected clearSearch(): void {
    this.onSearchChange('');
  }

  protected onPendingSortChange(sort: Sort): void {
    this.pendingSortState.set(sort);
    this.pendingPageIndex.set(0);
    this.pendingPaginator()?.firstPage();
  }

  protected onPendingPageChange(event: PageEvent): void {
    this.pendingPageIndex.set(event.pageIndex);
    this.pendingPageSize.set(event.pageSize);
  }

  protected onHistorySortChange(sort: Sort): void {
    this.historySortState.set(sort);
    this.historyPageIndex.set(0);
    this.historyPaginator()?.firstPage();
  }

  protected onHistoryPageChange(event: PageEvent): void {
    this.historyPageIndex.set(event.pageIndex);
    this.historyPageSize.set(event.pageSize);
  }

  private filterItems(
    items: readonly TravelApprovalItemDto[],
    rawQuery: string,
  ): TravelApprovalItemDto[] {
    const query = rawQuery.trim().toLowerCase();
    if (!query) {
      return [...items];
    }
    return items.filter(
      (item) =>
        item.employeeName.toLowerCase().includes(query) ||
        item.employeeCode.toLowerCase().includes(query) ||
        item.travelRequest.destination.toLowerCase().includes(query) ||
        item.travelRequest.purpose.toLowerCase().includes(query),
    );
  }

  private sortItems(items: readonly TravelApprovalItemDto[], sort: Sort): TravelApprovalItemDto[] {
    const { active, direction } = sort;
    if (!active || !direction) {
      return [...items];
    }

    const multiplier = direction === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      switch (active) {
        case 'employee':
          return a.employeeName.localeCompare(b.employeeName) * multiplier;
        case 'trip':
          return a.travelRequest.destination.localeCompare(b.travelRequest.destination) * multiplier;
        case 'dates':
          return (
            a.travelRequest.departureDate.localeCompare(b.travelRequest.departureDate) * multiplier
          );
        case 'mode':
          return (
            this.formatMode(a.travelRequest.travelMode).localeCompare(
              this.formatMode(b.travelRequest.travelMode),
            ) * multiplier
          );
        case 'estimatedCost':
          return (a.travelRequest.estimatedCost - b.travelRequest.estimatedCost) * multiplier;
        case 'submitted':
          return (
            (a.travelRequest.submittedAtUtc ?? '').localeCompare(
              b.travelRequest.submittedAtUtc ?? '',
            ) * multiplier
          );
        case 'decision':
          return (a.approvalStatus - b.approvalStatus) * multiplier;
        case 'actionDate':
          return (a.actionDateUtc ?? '').localeCompare(b.actionDateUtc ?? '') * multiplier;
        default:
          return 0;
      }
    });
  }
}

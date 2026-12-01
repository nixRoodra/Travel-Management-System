import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatusChip } from '../../shared/components/status-chip/status-chip';
import {
  ExpenseClaimStatus,
  TravelMode,
  TravelRequestStatus,
  formatFlightClass,
  formatTrainClass,
  formatTravelMode,
  mapExpenseClaimStatus,
  mapReimbursementStatus,
  mapTravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { parseDateOnly } from '../../shared/utilities/date.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { ExpenseClaimPanel } from '../expense-claims/components/expense-claim-panel/expense-claim-panel';
import { ExpenseClaimDto } from '../expense-claims/expense-claim.models';
import { ExpenseClaimService } from '../expense-claims/expense-claim.service';
import { EmployeeReimbursementDto } from '../reimbursements/reimbursement.models';
import { ReimbursementService } from '../reimbursements/reimbursement.service';
import { TravelRequestDto } from '../travel-requests/travel-request.models';
import { TravelRequestService } from '../travel-requests/travel-request.service';

export type TripStatusFilter = 'ALL' | 'APPROVED' | 'COMPLETED';

const MS_PER_DAY = 86_400_000;

function parsePositiveId(value: string | undefined): number | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

@Component({
  selector: 'app-my-trips-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatChipsModule,
    MatDividerModule,
    MatIconModule,
    MatTabsModule,
    PageHeader,
    StatusChip,
    EmptyState,
    SkeletonLoader,
    ErrorBanner,
    ExpenseClaimPanel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-trips-page.html',
  styleUrl: './my-trips-page.scss',
})
export class MyTripsPage implements OnInit {
  private readonly travelRequestService = inject(TravelRequestService);
  private readonly expenseClaimService = inject(ExpenseClaimService);
  private readonly reimbursementService = inject(ReimbursementService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reloadTrigger$ = new Subject<void>();

  readonly tripId = input<string | undefined>(undefined);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly trips = signal<TravelRequestDto[]>([]);
  protected readonly claimsByTripId = signal<ReadonlyMap<number, ExpenseClaimDto | null>>(
    new Map(),
  );
  protected readonly reimbursements = signal<EmployeeReimbursementDto[]>([]);
  protected readonly tripFilter = signal<TripStatusFilter>('ALL');
  protected readonly selectedTripId = signal<number | null>(null);
  protected readonly activeClaim = signal<ExpenseClaimDto | null>(null);

  protected readonly activeTrips = computed(() =>
    this.trips().filter((t) => !this.isHistoryTrip(t.id)),
  );

  protected readonly historyTrips = computed(() =>
    this.trips().filter((t) => this.isHistoryTrip(t.id)),
  );

  protected readonly approvedCount = computed(
    () => this.activeTrips().filter((t) => t.status === TravelRequestStatus.Approved).length,
  );

  protected readonly completedCount = computed(
    () => this.activeTrips().filter((t) => t.status === TravelRequestStatus.Completed).length,
  );

  protected readonly filteredActiveTrips = computed(() => {
    const filter = this.tripFilter();
    const all = this.activeTrips();
    if (filter === 'APPROVED') {
      return all.filter((t) => t.status === TravelRequestStatus.Approved);
    }
    if (filter === 'COMPLETED') {
      return all.filter((t) => t.status === TravelRequestStatus.Completed);
    }
    return all;
  });

  protected readonly reimbursementCount = computed(() => this.reimbursements().length);

  protected readonly selectedTrip = computed(() => {
    const id = this.selectedTripId();
    return id !== null ? (this.trips().find((t) => t.id === id) ?? null) : null;
  });

  protected readonly selectedReimbursement = computed(() => {
    const claim = this.activeClaim();
    if (!claim) {
      return null;
    }
    return this.reimbursements().find((r) => r.expenseClaimId === claim.id) ?? null;
  });

  protected readonly TravelRequestStatus = TravelRequestStatus;
  protected readonly toTravelStatus = mapTravelRequestStatus;
  protected readonly toClaimStatus = mapExpenseClaimStatus;
  protected readonly toReimbursementStatus = mapReimbursementStatus;
  protected readonly formatMode = formatTravelMode;
  protected readonly formatInr = formatInr;

  constructor() {
    this.reloadTrigger$
      .pipe(
        switchMap(() => {
          this.isLoading.set(true);
          this.errorMessage.set(null);

          return forkJoin({
            requests: this.travelRequestService.getMyRequests(),
            reimbursements: this.reimbursementService.getMyReimbursements(),
          }).pipe(
            switchMap(({ requests, reimbursements }) => {
              const approvedTrips = requests.filter(
                (r) =>
                  r.status === TravelRequestStatus.Approved ||
                  r.status === TravelRequestStatus.Completed,
              );
              if (approvedTrips.length === 0) {
                return of({
                  approvedTrips,
                  reimbursements,
                  claimsMap: new Map<number, ExpenseClaimDto | null>(),
                });
              }
              return forkJoin(
                approvedTrips.map((trip) =>
                  this.expenseClaimService.getClaimForTripOptional(trip.id).pipe(
                    catchError(() => of(null)),
                    map((claim) => [trip.id, claim] as const),
                  ),
                ),
              ).pipe(
                map((entries) => ({
                  approvedTrips,
                  reimbursements,
                  claimsMap: new Map<number, ExpenseClaimDto | null>(entries),
                })),
              );
            }),
            catchError((error: unknown) => {
              this.errorMessage.set(
                extractApiErrorMessage(error, 'Unable to load approved trips.'),
              );
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ approvedTrips, reimbursements, claimsMap }) => {
        this.trips.set(approvedTrips);
        this.reimbursements.set(reimbursements);
        this.claimsByTripId.set(claimsMap);

        const requestedId = parsePositiveId(this.tripId());
        const matched =
          requestedId !== null ? approvedTrips.find((t) => t.id === requestedId) : undefined;
        if (matched) {
          this.tripFilter.set('ALL');
          this.openTripDetails(matched.id);
        }
      });

    toObservable(this.tripId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((rawId) => {
        const requestedId = parsePositiveId(rawId);
        if (requestedId === null) {
          return;
        }
        const matched = this.trips().find((t) => t.id === requestedId);
        if (matched) {
          this.tripFilter.set('ALL');
          this.openTripDetails(matched.id);
        }
      });
  }

  ngOnInit(): void {
    this.loadTrips();
  }

  protected loadTrips(): void {
    this.reloadTrigger$.next();
  }

  protected openTripDetails(id: number): void {
    if (this.selectedTripId() !== id) {
      this.activeClaim.set(null);
      this.selectedTripId.set(id);
    }
  }

  protected closeTripDetails(): void {
    this.activeClaim.set(null);
    this.selectedTripId.set(null);
  }

  protected onFilterChange(filter: TripStatusFilter): void {
    this.tripFilter.set(filter);
  }

  protected getTripClaim(tripId: number): ExpenseClaimDto | null {
    return this.claimsByTripId().get(tripId) ?? null;
  }

  protected onTripClaimChanged(tripId: number, claim: ExpenseClaimDto | null): void {
    this.activeClaim.set(claim);
    this.claimsByTripId.update((prev) => {
      const next = new Map(prev);
      next.set(tripId, claim);
      return next;
    });
  }

  private isHistoryTrip(tripId: number): boolean {
    const status = this.claimsByTripId().get(tripId)?.status;
    return status === ExpenseClaimStatus.Approved || status === ExpenseClaimStatus.Rejected;
  }

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }

  protected tripDurationLabel(trip: TravelRequestDto): string {
    const departure = parseDateOnly(trip.departureDate);
    const ret = parseDateOnly(trip.returnDate);
    if (!departure || !ret) {
      return '—';
    }
    const startUtc = Date.UTC(
      departure.getFullYear(),
      departure.getMonth(),
      departure.getDate(),
    );
    const endUtc = Date.UTC(ret.getFullYear(), ret.getMonth(), ret.getDate());
    const nights = Math.round((endUtc - startUtc) / MS_PER_DAY);
    if (nights < 0) {
      return '—';
    }
    if (nights === 0) {
      return '1 day (same-day)';
    }
    const days = nights + 1;
    return `${days} days (${nights} ${nights === 1 ? 'night' : 'nights'})`;
  }

  protected formatClass(trip: TravelRequestDto): string {
    return trip.travelMode === TravelMode.Flight
      ? formatFlightClass(trip.flightClass)
      : formatTrainClass(trip.trainClass);
  }
}

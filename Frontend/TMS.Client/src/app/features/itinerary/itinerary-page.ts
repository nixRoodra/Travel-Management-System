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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, finalize, switchMap } from 'rxjs';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatusChip } from '../../shared/components/status-chip/status-chip';
import {
  TravelRequestStatus,
  mapTravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { parseDateOnly } from '../../shared/utilities/date.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { ExpenseClaimDto } from '../expense-claims/expense-claim.models';
import { ExpenseClaimService } from '../expense-claims/expense-claim.service';
import { TravelActivitiesPanel } from '../my-trips/components/travel-activities-panel/travel-activities-panel';
import { TravelRequestDto } from '../travel-requests/travel-request.models';
import { TravelRequestService } from '../travel-requests/travel-request.service';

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
  selector: 'app-itinerary-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    PageHeader,
    StatusChip,
    EmptyState,
    SkeletonLoader,
    ErrorBanner,
    TravelActivitiesPanel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './itinerary-page.html',
  styleUrl: './itinerary-page.scss',
})
export class ItineraryPage implements OnInit {
  private readonly travelRequestService = inject(TravelRequestService);
  private readonly expenseClaimService = inject(ExpenseClaimService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reloadTrigger$ = new Subject<void>();
  private readonly claimReload$ = new Subject<number>();

  readonly tripId = input<string | undefined>(undefined);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly trips = signal<TravelRequestDto[]>([]);
  protected readonly selectedTripId = signal<number | null>(null);
  protected readonly activeClaim = signal<ExpenseClaimDto | null>(null);

  protected readonly selectedTrip = computed(() => {
    const id = this.selectedTripId();
    return this.trips().find((t) => t.id === id) ?? null;
  });

  protected readonly TravelRequestStatus = TravelRequestStatus;
  protected readonly toTravelStatus = mapTravelRequestStatus;

  constructor() {
    this.reloadTrigger$
      .pipe(
        switchMap(() => {
          this.isLoading.set(true);
          this.errorMessage.set(null);
          return this.travelRequestService.getMyRequests().pipe(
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
      .subscribe((requests) => {
        const approvedTrips = requests.filter(
          (r) =>
            r.status === TravelRequestStatus.Approved ||
            r.status === TravelRequestStatus.Completed,
        );
        this.trips.set(approvedTrips);

        const requestedId = parsePositiveId(this.tripId());
        const matched =
          requestedId !== null ? approvedTrips.find((t) => t.id === requestedId) : undefined;
        if (matched) {
          this.selectTripById(matched.id);
        } else {
          const currentStillVisible = approvedTrips.some(
            (t) => t.id === this.selectedTripId(),
          );
          if (!currentStillVisible) {
            this.selectTripById(approvedTrips[0]?.id ?? null);
          }
        }
      });

    this.claimReload$
      .pipe(
        switchMap((tripId) =>
          this.expenseClaimService.getClaimForTripOptional(tripId).pipe(
            catchError(() => EMPTY),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((claim) => {
        this.activeClaim.set(claim);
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
          this.selectTripById(matched.id);
        }
      });
  }

  ngOnInit(): void {
    this.loadTrips();
  }

  protected loadTrips(): void {
    this.reloadTrigger$.next();
  }

  protected selectTripById(id: number | null): void {
    if (id === null) {
      this.selectedTripId.set(null);
      this.activeClaim.set(null);
      return;
    }
    this.selectedTripId.set(id);
    this.activeClaim.set(null);
    this.claimReload$.next(id);
  }

  protected refreshClaim(): void {
    const id = this.selectedTripId();
    if (id !== null) {
      this.claimReload$.next(id);
    }
  }

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }
}

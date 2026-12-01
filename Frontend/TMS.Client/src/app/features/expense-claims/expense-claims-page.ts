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
import { TravelRequestStatus } from '../../shared/models/tms-enums.model';
import { parseDateOnly } from '../../shared/utilities/date.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { TravelRequestDto } from '../travel-requests/travel-request.models';
import { TravelRequestService } from '../travel-requests/travel-request.service';
import { ExpenseClaimPanel } from './components/expense-claim-panel/expense-claim-panel';
import { ExpenseClaimDto } from './expense-claim.models';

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
  selector: 'app-expense-claims-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    PageHeader,
    EmptyState,
    SkeletonLoader,
    ErrorBanner,
    ExpenseClaimPanel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Expense Claims"
      subtitle="Select an eligible trip to log expenses, attach receipts, and submit claims."
      [breadcrumbs]="[{ label: 'Dashboard', route: '/dashboard' }, { label: 'Expense Claims' }]"
    >
      @if (selectedTrip(); as trip) {
        <a mat-stroked-button routerLink="/my-trips" [queryParams]="{ tripId: trip.id }">
          Open in My Trips
        </a>
      }
    </app-page-header>

    @if (isLoading()) {
      <app-skeleton-loader variant="detail" label="Loading eligible trips" />
    } @else if (errorMessage()) {
      <app-error-banner
        class="claims-error"
        title="Unable to load eligible trips"
        [message]="errorMessage()!"
        (retry)="loadTrips()"
      />
    } @else if (trips().length === 0) {
      <app-empty-state
        icon="receipt_long"
        title="No approved trips eligible for expense claims"
        message="Expense claims can be created once a travel request is approved by both manager and finance."
      >
        <a mat-flat-button color="primary" routerLink="/travel-requests">View Travel Requests</a>
      </app-empty-state>
    } @else {
      <section class="tms-card selector-bar">
        <mat-form-field
          appearance="outline"
          class="trip-select tms-field-compact"
          subscriptSizing="dynamic"
        >
          <mat-label>Select Trip</mat-label>
          <mat-select [value]="selectedTripId()" (selectionChange)="onTripChange($event.value)">
            @for (trip of trips(); track trip.id) {
              <mat-option [value]="trip.id">
                #{{ trip.id }} — {{ trip.destination }} ({{
                  formatDateOnly(trip.departureDate) | date: 'mediumDate'
                }}) ·
                {{ trip.status === TravelRequestStatus.Approved ? 'Approved' : 'Completed' }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (selectedTrip()?.status === TravelRequestStatus.Completed && activeClaim() === null) {
          <div class="status-guidance" role="status">
            <mat-icon aria-hidden="true">info</mat-icon>
            <span>
              This trip is marked Completed. New expense claims can only be started while a trip is
              in Approved status.
            </span>
          </div>
        }
      </section>

      @if (selectedTrip(); as trip) {
        <section class="tms-card claim-panel-card">
          <app-expense-claim-panel
            [travelRequestId]="trip.id"
            [tripStatus]="trip.status"
            [departureDate]="trip.departureDate"
            [returnDate]="trip.returnDate"
            (claimChanged)="activeClaim.set($event)"
          />
        </section>
      }
    }
  `,
  styles: `
    .claims-error {
      display: block;
      margin-bottom: var(--tms-space-4);
    }

    .selector-bar {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-3);
      padding: var(--tms-space-4) var(--tms-space-5);
      margin-bottom: var(--tms-space-5);
    }

    .trip-select {
      width: 100%;
      max-width: 520px;
    }

    .status-guidance {
      display: flex;
      align-items: flex-start;
      gap: var(--tms-space-2);
      padding: var(--tms-space-3) var(--tms-space-4);
      border-radius: var(--tms-radius-md);
      background-color: var(--tms-status-completed-bg);
      border: 1px solid var(--tms-status-completed-border);
      color: var(--tms-status-completed-fg);
      font-size: 0.875rem;
      font-weight: 400;
      line-height: 1.5;

      mat-icon {
        width: 18px;
        height: 18px;
        font-size: 18px;
        flex-shrink: 0;
        margin-top: var(--tms-space-1);
      }
    }

    .claim-panel-card {
      padding: var(--tms-space-6);
    }
  `,
})
export class ExpenseClaimsPage implements OnInit {
  private readonly travelRequestService = inject(TravelRequestService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reloadTrigger$ = new Subject<void>();

  readonly tripId = input<string | undefined>(undefined);
  readonly claimId = input<string | undefined>(undefined);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly trips = signal<TravelRequestDto[]>([]);
  protected readonly selectedTripId = signal<number | null>(null);
  protected readonly activeClaim = signal<ExpenseClaimDto | null>(null);

  protected readonly TravelRequestStatus = TravelRequestStatus;

  protected readonly selectedTrip = computed(
    () => this.trips().find((t) => t.id === this.selectedTripId()) ?? null,
  );

  constructor() {
    this.reloadTrigger$
      .pipe(
        switchMap(() => {
          this.isLoading.set(true);
          this.errorMessage.set(null);

          return this.travelRequestService.getMyRequests().pipe(
            catchError((error: unknown) => {
              this.errorMessage.set(
                extractApiErrorMessage(error, 'Unable to load eligible trips.'),
              );
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((requests) => {
        const eligible = requests.filter(
          (r) =>
            r.status === TravelRequestStatus.Approved ||
            r.status === TravelRequestStatus.Completed,
        );
        this.trips.set(eligible);

        const requestedId = parsePositiveId(this.tripId());
        const matched =
          requestedId !== null ? eligible.find((t) => t.id === requestedId) : undefined;
        const nextId = matched?.id ?? eligible[0]?.id ?? null;
        if (this.selectedTripId() !== nextId) {
          this.activeClaim.set(null);
          this.selectedTripId.set(nextId);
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
        if (matched && this.selectedTripId() !== matched.id) {
          this.activeClaim.set(null);
          this.selectedTripId.set(matched.id);
        }
      });
  }

  ngOnInit(): void {
    this.loadTrips();
  }

  protected loadTrips(): void {
    this.reloadTrigger$.next();
  }

  protected onTripChange(tripId: number): void {
    if (this.selectedTripId() !== tripId) {
      this.activeClaim.set(null);
      this.selectedTripId.set(tripId);
    }
  }

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }
}

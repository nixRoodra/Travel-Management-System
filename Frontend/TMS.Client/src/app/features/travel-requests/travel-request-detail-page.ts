import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import {
  EMPTY,
  Subject,
  catchError,
  combineLatest,
  finalize,
  map,
  startWith,
  switchMap,
} from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatusChip } from '../../shared/components/status-chip/status-chip';
import {
  TravelMode,
  TravelRequestStatus,
  formatFlightClass,
  formatTrainClass,
  formatTravelMode,
  mapTravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { parseDateOnly } from '../../shared/utilities/date.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { TravelRequestDto } from './travel-request.models';
import { TravelRequestService } from './travel-request.service';

export interface ApprovalStageStep {
  key: 'draft' | 'manager' | 'finance' | 'approved';
  label: string;
  subtitle: string;
  icon: string;
  state: 'completed' | 'current' | 'upcoming';
}

const MS_PER_DAY = 86_400_000;

@Component({
  selector: 'app-travel-request-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    PageHeader,
    StatusChip,
    SkeletonLoader,
    ErrorBanner,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './travel-request-detail-page.html',
  styleUrl: './travel-request-detail-page.scss',
})
export class TravelRequestDetailPage {
  private readonly travelRequestService = inject(TravelRequestService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reloadTrigger$ = new Subject<void>();

  readonly id = input<string | undefined>(undefined);

  protected readonly isLoading = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly request = signal<TravelRequestDto | null>(null);

  protected readonly TravelRequestStatus = TravelRequestStatus;
  protected readonly formatMode = formatTravelMode;
  protected readonly toStatus = mapTravelRequestStatus;
  protected readonly formatInr = formatInr;

  protected readonly travelClassLabel = computed(() => {
    const req = this.request();
    if (!req) return '—';
    return req.travelMode === TravelMode.Flight
      ? formatFlightClass(req.flightClass)
      : formatTrainClass(req.trainClass);
  });

  protected readonly tripDurationLabel = computed(() => {
    const req = this.request();
    if (!req) return null;
    const departure = parseDateOnly(req.departureDate);
    const ret = parseDateOnly(req.returnDate);
    if (!departure || !ret) return null;

    const startUtc = Date.UTC(
      departure.getFullYear(),
      departure.getMonth(),
      departure.getDate(),
    );
    const endUtc = Date.UTC(ret.getFullYear(), ret.getMonth(), ret.getDate());
    const nights = Math.round((endUtc - startUtc) / MS_PER_DAY);
    if (nights < 0) return null;
    if (nights === 0) return '1 day (same-day)';

    const days = nights + 1;
    return `${days} days (${nights} ${nights === 1 ? 'night' : 'nights'})`;
  });

  protected readonly approvalStages = computed<ApprovalStageStep[]>(() => {
    const status = this.request()?.status;
    if (!status) return [];

    const isDone =
      status === TravelRequestStatus.Approved || status === TravelRequestStatus.Completed;
    const isTerminalStop =
      status === TravelRequestStatus.Rejected || status === TravelRequestStatus.Cancelled;

    const draftState: ApprovalStageStep['state'] =
      status === TravelRequestStatus.Draft ? 'current' : 'completed';

    const managerState: ApprovalStageStep['state'] =
      status === TravelRequestStatus.PendingManagerApproval
        ? 'current'
        : status === TravelRequestStatus.PendingFinanceApproval || isDone
          ? 'completed'
          : 'upcoming';

    const financeState: ApprovalStageStep['state'] =
      status === TravelRequestStatus.PendingFinanceApproval
        ? 'current'
        : isDone
          ? 'completed'
          : 'upcoming';

    const approvedState: ApprovalStageStep['state'] = isDone ? 'completed' : 'upcoming';

    const approvedSubtitle =
      status === TravelRequestStatus.Completed
        ? 'Trip Completed'
        : isTerminalStop
          ? 'Not Approved'
          : 'Ready for Travel & Claims';

    return [
      {
        key: 'draft',
        label: 'Draft',
        subtitle: 'Created',
        icon: 'edit_note',
        state: draftState,
      },
      {
        key: 'manager',
        label: 'Manager Review',
        subtitle: 'Manager Approval',
        icon: 'supervisor_account',
        state: managerState,
      },
      {
        key: 'finance',
        label: 'Finance Review',
        subtitle: 'Budget & Finance Approval',
        icon: 'account_balance',
        state: financeState,
      },
      {
        key: 'approved',
        label: 'Approved',
        subtitle: approvedSubtitle,
        icon: 'verified',
        state: approvedState,
      },
    ];
  });

  protected readonly guidanceMessage = computed(() => {
    const status = this.request()?.status;
    switch (status) {
      case TravelRequestStatus.Draft:
        return 'Review your dates, travel class, and estimated cost before submitting. Policy checks run automatically upon submission.';
      case TravelRequestStatus.PendingManagerApproval:
      case TravelRequestStatus.PendingFinanceApproval:
        return 'Policy compliance checks are evaluated automatically upon submission. You will see status updates here as Manager and Finance reviews complete.';
      case TravelRequestStatus.Approved:
        return 'This trip is approved. Open My Trips to manage your itinerary context, upload receipts, and submit an expense claim.';
      case TravelRequestStatus.Completed:
        return 'This trip is marked completed. Existing expense claims and reimbursement records remain accessible in My Trips.';
      case TravelRequestStatus.Rejected:
        return 'This travel request was declined during review. Create a new travel request if your travel plans change.';
      case TravelRequestStatus.Cancelled:
        return 'This travel request has been cancelled and cannot be submitted or modified.';
      default:
        return 'Policy compliance checks are evaluated automatically upon submission.';
    }
  });

  constructor() {
    combineLatest([
      toObservable(this.id),
      this.reloadTrigger$.pipe(startWith(undefined)),
    ])
      .pipe(
        map(([rawId]) => Number(rawId)),
        switchMap((travelRequestId) => {
          this.errorMessage.set(null);
          if (!Number.isInteger(travelRequestId) || travelRequestId <= 0) {
            this.request.set(null);
            this.isLoading.set(false);
            this.errorMessage.set('Invalid travel request identifier.');
            return EMPTY;
          }

          this.isLoading.set(true);
          return this.travelRequestService.getById(travelRequestId).pipe(
            catchError((error: unknown) => {
              this.request.set(null);
              this.errorMessage.set(
                extractApiErrorMessage(error, 'Unable to load travel request details.'),
              );
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => this.request.set(data));
  }

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }

  protected loadDetail(): void {
    this.reloadTrigger$.next();
  }

  protected confirmSubmit(): void {
    const req = this.request();
    if (!req || req.status !== TravelRequestStatus.Draft) {
      return;
    }

    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '420px',
      data: {
        title: 'Submit Travel Request',
        message: `Submit your travel request to ${req.destination} for manager approval? Once submitted, draft editing is locked.`,
        confirmLabel: 'Submit for Approval',
      },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (confirmed) {
          this.submitRequest(req.id);
        }
      });
  }

  private submitRequest(travelRequestId: number): void {
    this.isSubmitting.set(true);
    this.travelRequestService
      .submit(travelRequestId)
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.request.set(updated);
          this.notifications.success('Travel request submitted for manager approval.');
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, 'Failed to submit travel request.'),
          );
        },
      });
  }
}

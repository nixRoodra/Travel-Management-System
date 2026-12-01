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
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, combineLatest, finalize, map, startWith, switchMap } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatusChip } from '../../shared/components/status-chip/status-chip';
import {
  ReimbursementStatus,
  mapReimbursementStatus,
} from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { RecordPaymentDialog } from './components/record-payment-dialog/record-payment-dialog';
import { ReimbursementDetailDto } from './finance-reimbursements.models';
import { FinanceReimbursementsService } from './finance-reimbursements.service';

@Component({
  selector: 'app-finance-reimbursement-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatDividerModule,
    PageHeader,
    SkeletonLoader,
    ErrorBanner,
    StatusChip,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      [title]="detail() ? 'Reimbursement #' + detail()!.reimbursementId : 'Reimbursement Details'"
      [subtitle]="detail() ? detail()!.employeeName + ' — ' + detail()!.destination : ''"
      [breadcrumbs]="[
        { label: 'Dashboard', route: '/dashboard' },
        { label: 'Reimbursements', route: '/finance/reimbursements' },
        { label: detail() ? '#' + detail()!.reimbursementId : 'Details' }
      ]"
    >
      <a mat-button routerLink="/finance/reimbursements">Back to Payouts</a>
      @if (canRecordPayment()) {
        <button
          mat-flat-button
          color="primary"
          type="button"
          [disabled]="isPaying()"
          (click)="openRecordPaymentDialog()"
        >
          {{ isPaying() ? 'Recording...' : 'Record Payment' }}
        </button>
      }
    </app-page-header>

    @if (isLoading()) {
      <app-skeleton-loader variant="detail" label="Loading reimbursement details" />
    }

    @if (errorMessage()) {
      <app-error-banner
        class="page-error"
        title="Unable to load reimbursement details"
        [message]="errorMessage()!"
        (retry)="reloadDetail()"
      />
    }

    @if (!isLoading() && detail(); as reimb) {
      <section class="tms-card detail-card">
        <div class="detail-top">
          <div>
            <span class="kicker tms-tabular">Expense Claim #{{ reimb.expenseClaimId }}</span>
            <h2 class="amount-heading tms-tabular">
              {{ formatAmount(reimb.amount) }}
            </h2>
          </div>
          <app-status-chip [status]="toStatus(reimb.status)" />
        </div>

        <mat-divider />

        <dl class="detail-grid">
          <div>
            <dt>Employee</dt>
            <dd>
              {{ reimb.employeeName }} (<span class="tms-tabular">{{ reimb.employeeCode }}</span>)
            </dd>
          </div>
          <div>
            <dt>Trip</dt>
            <dd>{{ reimb.destination }} — {{ reimb.purpose }}</dd>
          </div>
          <div>
            <dt>Queued At</dt>
            <dd class="tms-tabular">{{ reimb.createdAtUtc | date: 'medium' }}</dd>
          </div>
          <div>
            <dt>Paid At</dt>
            <dd class="tms-tabular">
              {{ reimb.paidAtUtc ? (reimb.paidAtUtc | date: 'medium') : 'Pending payment' }}
            </dd>
          </div>
          <div>
            <dt>Paid By</dt>
            <dd>{{ reimb.paidByEmployeeName || '—' }}</dd>
          </div>
          <div>
            <dt>Payment Reference</dt>
            <dd class="tms-tabular">{{ reimb.paymentReference || '—' }}</dd>
          </div>
        </dl>
      </section>
    }
  `,
  styles: `
    .page-error {
      margin-bottom: var(--tms-space-4);
    }

    .detail-card {
      padding: var(--tms-space-6);
      max-width: 820px;
    }

    .detail-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--tms-space-4);
      padding-bottom: var(--tms-space-4);
    }

    .kicker {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--tms-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .amount-heading {
      margin: var(--tms-space-1) 0 0;
      font-size: 1.5rem;
      font-weight: 600;
      line-height: 1.2;
      color: var(--tms-text-primary);
    }

    .detail-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--tms-space-4);
      margin: var(--tms-space-5) 0 0;

      @media (max-width: 599.98px) {
        grid-template-columns: 1fr;
      }

      dt {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--tms-text-muted);
        margin-bottom: var(--tms-space-1);
      }

      dd {
        margin: 0;
        font-size: 0.875rem;
        font-weight: 400;
        line-height: 1.5;
        color: var(--tms-text-primary);
      }
    }
  `,
})
export class FinanceReimbursementDetailPage {
  private readonly reimbursementsService = inject(FinanceReimbursementsService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reloadTrigger$ = new Subject<void>();

  readonly id = input.required<string>();

  protected readonly isLoading = signal(false);
  protected readonly isPaying = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly detail = signal<ReimbursementDetailDto | null>(null);

  protected readonly toStatus = mapReimbursementStatus;
  protected readonly formatAmount = formatInr;
  protected readonly canRecordPayment = computed(
    () => this.detail()?.status === ReimbursementStatus.PendingPayment,
  );

  constructor() {
    combineLatest([
      toObservable(this.id),
      this.reloadTrigger$.pipe(startWith(undefined)),
    ])
      .pipe(
        map(([rawId]) => Number(rawId)),
        switchMap((reimbursementId) => {
          this.errorMessage.set(null);
          if (!Number.isInteger(reimbursementId) || reimbursementId <= 0) {
            this.detail.set(null);
            this.isLoading.set(false);
            this.errorMessage.set('Invalid reimbursement identifier.');
            return EMPTY;
          }

          this.isLoading.set(true);
          return this.reimbursementsService.getById(reimbursementId).pipe(
            catchError((error: unknown) => {
              this.detail.set(null);
              this.errorMessage.set(
                extractApiErrorMessage(error, 'Unable to load reimbursement details.'),
              );
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => {
        this.detail.set(data);
      });
  }

  protected loadDetail(): void {
    this.reloadTrigger$.next();
  }

  protected reloadDetail(): void {
    this.reloadTrigger$.next();
  }

  protected openRecordPaymentDialog(): void {
    const current = this.detail();
    if (!current || !this.canRecordPayment()) return;

    const dialogRef = this.dialog.open(RecordPaymentDialog, {
      width: '440px',
      data: {
        reimbursementId: current.reimbursementId,
        employeeName: current.employeeName,
        destination: current.destination,
        amount: current.amount,
      },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((reference) => {
        if (reference === null || reference === undefined) return;
        this.isPaying.set(true);
        this.reimbursementsService
          .recordPayment(current.reimbursementId, reference)
          .pipe(
            finalize(() => this.isPaying.set(false)),
            takeUntilDestroyed(this.destroyRef),
          )
          .subscribe({
            next: () => {
              this.notifications.success('Payment recorded.');
              this.reloadDetail();
            },
            error: (error: unknown) => {
              this.notifications.error(
                extractApiErrorMessage(error, 'Failed to record payment.'),
              );
            },
          });
      });
  }
}

import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  WritableSignal,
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
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import {
  EMPTY,
  Subject,
  catchError,
  combineLatest,
  finalize,
  forkJoin,
  map,
  startWith,
  switchMap,
} from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ApprovalDecisionDialog } from '../../shared/components/approval-decision-dialog/approval-decision-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { ReceiptViewerDialog } from '../../shared/components/receipt-viewer-dialog/receipt-viewer-dialog';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { StatusChip } from '../../shared/components/status-chip/status-chip';
import {
  ExpenseClaimStatus,
  mapExpenseClaimStatus,
  mapExpenseReviewDecision,
} from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { parseDateOnly } from '../../shared/utilities/date.util';
import { triggerBlobDownload } from '../../shared/utilities/file-download.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { FinanceHistoryService } from '../finance-reimbursements/finance-history.service';
import {
  ExpenseClaimReviewHistoryDto,
  FinanceExpenseClaimDetailDto,
  FinanceExpenseItemDto,
  FinanceExpenseReceiptDto,
} from './finance-expense-reviews.models';
import { FinanceExpenseReviewsService } from './finance-expense-reviews.service';

@Component({
  selector: 'app-finance-expense-review-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatTooltipModule,
    PageHeader,
    SkeletonLoader,
    ErrorBanner,
    StatusChip,
    EmptyState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './finance-expense-review-detail-page.html',
  styleUrl: './finance-expense-review-detail-page.scss',
})
export class FinanceExpenseReviewDetailPage {
  private readonly reviewsService = inject(FinanceExpenseReviewsService);
  private readonly historyService = inject(FinanceHistoryService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reloadTrigger$ = new Subject<void>();

  readonly id = input.required<string>();

  protected readonly isLoading = signal(false);
  protected readonly isSubmittingDecision = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly claim = signal<FinanceExpenseClaimDetailDto | null>(null);
  protected readonly reviewHistory = signal<ExpenseClaimReviewHistoryDto[]>([]);
  protected readonly viewingReceiptIds = signal<ReadonlySet<number>>(new Set());
  protected readonly downloadingReceiptIds = signal<ReadonlySet<number>>(new Set());

  protected readonly toClaimStatus = mapExpenseClaimStatus;
  protected readonly toReviewDecisionStatus = mapExpenseReviewDecision;
  protected readonly formatAmount = formatInr;

  protected readonly canReview = computed(
    () => this.claim()?.status === ExpenseClaimStatus.Submitted,
  );

  protected readonly itemColumns = ['expenseDate', 'description', 'amount', 'receipts'];

  constructor() {
    combineLatest([toObservable(this.id), this.reloadTrigger$.pipe(startWith(undefined))])
      .pipe(
        map(([rawId]) => Number(rawId)),
        switchMap((claimId) => {
          this.errorMessage.set(null);
          if (!Number.isInteger(claimId) || claimId <= 0) {
            this.claim.set(null);
            this.reviewHistory.set([]);
            this.isLoading.set(false);
            this.errorMessage.set('Invalid expense claim ID.');
            return EMPTY;
          }

          this.isLoading.set(true);
          return forkJoin({
            claim: this.reviewsService.getClaimDetail(claimId),
            history: this.reviewsService.getReviewHistory(claimId),
          }).pipe(
            catchError((error: unknown) => {
              this.claim.set(null);
              this.errorMessage.set(
                extractApiErrorMessage(error, 'Unable to load expense claim details.'),
              );
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ claim, history }) => {
        this.claim.set(claim);
        this.reviewHistory.set(history);
      });
  }

  protected loadClaimData(): void {
    this.reloadTrigger$.next();
  }

  protected reloadDetail(): void {
    this.reloadTrigger$.next();
  }

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }

  protected isViewingReceipt(receiptId: number): boolean {
    return this.viewingReceiptIds().has(receiptId);
  }

  protected isDownloadingReceipt(receiptId: number): boolean {
    return this.downloadingReceiptIds().has(receiptId);
  }

  protected openApproveDialog(): void {
    const current = this.claim();
    if (!current || !this.canReview()) return;

    const dialogRef = this.dialog.open(ApprovalDecisionDialog, {
      width: '440px',
      data: {
        title: 'Approve Expense Claim',
        subtitle: `Approve Claim #${current.expenseClaimId} for ${current.employeeName} totaling ${formatInr(current.totalClaimedAmount)}? This creates a reimbursement record.`,
        confirmLabel: 'Approve Claim',
        confirmColor: 'primary',
        commentsRequired: false,
        commentsLabel: 'Review Comments (Optional)',
      },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((comments) => {
        if (comments === null || comments === undefined) return;
        this.executeDecision('approve', comments);
      });
  }

  protected openResubmissionDialog(): void {
    const current = this.claim();
    if (!current || !this.canReview()) return;

    const dialogRef = this.dialog.open(ApprovalDecisionDialog, {
      width: '440px',
      data: {
        title: 'Request Resubmission',
        subtitle: `Send Claim #${current.expenseClaimId} back to ${current.employeeName} for corrections.`,
        confirmLabel: 'Request Resubmission',
        confirmColor: 'primary',
        commentsRequired: true,
        commentsLabel: 'Required Corrections',
        commentsPlaceholder: 'Specify missing receipts or items that need updates...',
      },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((comments) => {
        if (!comments) return;
        this.executeDecision('resubmission', comments);
      });
  }

  protected openRejectDialog(): void {
    const current = this.claim();
    if (!current || !this.canReview()) return;

    const dialogRef = this.dialog.open(ApprovalDecisionDialog, {
      width: '440px',
      data: {
        title: 'Reject Expense Claim',
        subtitle: `Reject Claim #${current.expenseClaimId} submitted by ${current.employeeName}.`,
        confirmLabel: 'Reject Claim',
        confirmColor: 'warn',
        commentsRequired: true,
        commentsLabel: 'Rejection Reason',
        commentsPlaceholder: 'Explain why this expense claim is rejected...',
      },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((comments) => {
        if (!comments) return;
        this.executeDecision('reject', comments);
      });
  }

  protected viewReceipt(item: FinanceExpenseItemDto, receipt: FinanceExpenseReceiptDto): void {
    const claimId = this.claim()?.expenseClaimId;
    if (!claimId || this.isViewingReceipt(receipt.receiptId)) return;

    this.setReceiptLoading(this.viewingReceiptIds, receipt.receiptId, true);

    this.reviewsService
      .downloadReceipt(claimId, item.expenseItemId, receipt.receiptId)
      .pipe(
        finalize(() => this.setReceiptLoading(this.viewingReceiptIds, receipt.receiptId, false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          if (!response.body) {
            this.notifications.error('Receipt file was empty.');
            return;
          }
          this.dialog.open(ReceiptViewerDialog, {
            width: '90vw',
            maxWidth: '850px',
            data: {
              fileName: receipt.fileName,
              blob: response.body,
            },
          });
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, 'Failed to load receipt for viewing.'),
          );
        },
      });
  }

  protected downloadReceipt(item: FinanceExpenseItemDto, receipt: FinanceExpenseReceiptDto): void {
    const claimId = this.claim()?.expenseClaimId;
    if (!claimId || this.isDownloadingReceipt(receipt.receiptId)) return;

    this.setReceiptLoading(this.downloadingReceiptIds, receipt.receiptId, true);

    this.reviewsService
      .downloadReceipt(claimId, item.expenseItemId, receipt.receiptId)
      .pipe(
        finalize(() =>
          this.setReceiptLoading(this.downloadingReceiptIds, receipt.receiptId, false),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          if (!response.body) {
            this.notifications.error('Receipt file was empty.');
            return;
          }
          triggerBlobDownload(
            response.body,
            receipt.fileName,
            response.headers.get('content-disposition'),
          );
        },
        error: (error: unknown) => {
          this.notifications.error(extractApiErrorMessage(error, 'Failed to download receipt.'));
        },
      });
  }

  private setReceiptLoading(
    target: WritableSignal<ReadonlySet<number>>,
    receiptId: number,
    active: boolean,
  ): void {
    target.update((current) => {
      const next = new Set(current);
      if (active) {
        next.add(receiptId);
      } else {
        next.delete(receiptId);
      }
      return next;
    });
  }

  private executeDecision(
    action: 'approve' | 'reject' | 'resubmission',
    comments: string,
  ): void {
    const claimId = this.claim()?.expenseClaimId;
    if (!claimId) return;

    this.isSubmittingDecision.set(true);

    const request$ =
      action === 'approve'
        ? this.reviewsService.approve(claimId, comments)
        : action === 'reject'
          ? this.reviewsService.reject(claimId, comments)
          : this.reviewsService.requestResubmission(claimId, comments);

    request$
      .pipe(
        finalize(() => this.isSubmittingDecision.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updatedClaim) => {
          if (action === 'approve' || action === 'reject') {
            this.historyService.recordClaimDecision(
              updatedClaim,
              action === 'approve' ? 'Approved' : 'Rejected',
              comments,
            );
          }
          const message =
            action === 'approve'
              ? 'Expense claim approved and reimbursement queued.'
              : action === 'reject'
                ? 'Expense claim rejected.'
                : 'Resubmission requested from employee.';
          this.notifications.success(message);
          void this.router.navigateByUrl('/finance/expense-reviews');
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, 'Failed to record review decision.'),
          );
        },
      });
  }
}

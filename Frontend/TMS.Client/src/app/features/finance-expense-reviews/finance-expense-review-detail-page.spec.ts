import { HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  ExpenseClaimReviewDecision,
  ExpenseClaimStatus,
} from '../../shared/models/tms-enums.model';
import { FinanceExpenseReviewDetailPage } from './finance-expense-review-detail-page';
import { FinanceExpenseClaimDetailDto } from './finance-expense-reviews.models';
import { FinanceExpenseReviewsService } from './finance-expense-reviews.service';

describe('FinanceExpenseReviewDetailPage', () => {
  const sampleDetail: FinanceExpenseClaimDetailDto = {
    expenseClaimId: 7,
    status: ExpenseClaimStatus.Submitted,
    submittedAtUtc: '2026-11-25T10:00:00Z',
    employeeName: 'Jane Doe',
    employeeCode: 'EMP-102',
    destination: 'London',
    purpose: 'Client Workshop',
    departureDate: '2026-12-01',
    returnDate: '2026-12-04',
    totalClaimedAmount: 325,
    expenseItems: [
      {
        expenseItemId: 11,
        expenseDate: '2026-12-02',
        description: 'Hotel Night 1',
        amount: 325,
        receipts: [
          { receiptId: 101, fileName: 'hotel.pdf', uploadedAtUtc: '2026-11-25T09:50:00Z' },
        ],
      },
    ],
  };

  const sampleDetailEight: FinanceExpenseClaimDetailDto = {
    ...sampleDetail,
    expenseClaimId: 8,
    employeeName: 'John Smith',
    destination: 'Singapore',
  };

  it('loads claim detail + review history and submits resubmission request', async () => {
    const getClaimDetail = vi.fn().mockReturnValue(of(sampleDetail));
    const getReviewHistory = vi.fn().mockReturnValue(
      of([
        {
          reviewId: 1,
          financeEmployeeName: 'Finance Reviewer',
          decision: ExpenseClaimReviewDecision.ResubmissionRequested,
          comments: 'Please attach itemized folio',
          reviewedAtUtc: '2026-11-24T15:00:00Z',
        },
      ]),
    );
    const requestResubmission = vi.fn().mockReturnValue(
      of({ ...sampleDetail, status: ExpenseClaimStatus.ResubmissionRequested }),
    );

    TestBed.configureTestingModule({
      imports: [FinanceExpenseReviewDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: FinanceExpenseReviewsService,
          useValue: {
            getClaimDetail,
            getReviewHistory,
            approve: vi.fn(),
            reject: vi.fn(),
            requestResubmission,
            downloadReceipt: vi.fn(),
          },
        },
        {
          provide: MatDialog,
          useValue: { open: () => ({ afterClosed: () => of('Need itemized receipt') }) },
        },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(FinanceExpenseReviewDetailPage);
    fixture.componentRef.setInput('id', '7');
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Jane Doe');
    expect(text).toContain('hotel.pdf');
    expect(text).toContain('Please attach itemized folio');

    const comp = fixture.componentInstance as unknown as {
      openResubmissionDialog: () => void;
    };
    comp.openResubmissionDialog();

    expect(requestResubmission).toHaveBeenCalledWith(7, 'Need itemized receipt');
    expect(getClaimDetail).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith('/finance/expense-reviews');
  });

  it('reactively reloads claim detail when :id input changes', async () => {
    const getClaimDetail = vi
      .fn()
      .mockReturnValueOnce(of(sampleDetail))
      .mockReturnValueOnce(of(sampleDetailEight));
    const getReviewHistory = vi.fn().mockReturnValue(of([]));

    TestBed.configureTestingModule({
      imports: [FinanceExpenseReviewDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: FinanceExpenseReviewsService,
          useValue: {
            getClaimDetail,
            getReviewHistory,
            approve: vi.fn(),
            reject: vi.fn(),
            requestResubmission: vi.fn(),
            downloadReceipt: vi.fn(),
          },
        },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(FinanceExpenseReviewDetailPage);
    fixture.componentRef.setInput('id', '7');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Jane Doe');

    fixture.componentRef.setInput('id', '8');
    await fixture.whenStable();

    expect(getClaimDetail).toHaveBeenNthCalledWith(1, 7);
    expect(getClaimDetail).toHaveBeenNthCalledWith(2, 8);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('John Smith');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Singapore');
  });

  it('tracks per-receipt loading spinner and disabled state during receipt download', async () => {
    const downloadSubject = new Subject<HttpResponse<Blob>>();
    const downloadReceipt = vi.fn().mockReturnValue(downloadSubject.asObservable());

    TestBed.configureTestingModule({
      imports: [FinanceExpenseReviewDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: FinanceExpenseReviewsService,
          useValue: {
            getClaimDetail: vi.fn().mockReturnValue(of(sampleDetail)),
            getReviewHistory: vi.fn().mockReturnValue(of([])),
            approve: vi.fn(),
            reject: vi.fn(),
            requestResubmission: vi.fn(),
            downloadReceipt,
          },
        },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(FinanceExpenseReviewDetailPage);
    fixture.componentRef.setInput('id', '7');
    await fixture.whenStable();

    const downloadBtn = (fixture.nativeElement as HTMLElement).querySelector(
      'button[aria-label="Download hotel.pdf"]',
    ) as HTMLButtonElement | null;
    expect(downloadBtn).not.toBeNull();
    expect(downloadBtn?.disabled).toBe(false);

    downloadBtn?.click();
    fixture.detectChanges();

    expect(downloadReceipt).toHaveBeenCalledWith(7, 11, 101);
    expect(downloadBtn?.disabled).toBe(true);
    expect(downloadBtn?.querySelector('mat-spinner')).not.toBeNull();

    downloadSubject.error(new Error('Download failed'));
    await fixture.whenStable();

    expect(downloadBtn?.disabled).toBe(false);
    expect(downloadBtn?.querySelector('mat-spinner')).toBeNull();
  });

  it('renders error banner and retries loading when retry is clicked', async () => {
    const getClaimDetail = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('Load error')))
      .mockReturnValueOnce(of(sampleDetail));
    const getReviewHistory = vi.fn().mockReturnValue(of([]));

    TestBed.configureTestingModule({
      imports: [FinanceExpenseReviewDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: FinanceExpenseReviewsService,
          useValue: {
            getClaimDetail,
            getReviewHistory,
            approve: vi.fn(),
            reject: vi.fn(),
            requestResubmission: vi.fn(),
            downloadReceipt: vi.fn(),
          },
        },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(FinanceExpenseReviewDetailPage);
    fixture.componentRef.setInput('id', '7');
    await fixture.whenStable();

    const errorBanner = (fixture.nativeElement as HTMLElement).querySelector('app-error-banner');
    expect(errorBanner).not.toBeNull();

    const retryButton = errorBanner?.querySelector('button') as HTMLButtonElement | null;
    expect(retryButton).not.toBeNull();
    retryButton?.click();
    await fixture.whenStable();

    expect(getClaimDetail).toHaveBeenCalledTimes(2);
    expect((fixture.nativeElement as HTMLElement).querySelector('app-error-banner')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Jane Doe');
  });
});

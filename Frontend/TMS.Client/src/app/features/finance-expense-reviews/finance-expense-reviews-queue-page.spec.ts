import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { ExpenseClaimStatus } from '../../shared/models/tms-enums.model';
import { FinanceExpenseClaimQueueDto } from './finance-expense-reviews.models';
import { FinanceExpenseReviewsService } from './finance-expense-reviews.service';
import { FinanceExpenseReviewsQueuePage } from './finance-expense-reviews-queue-page';

describe('FinanceExpenseReviewsQueuePage', () => {
  const sampleQueue: FinanceExpenseClaimQueueDto[] = [
    {
      expenseClaimId: 11,
      employeeName: 'Alice Mercer',
      employeeCode: 'EMP-101',
      destination: 'Mumbai',
      purpose: 'Client Audit',
      departureDate: '2026-11-10',
      returnDate: '2026-11-12',
      status: ExpenseClaimStatus.Submitted,
      submittedAtUtc: '2026-11-15T10:00:00Z',
      totalClaimedAmount: 14500,
      expenseItemCount: 3,
    },
    {
      expenseClaimId: 12,
      employeeName: 'Bob Vance',
      employeeCode: 'EMP-205',
      destination: 'Bengaluru',
      purpose: 'Architecture Summit',
      departureDate: '2026-11-18',
      returnDate: '2026-11-20',
      status: ExpenseClaimStatus.Submitted,
      submittedAtUtc: '2026-11-21T08:30:00Z',
      totalClaimedAmount: 32800,
      expenseItemCount: 5,
    },
  ];

  it('filters by search term and sorts before paginating', async () => {
    const getSubmittedQueue = vi.fn().mockReturnValue(of(sampleQueue));

    TestBed.configureTestingModule({
      imports: [FinanceExpenseReviewsQueuePage],
      providers: [
        provideRouter([]),
        { provide: FinanceExpenseReviewsService, useValue: { getSubmittedQueue } },
      ],
    });

    const fixture = TestBed.createComponent(FinanceExpenseReviewsQueuePage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      onSortChange: (sort: { active: string; direction: 'asc' | 'desc' | '' }) => void;
      onSearchChange: (value: string) => void;
      pagedQueue: () => FinanceExpenseClaimQueueDto[];
      filteredQueue: () => FinanceExpenseClaimQueueDto[];
    };

    comp.onSortChange({ active: 'total', direction: 'desc' });
    expect(comp.pagedQueue().map((item) => item.expenseClaimId)).toEqual([12, 11]);

    comp.onSortChange({ active: 'total', direction: 'asc' });
    expect(comp.pagedQueue().map((item) => item.expenseClaimId)).toEqual([11, 12]);

    comp.onSearchChange('Mumbai');
    expect(comp.filteredQueue().map((item) => item.expenseClaimId)).toEqual([11]);
  });

  it('renders skeleton loader while loading', async () => {
    const queueSubject = new Subject<FinanceExpenseClaimQueueDto[]>();
    const getSubmittedQueue = vi.fn().mockReturnValue(queueSubject.asObservable());

    TestBed.configureTestingModule({
      imports: [FinanceExpenseReviewsQueuePage],
      providers: [
        provideRouter([]),
        { provide: FinanceExpenseReviewsService, useValue: { getSubmittedQueue } },
      ],
    });

    const fixture = TestBed.createComponent(FinanceExpenseReviewsQueuePage);
    fixture.detectChanges();

    const loader = (fixture.nativeElement as HTMLElement).querySelector('app-skeleton-loader');
    expect(loader).not.toBeNull();

    queueSubject.next(sampleQueue);
    queueSubject.complete();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-skeleton-loader')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Inspect Claim');
  });

  it('renders error banner and retries loading on retry click', async () => {
    const getSubmittedQueue = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('Network down')))
      .mockReturnValueOnce(of(sampleQueue));

    TestBed.configureTestingModule({
      imports: [FinanceExpenseReviewsQueuePage],
      providers: [
        provideRouter([]),
        { provide: FinanceExpenseReviewsService, useValue: { getSubmittedQueue } },
      ],
    });

    const fixture = TestBed.createComponent(FinanceExpenseReviewsQueuePage);
    await fixture.whenStable();

    const errorBanner = (fixture.nativeElement as HTMLElement).querySelector('app-error-banner');
    expect(errorBanner).not.toBeNull();

    const retryButton = errorBanner?.querySelector('button') as HTMLButtonElement | null;
    expect(retryButton).not.toBeNull();
    retryButton?.click();
    await fixture.whenStable();

    expect(getSubmittedQueue).toHaveBeenCalledTimes(2);
    expect((fixture.nativeElement as HTMLElement).querySelector('app-error-banner')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Alice Mercer');
  });
});

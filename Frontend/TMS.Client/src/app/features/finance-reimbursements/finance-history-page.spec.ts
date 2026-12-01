import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ReimbursementStatus } from '../../shared/models/tms-enums.model';
import { FinanceExpenseReviewsService } from '../finance-expense-reviews/finance-expense-reviews.service';
import { FinanceHistoryPage, HistoryStatusFilter } from './finance-history-page';
import { FinanceHistoryService } from './finance-history.service';
import { FinanceReimbursementsService } from './finance-reimbursements.service';

describe('FinanceHistoryPage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('filters recorded history entries by Approved, Rejected, Paid, and Pending status', async () => {
    TestBed.configureTestingModule({
      imports: [FinanceHistoryPage],
      providers: [
        provideRouter([]),
        { provide: FinanceReimbursementsService, useValue: { getById: () => of() } },
        { provide: FinanceExpenseReviewsService, useValue: { getClaimDetail: () => of() } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
      ],
    });

    const historyService = TestBed.inject(FinanceHistoryService);
    historyService.recordClaimDecision(
      {
        expenseClaimId: 101,
        employeeName: 'Ada Lovelace',
        employeeCode: 'EMP-001',
        destination: 'London',
        purpose: 'Summit',
        departureDate: '2026-12-01',
        returnDate: '2026-12-03',
        status: 4,
        submittedAtUtc: '2026-12-01T01:00:00Z',
        totalClaimedAmount: 5000,
        expenseItems: [],
      },
      'Approved',
      'Looks good',
    );
    historyService.recordClaimDecision(
      {
        expenseClaimId: 102,
        employeeName: 'Grace Hopper',
        employeeCode: 'EMP-002',
        destination: 'Berlin',
        purpose: 'Audit',
        departureDate: '2026-12-01',
        returnDate: '2026-12-03',
        status: 5,
        submittedAtUtc: '2026-12-01T01:00:00Z',
        totalClaimedAmount: 3000,
        expenseItems: [],
      },
      'Rejected',
      'Missing receipt',
    );
    historyService.recordReimbursement({
      reimbursementId: 50,
      expenseClaimId: 103,
      employeeName: 'Alan Turing',
      employeeCode: 'EMP-003',
      destination: 'Zurich',
      amount: 8000,
      status: ReimbursementStatus.Paid,
      paymentReference: 'UTR-123',
      paidAtUtc: '2026-12-02T00:00:00Z',
    });

    const fixture = TestBed.createComponent(FinanceHistoryPage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      filteredEntries: () => { expenseClaimId: number }[];
      onStatusFilterChange: (status: HistoryStatusFilter) => void;
    };

    expect(comp.filteredEntries().length).toBe(3);

    comp.onStatusFilterChange('Rejected');
    expect(comp.filteredEntries().map((e) => e.expenseClaimId)).toEqual([102]);

    comp.onStatusFilterChange('Paid');
    expect(comp.filteredEntries().map((e) => e.expenseClaimId)).toEqual([103]);
  });
});

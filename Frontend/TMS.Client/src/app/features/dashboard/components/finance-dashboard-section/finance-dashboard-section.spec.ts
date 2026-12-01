import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  ApprovalStatus,
  ApprovalType,
  ExpenseClaimStatus,
  FlightClass,
  ReimbursementStatus,
  TravelMode,
  TravelRequestStatus,
} from '../../../../shared/models/tms-enums.model';
import { TravelApprovalItemDto } from '../../../../shared/models/travel-approval.model';
import { FinanceExpenseClaimQueueDto } from '../../../finance-expense-reviews/finance-expense-reviews.models';
import { FinanceReimbursementDto } from '../../../finance-reimbursements/finance-reimbursements.models';
import { FinanceDashboardSection } from './finance-dashboard-section';

function createApprovalItem(id: number): TravelApprovalItemDto {
  return {
    id,
    travelRequestId: 700 + id,
    approvalType: ApprovalType.Finance,
    approvalStatus: ApprovalStatus.Pending,
    comments: null,
    createdAtUtc: '2026-12-01T08:00:00Z',
    actionDateUtc: null,
    employeeName: `Traveler ${id}`,
    employeeCode: `EMP-30${id}`,
    travelRequest: {
      id: 700 + id,
      employeeId: 200 + id,
      destination: `Hub ${id}`,
      purpose: `Summit ${id}`,
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-05',
      returnDate: '2026-12-09',
      estimatedCost: 30000 * id,
      status: TravelRequestStatus.PendingFinanceApproval,
      createdAtUtc: '2026-11-28T09:00:00Z',
      submittedAtUtc: '2026-11-28T09:30:00Z',
    },
  };
}

function createExpenseClaimItem(
  expenseClaimId: number,
  overrides: Partial<FinanceExpenseClaimQueueDto> = {},
): FinanceExpenseClaimQueueDto {
  return {
    expenseClaimId,
    status: ExpenseClaimStatus.Submitted,
    submittedAtUtc: '2026-12-01T09:00:00Z',
    employeeName: `Claimant ${expenseClaimId}`,
    employeeCode: `EMP-4${expenseClaimId}`,
    destination: `Claim City ${expenseClaimId}`,
    purpose: 'Client onsite',
    departureDate: '2026-11-20',
    returnDate: '2026-11-24',
    totalClaimedAmount: 12500,
    expenseItemCount: 3,
    ...overrides,
  };
}

function createReimbursementItem(
  reimbursementId: number,
  overrides: Partial<FinanceReimbursementDto> = {},
): FinanceReimbursementDto {
  return {
    reimbursementId,
    expenseClaimId: 800 + reimbursementId,
    amount: 9400,
    status: ReimbursementStatus.PendingPayment,
    createdAtUtc: '2026-12-01T10:00:00Z',
    employeeName: `Payee ${reimbursementId}`,
    employeeCode: `EMP-5${reimbursementId}`,
    destination: `Payout City ${reimbursementId}`,
    purpose: 'Conference travel',
    ...overrides,
  };
}

describe('FinanceDashboardSection', () => {
  async function setup(
    pendingApprovals: readonly TravelApprovalItemDto[],
    submittedClaims: readonly FinanceExpenseClaimQueueDto[],
    pendingReimbursements: readonly FinanceReimbursementDto[],
    isCompact = false,
  ) {
    TestBed.configureTestingModule({
      imports: [FinanceDashboardSection],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(FinanceDashboardSection);
    fixture.componentRef.setInput('pendingApprovals', pendingApprovals);
    fixture.componentRef.setInput('submittedClaims', submittedClaims);
    fixture.componentRef.setInput('pendingReimbursements', pendingReimbursements);
    fixture.componentRef.setInput('isCompact', isCompact);
    await fixture.whenStable();
    return fixture;
  }

  it('preserves Finance Workspace heading and renders 4 live KPI cards with INR sums', async () => {
    const approvals = [createApprovalItem(1), createApprovalItem(2)];
    const claims = [
      createExpenseClaimItem(101, { totalClaimedAmount: 15000 }),
      createExpenseClaimItem(102, { totalClaimedAmount: 25500 }),
    ];
    const payouts = [
      createReimbursementItem(201, { amount: 18000 }),
      createReimbursementItem(202, { amount: 7000 }),
      createReimbursementItem(203, { amount: 5000 }),
    ];

    const fixture = await setup(approvals, claims, payouts);
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Finance Workspace');
    expect(text).toContain('Travel Approvals');
    expect(text).toContain('Expense Reviews');
    expect(text).toContain('Claimed: ₹40,500.00');
    expect(text).toContain('Pending Payouts');
    expect(text).toContain('Payable Total');
    expect(text).toContain('₹30,000.00');

    const kpiLinks = Array.from(el.querySelectorAll('app-kpi-card a')).map((a) =>
      a.getAttribute('href'),
    );
    expect(kpiLinks).toEqual([
      '/finance/approvals',
      '/finance/expense-reviews',
      '/finance/reimbursements',
      '/finance/reimbursements',
    ]);
  });

  it('renders direct :id drill-down links and caps all 3 queues to 5 rows', async () => {
    const approvals = Array.from({ length: 6 }, (_, i) => createApprovalItem(i + 1));
    const claims = Array.from({ length: 7 }, (_, i) =>
      createExpenseClaimItem(101 + i, {
        employeeName: `Claimant ${i + 1}`,
        expenseItemCount: i === 0 ? 1 : 4,
      }),
    );
    const payouts = Array.from({ length: 6 }, (_, i) =>
      createReimbursementItem(201 + i, { employeeName: `Payee ${i + 1}` }),
    );

    const fixture = await setup(approvals, claims, payouts);
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    const claimLinks = Array.from(
      el.querySelectorAll('a.queue-row[href^="/finance/expense-reviews/"]'),
    );
    const payoutLinks = Array.from(
      el.querySelectorAll('a.queue-row[href^="/finance/reimbursements/"]'),
    );
    const approvalRows = el.querySelectorAll('tbody tr.mat-mdc-row');

    expect(claimLinks.length).toBe(5);
    expect(claimLinks[0].getAttribute('href')).toBe('/finance/expense-reviews/101');
    expect(text).toContain('1 item');
    expect(text).not.toContain('Claimant 6');

    expect(payoutLinks.length).toBe(5);
    expect(payoutLinks[1].getAttribute('href')).toBe('/finance/reimbursements/202');
    expect(text).toContain('Claim #1002');
    expect(text).not.toContain('Payee 6');

    expect(approvalRows.length).toBe(5);
    expect(text).toContain('Pending Finance Approval');
    expect(text).toContain('Dec 5, 2026');
    expect(text).not.toContain('Traveler 6');
  });

  it('renders all 3 EmptyState panels when queue inputs are empty and supports compact KPIs', async () => {
    const fixture = await setup([], [], [], true);
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(el.querySelectorAll('app-empty-state').length).toBe(3);
    expect(text).toContain('No expense claims in queue');
    expect(text).toContain('No pending payouts');
    expect(text).toContain('No travel approvals pending');
    expect(text).toContain('Claimed: ₹0.00');
    expect(text).toContain('₹0.00');
    expect(el.querySelectorAll('.kpi-card--compact').length).toBe(4);
  });
});

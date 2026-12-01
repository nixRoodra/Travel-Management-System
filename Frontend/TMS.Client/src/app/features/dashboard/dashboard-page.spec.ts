import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, Observable, Subject, of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { UserRole } from '../../shared/models/role.model';
import {
  ApprovalStatus,
  ApprovalType,
  ExpenseClaimStatus,
  FlightClass,
  ReimbursementStatus,
  TravelMode,
  TravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { TravelApprovalItemDto } from '../../shared/models/travel-approval.model';
import { EmployeeDto, RoleDto } from '../employees/employees.models';
import { EmployeesService } from '../employees/employees.service';
import { FinanceApprovalsService } from '../finance-approvals/finance-approvals.service';
import { FinanceExpenseClaimQueueDto } from '../finance-expense-reviews/finance-expense-reviews.models';
import { FinanceExpenseReviewsService } from '../finance-expense-reviews/finance-expense-reviews.service';
import { FinanceReimbursementDto } from '../finance-reimbursements/finance-reimbursements.models';
import { FinanceReimbursementsService } from '../finance-reimbursements/finance-reimbursements.service';
import { ManagerApprovalsService } from '../manager-approvals/manager-approvals.service';
import { EmployeeReimbursementDto } from '../reimbursements/reimbursement.models';
import { ReimbursementService } from '../reimbursements/reimbursement.service';
import { TravelRequestDto } from '../travel-requests/travel-request.models';
import { TravelRequestService } from '../travel-requests/travel-request.service';
import { DashboardPage } from './dashboard-page';

const SAMPLE_TRAVEL_REQUESTS: TravelRequestDto[] = [
  {
    id: 1,
    employeeId: 10,
    destination: 'Tokyo',
    purpose: 'Partner sync',
    travelMode: TravelMode.Flight,
    flightClass: FlightClass.Economy,
    trainClass: null,
    departureDate: '2026-12-01',
    returnDate: '2026-12-06',
    estimatedCost: 2400,
    status: TravelRequestStatus.Approved,
    createdAtUtc: '2026-11-25T10:00:00Z',
    submittedAtUtc: '2026-11-25T10:05:00Z',
  },
  {
    id: 2,
    employeeId: 10,
    destination: 'Paris',
    purpose: 'Summit',
    travelMode: TravelMode.Train,
    flightClass: null,
    trainClass: 2,
    departureDate: '2026-12-15',
    returnDate: '2026-12-17',
    estimatedCost: 600,
    status: TravelRequestStatus.Draft,
    createdAtUtc: '2026-11-25T11:00:00Z',
    submittedAtUtc: null,
  },
];

const SAMPLE_REIMBURSEMENTS: EmployeeReimbursementDto[] = [
  {
    reimbursementId: 5,
    expenseClaimId: 9,
    amount: 185,
    status: ReimbursementStatus.PendingPayment,
    createdAtUtc: '2026-11-25T12:00:00Z',
    paidAtUtc: null,
    paymentReference: null,
    destination: 'Tokyo',
    purpose: 'Partner sync',
  },
];

const SAMPLE_MANAGER_PENDING: TravelApprovalItemDto[] = [
  {
    id: 11,
    travelRequestId: 501,
    approvalType: ApprovalType.Manager,
    approvalStatus: ApprovalStatus.Pending,
    comments: null,
    createdAtUtc: '2026-12-01T08:00:00Z',
    actionDateUtc: null,
    employeeName: 'Priya Nair',
    employeeCode: 'EMP-201',
    travelRequest: {
      id: 501,
      employeeId: 22,
      destination: 'Mumbai',
      purpose: 'Enterprise audit',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-10',
      returnDate: '2026-12-12',
      estimatedCost: 18500,
      status: TravelRequestStatus.PendingManagerApproval,
      createdAtUtc: '2026-11-29T09:00:00Z',
      submittedAtUtc: '2026-11-29T09:30:00Z',
    },
  },
];

const SAMPLE_MANAGER_HISTORY: TravelApprovalItemDto[] = [
  {
    ...SAMPLE_MANAGER_PENDING[0],
    id: 12,
    approvalStatus: ApprovalStatus.Approved,
    actionDateUtc: '2026-11-30T11:00:00Z',
  },
];

const SAMPLE_FINANCE_APPROVALS: TravelApprovalItemDto[] = [
  {
    ...SAMPLE_MANAGER_PENDING[0],
    id: 31,
    approvalType: ApprovalType.Finance,
    employeeName: 'Rohan Mehta',
    employeeCode: 'EMP-301',
    travelRequest: {
      ...SAMPLE_MANAGER_PENDING[0].travelRequest,
      id: 601,
      destination: 'Hyderabad',
      status: TravelRequestStatus.PendingFinanceApproval,
      estimatedCost: 32000,
    },
  },
];

const SAMPLE_FINANCE_EXPENSES: FinanceExpenseClaimQueueDto[] = [
  {
    expenseClaimId: 101,
    status: ExpenseClaimStatus.Submitted,
    submittedAtUtc: '2026-12-01T09:00:00Z',
    employeeName: 'Anita Rao',
    employeeCode: 'EMP-401',
    destination: 'Chennai',
    purpose: 'Client delivery',
    departureDate: '2026-11-20',
    returnDate: '2026-11-23',
    totalClaimedAmount: 14500,
    expenseItemCount: 3,
  },
];

const SAMPLE_FINANCE_PAYOUTS: FinanceReimbursementDto[] = [
  {
    reimbursementId: 201,
    expenseClaimId: 801,
    amount: 9200,
    status: ReimbursementStatus.PendingPayment,
    createdAtUtc: '2026-12-01T10:00:00Z',
    employeeName: 'Vikram Singh',
    employeeCode: 'EMP-501',
    destination: 'Pune',
    purpose: 'Architecture workshop',
  },
];

const SAMPLE_EMPLOYEES: EmployeeDto[] = [
  {
    employeeId: 1,
    userId: 101,
    fullName: 'Kavita Iyer',
    email: 'kavita@company.com',
    employeeCode: 'EMP-001',
    roleId: 4,
    roleName: 'Admin',
    departmentId: 1,
    departmentName: 'IT',
    designation: 'Portal Administrator',
    managerId: null,
    tmsAccountCreatedAt: '2026-12-01T08:00:00Z',
  },
  {
    employeeId: 2,
    userId: 102,
    fullName: 'Dev Patel',
    email: 'dev@company.com',
    employeeCode: 'EMP-002',
    roleId: 2,
    roleName: 'Manager',
    departmentId: 2,
    departmentName: 'Engineering',
    designation: 'Engineering Manager',
    managerId: null,
    tmsAccountCreatedAt: '2026-11-28T08:00:00Z',
  },
];

const SAMPLE_ROLES: RoleDto[] = [
  { id: 1, name: 'Employee' },
  { id: 2, name: 'Manager' },
  { id: 3, name: 'Finance' },
  { id: 4, name: 'Admin' },
];

interface SetupOverrides {
  getMyRequests?: () => Observable<TravelRequestDto[]>;
  getMyReimbursements?: () => Observable<EmployeeReimbursementDto[]>;
  getManagerPending?: () => Observable<TravelApprovalItemDto[]>;
  getManagerHistory?: () => Observable<TravelApprovalItemDto[]>;
  getFinancePending?: () => Observable<TravelApprovalItemDto[]>;
  getFinanceExpenseQueue?: () => Observable<FinanceExpenseClaimQueueDto[]>;
  getFinanceReimbursements?: () => Observable<FinanceReimbursementDto[]>;
  getEmployeesAll?: () => Observable<EmployeeDto[]>;
  getEmployeeRoles?: () => Observable<RoleDto[]>;
}

describe('DashboardPage', () => {
  function setup(role: UserRole = 'Employee', overrides: SetupOverrides = {}) {
    const breakpoint$ = new BehaviorSubject<BreakpointState>({
      matches: false,
      breakpoints: {},
    });

    const getMyRequests = vi
      .fn()
      .mockImplementation(overrides.getMyRequests ?? (() => of(SAMPLE_TRAVEL_REQUESTS)));
    const getMyReimbursements = vi
      .fn()
      .mockImplementation(overrides.getMyReimbursements ?? (() => of(SAMPLE_REIMBURSEMENTS)));
    const getManagerPending = vi
      .fn()
      .mockImplementation(overrides.getManagerPending ?? (() => of(SAMPLE_MANAGER_PENDING)));
    const getManagerHistory = vi
      .fn()
      .mockImplementation(overrides.getManagerHistory ?? (() => of(SAMPLE_MANAGER_HISTORY)));
    const getFinancePending = vi
      .fn()
      .mockImplementation(overrides.getFinancePending ?? (() => of(SAMPLE_FINANCE_APPROVALS)));
    const getFinanceExpenseQueue = vi
      .fn()
      .mockImplementation(
        overrides.getFinanceExpenseQueue ?? (() => of(SAMPLE_FINANCE_EXPENSES)),
      );
    const getFinanceReimbursements = vi
      .fn()
      .mockImplementation(
        overrides.getFinanceReimbursements ?? (() => of(SAMPLE_FINANCE_PAYOUTS)),
      );
    const getEmployeesAll = vi
      .fn()
      .mockImplementation(overrides.getEmployeesAll ?? (() => of(SAMPLE_EMPLOYEES)));
    const getEmployeeRoles = vi
      .fn()
      .mockImplementation(overrides.getEmployeeRoles ?? (() => of(SAMPLE_ROLES)));

    TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [
        provideRouter([]),
        {
          provide: BreakpointObserver,
          useValue: { observe: () => breakpoint$.asObservable() },
        },
        {
          provide: AuthService,
          useValue: {
            user: () => ({
              userId: 1,
              employeeId: 10,
              fullName: 'Alex Morgan',
              email: 'alex@company.com',
              role,
            }),
            userRole: () => role,
          },
        },
        { provide: TravelRequestService, useValue: { getMyRequests } },
        { provide: ReimbursementService, useValue: { getMyReimbursements } },
        {
          provide: ManagerApprovalsService,
          useValue: { getPending: getManagerPending, getHistory: getManagerHistory },
        },
        { provide: FinanceApprovalsService, useValue: { getPending: getFinancePending } },
        {
          provide: FinanceExpenseReviewsService,
          useValue: { getSubmittedQueue: getFinanceExpenseQueue },
        },
        {
          provide: FinanceReimbursementsService,
          useValue: { getPending: getFinanceReimbursements },
        },
        {
          provide: EmployeesService,
          useValue: { getAll: getEmployeesAll, getRoles: getEmployeeRoles },
        },
      ],
    });

    return {
      fixture: TestBed.createComponent(DashboardPage),
      breakpoint$,
      spies: {
        getMyRequests,
        getMyReimbursements,
        getManagerPending,
        getManagerHistory,
        getFinancePending,
        getFinanceExpenseQueue,
        getFinanceReimbursements,
        getEmployeesAll,
        getEmployeeRoles,
      },
    };
  }

  it('loads Employee workspace with /travel-requests/new CTA and zero cross-role API calls', async () => {
    const { fixture, spies } = setup('Employee');
    await fixture.whenStable();

    expect(spies.getMyRequests).toHaveBeenCalledTimes(1);
    expect(spies.getMyReimbursements).toHaveBeenCalledTimes(1);
    expect(spies.getManagerPending).not.toHaveBeenCalled();
    expect(spies.getManagerHistory).not.toHaveBeenCalled();
    expect(spies.getFinancePending).not.toHaveBeenCalled();
    expect(spies.getFinanceExpenseQueue).not.toHaveBeenCalled();
    expect(spies.getFinanceReimbursements).not.toHaveBeenCalled();
    expect(spies.getEmployeesAll).not.toHaveBeenCalled();
    expect(spies.getEmployeeRoles).not.toHaveBeenCalled();

    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('Signed in as Alex Morgan (Employee)');
    expect(text).toContain('Tokyo');
    expect(text).toContain('Paris');
    expect(text).toContain('₹185.00');

    const cta = host.querySelector('app-page-header a[routerLink="/travel-requests/new"]');
    expect(cta).toBeTruthy();
    expect(cta?.getAttribute('href')).toBe('/travel-requests/new');
    expect(cta?.textContent).toContain('New Travel Request');
  });

  it('loads Manager team approvals + personal travel toggle with zero Finance/Admin API calls', async () => {
    const { fixture, spies } = setup('Manager');
    await fixture.whenStable();

    expect(spies.getManagerPending).toHaveBeenCalledTimes(1);
    expect(spies.getManagerHistory).toHaveBeenCalledTimes(1);
    expect(spies.getMyRequests).toHaveBeenCalledTimes(1);
    expect(spies.getMyReimbursements).toHaveBeenCalledTimes(1);
    expect(spies.getFinancePending).not.toHaveBeenCalled();
    expect(spies.getFinanceExpenseQueue).not.toHaveBeenCalled();
    expect(spies.getFinanceReimbursements).not.toHaveBeenCalled();
    expect(spies.getEmployeesAll).not.toHaveBeenCalled();
    expect(spies.getEmployeeRoles).not.toHaveBeenCalled();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Signed in as Alex Morgan (Manager)');
    expect(host.textContent).toContain('Team Approvals Overview');
    expect(host.textContent).toContain('Priya Nair');

    const headerLinks = Array.from(
      host.querySelectorAll('app-page-header a'),
    ) as HTMLAnchorElement[];
    expect(headerLinks.map((a) => a.getAttribute('href'))).toEqual([
      '/travel-requests/new',
      '/manager/approvals',
    ]);

    const toggleBtn = host.querySelector('button.personal-toggle-btn') as HTMLButtonElement;
    expect(toggleBtn).toBeTruthy();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('#manager-personal-section')).toBeNull();

    toggleBtn.click();
    await fixture.whenStable();

    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    const personalSection = host.querySelector('#manager-personal-section');
    expect(personalSection).toBeTruthy();
    expect(personalSection?.textContent).toContain('Tokyo');
  });

  it('loads Finance Workspace queues and CTAs with zero Employee/Manager/Admin API calls', async () => {
    const { fixture, spies } = setup('Finance');
    await fixture.whenStable();

    expect(spies.getFinancePending).toHaveBeenCalledTimes(1);
    expect(spies.getFinanceExpenseQueue).toHaveBeenCalledTimes(1);
    expect(spies.getFinanceReimbursements).toHaveBeenCalledTimes(1);
    expect(spies.getMyRequests).not.toHaveBeenCalled();
    expect(spies.getMyReimbursements).not.toHaveBeenCalled();
    expect(spies.getManagerPending).not.toHaveBeenCalled();
    expect(spies.getManagerHistory).not.toHaveBeenCalled();
    expect(spies.getEmployeesAll).not.toHaveBeenCalled();
    expect(spies.getEmployeeRoles).not.toHaveBeenCalled();

    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('Finance Workspace');
    expect(text).toContain('Expense Reviews');
    expect(text).toContain('Anita Rao');
    expect(text).toContain('Vikram Singh');
    expect(text).toContain('Rohan Mehta');

    const headerLinks = Array.from(
      host.querySelectorAll('app-page-header a'),
    ) as HTMLAnchorElement[];
    expect(headerLinks.map((a) => a.getAttribute('href'))).toEqual([
      '/finance/expense-reviews',
      '/finance/reimbursements',
    ]);

    expect(host.querySelector('a[href="/finance/expense-reviews/101"]')).toBeTruthy();
    expect(host.querySelector('a[href="/finance/reimbursements/201"]')).toBeTruthy();
  });

  it('loads Admin Organization Overview with /admin/employees CTAs and zero cross-role API calls', async () => {
    const { fixture, spies } = setup('Admin');
    await fixture.whenStable();

    expect(spies.getEmployeesAll).toHaveBeenCalledTimes(1);
    expect(spies.getEmployeeRoles).toHaveBeenCalledTimes(1);
    expect(spies.getMyRequests).not.toHaveBeenCalled();
    expect(spies.getMyReimbursements).not.toHaveBeenCalled();
    expect(spies.getManagerPending).not.toHaveBeenCalled();
    expect(spies.getManagerHistory).not.toHaveBeenCalled();
    expect(spies.getFinancePending).not.toHaveBeenCalled();
    expect(spies.getFinanceExpenseQueue).not.toHaveBeenCalled();
    expect(spies.getFinanceReimbursements).not.toHaveBeenCalled();

    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('Organization Overview');
    expect(text).toContain('Role Distribution');
    expect(text).toContain('Kavita Iyer');
    expect(text).toContain('50% of workforce');

    const headerLinks = Array.from(
      host.querySelectorAll('app-page-header a'),
    ) as HTMLAnchorElement[];
    expect(headerLinks.map((a) => a.getAttribute('href'))).toEqual([
      '/admin/employees/new',
      '/admin/employees',
    ]);
  });

  it('renders skeleton loaders while requests are in-flight and clears them on completion', async () => {
    const requests$ = new Subject<TravelRequestDto[]>();
    const reimbursements$ = new Subject<EmployeeReimbursementDto[]>();
    const { fixture } = setup('Employee', {
      getMyRequests: () => requests$.asObservable(),
      getMyReimbursements: () => reimbursements$.asObservable(),
    });

    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('app-skeleton-loader')).toHaveLength(2);
    expect(host.querySelector('.skeleton-cards-grid')).toBeTruthy();
    expect(host.querySelector('.skeleton-table')).toBeTruthy();

    requests$.next(SAMPLE_TRAVEL_REQUESTS);
    requests$.complete();
    reimbursements$.next(SAMPLE_REIMBURSEMENTS);
    reimbursements$.complete();
    await fixture.whenStable();

    expect(host.querySelectorAll('app-skeleton-loader')).toHaveLength(0);
    expect(host.querySelector('app-employee-dashboard-section')).toBeTruthy();
  });

  it('renders ErrorBanner on partial forkJoin failure and recovers on Retry Request click', async () => {
    let shouldFail = true;
    const { fixture, spies } = setup('Finance', {
      getFinanceExpenseQueue: () =>
        shouldFail
          ? throwError(
              () =>
                new HttpErrorResponse({
                  status: 500,
                  error: { detail: 'Queue service unavailable.' },
                }),
            )
          : of(SAMPLE_FINANCE_EXPENSES),
    });

    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    const banner = host.querySelector('app-error-banner');
    expect(banner).toBeTruthy();
    expect(banner?.textContent).toContain('Unable to load dashboard metrics');
    expect(banner?.textContent).toContain('Queue service unavailable.');
    expect(host.querySelector('app-finance-dashboard-section')).toBeNull();

    shouldFail = false;
    const retryBtn = banner?.querySelector('button.retry-btn') as HTMLButtonElement;
    retryBtn.click();
    await fixture.whenStable();

    expect(spies.getFinanceExpenseQueue).toHaveBeenCalledTimes(2);
    expect(host.querySelector('app-error-banner')).toBeNull();
    expect(host.querySelector('app-finance-dashboard-section')).toBeTruthy();
    expect(host.textContent).toContain('Anita Rao');
  });

  it('unsubscribes active in-flight requests on component destroy via DestroyRef', async () => {
    const requests$ = new Subject<TravelRequestDto[]>();
    const { fixture } = setup('Employee', {
      getMyRequests: () => requests$.asObservable(),
      getMyReimbursements: () => of(SAMPLE_REIMBURSEMENTS),
    });

    await fixture.whenStable();
    expect(requests$.observed).toBe(true);

    fixture.destroy();
    expect(requests$.observed).toBe(false);
  });

  it('propagates BreakpointObserver mobile compact state to KPI cards', async () => {
    const { fixture, breakpoint$ } = setup('Employee');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('app-kpi-card .kpi-card--compact')).toHaveLength(0);

    breakpoint$.next({ matches: true, breakpoints: {} });
    await fixture.whenStable();

    expect(host.querySelectorAll('app-kpi-card .kpi-card--compact')).toHaveLength(4);
  });
});

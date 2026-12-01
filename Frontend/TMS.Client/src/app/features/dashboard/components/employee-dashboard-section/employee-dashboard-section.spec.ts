import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  FlightClass,
  ReimbursementStatus,
  TravelMode,
  TravelRequestStatus,
} from '../../../../shared/models/tms-enums.model';
import { EmployeeReimbursementDto } from '../../../reimbursements/reimbursement.models';
import { TravelRequestDto } from '../../../travel-requests/travel-request.models';
import { EmployeeDashboardSection } from './employee-dashboard-section';

function createTravelRequest(overrides: Partial<TravelRequestDto> = {}): TravelRequestDto {
  return {
    id: 1,
    employeeId: 10,
    destination: 'Bengaluru',
    purpose: 'Architecture sync',
    travelMode: TravelMode.Flight,
    flightClass: FlightClass.Economy,
    trainClass: null,
    departureDate: '2026-12-01',
    returnDate: '2026-12-06',
    estimatedCost: 24500,
    status: TravelRequestStatus.Approved,
    createdAtUtc: '2026-11-20T10:00:00Z',
    submittedAtUtc: '2026-11-20T10:30:00Z',
    ...overrides,
  };
}

function createReimbursement(
  overrides: Partial<EmployeeReimbursementDto> = {},
): EmployeeReimbursementDto {
  return {
    reimbursementId: 10,
    expenseClaimId: 50,
    amount: 125000.5,
    status: ReimbursementStatus.PendingPayment,
    createdAtUtc: '2026-11-25T10:00:00Z',
    paidAtUtc: null,
    paymentReference: null,
    destination: 'Bengaluru',
    purpose: 'Architecture sync',
    ...overrides,
  };
}

describe('EmployeeDashboardSection', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeDashboardSection],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders 4 DASH-01 KPI cards with en-IN INR formatting and drill-down links', async () => {
    const requests: TravelRequestDto[] = [
      createTravelRequest({ id: 1, status: TravelRequestStatus.Draft }),
      createTravelRequest({ id: 2, status: TravelRequestStatus.PendingManagerApproval }),
      createTravelRequest({ id: 3, status: TravelRequestStatus.PendingFinanceApproval }),
      createTravelRequest({ id: 4, status: TravelRequestStatus.Approved }),
      createTravelRequest({ id: 5, status: TravelRequestStatus.Completed }),
      createTravelRequest({ id: 6, status: TravelRequestStatus.Rejected }),
    ];

    const reimbursements: EmployeeReimbursementDto[] = [
      createReimbursement({ reimbursementId: 1, amount: 125000.5 }),
      createReimbursement({
        reimbursementId: 2,
        amount: 4500,
        status: ReimbursementStatus.Paid,
      }),
    ];

    const fixture = TestBed.createComponent(EmployeeDashboardSection);
    fixture.componentRef.setInput('travelRequests', requests);
    fixture.componentRef.setInput('reimbursements', reimbursements);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const kpiCards = Array.from(host.querySelectorAll('app-kpi-card a.kpi-card')) as HTMLAnchorElement[];
    expect(kpiCards).toHaveLength(4);

    expect(kpiCards[0].querySelector('.kpi-label')?.textContent?.trim()).toBe('Draft Requests');
    expect(kpiCards[0].querySelector('.kpi-value')?.textContent?.trim()).toBe('1');
    expect(kpiCards[0].getAttribute('href')).toBe('/travel-requests');

    expect(kpiCards[1].querySelector('.kpi-label')?.textContent?.trim()).toBe('Pending Approval');
    expect(kpiCards[1].querySelector('.kpi-value')?.textContent?.trim()).toBe('2');
    expect(kpiCards[1].getAttribute('href')).toBe('/travel-requests');

    expect(kpiCards[2].querySelector('.kpi-label')?.textContent?.trim()).toBe(
      'Approved & Active Trips',
    );
    expect(kpiCards[2].querySelector('.kpi-value')?.textContent?.trim()).toBe('2');
    expect(kpiCards[2].getAttribute('href')).toBe('/my-trips');

    expect(kpiCards[3].querySelector('.kpi-label')?.textContent?.trim()).toBe(
      'Pending Reimbursement',
    );
    expect(kpiCards[3].querySelector('.kpi-value')?.textContent?.trim()).toBe('₹1,25,000.50');
    expect(kpiCards[3].getAttribute('href')).toBe('/reimbursements');
  });

  it('does not render StatusBreakdownBar on the employee dashboard', async () => {
    const fixture = TestBed.createComponent(EmployeeDashboardSection);
    fixture.componentRef.setInput('travelRequests', [
      createTravelRequest({ id: 1, status: TravelRequestStatus.Draft }),
      createTravelRequest({ id: 2, status: TravelRequestStatus.PendingManagerApproval }),
    ]);
    fixture.componentRef.setInput('reimbursements', []);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-status-breakdown-bar')).toBeNull();
  });

  it('caps recent tables/lists at 5 items, formats DateOnly locally, and exposes drill-down links', async () => {
    const requests = Array.from({ length: 7 }, (_, i) =>
      createTravelRequest({
        id: i + 101,
        destination: `City ${i + 1}`,
        purpose: `Purpose ${i + 1}`,
        travelMode: i % 2 === 0 ? TravelMode.Flight : TravelMode.Train,
        departureDate: '2026-12-01',
        returnDate: '2026-12-06',
        estimatedCost: 10000 + i * 500,
      }),
    );

    const reimbursements = Array.from({ length: 7 }, (_, i) =>
      createReimbursement({
        reimbursementId: i + 201,
        destination: `Claim City ${i + 1}`,
        purpose: `Claim Purpose ${i + 1}`,
        amount: 2500 + i * 100,
      }),
    );

    const fixture = TestBed.createComponent(EmployeeDashboardSection);
    fixture.componentRef.setInput('travelRequests', requests);
    fixture.componentRef.setInput('reimbursements', reimbursements);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;

    const actionLinks = Array.from(
      host.querySelectorAll('.panel-action-link'),
    ) as HTMLAnchorElement[];
    expect(actionLinks).toHaveLength(2);
    expect(actionLinks.map((a) => a.getAttribute('href'))).toEqual([
      '/travel-requests',
      '/reimbursements',
    ]);

    const requestRows = Array.from(host.querySelectorAll('table.tms-table tbody tr'));
    expect(requestRows).toHaveLength(5);

    const firstRowLink = requestRows[0].querySelector('a.row-link') as HTMLAnchorElement;
    expect(firstRowLink.textContent?.trim()).toBe('City 1');
    expect(firstRowLink.getAttribute('href')).toBe('/travel-requests/101');
    expect(requestRows[0].textContent).toContain('Dec 1, 2026');
    expect(requestRows[0].textContent).toContain('Dec 6, 2026');
    expect(requestRows[0].textContent).toContain('Flight');
    expect(requestRows[0].textContent).toContain('₹10,000.00');
    expect(requestRows[0].querySelector('app-status-chip')).toBeTruthy();

    const reimbursementRows = Array.from(host.querySelectorAll('a.reimbursement-row'));
    expect(reimbursementRows).toHaveLength(5);
    expect(reimbursementRows[0].getAttribute('href')).toBe('/reimbursements');
    expect(reimbursementRows[0].textContent).toContain('Claim City 1');
    expect(reimbursementRows[0].textContent).toContain('₹2,500.00');
  });

  it('propagates compact input to KPI cards and renders empty states with /travel-requests/new CTA', async () => {
    const fixture = TestBed.createComponent(EmployeeDashboardSection);
    fixture.componentRef.setInput('travelRequests', []);
    fixture.componentRef.setInput('reimbursements', []);
    fixture.componentRef.setInput('isCompact', true);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const compactCards = host.querySelectorAll('app-kpi-card .kpi-card--compact');
    expect(compactCards).toHaveLength(4);

    const emptyStates = Array.from(host.querySelectorAll('app-empty-state'));
    expect(emptyStates).toHaveLength(2);
    expect(emptyStates[0].textContent).toContain('No travel requests yet');
    expect(emptyStates[1].textContent).toContain('No reimbursements yet');

    const createCta = emptyStates[0].querySelector('a[routerLink="/travel-requests/new"]');
    expect(createCta).toBeTruthy();
    expect(createCta?.getAttribute('href')).toBe('/travel-requests/new');
    expect(createCta?.textContent?.trim()).toBe('Create Travel Request');
  });
});

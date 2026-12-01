import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  ExpenseClaimStatus,
  FlightClass,
  ReimbursementStatus,
  TravelMode,
  TravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { ExpenseClaimDto } from '../expense-claims/expense-claim.models';
import { ExpenseClaimService } from '../expense-claims/expense-claim.service';
import { EmployeeReimbursementDto } from '../reimbursements/reimbursement.models';
import { ReimbursementService } from '../reimbursements/reimbursement.service';
import { TravelRequestDto } from '../travel-requests/travel-request.models';
import { TravelRequestService } from '../travel-requests/travel-request.service';
import { MyTripsPage } from './my-trips-page';

describe('MyTripsPage', () => {
  function createRequest(overrides: Partial<TravelRequestDto> = {}): TravelRequestDto {
    return {
      id: 2,
      employeeId: 10,
      destination: 'Zurich',
      purpose: 'Partner Meeting',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Business,
      trainClass: null,
      departureDate: '2026-12-05',
      returnDate: '2026-12-08',
      estimatedCost: 1900,
      status: TravelRequestStatus.Approved,
      createdAtUtc: '2026-11-25T10:00:00Z',
      submittedAtUtc: '2026-11-25T10:15:00Z',
      ...overrides,
    };
  }

  function setup(options: {
    getMyRequests?: () => unknown;
    getMyReimbursements?: () => unknown;
    getClaimForTripOptional?: (tripId: number) => unknown;
  } = {}) {
    const getMyRequestsSpy = vi.fn().mockImplementation(
      options.getMyRequests ??
        (() =>
          of([
            createRequest({
              id: 1,
              destination: 'Draft City',
              purpose: 'Draft',
              status: TravelRequestStatus.Draft,
            }),
            createRequest({
              id: 2,
              destination: 'Zurich',
              purpose: 'Partner Meeting',
              status: TravelRequestStatus.Approved,
            }),
            createRequest({
              id: 3,
              destination: 'Singapore',
              purpose: 'Cloud Summit',
              status: TravelRequestStatus.Completed,
            }),
          ])),
    );

    const getMyReimbursementsSpy = vi
      .fn()
      .mockImplementation(options.getMyReimbursements ?? (() => of([])));

    const getClaimForTripOptionalSpy = vi
      .fn()
      .mockImplementation(options.getClaimForTripOptional ?? (() => of(null)));

    TestBed.configureTestingModule({
      imports: [MyTripsPage],
      providers: [
        provideRouter([]),
        {
          provide: TravelRequestService,
          useValue: { getMyRequests: getMyRequestsSpy },
        },
        {
          provide: ExpenseClaimService,
          useValue: { getClaimForTripOptional: getClaimForTripOptionalSpy },
        },
        {
          provide: ReimbursementService,
          useValue: { getMyReimbursements: getMyReimbursementsSpy },
        },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(MyTripsPage);
    return {
      fixture,
      getMyRequestsSpy,
      getMyReimbursementsSpy,
      getClaimForTripOptionalSpy,
    };
  }

  it('shows trips list by default with Itinerary and Details buttons, and filters by status', async () => {
    const mockReimbursements: EmployeeReimbursementDto[] = [
      {
        reimbursementId: 11,
        expenseClaimId: 40,
        amount: 3200,
        status: ReimbursementStatus.Paid,
        createdAtUtc: '2026-12-09T10:00:00Z',
        paidAtUtc: '2026-12-10T10:00:00Z',
        paymentReference: 'UTR-991',
        destination: 'Singapore',
        purpose: 'Cloud Summit',
      },
    ];

    const { fixture } = setup({
      getMyReimbursements: () => of(mockReimbursements),
    });
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.trip-card').length).toBe(2);
    expect(host.querySelector('.trip-workspace')).toBeNull();
    expect(host.textContent).toContain('Itinerary');
    expect(host.textContent).toContain('Details');
    expect(host.textContent).toContain('Active Trips (2)');
    expect(host.textContent).toContain('History (0)');
    expect(host.textContent).toContain('With Reimbursements (1)');

    const comp = fixture.componentInstance as unknown as {
      onFilterChange: (f: 'ALL' | 'APPROVED' | 'COMPLETED') => void;
    };
    comp.onFilterChange('COMPLETED');
    await fixture.whenStable();

    expect(host.querySelectorAll('.trip-card').length).toBe(1);
    expect(host.textContent).toContain('Singapore');
  });

  it('places trips with Approved or Rejected expense claims in History tab', async () => {
    const approvedClaim: ExpenseClaimDto = {
      id: 40,
      travelRequestId: 3,
      status: ExpenseClaimStatus.Approved,
      createdAtUtc: '2026-12-09T09:00:00Z',
      submittedAtUtc: '2026-12-09T10:00:00Z',
      expenseItems: [],
    };

    const { fixture } = setup({
      getClaimForTripOptional: (id) => (id === 3 ? of(approvedClaim) : of(null)),
    });
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Active Trips (1)');
    expect(host.textContent).toContain('History (1)');
  });

  it('opens Trip Details view with Trip & Summary, Expense Claim, and Reimbursement when tripId is provided', async () => {
    const claimForThree: ExpenseClaimDto = {
      id: 40,
      travelRequestId: 3,
      status: ExpenseClaimStatus.Approved,
      createdAtUtc: '2026-12-09T09:00:00Z',
      submittedAtUtc: '2026-12-09T10:00:00Z',
      expenseItems: [
        {
          id: 101,
          expenseDate: '2026-12-06',
          description: 'Cab fare',
          amount: 3200,
          receipts: [],
        },
      ],
    };

    const { fixture, getMyRequestsSpy } = setup({
      getClaimForTripOptional: (id) => (id === 3 ? of(claimForThree) : of(null)),
    });

    fixture.componentRef.setInput('tripId', '2');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.workspace-title')?.textContent).toContain('Zurich');
    expect(host.textContent).toContain('Trip & Summary');
    expect(host.textContent).toContain('Travel Request Information');
    expect(host.textContent).toContain('4 days (3 nights)');

    fixture.componentRef.setInput('tripId', '3');
    await fixture.whenStable();

    expect(getMyRequestsSpy).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.workspace-title')?.textContent).toContain('Singapore');
    expect(host.textContent).toContain('Expense Claim (1)');
  });

  it('shows detail skeleton loader while loading and recovers cleanly via ErrorBanner retry', async () => {
    const pending$ = new Subject<TravelRequestDto[]>();
    let attempt = 0;
    const { fixture, getMyRequestsSpy } = setup({
      getMyRequests: () => {
        attempt += 1;
        if (attempt === 1) {
          return pending$.asObservable();
        }
        return of([createRequest({ id: 2, destination: 'Berlin' })]);
      },
    });

    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-skeleton-loader')).not.toBeNull();

    pending$.error(new HttpErrorResponse({ status: 503 }));
    await fixture.whenStable();

    expect(host.querySelector('app-skeleton-loader')).toBeNull();
    const banner = host.querySelector('app-error-banner');
    expect(banner).not.toBeNull();

    (banner?.querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(getMyRequestsSpy).toHaveBeenCalledTimes(2);
    expect(host.querySelector('app-error-banner')).toBeNull();
    expect(host.textContent).toContain('Berlin');
  });
});

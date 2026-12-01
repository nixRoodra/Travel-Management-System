import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  ExpenseClaimStatus,
  FlightClass,
  TravelMode,
  TravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { TravelRequestDto } from '../travel-requests/travel-request.models';
import { TravelRequestService } from '../travel-requests/travel-request.service';
import { ExpenseClaimDto } from './expense-claim.models';
import { ExpenseClaimService } from './expense-claim.service';
import { ExpenseClaimsPage } from './expense-claims-page';

describe('ExpenseClaimsPage', () => {
  function createRequest(overrides: Partial<TravelRequestDto> = {}): TravelRequestDto {
    return {
      id: 10,
      employeeId: 1,
      destination: 'Mumbai',
      purpose: 'Client QBR',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-01',
      returnDate: '2026-12-03',
      estimatedCost: 14500,
      status: TravelRequestStatus.Approved,
      createdAtUtc: '2026-11-20T09:00:00Z',
      submittedAtUtc: '2026-11-20T09:30:00Z',
      ...overrides,
    };
  }

  function setup(options: {
    getMyRequests?: () => unknown;
    getClaimForTripOptional?: (tripId: number) => unknown;
  } = {}) {
    const getMyRequestsSpy = vi.fn().mockImplementation(
      options.getMyRequests ??
        (() =>
          of([
            createRequest({
              id: 1,
              destination: 'Draft Town',
              status: TravelRequestStatus.Draft,
            }),
            createRequest({
              id: 2,
              destination: 'Rejected Town',
              status: TravelRequestStatus.Rejected,
            }),
            createRequest({
              id: 10,
              destination: 'Mumbai',
              status: TravelRequestStatus.Approved,
            }),
            createRequest({
              id: 11,
              destination: 'Delhi',
              departureDate: '2026-12-10',
              returnDate: '2026-12-12',
              status: TravelRequestStatus.Completed,
            }),
          ])),
    );

    const getClaimForTripOptionalSpy = vi
      .fn()
      .mockImplementation(options.getClaimForTripOptional ?? (() => of(null)));

    TestBed.configureTestingModule({
      imports: [ExpenseClaimsPage],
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
        { provide: MatDialog, useValue: { open: vi.fn() } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(ExpenseClaimsPage);
    return { fixture, getMyRequestsSpy, getClaimForTripOptionalSpy };
  }

  it('filters to Approved and Completed trips, preselects ?tripId, and loads the claim panel', async () => {
    const claimForDelhi: ExpenseClaimDto = {
      id: 88,
      travelRequestId: 11,
      status: ExpenseClaimStatus.Submitted,
      createdAtUtc: '2026-12-13T10:00:00Z',
      submittedAtUtc: '2026-12-13T11:00:00Z',
      expenseItems: [],
    };

    const { fixture, getClaimForTripOptionalSpy } = setup({
      getClaimForTripOptional: (id) => (id === 11 ? of(claimForDelhi) : of(null)),
    });
    fixture.componentRef.setInput('tripId', '11');
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      trips: () => TravelRequestDto[];
      selectedTrip: () => TravelRequestDto | null;
    };

    expect(comp.trips().map((t) => t.id)).toEqual([10, 11]);
    expect(comp.selectedTrip()?.destination).toBe('Delhi');
    expect(getClaimForTripOptionalSpy).toHaveBeenCalledWith(11);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Expense Claim #88');
  });

  it('renders detail skeleton loader while getMyRequests() is pending', async () => {
    const pending$ = new Subject<TravelRequestDto[]>();
    const { fixture } = setup({
      getMyRequests: () => pending$.asObservable(),
    });

    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-skeleton-loader')).not.toBeNull();

    pending$.next([createRequest()]);
    pending$.complete();
    await fixture.whenStable();

    expect(host.querySelector('app-skeleton-loader')).toBeNull();
    expect(host.querySelector('app-expense-claim-panel')).not.toBeNull();
  });

  it('renders ErrorBanner on failure and retries cleanly when Retry Request is clicked', async () => {
    let attempts = 0;
    const { fixture, getMyRequestsSpy } = setup({
      getMyRequests: () => {
        attempts += 1;
        if (attempts === 1) {
          return throwError(() => new HttpErrorResponse({ status: 500 }));
        }
        return of([createRequest({ id: 10, destination: 'Chennai' })]);
      },
    });

    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const banner = host.querySelector('app-error-banner');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toContain('Retry Request');

    (banner?.querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(getMyRequestsSpy).toHaveBeenCalledTimes(2);
    expect(host.querySelector('app-error-banner')).toBeNull();
    expect(host.querySelector('app-expense-claim-panel')).not.toBeNull();
  });

  it('renders empty state when zero eligible trips exist', async () => {
    const { fixture } = setup({
      getMyRequests: () =>
        of([
          createRequest({ id: 1, status: TravelRequestStatus.Draft }),
          createRequest({ id: 2, status: TravelRequestStatus.PendingManagerApproval }),
        ]),
    });

    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-empty-state')).not.toBeNull();
    expect(host.textContent).toContain('No approved trips eligible for expense claims');
  });

  it('updates bound ExpenseClaimPanel and shows Completed status guidance when no claim exists', async () => {
    const { fixture, getClaimForTripOptionalSpy } = setup();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(getClaimForTripOptionalSpy).toHaveBeenCalledWith(10);
    expect(host.querySelector('.status-guidance')).toBeNull();

    const comp = fixture.componentInstance as unknown as {
      onTripChange: (tripId: number) => void;
    };
    comp.onTripChange(11);
    await fixture.whenStable();

    expect(getClaimForTripOptionalSpy).toHaveBeenCalledWith(11);
    const guidance = host.querySelector('.status-guidance');
    expect(guidance).not.toBeNull();
    expect(guidance?.textContent).toContain(
      'New expense claims can only be started while a trip is in Approved status',
    );
  });
});

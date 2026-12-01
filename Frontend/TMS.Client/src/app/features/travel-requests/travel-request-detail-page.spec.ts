import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  FlightClass,
  TravelMode,
  TravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { TravelRequestDto } from './travel-request.models';
import { TravelRequestService } from './travel-request.service';
import { TravelRequestDetailPage } from './travel-request-detail-page';

describe('TravelRequestDetailPage', () => {
  function createRequest(overrides: Partial<TravelRequestDto> = {}): TravelRequestDto {
    return {
      id: 5,
      employeeId: 10,
      destination: 'Bengaluru',
      purpose: 'Architecture Summit',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-01',
      returnDate: '2026-12-04',
      estimatedCost: 24500.5,
      status: TravelRequestStatus.Draft,
      createdAtUtc: '2026-11-25T10:00:00Z',
      submittedAtUtc: null,
      ...overrides,
    };
  }

  function setup(
    getByIdImpl: (id: number) => unknown = (id) => of(createRequest({ id })),
    dialogResult: unknown = undefined,
    submitImpl: (id: number) => unknown = (id) =>
      of(
        createRequest({
          id,
          status: TravelRequestStatus.PendingManagerApproval,
          submittedAtUtc: '2026-11-26T09:00:00Z',
        }),
      ),
  ) {
    const getByIdSpy = vi.fn().mockImplementation(getByIdImpl);
    const submitSpy = vi.fn().mockImplementation(submitImpl);
    const dialogOpenSpy = vi.fn().mockReturnValue({ afterClosed: () => of(dialogResult) });
    const notificationsSpy = { success: vi.fn(), error: vi.fn(), info: vi.fn() };

    TestBed.configureTestingModule({
      imports: [TravelRequestDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: TravelRequestService,
          useValue: { getById: getByIdSpy, submit: submitSpy },
        },
        { provide: MatDialog, useValue: { open: dialogOpenSpy } },
        { provide: NotificationService, useValue: notificationsSpy },
      ],
    });

    const fixture = TestBed.createComponent(TravelRequestDetailPage);
    return { fixture, getByIdSpy, submitSpy, dialogOpenSpy, notificationsSpy };
  }

  it('reacts to :id input transitions via switchMap and updates rendered destination', async () => {
    const { fixture, getByIdSpy } = setup((id) =>
      of(
        createRequest({
          id,
          destination: id === 5 ? 'Bengaluru' : 'Hyderabad',
        }),
      ),
    );

    fixture.componentRef.setInput('id', '5');
    await fixture.whenStable();

    expect(getByIdSpy).toHaveBeenCalledWith(5);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Bengaluru');

    fixture.componentRef.setInput('id', '9');
    await fixture.whenStable();

    expect(getByIdSpy).toHaveBeenCalledWith(9);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Hyderabad');
  });

  it('shows skeleton loader while request is pending and hides it once resolved', async () => {
    const pending$ = new Subject<TravelRequestDto>();
    const { fixture } = setup(() => pending$.asObservable());

    fixture.componentRef.setInput('id', '5');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-skeleton-loader')).not.toBeNull();

    pending$.next(createRequest({ id: 5 }));
    pending$.complete();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-skeleton-loader')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Bengaluru');
  });

  it('shows ErrorBanner on load failure and recovers on retry', async () => {
    let callCount = 0;
    const { fixture, getByIdSpy } = setup((id) => {
      callCount += 1;
      if (callCount === 1) {
        return throwError(() => new HttpErrorResponse({ status: 500 }));
      }
      return of(createRequest({ id, destination: 'Pune' }));
    });

    fixture.componentRef.setInput('id', '5');
    await fixture.whenStable();

    const banner = fixture.nativeElement.querySelector('app-error-banner');
    expect(banner).not.toBeNull();

    const retryBtn = banner.querySelector('button') as HTMLButtonElement;
    retryBtn.click();
    await fixture.whenStable();

    expect(getByIdSpy).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelector('app-error-banner')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pune');
  });

  it('renders 4-stage Approval Stepper states across statuses and terminal banners', async () => {
    const cases: {
      status: TravelRequestStatus;
      expectedStates: ('completed' | 'current' | 'upcoming')[];
      bannerSelector: string | null;
    }[] = [
      {
        status: TravelRequestStatus.Draft,
        expectedStates: ['current', 'upcoming', 'upcoming', 'upcoming'],
        bannerSelector: null,
      },
      {
        status: TravelRequestStatus.PendingManagerApproval,
        expectedStates: ['completed', 'current', 'upcoming', 'upcoming'],
        bannerSelector: null,
      },
      {
        status: TravelRequestStatus.PendingFinanceApproval,
        expectedStates: ['completed', 'completed', 'current', 'upcoming'],
        bannerSelector: null,
      },
      {
        status: TravelRequestStatus.Approved,
        expectedStates: ['completed', 'completed', 'completed', 'completed'],
        bannerSelector: null,
      },
      {
        status: TravelRequestStatus.Completed,
        expectedStates: ['completed', 'completed', 'completed', 'completed'],
        bannerSelector: null,
      },
      {
        status: TravelRequestStatus.Rejected,
        expectedStates: ['completed', 'upcoming', 'upcoming', 'upcoming'],
        bannerSelector: '.terminal-banner--rejected',
      },
      {
        status: TravelRequestStatus.Cancelled,
        expectedStates: ['completed', 'upcoming', 'upcoming', 'upcoming'],
        bannerSelector: '.terminal-banner--cancelled',
      },
    ];

    for (const testCase of cases) {
      TestBed.resetTestingModule();
      const { fixture } = setup(() => of(createRequest({ id: 5, status: testCase.status })));
      fixture.componentRef.setInput('id', '5');
      await fixture.whenStable();

      const steps = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll('.approval-stepper .step-item'),
      );
      expect(steps.length).toBe(4);
      testCase.expectedStates.forEach((state, idx) => {
        expect(steps[idx].classList.contains(`step-item--${state}`)).toBe(true);
      });

      if (testCase.bannerSelector) {
        expect(fixture.nativeElement.querySelector(testCase.bannerSelector)).not.toBeNull();
      } else {
        expect(fixture.nativeElement.querySelector('.terminal-banner')).toBeNull();
      }
    }
  });

  it('renders clean product copy, INR/date formatting, Open in My Trips for Approved/Completed, and Draft submit flow', async () => {
    const { fixture, submitSpy, dialogOpenSpy } = setup(
      () => of(createRequest({ id: 5, status: TravelRequestStatus.Draft })),
      true,
    );
    fixture.componentRef.setInput('id', '5');
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';
    expect(text).not.toContain('API');
    expect(text).not.toContain('endpoint');
    expect(text).not.toContain('not yet exposed');
    expect(text).toContain('₹24,500.50');
    expect(text).toContain('4 days (3 nights)');
    expect(text).toContain('December 1, 2026');

    const submitBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Submit for Approval'),
    ) as HTMLButtonElement;
    submitBtn.click();
    await fixture.whenStable();

    expect(dialogOpenSpy).toHaveBeenCalled();
    expect(submitSpy).toHaveBeenCalledWith(5);

    for (const status of [TravelRequestStatus.Approved, TravelRequestStatus.Completed]) {
      TestBed.resetTestingModule();
      const approvedSetup = setup(() => of(createRequest({ id: 7, status })));
      approvedSetup.fixture.componentRef.setInput('id', '7');
      await approvedSetup.fixture.whenStable();

      const tripLink = Array.from(
        (approvedSetup.fixture.nativeElement as HTMLElement).querySelectorAll('a'),
      ).find((a) => a.textContent?.includes('Open in My Trips'));
      expect(tripLink).toBeTruthy();
    }
  });
});

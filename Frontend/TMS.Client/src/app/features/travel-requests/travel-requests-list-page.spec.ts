import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Sort } from '@angular/material/sort';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { FlightClass, TravelMode, TravelRequestStatus } from '../../shared/models/tms-enums.model';
import { TravelRequestDto } from './travel-request.models';
import { TravelRequestService } from './travel-request.service';
import { TravelRequestsListPage } from './travel-requests-list-page';

describe('TravelRequestsListPage', () => {
  const sampleRequests: TravelRequestDto[] = [
    {
      id: 1,
      employeeId: 10,
      destination: 'London',
      purpose: 'Client QBR',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-01',
      returnDate: '2026-12-04',
      estimatedCost: 1500,
      status: TravelRequestStatus.Draft,
      createdAtUtc: '2026-11-25T10:00:00Z',
      submittedAtUtc: null,
    },
    {
      id: 2,
      employeeId: 10,
      destination: 'Frankfurt',
      purpose: 'Security audit',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Business,
      trainClass: null,
      departureDate: '2026-12-10',
      returnDate: '2026-12-12',
      estimatedCost: 2200,
      status: TravelRequestStatus.Approved,
      createdAtUtc: '2026-11-25T11:00:00Z',
      submittedAtUtc: '2026-11-25T11:05:00Z',
    },
  ];

  const multiPageRequests: TravelRequestDto[] = [
    ...sampleRequests,
    {
      id: 3,
      employeeId: 10,
      destination: 'Zurich',
      purpose: 'Partner review',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-18',
      returnDate: '2026-12-20',
      estimatedCost: 3900,
      status: TravelRequestStatus.Completed,
      createdAtUtc: '2026-11-25T12:00:00Z',
      submittedAtUtc: '2026-11-25T12:05:00Z',
    },
    {
      id: 4,
      employeeId: 10,
      destination: 'Amsterdam',
      purpose: 'Tech summit',
      travelMode: TravelMode.Train,
      flightClass: null,
      trainClass: 3,
      departureDate: '2026-11-28',
      returnDate: '2026-11-30',
      estimatedCost: 850,
      status: TravelRequestStatus.PendingManagerApproval,
      createdAtUtc: '2026-11-24T09:00:00Z',
      submittedAtUtc: '2026-11-24T09:30:00Z',
    },
    {
      id: 5,
      employeeId: 10,
      destination: 'Berlin',
      purpose: 'Board briefing',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Business,
      trainClass: null,
      departureDate: '2026-12-05',
      returnDate: '2026-12-07',
      estimatedCost: 4200,
      status: TravelRequestStatus.PendingFinanceApproval,
      createdAtUtc: '2026-11-25T14:00:00Z',
      submittedAtUtc: '2026-11-25T14:15:00Z',
    },
    {
      id: 6,
      employeeId: 10,
      destination: 'Madrid',
      purpose: 'Regional kick-off',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-22',
      returnDate: '2026-12-24',
      estimatedCost: 1100,
      status: TravelRequestStatus.Rejected,
      createdAtUtc: '2026-11-25T15:00:00Z',
      submittedAtUtc: '2026-11-25T15:10:00Z',
    },
  ];

  function setup(getMyRequestsMock: ReturnType<typeof vi.fn>) {
    TestBed.configureTestingModule({
      imports: [TravelRequestsListPage],
      providers: [
        provideRouter([]),
        {
          provide: TravelRequestService,
          useValue: { getMyRequests: getMyRequestsMock, submit: vi.fn() },
        },
        {
          provide: MatDialog,
          useValue: { open: vi.fn() },
        },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    return TestBed.createComponent(TravelRequestsListPage);
  }

  it('filters requests by search term and status', async () => {
    const fixture = setup(vi.fn().mockReturnValue(of(sampleRequests)));
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      onFilterChange: (f: 'ALL' | TravelRequestStatus) => void;
      onSearchChange: (q: string) => void;
      filteredRequests: () => TravelRequestDto[];
    };

    expect(comp.filteredRequests().length).toBe(2);

    comp.onFilterChange(TravelRequestStatus.Approved);
    expect(comp.filteredRequests().map((r) => r.destination)).toEqual(['Frankfurt']);

    comp.onFilterChange('ALL');
    comp.onSearchChange('London');
    expect(comp.filteredRequests().map((r) => r.id)).toEqual([1]);
  });

  it('sorts filtered requests via MatSort before MatPaginator slicing and resets pageIndex', async () => {
    const fixture = setup(vi.fn().mockReturnValue(of(multiPageRequests)));
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      onPageChange: (e: { pageIndex: number; pageSize: number; length: number }) => void;
      onSortChange: (sort: Sort) => void;
      pageIndex: () => number;
      pagedRequests: () => TravelRequestDto[];
    };

    comp.onPageChange({ pageIndex: 1, pageSize: 5, length: 6 });
    expect(comp.pageIndex()).toBe(1);
    expect(comp.pagedRequests().map((r) => r.id)).toEqual([6]);

    comp.onSortChange({ active: 'estimatedCost', direction: 'desc' });
    expect(comp.pageIndex()).toBe(0);
    expect(comp.pagedRequests().map((r) => r.estimatedCost)).toEqual([4200, 3900, 2200, 1500, 1100]);

    comp.onSortChange({ active: 'estimatedCost', direction: 'asc' });
    expect(comp.pagedRequests().map((r) => r.estimatedCost)).toEqual([850, 1100, 1500, 2200, 3900]);

    comp.onSortChange({ active: 'destination', direction: 'asc' });
    expect(comp.pagedRequests().map((r) => r.destination)).toEqual([
      'Amsterdam',
      'Berlin',
      'Frankfurt',
      'London',
      'Madrid',
    ]);

    comp.onSortChange({ active: 'dates', direction: 'asc' });
    expect(comp.pagedRequests().map((r) => r.departureDate)).toEqual([
      '2026-11-28',
      '2026-12-01',
      '2026-12-05',
      '2026-12-10',
      '2026-12-18',
    ]);
  });

  it('renders parseDateOnly dates and tabular INR amounts', async () => {
    const fixture = setup(vi.fn().mockReturnValue(of(sampleRequests)));
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Dec 1, 2026');
    expect(text).toContain('Dec 4, 2026');
    expect(text).toContain('₹1,500.00');

    const tabularElements = (fixture.nativeElement as HTMLElement).querySelectorAll('.tms-tabular');
    expect(tabularElements.length).toBeGreaterThanOrEqual(4);
  });

  it('shows SkeletonLoader while loading and recovers via ErrorBanner retry', async () => {
    const pending$ = new Subject<TravelRequestDto[]>();
    const getMyRequestsMock = vi
      .fn()
      .mockReturnValueOnce(pending$)
      .mockReturnValueOnce(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 500,
              error: { detail: 'Temporary server outage.' },
            }),
        ),
      )
      .mockReturnValueOnce(of(sampleRequests));

    const fixture = setup(getMyRequestsMock);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-skeleton-loader')).not.toBeNull();

    pending$.next(sampleRequests);
    pending$.complete();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('app-skeleton-loader')).toBeNull();

    const comp = fixture.componentInstance as unknown as { loadRequests: () => void };
    comp.loadRequests();
    await fixture.whenStable();
    fixture.detectChanges();

    const errorBanner = el.querySelector('app-error-banner');
    expect(errorBanner).not.toBeNull();
    expect(errorBanner?.textContent).toContain('Temporary server outage.');

    const retryBtn = errorBanner?.querySelector('button') as HTMLButtonElement | null;
    expect(retryBtn).not.toBeNull();
    retryBtn?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.querySelector('app-error-banner')).toBeNull();
    expect(el.textContent).toContain('London');
  });

  it('renders Submit Request, Open Expenses for Approved/Completed, and clears search via clear button', async () => {
    const fixture = setup(vi.fn().mockReturnValue(of(multiPageRequests)));
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';
    expect(text).toContain('Submit Request');
    expect(text).toContain('Open Expenses');

    const openExpenseLinks = Array.from(el.querySelectorAll('a')).filter((a) =>
      a.textContent?.includes('Open Expenses'),
    );
    expect(openExpenseLinks.length).toBe(2);

    const comp = fixture.componentInstance as unknown as {
      onSearchChange: (q: string) => void;
      searchTerm: () => string;
      filteredRequests: () => TravelRequestDto[];
    };

    comp.onSearchChange('London');
    fixture.detectChanges();
    expect(comp.filteredRequests().length).toBe(1);

    const clearBtn = el.querySelector('button[aria-label="Clear search"]') as HTMLButtonElement;
    expect(clearBtn).not.toBeNull();
    clearBtn.click();
    fixture.detectChanges();

    expect(comp.searchTerm()).toBe('');
    expect(comp.filteredRequests().length).toBe(6);
  });
});

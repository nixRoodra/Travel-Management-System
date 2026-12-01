import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  FlightClass,
  TravelMode,
  TravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { ExpenseClaimService } from '../expense-claims/expense-claim.service';
import { TravelActivityService } from '../my-trips/travel-activity.service';
import { TravelRequestDto } from '../travel-requests/travel-request.models';
import { TravelRequestService } from '../travel-requests/travel-request.service';
import { ItineraryPage } from './itinerary-page';

describe('ItineraryPage', () => {
  const sampleTrips: TravelRequestDto[] = [
    {
      id: 2,
      employeeId: 10,
      destination: 'Bengaluru',
      purpose: 'Architecture Review',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-05',
      returnDate: '2026-12-08',
      estimatedCost: 15000,
      status: TravelRequestStatus.Approved,
      createdAtUtc: '2026-11-25T10:00:00Z',
      submittedAtUtc: '2026-11-25T10:15:00Z',
    },
  ];

  it('loads approved trips with selector-bar on top and renders Itinerary Management workspace', async () => {
    TestBed.configureTestingModule({
      imports: [ItineraryPage],
      providers: [
        provideRouter([]),
        { provide: TravelRequestService, useValue: { getMyRequests: () => of(sampleTrips) } },
        { provide: ExpenseClaimService, useValue: { getClaimForTripOptional: () => of(null) } },
        { provide: TravelActivityService, useValue: { getForTrip: () => of([]) } },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });

    const fixture = TestBed.createComponent(ItineraryPage);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.tms-card.selector-bar')).not.toBeNull();
    expect(host.querySelector('.workspace-body')).not.toBeNull();
    expect(host.textContent).toContain('Bengaluru');
    expect(host.textContent).toContain('Itinerary Management');
  });
});

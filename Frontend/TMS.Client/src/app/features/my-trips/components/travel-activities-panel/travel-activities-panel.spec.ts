import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../../core/services/notification.service';
import { TravelRequestStatus } from '../../../../shared/models/tms-enums.model';
import { ExpenseClaimService } from '../../../expense-claims/expense-claim.service';
import { TravelActivityDto } from '../../travel-activity.models';
import { TravelActivityService } from '../../travel-activity.service';
import { TravelActivitiesPanel } from './travel-activities-panel';

describe('TravelActivitiesPanel', () => {
  const sampleActivities: TravelActivityDto[] = [
    {
      id: 2,
      travelRequestId: 10,
      title: 'Client Lunch',
      description: 'Project kickoff',
      location: 'Downtown Cafe',
      startDateTime: '2026-12-06T12:30:00',
      endDateTime: '2026-12-06T14:00:00',
      createdAtUtc: '2026-12-01T10:00:00Z',
      expenseItemId: null,
    },
    {
      id: 1,
      travelRequestId: 10,
      title: 'Morning Flight',
      description: null,
      location: 'Airport T2',
      startDateTime: '2026-12-06T07:00:00',
      endDateTime: '2026-12-06T09:30:00',
      createdAtUtc: '2026-12-01T09:00:00Z',
      expenseItemId: null,
    },
  ];

  it('sorts activities chronologically by startDateTime', async () => {
    TestBed.configureTestingModule({
      imports: [TravelActivitiesPanel],
      providers: [
        {
          provide: TravelActivityService,
          useValue: {
            getForTrip: () => of(sampleActivities),
          },
        },
        {
          provide: ExpenseClaimService,
          useValue: {
            createClaim: vi.fn(),
            addItem: vi.fn(),
            updateItem: vi.fn(),
          },
        },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(TravelActivitiesPanel);
    fixture.componentRef.setInput('travelRequestId', 10);
    fixture.componentRef.setInput('tripStatus', TravelRequestStatus.Approved);
    fixture.componentRef.setInput('departureDate', '2026-12-05');
    fixture.componentRef.setInput('returnDate', '2026-12-08');
    await fixture.whenStable();

    const titles = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.activity-title'),
    ).map((el) => el.textContent?.trim());

    expect(titles).toEqual(['Morning Flight', 'Client Lunch']);
  });
});

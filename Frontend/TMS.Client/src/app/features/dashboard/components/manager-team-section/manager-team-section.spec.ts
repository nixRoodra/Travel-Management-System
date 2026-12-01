import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TravelApprovalItemDto } from '../../../../shared/models/travel-approval.model';
import {
  ApprovalStatus,
  ApprovalType,
  FlightClass,
  TravelMode,
  TravelRequestStatus,
} from '../../../../shared/models/tms-enums.model';
import { ManagerTeamSection } from './manager-team-section';

function createApprovalItem(
  id: number,
  overrides: Partial<TravelApprovalItemDto> = {},
): TravelApprovalItemDto {
  return {
    id,
    travelRequestId: 500 + id,
    approvalType: ApprovalType.Manager,
    approvalStatus: ApprovalStatus.Pending,
    comments: null,
    createdAtUtc: '2026-12-01T08:00:00Z',
    actionDateUtc: null,
    employeeName: `Employee ${id}`,
    employeeCode: `EMP-00${id}`,
    travelRequest: {
      id: 500 + id,
      employeeId: 100 + id,
      destination: `City ${id}`,
      purpose: `Client workshop ${id}`,
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: '2026-12-10',
      returnDate: '2026-12-14',
      estimatedCost: 25000 * id,
      status: TravelRequestStatus.PendingManagerApproval,
      createdAtUtc: '2026-11-30T10:00:00Z',
      submittedAtUtc: '2026-11-30T10:15:00Z',
    },
    ...overrides,
  };
}

describe('ManagerTeamSection', () => {
  async function setup(
    pendingApprovals: readonly TravelApprovalItemDto[],
    historyApprovals: readonly TravelApprovalItemDto[] = [],
    isCompact = false,
  ) {
    TestBed.configureTestingModule({
      imports: [ManagerTeamSection],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(ManagerTeamSection);
    fixture.componentRef.setInput('pendingApprovals', pendingApprovals);
    fixture.componentRef.setInput('historyApprovals', historyApprovals);
    fixture.componentRef.setInput('isCompact', isCompact);
    await fixture.whenStable();
    return fixture;
  }

  it('renders live team KPI totals, Action needed delta, and formatted INR budget', async () => {
    const pending = [
      createApprovalItem(1, {
        employeeName: 'Aarav Mehta',
        employeeCode: 'EMP-101',
        travelRequest: {
          ...createApprovalItem(1).travelRequest,
          destination: 'Bengaluru',
          purpose: 'Architecture sync',
          estimatedCost: 45000,
        },
      }),
      createApprovalItem(2, {
        employeeName: 'Diya Nair',
        employeeCode: 'EMP-102',
        travelRequest: {
          ...createApprovalItem(2).travelRequest,
          destination: 'Mumbai',
          estimatedCost: 80000,
        },
      }),
    ];
    const history = [
      createApprovalItem(10, { approvalStatus: ApprovalStatus.Approved }),
      createApprovalItem(11, { approvalStatus: ApprovalStatus.Rejected }),
      createApprovalItem(12, { approvalStatus: ApprovalStatus.Approved }),
    ];

    const fixture = await setup(pending, history);
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Team Approvals Overview');
    expect(text).toContain('Pending Team Requests');
    expect(text).toContain('Action needed');
    expect(text).toContain('Pending Team Budget');
    expect(text).toContain('₹1,25,000.00');
    expect(text).toContain('Completed Team Reviews');
    expect(text).toContain('3');

    const kpiLinks = Array.from(el.querySelectorAll('app-kpi-card a')).map((a) =>
      a.getAttribute('href'),
    );
    expect(kpiLinks).toEqual([
      '/manager/approvals',
      '/manager/approvals',
      '/manager/approvals',
    ]);
  });

  it('renders at most 5 pending approval preview rows with PendingManagerApproval chip, Review links, and parsed DateOnly dates', async () => {
    const pending = Array.from({ length: 7 }, (_, index) =>
      createApprovalItem(index + 1, {
        employeeName: `Member ${index + 1}`,
        employeeCode: `EMP-20${index + 1}`,
        travelRequest: {
          ...createApprovalItem(index + 1).travelRequest,
          destination: `Destination ${index + 1}`,
          departureDate: '2026-12-01',
          returnDate: '2026-12-06',
          estimatedCost: 15000,
        },
      }),
    );

    const fixture = await setup(pending, []);
    const el = fixture.nativeElement as HTMLElement;
    const rows = el.querySelectorAll('tbody tr.mat-mdc-row');

    expect(rows.length).toBe(5);

    const text = el.textContent ?? '';
    expect(text).toContain('Member 1');
    expect(text).toContain('EMP-201');
    expect(text).toContain('Destination 1');
    expect(text).toContain('Pending Manager Approval');
    expect(text).toContain('Review Queue');
    expect(text).not.toContain('Member 6');
    expect(text).not.toContain('Member 7');

    // Verify parseDateOnly renders Dec 1, 2026 (not Nov 30 due to UTC shift)
    expect(text).toContain('Dec 1, 2026');
    expect(text).toContain('Dec 6, 2026');

    const reviewLinks = Array.from(el.querySelectorAll('a.row-action-link'));
    expect(reviewLinks.length).toBe(5);
    expect(reviewLinks[0].textContent?.trim()).toBe('Review');
    expect(reviewLinks[0].getAttribute('href')).toBe('/manager/approvals');
  });

  it('renders All clear delta and empty state when there are no pending team approvals', async () => {
    const history = [createApprovalItem(21, { approvalStatus: ApprovalStatus.Approved })];
    const fixture = await setup([], history, true);
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('All clear');
    expect(text).toContain('₹0.00');
    expect(text).toContain('All team requests reviewed');
    expect(text).toContain('View Approval History');
    expect(el.querySelectorAll('tbody tr.mat-mdc-row').length).toBe(0);
    expect(el.querySelectorAll('.kpi-card--compact').length).toBe(3);
  });
});

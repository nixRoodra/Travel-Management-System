import { TestBed } from '@angular/core/testing';
import { PageEvent } from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import {
  ApprovalStatus,
  ApprovalType,
  FlightClass,
  TravelMode,
  TravelRequestStatus,
} from '../../models/tms-enums.model';
import { TravelApprovalItemDto } from '../../models/travel-approval.model';
import { TravelApprovalsQueue } from './travel-approvals-queue';

describe('TravelApprovalsQueue', () => {
  function createItem(
    overrides: Partial<TravelApprovalItemDto> & {
      destination?: string;
      estimatedCost?: number;
      departureDate?: string;
    } = {},
  ): TravelApprovalItemDto {
    const id = overrides.id ?? 1;
    const travelRequestId = overrides.travelRequestId ?? id * 10;
    return {
      id,
      travelRequestId,
      approvalType: overrides.approvalType ?? ApprovalType.Manager,
      approvalStatus: overrides.approvalStatus ?? ApprovalStatus.Pending,
      comments: overrides.comments ?? null,
      createdAtUtc: overrides.createdAtUtc ?? '2026-11-25T09:00:00Z',
      actionDateUtc: overrides.actionDateUtc ?? null,
      employeeName: overrides.employeeName ?? 'Jane Doe',
      employeeCode: overrides.employeeCode ?? 'EMP-102',
      travelRequest: {
        id: travelRequestId,
        employeeId: 10,
        destination: overrides.destination ?? 'London',
        purpose: 'Client Workshop',
        travelMode: TravelMode.Flight,
        flightClass: FlightClass.Economy,
        trainClass: null,
        departureDate: overrides.departureDate ?? '2026-12-01',
        returnDate: '2026-12-04',
        estimatedCost: overrides.estimatedCost ?? 16000,
        status: TravelRequestStatus.PendingManagerApproval,
        createdAtUtc: '2026-11-25T08:00:00Z',
        submittedAtUtc: '2026-11-25T09:00:00Z',
      },
    };
  }

  const pendingItems: TravelApprovalItemDto[] = [
    createItem({
      id: 1,
      travelRequestId: 11,
      employeeName: 'Zara Khan',
      employeeCode: 'EMP-101',
      destination: 'Mumbai',
      estimatedCost: 12000,
      departureDate: '2026-12-05',
    }),
    createItem({
      id: 2,
      travelRequestId: 12,
      employeeName: 'Aarav Mehta',
      employeeCode: 'EMP-102',
      destination: 'Bengaluru',
      estimatedCost: 45000,
      departureDate: '2026-12-02',
    }),
  ];

  const historyItems: TravelApprovalItemDto[] = [
    createItem({
      id: 3,
      travelRequestId: 21,
      employeeName: 'Priya Nair',
      employeeCode: 'EMP-201',
      destination: 'Delhi',
      estimatedCost: 18500,
      approvalStatus: ApprovalStatus.Approved,
      actionDateUtc: '2026-11-26T10:30:00Z',
      comments: 'Approved for QBR',
    }),
    createItem({
      id: 4,
      travelRequestId: 22,
      employeeName: 'Kabir Rao',
      employeeCode: 'EMP-202',
      destination: 'Chennai',
      estimatedCost: 9200,
      approvalStatus: ApprovalStatus.Rejected,
      actionDateUtc: '2026-11-24T15:00:00Z',
      comments: 'Exceeds travel cap',
    }),
  ];

  function setup(options: {
    pending?: TravelApprovalItemDto[];
    history?: TravelApprovalItemDto[];
    isLoading?: boolean;
    errorMessage?: string | null;
    actingRequestId?: number | null;
  } = {}) {
    TestBed.configureTestingModule({
      imports: [TravelApprovalsQueue],
    });

    const fixture = TestBed.createComponent(TravelApprovalsQueue);
    fixture.componentRef.setInput('pending', options.pending ?? pendingItems);
    fixture.componentRef.setInput('history', options.history ?? historyItems);
    fixture.componentRef.setInput('isLoading', options.isLoading ?? false);
    fixture.componentRef.setInput('errorMessage', options.errorMessage ?? null);
    fixture.componentRef.setInput('actingRequestId', options.actingRequestId ?? null);
    return fixture;
  }

  it('renders skeleton loader while isLoading is true', async () => {
    const fixture = setup({ isLoading: true });
    await fixture.whenStable();

    const skeleton = fixture.nativeElement.querySelector('app-skeleton-loader');
    expect(skeleton).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.approvals-card')).toBeNull();
  });

  it('renders error banner and emits retry when Retry Request is clicked', async () => {
    const fixture = setup({ errorMessage: 'Service unavailable.' });
    const retrySpy = vi.fn();
    fixture.componentInstance.retry.subscribe(retrySpy);
    await fixture.whenStable();

    const banner = fixture.nativeElement.querySelector('app-error-banner');
    expect(banner).toBeTruthy();
    expect(banner.textContent).toContain('Service unavailable.');

    const retryBtn = banner.querySelector('button') as HTMLButtonElement;
    retryBtn.click();
    expect(retrySpy).toHaveBeenCalledTimes(1);
  });

  it('keeps Pending and History sort and pagination state independent', async () => {
    const fixture = setup();
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      sortedPending: () => TravelApprovalItemDto[];
      sortedHistory: () => TravelApprovalItemDto[];
      pendingPageIndex: () => number;
      historyPageIndex: () => number;
      historySortState: () => Sort;
      onPendingSortChange: (sort: Sort) => void;
      onPendingPageChange: (event: PageEvent) => void;
      onHistoryPageChange: (event: PageEvent) => void;
    };

    comp.onPendingPageChange({ pageIndex: 1, pageSize: 5, length: 2 });
    comp.onHistoryPageChange({ pageIndex: 2, pageSize: 5, length: 2 });
    expect(comp.pendingPageIndex()).toBe(1);
    expect(comp.historyPageIndex()).toBe(2);

    comp.onPendingSortChange({ active: 'estimatedCost', direction: 'desc' });
    expect(comp.pendingPageIndex()).toBe(0);
    expect(comp.historyPageIndex()).toBe(2);
    expect(comp.historySortState()).toEqual({ active: '', direction: '' });
    expect(comp.sortedPending().map((item) => item.employeeName)).toEqual([
      'Aarav Mehta',
      'Zara Khan',
    ]);
    expect(comp.sortedHistory().map((item) => item.employeeName)).toEqual([
      'Priya Nair',
      'Kabir Rao',
    ]);
  });

  it('resets both Pending and History page indices on search and filters items', async () => {
    const fixture = setup();
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      filteredPending: () => TravelApprovalItemDto[];
      filteredHistory: () => TravelApprovalItemDto[];
      pendingPageIndex: () => number;
      historyPageIndex: () => number;
      onPendingPageChange: (event: PageEvent) => void;
      onHistoryPageChange: (event: PageEvent) => void;
      onSearchChange: (value: string) => void;
      clearSearch: () => void;
    };

    comp.onPendingPageChange({ pageIndex: 1, pageSize: 5, length: 2 });
    comp.onHistoryPageChange({ pageIndex: 1, pageSize: 5, length: 2 });

    comp.onSearchChange('Aarav');
    expect(comp.pendingPageIndex()).toBe(0);
    expect(comp.historyPageIndex()).toBe(0);
    expect(comp.filteredPending()).toHaveLength(1);
    expect(comp.filteredHistory()).toHaveLength(0);

    comp.clearSearch();
    expect(comp.filteredPending()).toHaveLength(2);
    expect(comp.filteredHistory()).toHaveLength(2);
  });

  it('emits approveClicked and rejectClicked for pending rows', async () => {
    const fixture = setup();
    const approveSpy = vi.fn();
    const rejectSpy = vi.fn();
    fixture.componentInstance.approveClicked.subscribe(approveSpy);
    fixture.componentInstance.rejectClicked.subscribe(rejectSpy);
    await fixture.whenStable();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const approveBtn = buttons.find((btn) => btn.textContent?.trim() === 'Approve');
    const rejectBtn = buttons.find((btn) => btn.textContent?.trim() === 'Reject');

    expect(approveBtn).toBeTruthy();
    expect(rejectBtn).toBeTruthy();

    approveBtn!.click();
    rejectBtn!.click();

    expect(approveSpy).toHaveBeenCalledWith(pendingItems[0]);
    expect(rejectSpy).toHaveBeenCalledWith(pendingItems[0]);
  });
});

import { HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Subject, of, throwError } from 'rxjs';
import { NotificationService } from '../../../../core/services/notification.service';
import { ExpenseClaimStatus, TravelRequestStatus } from '../../../../shared/models/tms-enums.model';
import { ExpenseClaimDto, ExpenseItemDto } from '../../expense-claim.models';
import { ExpenseClaimService } from '../../expense-claim.service';
import { ExpenseClaimPanel } from './expense-claim-panel';

describe('ExpenseClaimPanel', () => {
  const sampleClaim: ExpenseClaimDto = {
    id: 21,
    travelRequestId: 5,
    status: ExpenseClaimStatus.Draft,
    createdAtUtc: '2026-11-25T10:00:00Z',
    submittedAtUtc: null,
    expenseItems: [
      {
        id: 1,
        expenseDate: '2026-12-01',
        description: 'Airport Taxi',
        amount: 45,
        receipts: [
          { id: 10, fileName: 'taxi-1.pdf', uploadedAtUtc: '2026-11-25T10:05:00Z' },
          { id: 11, fileName: 'taxi-2.png', uploadedAtUtc: '2026-11-25T10:06:00Z' },
        ],
      },
      {
        id: 2,
        expenseDate: '2026-12-01',
        description: 'Hotel Night 1',
        amount: 180,
        receipts: [],
      },
      {
        id: 3,
        expenseDate: '2026-12-02',
        description: 'Dinner',
        amount: 55,
        receipts: [],
      },
    ],
  };

  function setup(
    claim: ExpenseClaimDto | null = sampleClaim,
    dialogResult: unknown = undefined,
    refreshedClaim: ExpenseClaimDto | null = claim,
    tripStatus: TravelRequestStatus = TravelRequestStatus.Approved,
    getOptionalImpl?: (tripId: number) => unknown,
    downloadReceiptImpl?: (tripId: number, itemId: number, receiptId: number) => unknown,
  ) {
    const createClaimSpy = vi.fn().mockReturnValue(of({ ...sampleClaim, expenseItems: [] }));
    const getClaimForTripSpy = vi.fn().mockReturnValue(of(refreshedClaim));
    const getClaimForTripOptionalSpy = vi
      .fn()
      .mockImplementation(getOptionalImpl ?? (() => of(claim)));
    const updateItemSpy = vi.fn().mockImplementation((_tripId, itemId, payload) =>
      of({ id: itemId, ...payload, receipts: [] } as ExpenseItemDto),
    );
    const deleteItemSpy = vi.fn().mockReturnValue(of(void 0));
    const deleteReceiptSpy = vi.fn().mockReturnValue(of(void 0));
    const downloadReceiptSpy = vi
      .fn()
      .mockImplementation(
        downloadReceiptImpl ??
          (() => of(new HttpResponse({ body: new Blob(['pdf'], { type: 'application/pdf' }) }))),
      );
    const dialogOpenSpy = vi.fn().mockReturnValue({ afterClosed: () => of(dialogResult) });

    TestBed.configureTestingModule({
      imports: [ExpenseClaimPanel],
      providers: [
        {
          provide: ExpenseClaimService,
          useValue: {
            getClaimForTrip: getClaimForTripSpy,
            getClaimForTripOptional: getClaimForTripOptionalSpy,
            createClaim: createClaimSpy,
            updateItem: updateItemSpy,
            deleteItem: deleteItemSpy,
            deleteReceipt: deleteReceiptSpy,
            downloadReceipt: downloadReceiptSpy,
          },
        },
        { provide: MatDialog, useValue: { open: dialogOpenSpy } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(ExpenseClaimPanel);
    fixture.componentRef.setInput('travelRequestId', 5);
    fixture.componentRef.setInput('tripStatus', tripStatus);
    return {
      fixture,
      createClaimSpy,
      getClaimForTripSpy,
      getClaimForTripOptionalSpy,
      updateItemSpy,
      deleteItemSpy,
      deleteReceiptSpy,
      downloadReceiptSpy,
      dialogOpenSpy,
    };
  }

  it('computes overall total and daily totals from expense items', async () => {
    const { fixture } = setup(sampleClaim);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      overallTotal: () => number;
      dailySummaries: () => { date: string; total: number; count: number }[];
    };

    expect(comp.overallTotal()).toBe(280);
    expect(comp.dailySummaries()).toEqual([
      { date: '2026-12-01', total: 225, count: 2 },
      { date: '2026-12-02', total: 55, count: 1 },
    ]);
  });

  it('renders the 4-KPI summary strip and Daily Spend Breakdown', async () => {
    const { fixture } = setup(sampleClaim);
    await fixture.whenStable();

    const kpiCards = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-kpi-card'),
    );
    expect(kpiCards.length).toBe(4);
    const kpiText = kpiCards.map((c) => c.textContent ?? '').join(' | ');
    expect(kpiText).toContain('Total Claimed');
    expect(kpiText).toContain('₹280.00');
    expect(kpiText).toContain('Receipt Count');
    expect(kpiText).toContain('2');
    expect(kpiText).toContain('Expense Items');
    expect(kpiText).toContain('3');
    expect(kpiText).toContain('Claim Status');
    expect(kpiText).toContain('Draft');

    const breakdownText =
      (fixture.nativeElement as HTMLElement).querySelector('.daily-breakdown-card')?.textContent ??
      '';
    expect(breakdownText).toContain('Daily Spend Breakdown');
    expect(breakdownText).toContain('₹225.00');
    expect(breakdownText).toContain('(2)');
  });

  it('offers Start Expense Claim when no claim exists for an Approved trip', async () => {
    const { fixture, createClaimSpy } = setup(null);
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toContain('Start Expense Claim');
    button.click();

    expect(createClaimSpy).toHaveBeenCalledWith(5);
  });

  it('displays clear status rule copy when trip is Completed without a claim', async () => {
    const { fixture } = setup(null, undefined, null, TravelRequestStatus.Completed);
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(
      'This trip is marked Completed. New expense claims can only be started while a trip is in Approved status.',
    );
  });

  it('shows skeleton loader while pending and ErrorBanner retry recovery on failure', async () => {
    const pending$ = new Subject<ExpenseClaimDto | null>();
    let attempt = 0;
    const { fixture, getClaimForTripOptionalSpy } = setup(
      sampleClaim,
      undefined,
      sampleClaim,
      TravelRequestStatus.Approved,
      () => {
        attempt += 1;
        if (attempt === 1) {
          return pending$.asObservable();
        }
        if (attempt === 2) {
          return throwError(() => new HttpErrorResponse({ status: 500 }));
        }
        return of(sampleClaim);
      },
    );

    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-skeleton-loader')).not.toBeNull();

    pending$.next(sampleClaim);
    pending$.complete();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-skeleton-loader')).toBeNull();

    fixture.componentRef.setInput('travelRequestId', 9);
    await fixture.whenStable();

    const banner = fixture.nativeElement.querySelector('app-error-banner');
    expect(banner).not.toBeNull();
    (banner.querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(getClaimForTripOptionalSpy).toHaveBeenCalledTimes(3);
    expect(fixture.nativeElement.querySelector('app-error-banner')).toBeNull();
  });

  it('tracks per-receipt loading spinner and disables duplicate clicks during preview/download', async () => {
    const view$ = new Subject<HttpResponse<Blob>>();
    const download$ = new Subject<HttpResponse<Blob>>();
    let callIdx = 0;
    const { fixture, downloadReceiptSpy } = setup(
      sampleClaim,
      undefined,
      sampleClaim,
      TravelRequestStatus.Approved,
      undefined,
      () => {
        callIdx += 1;
        return callIdx === 1 ? view$.asObservable() : download$.asObservable();
      },
    );
    await fixture.whenStable();

    const viewButtons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button[aria-label="View receipt"]'),
    ) as HTMLButtonElement[];
    const downloadButtons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll(
        'button[aria-label="Download receipt"]',
      ),
    ) as HTMLButtonElement[];

    viewButtons[0].click();
    fixture.detectChanges();
    expect(viewButtons[0].disabled).toBe(true);
    expect(viewButtons[0].querySelector('mat-spinner')).not.toBeNull();
    expect(viewButtons[1].disabled).toBe(false);

    viewButtons[0].click();
    expect(downloadReceiptSpy).toHaveBeenCalledTimes(1);

    view$.next(new HttpResponse({ body: new Blob(['ok'], { type: 'application/pdf' }) }));
    view$.complete();
    await fixture.whenStable();
    expect(viewButtons[0].disabled).toBe(false);
    expect(viewButtons[0].querySelector('mat-spinner')).toBeNull();

    downloadButtons[0].click();
    fixture.detectChanges();
    expect(downloadButtons[0].disabled).toBe(true);
    expect(downloadButtons[0].querySelector('mat-spinner')).not.toBeNull();

    download$.error(new HttpErrorResponse({ status: 500 }));
    await fixture.whenStable();
    expect(downloadButtons[0].disabled).toBe(false);
    expect(downloadButtons[0].querySelector('mat-spinner')).toBeNull();
  });

  it('edits an expense item and refreshes claim data', async () => {
    const updatedClaim: ExpenseClaimDto = {
      ...sampleClaim,
      expenseItems: sampleClaim.expenseItems.map((it) =>
        it.id === 1 ? { ...it, description: 'Cab to Airport', amount: 120 } : it,
      ),
    };
    const { fixture, updateItemSpy, getClaimForTripSpy, dialogOpenSpy } = setup(
      sampleClaim,
      { expenseDate: '2026-12-01', description: 'Cab to Airport', amount: 120 },
      updatedClaim,
    );
    await fixture.whenStable();

    const editBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Edit expense item"]',
    ) as HTMLButtonElement;
    editBtn.click();

    expect(dialogOpenSpy).toHaveBeenCalled();
    expect(updateItemSpy).toHaveBeenCalledWith(5, 1, {
      expenseDate: '2026-12-01',
      description: 'Cab to Airport',
      amount: 120,
    });
    expect(getClaimForTripSpy).toHaveBeenCalledWith(5);
  });

  it('confirms deletion of an expense item with associated receipts warning and Keep Item cancel label', async () => {
    const afterDeleteClaim: ExpenseClaimDto = {
      ...sampleClaim,
      expenseItems: sampleClaim.expenseItems.filter((it) => it.id !== 1),
    };
    const { fixture, deleteItemSpy, getClaimForTripSpy, dialogOpenSpy } = setup(
      sampleClaim,
      true,
      afterDeleteClaim,
    );
    await fixture.whenStable();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete expense item"]',
    ) as HTMLButtonElement;
    deleteBtn.click();

    const dialogConfig = dialogOpenSpy.mock.calls[0][1] as {
      data: { message: string; confirmLabel: string; cancelLabel: string };
    };
    expect(dialogConfig.data.message).toContain('2 associated receipt(s) will also be');
    expect(dialogConfig.data.confirmLabel).toBe('Delete Item');
    expect(dialogConfig.data.cancelLabel).toBe('Keep Item');
    expect(deleteItemSpy).toHaveBeenCalledWith(5, 1);
    expect(getClaimForTripSpy).toHaveBeenCalledWith(5);
  });

  it('deletes an individual receipt with Keep Receipt cancel label without removing the parent item or sibling receipts', async () => {
    const afterReceiptDeleteClaim: ExpenseClaimDto = {
      ...sampleClaim,
      expenseItems: sampleClaim.expenseItems.map((it) =>
        it.id === 1
          ? { ...it, receipts: it.receipts.filter((r) => r.id !== 10) }
          : it,
      ),
    };
    const { fixture, deleteReceiptSpy, getClaimForTripSpy, dialogOpenSpy } = setup(
      sampleClaim,
      true,
      afterReceiptDeleteClaim,
    );
    await fixture.whenStable();

    const deleteReceiptBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete receipt taxi-1.pdf"]',
    ) as HTMLButtonElement;
    expect(deleteReceiptBtn).not.toBeNull();
    deleteReceiptBtn.click();
    await fixture.whenStable();

    const dialogConfig = dialogOpenSpy.mock.calls[0][1] as {
      data: { confirmLabel: string; cancelLabel: string };
    };
    expect(dialogConfig.data.confirmLabel).toBe('Delete Receipt');
    expect(dialogConfig.data.cancelLabel).toBe('Keep Receipt');
    expect(deleteReceiptSpy).toHaveBeenCalledWith(5, 1, 10);
    expect(getClaimForTripSpy).toHaveBeenCalledWith(5);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Airport Taxi');
    expect(text).toContain('taxi-2.png');
    expect(text).not.toContain('taxi-1.pdf');
  });

  it('hides edit, delete, and upload actions when claim is Submitted', async () => {
    const submittedClaim: ExpenseClaimDto = {
      ...sampleClaim,
      status: ExpenseClaimStatus.Submitted,
    };
    const { fixture } = setup(submittedClaim);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('button[aria-label="Edit expense item"]')).toBeNull();
    expect(el.querySelector('button[aria-label="Delete expense item"]')).toBeNull();
    expect(el.querySelector('button[aria-label="Delete receipt taxi-1.pdf"]')).toBeNull();
    expect(el.querySelector('input[type="file"]')).toBeNull();
    expect(el.querySelector('button[aria-label="View receipt"]')).not.toBeNull();
  });
});

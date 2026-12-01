import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ReimbursementStatus } from '../../shared/models/tms-enums.model';
import { ReimbursementDetailDto } from './finance-reimbursements.models';
import { FinanceReimbursementDetailPage } from './finance-reimbursement-detail-page';
import { FinanceReimbursementsService } from './finance-reimbursements.service';

describe('FinanceReimbursementDetailPage', () => {
  function createDetail(id: number, status = ReimbursementStatus.PendingPayment): ReimbursementDetailDto {
    return {
      reimbursementId: id,
      expenseClaimId: 20 + id,
      amount: 1250.5,
      status,
      createdAtUtc: '2026-11-24T12:00:00Z',
      paidAtUtc: status === ReimbursementStatus.Paid ? '2026-11-25T09:00:00Z' : null,
      paymentReference: status === ReimbursementStatus.Paid ? 'UTR-1002' : null,
      paidByEmployeeName: status === ReimbursementStatus.Paid ? 'Finance Ops' : null,
      employeeName: 'Jane Doe',
      employeeCode: 'EMP-102',
      destination: 'London',
      purpose: 'Client Workshop',
    };
  }

  it('reacts to route :id changes by fetching the new reimbursement detail', async () => {
    const getById = vi.fn((id: number) => of(createDetail(id)));

    TestBed.configureTestingModule({
      imports: [FinanceReimbursementDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: FinanceReimbursementsService,
          useValue: { getById, recordPayment: vi.fn() },
        },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(FinanceReimbursementDetailPage);
    fixture.componentRef.setInput('id', '4');
    await fixture.whenStable();

    expect(getById).toHaveBeenCalledTimes(1);
    expect(getById).toHaveBeenCalledWith(4);
    expect(fixture.nativeElement.textContent).toContain('Reimbursement #4');

    fixture.componentRef.setInput('id', '5');
    await fixture.whenStable();

    expect(getById).toHaveBeenCalledTimes(2);
    expect(getById).toHaveBeenLastCalledWith(5);
    expect(fixture.nativeElement.textContent).toContain('Reimbursement #5');
  });

  it('shows ErrorBanner for an invalid :id without calling getById', async () => {
    const getById = vi.fn();

    TestBed.configureTestingModule({
      imports: [FinanceReimbursementDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: FinanceReimbursementsService,
          useValue: { getById, recordPayment: vi.fn() },
        },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    const fixture = TestBed.createComponent(FinanceReimbursementDetailPage);
    fixture.componentRef.setInput('id', '-1');
    await fixture.whenStable();

    expect(getById).not.toHaveBeenCalled();
    const banner = fixture.nativeElement.querySelector('app-error-banner');
    expect(banner).toBeTruthy();
    expect(banner.textContent).toContain('Invalid reimbursement identifier.');
  });

  it('records payment via dialog and reloads reimbursement detail', async () => {
    const getById = vi
      .fn()
      .mockReturnValueOnce(of(createDetail(4, ReimbursementStatus.PendingPayment)))
      .mockReturnValueOnce(of(createDetail(4, ReimbursementStatus.Paid)));
    const recordPayment = vi
      .fn()
      .mockReturnValue(of(createDetail(4, ReimbursementStatus.Paid)));
    const notifications = { success: vi.fn(), error: vi.fn(), info: vi.fn() };

    TestBed.configureTestingModule({
      imports: [FinanceReimbursementDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: FinanceReimbursementsService,
          useValue: { getById, recordPayment },
        },
        {
          provide: MatDialog,
          useValue: { open: () => ({ afterClosed: () => of('UTR-1002') }) },
        },
        { provide: NotificationService, useValue: notifications },
      ],
    });

    const fixture = TestBed.createComponent(FinanceReimbursementDetailPage);
    fixture.componentRef.setInput('id', '4');
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      openRecordPaymentDialog: () => void;
    };
    comp.openRecordPaymentDialog();
    await fixture.whenStable();

    expect(recordPayment).toHaveBeenCalledWith(4, 'UTR-1002');
    expect(notifications.success).toHaveBeenCalledWith('Payment recorded.');
    expect(getById).toHaveBeenCalledTimes(2);
  });
});

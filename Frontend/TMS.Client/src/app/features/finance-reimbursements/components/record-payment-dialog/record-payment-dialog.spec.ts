import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { formatInr } from '../../../../shared/utilities/currency.util';
import {
  RecordPaymentDialog,
  RecordPaymentDialogData,
} from './record-payment-dialog';

describe('RecordPaymentDialog', () => {
  const sampleData: RecordPaymentDialogData = {
    reimbursementId: 4,
    employeeName: 'Alice Johnson',
    destination: 'Bengaluru',
    amount: 12450.5,
  };

  function setup(data: RecordPaymentDialogData = sampleData) {
    const dialogRefSpy = { close: vi.fn() };

    TestBed.configureTestingModule({
      imports: [RecordPaymentDialog],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRefSpy },
      ],
    });

    const fixture = TestBed.createComponent(RecordPaymentDialog);
    fixture.detectChanges();
    return {
      fixture,
      dialogRefSpy,
      instance: fixture.componentInstance as unknown as {
        form: RecordPaymentDialog['form'];
        onConfirm: () => void;
      },
    };
  }

  it('renders payment summary with #id, employee, destination, and formatInr amount', () => {
    const { fixture } = setup();
    const summaryText = fixture.nativeElement.querySelector('.payment-summary')?.textContent;

    expect(summaryText).toContain('#4');
    expect(summaryText).toContain('Alice Johnson');
    expect(summaryText).toContain('Bengaluru');
    expect(summaryText).toContain(formatInr(12450.5));
  });

  it('trims optional paymentReference and closes with trimmed string on submit', () => {
    const { dialogRefSpy, instance } = setup();

    instance.form.controls.paymentReference.setValue('  ACH-9001  ');
    instance.onConfirm();

    expect(dialogRefSpy.close).toHaveBeenCalledWith('ACH-9001');
  });

  it('allows empty paymentReference and closes with null when Keep Pending is clicked', () => {
    const { fixture, dialogRefSpy, instance } = setup();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    const keepPendingBtn = buttons.find((b) => b.textContent?.includes('Keep Pending'));
    expect(keepPendingBtn).toBeTruthy();

    keepPendingBtn!.click();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(null);

    instance.onConfirm();
    expect(dialogRefSpy.close).toHaveBeenCalledWith('');
  });

  it('blocks oversized paymentReference exceeding 100 characters', () => {
    const { dialogRefSpy, instance } = setup();

    instance.form.controls.paymentReference.setValue('X'.repeat(101));
    expect(instance.form.controls.paymentReference.hasError('maxlength')).toBe(true);

    instance.onConfirm();
    expect(dialogRefSpy.close).not.toHaveBeenCalled();
  });
});

import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ExpenseCategory } from '../../../../shared/models/tms-enums.model';
import {
  ExpenseItemDialog,
  ExpenseItemDialogData,
} from './expense-item-dialog';

describe('ExpenseItemDialog', () => {
  function setup(data: ExpenseItemDialogData) {
    const dialogRefSpy = { close: vi.fn() };

    TestBed.configureTestingModule({
      imports: [ExpenseItemDialog],
      providers: [
        provideNativeDateAdapter(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRefSpy },
      ],
    });

    const fixture = TestBed.createComponent(ExpenseItemDialog);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: ExpenseItemDialog['form'];
      onSave: () => void;
    };

    return { fixture, dialogRefSpy, component };
  }

  it('renders add mode labels and defaults expenseDate to minDate when provided', () => {
    const { fixture, component } = setup({
      mode: 'add',
      minDate: '2026-12-01',
      maxDate: '2026-12-05',
    });

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Add Expense Item');
    expect(text).toContain('Discard Changes');
    expect(text).toContain('Add Item');

    const date = component.form.controls.expenseDate.value;
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getDate()).toBe(1);
  });

  it('rejects whitespace-only description and renders required error without closing dialog', () => {
    const { fixture, dialogRefSpy, component } = setup({
      mode: 'add',
      minDate: '2026-12-01',
      maxDate: '2026-12-05',
    });

    component.form.controls.description.setValue('   ');
    component.form.controls.amount.setValue(450);
    component.onSave();
    fixture.detectChanges();

    expect(component.form.controls.description.hasError('required')).toBe(true);
    expect(dialogRefSpy.close).not.toHaveBeenCalled();

    const errorEl = fixture.nativeElement.querySelector('mat-error');
    expect(errorEl?.textContent).toContain('Description is required');
  });

  it('enforces minDate and maxDate trip bounds and renders trip window hint', () => {
    const { fixture, component } = setup({
      mode: 'add',
      minDate: '2026-12-01',
      maxDate: '2026-12-05',
    });

    const hintEl = fixture.nativeElement.querySelector('mat-hint');
    expect(hintEl?.textContent).toContain('Trip window:');

    component.form.controls.expenseDate.setValue(new Date(2026, 10, 30));
    component.form.controls.expenseDate.markAsTouched();
    fixture.detectChanges();
    expect(component.form.controls.expenseDate.hasError('matDatepickerMin')).toBe(true);

    component.form.controls.expenseDate.setValue(new Date(2026, 11, 6));
    fixture.detectChanges();
    expect(component.form.controls.expenseDate.hasError('matDatepickerMax')).toBe(true);
  });

  it('prefills edit mode, trims description on submit, and closes with normalized payload', () => {
    const { fixture, dialogRefSpy, component } = setup({
      mode: 'edit',
      minDate: '2026-12-01',
      maxDate: '2026-12-05',
      item: {
        id: 14,
        expenseDate: '2026-12-03',
        description: 'Airport Taxi',
        amount: 920,
        receipts: [],
      },
    });

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Edit Expense Item');
    expect(text).toContain('Save Changes');

    component.form.controls.description.setValue('  Hotel Dinner  ');
    component.form.controls.amount.setValue(1450);
    component.onSave();

    expect(dialogRefSpy.close).toHaveBeenCalledWith({
      expenseDate: '2026-12-03',
      description: 'Hotel Dinner',
      amount: 1450,
      category: ExpenseCategory.Food,
      travelActivityId: null,
    });
  });

  it('prevents selecting an activity already linked to another expense', () => {
    const { fixture } = setup({
      mode: 'add',
      activities: [
        {
          id: 1,
          travelRequestId: 10,
          title: 'Hotel Stay',
          description: null,
          location: 'Taj',
          startDateTime: '2026-12-01T14:00:00',
          endDateTime: '2026-12-02T11:00:00',
          createdAtUtc: '2026-11-30T10:00:00Z',
          expenseItemId: 99,
        },
        {
          id: 2,
          travelRequestId: 10,
          title: 'Client Dinner',
          description: null,
          location: 'Bistro',
          startDateTime: '2026-12-01T19:00:00',
          endDateTime: '2026-12-01T21:00:00',
          createdAtUtc: '2026-11-30T10:00:00Z',
          expenseItemId: null,
        },
      ],
    });

    const comp = fixture.componentInstance as unknown as {
      isActivityTaken: (a: { expenseItemId: number | null }) => boolean;
    };

    expect(comp.isActivityTaken({ expenseItemId: 99 })).toBe(true);
    expect(comp.isActivityTaken({ expenseItemId: null })).toBe(false);
  });

  it('closes without payload when Discard Changes is clicked', () => {
    const { fixture, dialogRefSpy } = setup({ mode: 'add' });

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    const discardBtn = buttons.find((b) => b.textContent?.includes('Discard Changes'));
    expect(discardBtn).toBeTruthy();

    discardBtn!.click();
    expect(dialogRefSpy.close).toHaveBeenCalledWith();
  });
});

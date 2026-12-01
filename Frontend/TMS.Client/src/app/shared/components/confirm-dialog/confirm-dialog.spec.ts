import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

describe('ConfirmDialog', () => {
  function setup(data: ConfirmDialogData) {
    const dialogRefSpy = { close: vi.fn() };

    TestBed.configureTestingModule({
      imports: [ConfirmDialog],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRefSpy },
      ],
    });

    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.detectChanges();
    return { fixture, dialogRefSpy };
  }

  it('renders default labels and primary icon when optional fields are omitted', () => {
    const { fixture, dialogRefSpy } = setup({
      title: 'Submit Travel Request',
      message: 'This request will be routed to your manager for approval.',
    });

    const badge = fixture.nativeElement.querySelector('.dialog-icon-badge');
    expect(badge?.textContent).toContain('help_outline');
    expect(badge?.classList.contains('dialog-icon-badge--warn')).toBe(false);

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    const cancelBtn = buttons.find((b) => b.textContent?.includes('Keep Current Status'));
    const confirmBtn = buttons.find((b) => b.textContent?.includes('Confirm Action'));

    expect(cancelBtn).toBeTruthy();
    expect(confirmBtn).toBeTruthy();

    cancelBtn!.click();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(false);

    confirmBtn!.click();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(true);
  });

  it('renders warning_amber icon and warn badge for destructive confirmations', () => {
    const { fixture } = setup({
      title: 'Delete Expense Item',
      subtitle: 'Item #12',
      message: 'This expense line item will be permanently removed.',
      confirmColor: 'warn',
      cancelLabel: 'Keep Item',
      confirmLabel: 'Delete Item',
    });

    const badge = fixture.nativeElement.querySelector('.dialog-icon-badge--warn');
    expect(badge).toBeTruthy();
    expect(badge?.textContent).toContain('warning_amber');

    expect(fixture.nativeElement.querySelector('.dialog-subtitle')?.textContent).toContain(
      'Item #12',
    );
    expect(fixture.nativeElement.textContent).toContain('Keep Item');
    expect(fixture.nativeElement.textContent).toContain('Delete Item');
  });

  it('supports custom icon override', () => {
    const { fixture } = setup({
      title: 'Cancel Trip',
      message: 'Confirm cancelling this trip.',
      icon: 'event_busy',
    });

    expect(fixture.nativeElement.querySelector('.dialog-icon-badge')?.textContent).toContain(
      'event_busy',
    );
  });
});

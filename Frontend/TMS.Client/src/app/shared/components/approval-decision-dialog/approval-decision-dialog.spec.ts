import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import {
  ApprovalDecisionDialog,
  ApprovalDecisionDialogData,
} from './approval-decision-dialog';

describe('ApprovalDecisionDialog', () => {
  function setup(data: ApprovalDecisionDialogData) {
    const dialogRefSpy = { close: vi.fn() };

    TestBed.configureTestingModule({
      imports: [ApprovalDecisionDialog],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRefSpy },
      ],
    });

    const fixture = TestBed.createComponent(ApprovalDecisionDialog);
    fixture.detectChanges();
    return {
      fixture,
      dialogRefSpy,
      instance: fixture.componentInstance as unknown as {
        form: ApprovalDecisionDialog['form'];
        onConfirm: () => void;
      },
    };
  }

  it('rejects whitespace-only comments when commentsRequired is true without closing', () => {
    const { fixture, dialogRefSpy, instance } = setup({
      title: 'Reject Travel Request',
      subtitle: 'Request #14 for Jane Doe',
      confirmLabel: 'Reject Request',
      confirmColor: 'warn',
      commentsRequired: true,
    });

    instance.form.controls.comments.setValue('   ');
    expect(instance.form.controls.comments.hasError('required')).toBe(true);

    instance.onConfirm();
    fixture.detectChanges();

    expect(dialogRefSpy.close).not.toHaveBeenCalled();
    expect(instance.form.controls.comments.touched).toBe(true);

    const warnBadge = fixture.nativeElement.querySelector('.dialog-icon-badge--warn');
    expect(warnBadge).toBeTruthy();
    expect(warnBadge?.textContent).toContain('gavel');
  });

  it('trims valid comments and closes with the trimmed string on submit', () => {
    const { dialogRefSpy, instance } = setup({
      title: 'Reject Claim',
      confirmLabel: 'Reject Claim',
      confirmColor: 'warn',
      commentsRequired: true,
    });

    instance.form.controls.comments.setValue('  Need itemized hotel folio  ');
    instance.onConfirm();

    expect(dialogRefSpy.close).toHaveBeenCalledWith('Need itemized hotel folio');
  });

  it('allows empty submission when commentsRequired is false and renders Keep Decision Pending by default', () => {
    const { fixture, dialogRefSpy, instance } = setup({
      title: 'Approve Request',
      confirmLabel: 'Approve',
      commentsRequired: false,
    });

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    const cancelBtn = buttons.find((b) => b.textContent?.includes('Keep Decision Pending'));
    expect(cancelBtn).toBeTruthy();

    instance.onConfirm();
    expect(dialogRefSpy.close).toHaveBeenCalledWith('');

    cancelBtn!.click();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(null);
  });

  it('supports custom cancelLabel and icon overrides', () => {
    const { fixture } = setup({
      title: 'Request Resubmission',
      confirmLabel: 'Request Resubmission',
      cancelLabel: 'Keep Reviewing',
      icon: 'assignment_return',
      commentsRequired: true,
    });

    expect(fixture.nativeElement.textContent).toContain('Keep Reviewing');
    expect(fixture.nativeElement.querySelector('.dialog-icon-badge')?.textContent).toContain(
      'assignment_return',
    );
  });

  it('blocks submission when comments exceed maxLength', () => {
    const { dialogRefSpy, instance } = setup({
      title: 'Approve Request',
      confirmLabel: 'Approve',
      commentsRequired: false,
      maxLength: 10,
    });

    instance.form.controls.comments.setValue('12345678901');
    instance.onConfirm();

    expect(instance.form.controls.comments.hasError('maxlength')).toBe(true);
    expect(dialogRefSpy.close).not.toHaveBeenCalled();
  });
});

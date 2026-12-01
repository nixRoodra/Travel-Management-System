import { TestBed } from '@angular/core/testing';
import { TmsStatus } from '../../models/status.model';
import { StatusChip } from './status-chip';

interface ExpectedStatusCase {
  status: TmsStatus;
  label: string;
  cssModifier: string;
  icon: string;
}

const ALL_STATUS_CASES: readonly ExpectedStatusCase[] = [
  { status: 'Draft', label: 'Draft', cssModifier: 'tms-status-badge--draft', icon: 'edit_note' },
  { status: 'Pending', label: 'Pending', cssModifier: 'tms-status-badge--pending', icon: 'schedule' },
  {
    status: 'PendingManagerApproval',
    label: 'Pending Manager Approval',
    cssModifier: 'tms-status-badge--pending-manager',
    icon: 'schedule',
  },
  {
    status: 'PendingFinanceApproval',
    label: 'Pending Finance Approval',
    cssModifier: 'tms-status-badge--pending-finance',
    icon: 'account_balance',
  },
  {
    status: 'Approved',
    label: 'Approved',
    cssModifier: 'tms-status-badge--approved',
    icon: 'check_circle',
  },
  { status: 'Rejected', label: 'Rejected', cssModifier: 'tms-status-badge--rejected', icon: 'cancel' },
  {
    status: 'Completed',
    label: 'Completed',
    cssModifier: 'tms-status-badge--completed',
    icon: 'task_alt',
  },
  {
    status: 'Submitted',
    label: 'Submitted',
    cssModifier: 'tms-status-badge--submitted',
    icon: 'send',
  },
  {
    status: 'ResubmissionRequested',
    label: 'Resubmission Requested',
    cssModifier: 'tms-status-badge--resubmission-requested',
    icon: 'replay',
  },
  {
    status: 'PendingPayment',
    label: 'Pending Payment',
    cssModifier: 'tms-status-badge--pending-payment',
    icon: 'hourglass_top',
  },
  { status: 'Paid', label: 'Paid', cssModifier: 'tms-status-badge--paid', icon: 'payments' },
  { status: 'Cancelled', label: 'Cancelled', cssModifier: 'tms-status-badge--cancelled', icon: 'block' },
];

describe('StatusChip', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusChip],
    }).compileComponents();
  });

  it.each(ALL_STATUS_CASES)(
    'renders label, icon, role="status", aria-label, and modifier class for $status',
    async ({ status, label, cssModifier, icon }) => {
      const fixture = TestBed.createComponent(StatusChip);
      fixture.componentRef.setInput('status', status);
      await fixture.whenStable();

      const badge = fixture.nativeElement.querySelector('.tms-status-badge') as HTMLElement;
      expect(badge).toBeTruthy();
      expect(badge.getAttribute('role')).toBe('status');
      expect(badge.getAttribute('aria-label')).toBe(`Status: ${label}`);
      expect(badge.classList.contains(cssModifier)).toBe(true);
      expect(badge.textContent).toContain(label);

      const iconEl = badge.querySelector('mat-icon.status-icon') as HTMLElement;
      expect(iconEl).toBeTruthy();
      expect(iconEl.getAttribute('aria-hidden')).toBe('true');
      expect(iconEl.textContent?.trim()).toBe(icon);
    },
  );

  it('falls back gracefully for unknown and empty status inputs', async () => {
    const fixture = TestBed.createComponent(StatusChip);
    fixture.componentRef.setInput('status', 'CustomStatus');
    await fixture.whenStable();

    const badge = fixture.nativeElement.querySelector('.tms-status-badge') as HTMLElement;
    const iconEl = badge.querySelector('mat-icon.status-icon') as HTMLElement;
    expect(badge.getAttribute('role')).toBe('status');
    expect(badge.getAttribute('aria-label')).toBe('Status: CustomStatus');
    expect(badge.classList.contains('tms-status-badge--draft')).toBe(true);
    expect(badge.textContent).toContain('CustomStatus');
    expect(iconEl.textContent?.trim()).toBe('help_outline');

    fixture.componentRef.setInput('status', '');
    await fixture.whenStable();

    expect(badge.getAttribute('aria-label')).toBe('Status: Unknown');
    expect(badge.classList.contains('tms-status-badge--draft')).toBe(true);
    expect(badge.textContent).toContain('Unknown');
    expect(iconEl.textContent?.trim()).toBe('help_outline');
  });
});

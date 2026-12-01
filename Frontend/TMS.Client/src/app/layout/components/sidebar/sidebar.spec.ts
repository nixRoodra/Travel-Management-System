import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { UserRole } from '../../../shared/models/role.model';
import { NAV_SECTIONS, resolveRouteOrientation } from '../../navigation.config';
import { Sidebar } from './sidebar';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}

describe('Sidebar', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([
          { path: 'dashboard', component: DummyRouteComponent },
          { path: 'travel-requests', component: DummyRouteComponent },
          { path: 'travel-requests/new', component: DummyRouteComponent },
          { path: 'my-trips', component: DummyRouteComponent },
        ]),
      ],
    }).compileComponents();
  });

  it('shows employee workspace items and hides finance/admin items for Employee role', async () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('sections', NAV_SECTIONS);
    fixture.componentRef.setInput('currentRole', 'Employee');
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Dashboard');
    expect(text).toContain('Travel Requests');
    expect(text).toContain('My Trips');
    expect(text).not.toContain('Team Approvals');
    expect(text).not.toContain('Expense Reviews');
    expect(text).not.toContain('Employees');
  });

  it('shows Finance navigation and hides Employee travel items for Finance role', async () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('sections', NAV_SECTIONS);
    fixture.componentRef.setInput('currentRole', 'Finance');
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Dashboard');
    expect(text).toContain('Travel Approvals');
    expect(text).toContain('Expense Reviews');
    expect(text).not.toContain('My Trips');
    expect(text).not.toContain('Employees');
  });

  it('renders unified TMS Portal brand lockup and outlined nav icons', async () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('sections', NAV_SECTIONS);
    fixture.componentRef.setInput('currentRole', 'Employee');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.brand-name')?.textContent?.trim()).toBe('TMS Portal');
    expect(host.querySelector('.brand-subtitle')?.textContent?.trim()).toBe(
      'Enterprise Travel & Expenses',
    );
    expect(host.querySelector('.brand-mark mat-icon')?.textContent?.trim()).toBe('flight_takeoff');

    const navIcons = Array.from(host.querySelectorAll('a.nav-item mat-icon'));
    expect(navIcons.length).toBeGreaterThan(0);
    expect(navIcons.every((icon) => icon.classList.contains('material-icons-outlined'))).toBe(true);
  });

  it.each<{ role: UserRole; expectedIcon: string; expectedLabel: string }>([
    { role: 'Employee', expectedIcon: 'work_outline', expectedLabel: 'Employee Workspace' },
    { role: 'Manager', expectedIcon: 'shield', expectedLabel: 'Manager Workspace' },
    { role: 'Finance', expectedIcon: 'shield', expectedLabel: 'Finance Workspace' },
    { role: 'Admin', expectedIcon: 'shield', expectedLabel: 'Admin Workspace' },
  ])(
    'displays $expectedLabel with $expectedIcon icon in sidebar footer for $role role',
    async ({ role, expectedIcon, expectedLabel }) => {
      const fixture = TestBed.createComponent(Sidebar);
      fixture.componentRef.setInput('sections', NAV_SECTIONS);
      fixture.componentRef.setInput('currentRole', role);
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      expect(host.querySelector('.sidebar-footer .workspace-icon')?.textContent?.trim()).toBe(
        expectedIcon,
      );
      expect(host.querySelector('.sidebar-footer .workspace-label')?.textContent?.trim()).toBe(
        expectedLabel,
      );
    },
  );

  it('emits itemSelected when a navigation link is clicked', async () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('sections', NAV_SECTIONS);
    fixture.componentRef.setInput('currentRole', 'Employee');
    await fixture.whenStable();

    const selectedSpy = vi.fn();
    fixture.componentInstance.itemSelected.subscribe(selectedSpy);

    const firstNavItem = fixture.nativeElement.querySelector('a.nav-item') as HTMLAnchorElement;
    firstNavItem.click();

    expect(selectedSpy).toHaveBeenCalledTimes(1);
  });

  it('applies nav-item-active and aria-current="page" accurately for /dashboard and /travel-requests/new', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('sections', NAV_SECTIONS);
    fixture.componentRef.setInput('currentRole', 'Employee');

    await router.navigateByUrl('/dashboard');
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const links = Array.from(host.querySelectorAll<HTMLAnchorElement>('a.nav-item'));
    const dashboardLink = links.find((el) => el.textContent?.includes('Dashboard'));
    const travelRequestsLink = links.find((el) => el.textContent?.includes('Travel Requests'));

    expect(dashboardLink?.classList.contains('nav-item-active')).toBe(true);
    expect(dashboardLink?.getAttribute('aria-current')).toBe('page');
    expect(travelRequestsLink?.classList.contains('nav-item-active')).toBe(false);
    expect(travelRequestsLink?.getAttribute('aria-current')).toBeNull();

    await router.navigateByUrl('/travel-requests/new');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(dashboardLink?.classList.contains('nav-item-active')).toBe(false);
    expect(dashboardLink?.getAttribute('aria-current')).toBeNull();
    expect(travelRequestsLink?.classList.contains('nav-item-active')).toBe(true);
    expect(travelRequestsLink?.getAttribute('aria-current')).toBe('page');
  });
});

describe('resolveRouteOrientation', () => {
  it.each([
    { url: '/dashboard', role: 'Employee' as UserRole, section: 'Overview', view: 'Dashboard' },
    {
      url: '/travel-requests/new',
      role: 'Employee' as UserRole,
      section: 'My Travel & Expenses',
      view: 'New Travel Request',
    },
    {
      url: '/travel-requests/42/edit',
      role: 'Employee' as UserRole,
      section: 'My Travel & Expenses',
      view: 'Edit Travel Request',
    },
    {
      url: '/travel-requests/42',
      role: 'Employee' as UserRole,
      section: 'My Travel & Expenses',
      view: 'Request Details',
    },
    {
      url: '/travel-requests',
      role: 'Employee' as UserRole,
      section: 'My Travel & Expenses',
      view: 'Travel Requests',
    },
    {
      url: '/my-trips',
      role: 'Employee' as UserRole,
      section: 'My Travel & Expenses',
      view: 'My Trips',
    },
    {
      url: '/expense-claims',
      role: 'Employee' as UserRole,
      section: 'My Travel & Expenses',
      view: 'Expense Claims',
    },
    {
      url: '/reimbursements',
      role: 'Employee' as UserRole,
      section: 'My Travel & Expenses',
      view: 'Reimbursements',
    },
    {
      url: '/manager/approvals',
      role: 'Manager' as UserRole,
      section: 'Manager',
      view: 'Team Approvals',
    },
    {
      url: '/finance/approvals',
      role: 'Finance' as UserRole,
      section: 'Finance',
      view: 'Travel Approvals',
    },
    {
      url: '/finance/expense-reviews/19',
      role: 'Finance' as UserRole,
      section: 'Finance',
      view: 'Inspect Expense Claim',
    },
    {
      url: '/finance/expense-reviews',
      role: 'Finance' as UserRole,
      section: 'Finance',
      view: 'Expense Reviews',
    },
    {
      url: '/finance/reimbursements/7',
      role: 'Finance' as UserRole,
      section: 'Finance',
      view: 'Reimbursement Details',
    },
    {
      url: '/finance/reimbursements',
      role: 'Finance' as UserRole,
      section: 'Finance',
      view: 'Reimbursements',
    },
    {
      url: '/admin/employees/new',
      role: 'Admin' as UserRole,
      section: 'Administration',
      view: 'Create Employee',
    },
    {
      url: '/admin/employees',
      role: 'Admin' as UserRole,
      section: 'Administration',
      view: 'Employees',
    },
    { url: '/forbidden', role: 'Employee' as UserRole, section: 'Security', view: 'Access Denied' },
  ])('maps $url to $section / $view', ({ url, role, section, view }) => {
    expect(resolveRouteOrientation(url, role)).toEqual({ section, view });
  });

  it('strips query parameters, hash fragments, and trailing slashes before matching', () => {
    expect(resolveRouteOrientation('/travel-requests/new/?tab=flight#top', 'Employee')).toEqual({
      section: 'My Travel & Expenses',
      view: 'New Travel Request',
    });
    expect(resolveRouteOrientation('/dashboard/?ref=email#summary', 'Manager')).toEqual({
      section: 'Overview',
      view: 'Dashboard',
    });
  });

  it('falls back safely to role workspace portal for unrecognized URLs', () => {
    expect(resolveRouteOrientation('/unknown/path?x=1', 'Finance')).toEqual({
      section: 'Finance Workspace',
      view: 'Portal',
    });
    expect(resolveRouteOrientation('/', 'Admin')).toEqual({
      section: 'Admin Workspace',
      view: 'Portal',
    });
  });
});

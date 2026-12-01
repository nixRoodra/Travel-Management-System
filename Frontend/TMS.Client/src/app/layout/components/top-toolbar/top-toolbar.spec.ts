import { OverlayContainer } from '@angular/cdk/overlay';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
import { UserRole } from '../../../shared/models/role.model';
import { TopToolbar } from './top-toolbar';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}

describe('TopToolbar', () => {
  let overlayContainer: OverlayContainer;

  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

    await TestBed.configureTestingModule({
      imports: [TopToolbar],
      providers: [
        provideRouter([
          { path: 'dashboard', component: DummyRouteComponent },
          { path: 'travel-requests/new', component: DummyRouteComponent },
          { path: 'travel-requests/:id/edit', component: DummyRouteComponent },
          { path: 'finance/expense-reviews/:id', component: DummyRouteComponent },
          { path: 'forbidden', component: DummyRouteComponent },
          { path: '**', component: DummyRouteComponent },
        ]),
      ],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer);
  });

  afterEach(() => {
    overlayContainer.ngOnDestroy();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  function createToolbar(
    options: {
      isHandset?: boolean;
      userName?: string;
      userEmail?: string;
      userRole?: UserRole;
    } = {},
  ) {
    const fixture = TestBed.createComponent(TopToolbar);
    fixture.componentRef.setInput('isHandset', options.isHandset ?? false);
    fixture.componentRef.setInput('userName', options.userName ?? 'Rahul Shah');
    fixture.componentRef.setInput('userEmail', options.userEmail ?? 'rahul@tms.com');
    fixture.componentRef.setInput('userRole', options.userRole ?? 'Manager');
    return fixture;
  }

  it('reactively updates workspace route orientation on Router NavigationEnd without rendering any <h1>', async () => {
    const router = TestBed.inject(Router);
    const fixture = createToolbar({ userRole: 'Finance' });
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('h1').length).toBe(0);

    const cases: { url: string; section: string; view: string }[] = [
      { url: '/dashboard', section: 'Overview', view: 'Dashboard' },
      { url: '/travel-requests/new', section: 'My Travel & Expenses', view: 'New Travel Request' },
      {
        url: '/travel-requests/42/edit',
        section: 'My Travel & Expenses',
        view: 'Edit Travel Request',
      },
      { url: '/finance/expense-reviews/7', section: 'Finance', view: 'Inspect Expense Claim' },
      { url: '/forbidden', section: 'Security', view: 'Access Denied' },
      { url: '/unmapped/route', section: 'Finance Workspace', view: 'Portal' },
    ];

    for (const testCase of cases) {
      await router.navigateByUrl(testCase.url);
      fixture.detectChanges();
      await fixture.whenStable();

      const sectionEl = host.querySelector('.orientation-section');
      const viewEl = host.querySelector('.orientation-view');
      expect(sectionEl?.textContent?.trim()).toBe(testCase.section);
      expect(viewEl?.textContent?.trim()).toBe(testCase.view);
      expect(host.querySelectorAll('h1').length).toBe(0);
    }
  });

  it('renders .profile-trigger in strict [Avatar] -> Name -> chevron DOM order with iconPositionEnd', async () => {
    const fixture = createToolbar({
      userName: 'Alex Morgan',
      userRole: 'Employee',
    });
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const trigger = host.querySelector('button.profile-trigger') as HTMLButtonElement;
    const avatar = trigger.querySelector('.avatar') as HTMLElement;
    const userName = trigger.querySelector('.user-name') as HTMLElement;
    const roleSubtitle = trigger.querySelector('.user-role-subtitle') as HTMLElement;
    const chevron = trigger.querySelector('mat-icon.chevron') as HTMLElement;

    expect(avatar).not.toBeNull();
    expect(avatar.textContent?.trim()).toBe('AM');
    expect(userName.textContent?.trim()).toBe('Alex Morgan');
    expect(roleSubtitle.textContent?.trim()).toBe('Employee');
    expect(chevron).not.toBeNull();
    expect(chevron.textContent?.trim()).toBe('keyboard_arrow_down');
    expect(chevron.hasAttribute('iconpositionend')).toBe(true);

    // Strict left-to-right DOM order: .avatar -> .user-name -> mat-icon.chevron
    expect(
      avatar.compareDocumentPosition(userName) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      userName.compareDocumentPosition(chevron) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Verify Material placed .mdc-button__label (containing .avatar) before mat-icon.chevron
    const labelSpan = trigger.querySelector('.mdc-button__label') as HTMLElement;
    expect(
      labelSpan.compareDocumentPosition(chevron) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('toggles ThemeService via toolbar button and updates aria-pressed, aria-label, and icon', async () => {
    const fixture = createToolbar();
    const themeService = TestBed.inject(ThemeService);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const themeBtn = host.querySelector('button.theme-toggle-btn') as HTMLButtonElement;
    const icon = themeBtn.querySelector('mat-icon') as HTMLElement;

    expect(themeService.isDark()).toBe(false);
    expect(themeBtn.getAttribute('aria-pressed')).toBe('false');
    expect(themeBtn.getAttribute('aria-label')).toBe('Switch to Dark theme');
    expect(icon.textContent?.trim()).toBe('dark_mode');

    themeBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(themeService.isDark()).toBe(true);
    expect(themeBtn.getAttribute('aria-pressed')).toBe('true');
    expect(themeBtn.getAttribute('aria-label')).toBe('Switch to Light theme');
    expect(icon.textContent?.trim()).toBe('light_mode');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('opens profile mat-menu with identity header, theme toggle item, and Sign out button emitting logout', async () => {
    const fixture = createToolbar({
      userName: 'Priya Nair',
      userEmail: 'priya.nair@tms.com',
      userRole: 'Admin',
    });
    const themeService = TestBed.inject(ThemeService);
    const logoutSpy = vi.fn();
    fixture.componentInstance.logout.subscribe(logoutSpy);
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector(
      'button.profile-trigger',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const overlayEl = overlayContainer.getContainerElement();
    expect(overlayEl.querySelector('.menu-user-name')?.textContent?.trim()).toBe('Priya Nair');
    expect(overlayEl.querySelector('.menu-user-email')?.textContent?.trim()).toBe(
      'priya.nair@tms.com',
    );
    expect(overlayEl.querySelector('.menu-user-role-pill')?.textContent?.trim()).toBe('Admin');

    const themeMenuItem = overlayEl.querySelector('button.theme-menu-item') as HTMLButtonElement;
    expect(themeMenuItem).not.toBeNull();
    expect(themeMenuItem.textContent).toContain('Switch to Dark theme');
    themeMenuItem.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(themeService.isDark()).toBe(true);

    // Re-open menu after toggle closed it and trigger Sign out
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const signOutBtn = overlayEl.querySelector('button.signout-item') as HTMLButtonElement;
    expect(signOutBtn).not.toBeNull();
    expect(signOutBtn.textContent).toContain('Sign out');
    signOutBtn.click();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
  });

  it('renders mobile menu button when isHandset is true and emits menuToggle on click', async () => {
    const fixture = createToolbar({ isHandset: true });
    const menuToggleSpy = vi.fn();
    fixture.componentInstance.menuToggle.subscribe(menuToggleSpy);
    await fixture.whenStable();

    const menuBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Toggle navigation menu"]',
    ) as HTMLButtonElement;
    expect(menuBtn).not.toBeNull();

    menuBtn.click();
    expect(menuToggleSpy).toHaveBeenCalledTimes(1);
  });
});

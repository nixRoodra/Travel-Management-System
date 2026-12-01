import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatSidenav } from '@angular/material/sidenav';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Sidebar } from '../../components/sidebar/sidebar';
import { TopToolbar } from '../../components/top-toolbar/top-toolbar';
import { AppShell } from './app-shell';

@Component({
  standalone: true,
  imports: [PageHeader],
  template: `
    <app-page-header
      title="Travel Requests"
      subtitle="Submit and track corporate travel requests."
      [breadcrumbs]="[{ label: 'Dashboard', route: '/dashboard' }, { label: 'Travel Requests' }]"
    />
  `,
})
class DummyShellChildPage {}

describe('AppShell Responsive Layout', () => {
  let breakpoint$: BehaviorSubject<BreakpointState>;
  let authServiceMock: {
    user: () => {
      userId: number;
      employeeId: number;
      fullName: string;
      email: string;
      role: 'Employee';
    };
    logout: ReturnType<typeof vi.fn>;
  };
  let notificationMock: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

    breakpoint$ = new BehaviorSubject<BreakpointState>({
      matches: false,
      breakpoints: {},
    });

    authServiceMock = {
      user: () => ({
        userId: 1,
        employeeId: 10,
        fullName: 'Alex Morgan',
        email: 'alex@company.com',
        role: 'Employee',
      }),
      logout: vi.fn().mockReturnValue(of(void 0)),
    };

    notificationMock = {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AppShell],
      providers: [
        provideRouter([
          { path: 'travel-requests', component: DummyShellChildPage },
          { path: 'dashboard', component: DummyShellChildPage },
        ]),
        {
          provide: BreakpointObserver,
          useValue: { observe: () => breakpoint$.asObservable() },
        },
        { provide: AuthService, useValue: authServiceMock },
        { provide: NotificationService, useValue: notificationMock },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('renders skip-to-main link and switches sidenav mode between desktop and mobile', async () => {
    const fixture = TestBed.createComponent(AppShell);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const skipLink = host.querySelector('a.skip-link') as HTMLAnchorElement;
    expect(skipLink?.getAttribute('href')).toBe('#main-content');

    const comp = fixture.componentInstance as unknown as {
      isHandset: () => boolean;
    };
    const sidenav = fixture.debugElement.query(By.directive(MatSidenav))
      .componentInstance as MatSidenav;

    expect(comp.isHandset()).toBe(false);
    expect(sidenav.mode).toBe('side');
    expect(sidenav.opened).toBe(true);
    const toggleBtn = host.querySelector(
      'button[aria-label="Toggle navigation menu"]',
    ) as HTMLButtonElement | null;
    expect(toggleBtn).not.toBeNull();

    // Collapses to icon-only rail, expands on hover, and collapses again on mouseleave
    toggleBtn!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(sidenav.opened).toBe(true);
    expect(host.querySelector('.app-sidenav--collapsed')).not.toBeNull();
    expect(host.querySelector('.sidebar-container--collapsed')).not.toBeNull();

    const sidenavEl = host.querySelector('.app-sidenav') as HTMLElement;
    sidenavEl.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('.app-sidenav--collapsed')).toBeNull();
    expect(host.querySelector('.sidebar-container--collapsed')).toBeNull();

    sidenavEl.dispatchEvent(new Event('mouseleave'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('.app-sidenav--collapsed')).not.toBeNull();

    toggleBtn!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('.app-sidenav--collapsed')).toBeNull();
    expect(host.querySelector('.sidebar-container--collapsed')).toBeNull();

    // Switch to mobile viewport (< 960px)
    breakpoint$.next({ matches: true, breakpoints: {} });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(comp.isHandset()).toBe(true);
    expect(sidenav.mode).toBe('over');
    expect(sidenav.opened).toBe(false);
    expect(host.querySelector('button[aria-label="Toggle navigation menu"]')).not.toBeNull();
  });

  it('auto-collapses desktop sidebar after delay when not hovered and cancels while hovered', async () => {
    const fixture = TestBed.createComponent(AppShell);
    fixture.componentRef.setInput('autoCollapseDelayMs', 30);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const sidenavEl = host.querySelector('.app-sidenav') as HTMLElement;

    expect(host.querySelector('.app-sidenav--collapsed')).toBeNull();

    // Hovering before timer fires keeps sidebar expanded
    sidenavEl.dispatchEvent(new Event('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 60));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('.app-sidenav--collapsed')).toBeNull();

    // Moving pointer away schedules auto-collapse after delay
    sidenavEl.dispatchEvent(new Event('mouseleave'));
    await new Promise((resolve) => setTimeout(resolve, 60));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('.app-sidenav--collapsed')).not.toBeNull();
  });

  it('closes the drawer on sidebar itemSelected in handset mode while keeping desktop drawer open', async () => {
    const fixture = TestBed.createComponent(AppShell);
    await fixture.whenStable();

    const sidenav = fixture.debugElement.query(By.directive(MatSidenav))
      .componentInstance as MatSidenav;
    const sidebar = fixture.debugElement.query(By.directive(Sidebar)).componentInstance as Sidebar;

    // Desktop mode: remains open after itemSelected
    expect(sidenav.opened).toBe(true);
    sidebar.itemSelected.emit();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(sidenav.opened).toBe(true);

    // Switch to handset mode, open drawer via menuToggle, then emit itemSelected
    breakpoint$.next({ matches: true, breakpoints: {} });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(sidenav.opened).toBe(false);

    const menuBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Toggle navigation menu"]',
    ) as HTMLButtonElement;
    menuBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(sidenav.opened).toBe(true);

    sidebar.itemSelected.emit();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(sidenav.opened).toBe(false);
  });

  it('calls AuthService.logout() and NotificationService.info() when TopToolbar emits logout', async () => {
    const fixture = TestBed.createComponent(AppShell);
    await fixture.whenStable();

    const toolbar = fixture.debugElement.query(By.directive(TopToolbar))
      .componentInstance as TopToolbar;
    toolbar.logout.emit();
    await fixture.whenStable();

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
    expect(notificationMock.info).toHaveBeenCalledWith('You have been signed out.');
  });

  it('preserves PageHeader h1.page-title as the sole <h1> inside #main-content .content-inner alongside TopToolbar orientation', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppShell);
    await router.navigateByUrl('/travel-requests');
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const allHeadings = host.querySelectorAll('h1');
    expect(allHeadings.length).toBe(1);

    const contentInner = host.querySelector('main#main-content .content-inner') as HTMLElement;
    expect(contentInner).not.toBeNull();

    const pageHeaderTitle = contentInner.querySelector(
      'app-page-header h1.page-title',
    ) as HTMLHeadingElement;
    expect(pageHeaderTitle).not.toBeNull();
    expect(pageHeaderTitle.textContent?.trim()).toBe('Travel Requests');

    expect(host.querySelector('app-top-toolbar h1')).toBeNull();
    expect(host.querySelector('app-top-toolbar .orientation-section')?.textContent?.trim()).toBe(
      'My Travel & Expenses',
    );
    expect(host.querySelector('app-top-toolbar .orientation-view')?.textContent?.trim()).toBe(
      'Travel Requests',
    );
  });
});

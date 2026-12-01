import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ForbiddenPage } from './forbidden-page';

describe('ForbiddenPage', () => {
  let locationBackSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    locationBackSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ForbiddenPage],
      providers: [provideRouter([]), { provide: Location, useValue: { back: locationBackSpy } }],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Access Denied PageHeader, 403 EmptyState, and Back to Dashboard link', async () => {
    const fixture = TestBed.createComponent(ForbiddenPage);
    await fixture.whenStable();

    const pageTitle = fixture.nativeElement.querySelector('h1.page-title') as HTMLHeadingElement;
    expect(pageTitle).toBeTruthy();
    expect(pageTitle.textContent?.trim()).toBe('Access Denied');

    const emptyStateEl = fixture.nativeElement.querySelector('app-empty-state.forbidden-state');
    expect(emptyStateEl).toBeTruthy();

    const emptyTitle = fixture.nativeElement.querySelector('h2.empty-title') as HTMLHeadingElement;
    expect(emptyTitle).toBeTruthy();
    expect(emptyTitle.textContent?.trim()).toBe('403 — Restricted Workspace');

    const emptyIcon = fixture.nativeElement.querySelector(
      'app-empty-state.forbidden-state .icon-wrapper mat-icon',
    ) as HTMLElement;
    expect(emptyIcon.textContent?.trim()).toBe('gpp_bad');

    const dashboardLink = fixture.nativeElement.querySelector(
      'a[routerlink="/dashboard"]',
    ) as HTMLAnchorElement;
    expect(dashboardLink).toBeTruthy();
    expect(dashboardLink.textContent?.trim()).toBe('Back to Dashboard');
    expect(dashboardLink.getAttribute('href')).toContain('/dashboard');
  });

  it('calls Location.back() when clicking Go Back and browser history length > 1', async () => {
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(2);

    const fixture = TestBed.createComponent(ForbiddenPage);
    await fixture.whenStable();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const goBackBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ).find((btn) => (btn as HTMLButtonElement).textContent?.trim() === 'Go Back') as HTMLButtonElement;
    expect(goBackBtn).toBeTruthy();

    goBackBtn.click();

    expect(locationBackSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('navigates to /dashboard via Router.navigateByUrl when history length <= 1', async () => {
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(1);

    const fixture = TestBed.createComponent(ForbiddenPage);
    await fixture.whenStable();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const component = fixture.componentInstance as unknown as { goBack: () => void };
    component.goBack();

    expect(locationBackSpy).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith('/dashboard');
  });
});

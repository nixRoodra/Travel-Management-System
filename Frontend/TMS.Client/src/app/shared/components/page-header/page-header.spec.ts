import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BreadcrumbItem } from '../../models/navigation.model';
import { PageHeader } from './page-header';

@Component({
  standalone: true,
  imports: [PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Travel Requests" subtitle="Manage trips" [breadcrumbs]="breadcrumbs">
      <button type="button" class="projected-action">New Travel Request</button>
    </app-page-header>
  `,
})
class TestPageHeaderHost {
  readonly breadcrumbs: readonly BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Travel Requests' },
  ];
}

describe('PageHeader', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageHeader, TestPageHeaderHost],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders required h1.page-title and shows/hides optional .page-subtitle', async () => {
    const fixture = TestBed.createComponent(PageHeader);
    fixture.componentRef.setInput('title', 'Expense Claims');
    await fixture.whenStable();

    const titleEl = fixture.nativeElement.querySelector('h1.page-title') as HTMLHeadingElement;
    expect(titleEl).toBeTruthy();
    expect(titleEl.textContent?.trim()).toBe('Expense Claims');
    expect(fixture.nativeElement.querySelector('.page-subtitle')).toBeNull();

    fixture.componentRef.setInput('subtitle', 'Review submitted employee claims');
    await fixture.whenStable();

    const subtitleEl = fixture.nativeElement.querySelector('.page-subtitle') as HTMLElement;
    expect(subtitleEl).toBeTruthy();
    expect(subtitleEl.textContent?.trim()).toBe('Review submitted employee claims');
  });

  it('renders breadcrumbs with RouterLink for parent crumbs, aria-current="page" on last crumb, and aria-hidden separators', async () => {
    const fixture = TestBed.createComponent(PageHeader);
    fixture.componentRef.setInput('title', 'Trip #TR-104');
    fixture.componentRef.setInput('breadcrumbs', [
      { label: 'Home', route: '/dashboard' },
      { label: 'My Trips', route: '/my-trips' },
      { label: 'Trip #TR-104' },
    ]);
    await fixture.whenStable();

    const navEl = fixture.nativeElement.querySelector('nav.breadcrumbs[aria-label="Breadcrumb"]');
    expect(navEl).toBeTruthy();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a.breadcrumb-link'),
    ) as HTMLAnchorElement[];
    expect(links.length).toBe(2);
    expect(links[0].textContent?.trim()).toBe('Home');
    expect(links[0].getAttribute('href')).toContain('/dashboard');
    expect(links[1].textContent?.trim()).toBe('My Trips');
    expect(links[1].getAttribute('href')).toContain('/my-trips');

    const currentCrumb = fixture.nativeElement.querySelector('.breadcrumb-current') as HTMLElement;
    expect(currentCrumb.textContent?.trim()).toBe('Trip #TR-104');
    expect(currentCrumb.getAttribute('aria-current')).toBe('page');

    const separators = Array.from(
      fixture.nativeElement.querySelectorAll('mat-icon.breadcrumb-separator'),
    ) as HTMLElement[];
    expect(separators.length).toBe(2);
    for (const separator of separators) {
      expect(separator.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('omits breadcrumb nav when breadcrumbs is empty and projects actions into .header-actions', async () => {
    const emptyFixture = TestBed.createComponent(PageHeader);
    emptyFixture.componentRef.setInput('title', 'Dashboard');
    await emptyFixture.whenStable();

    expect(emptyFixture.nativeElement.querySelector('nav.breadcrumbs')).toBeNull();
    const emptyActions = emptyFixture.nativeElement.querySelector('.header-actions') as HTMLElement;
    expect(emptyActions).toBeTruthy();
    expect(emptyActions.children.length).toBe(0);

    const hostFixture = TestBed.createComponent(TestPageHeaderHost);
    await hostFixture.whenStable();

    const projectedBtn = hostFixture.nativeElement.querySelector(
      '.header-actions button.projected-action',
    ) as HTMLButtonElement;
    expect(projectedBtn).toBeTruthy();
    expect(projectedBtn.textContent?.trim()).toBe('New Travel Request');
  });
});

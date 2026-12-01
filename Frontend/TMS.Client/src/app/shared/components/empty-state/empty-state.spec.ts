import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EmptyState } from './empty-state';

@Component({
  standalone: true,
  imports: [EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-empty-state
      icon="flight_takeoff"
      title="No matching travel or expense entries"
      message="Adjust your filters or create a new entry to get started."
    >
      <button type="button" class="projected-cta">New Travel Request</button>
    </app-empty-state>
  `,
})
class TestEmptyStateHost {}

describe('EmptyState', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyState, TestEmptyStateHost],
    }).compileComponents();
  });

  it('renders accessible region landmark with aria-label matching title and default inbox icon', async () => {
    const fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('title', 'No pending approvals');
    await fixture.whenStable();

    const regionEl = fixture.nativeElement.querySelector('[role="region"]') as HTMLElement;
    expect(regionEl).toBeTruthy();
    expect(regionEl.getAttribute('aria-label')).toBe('No pending approvals');
    expect(regionEl.classList.contains('tms-card')).toBe(true);

    const iconEl = fixture.nativeElement.querySelector(
      '.icon-wrapper mat-icon[aria-hidden="true"]',
    ) as HTMLElement;
    expect(iconEl).toBeTruthy();
    expect(iconEl.textContent?.trim()).toBe('inbox');

    const headingEl = fixture.nativeElement.querySelector('h2.empty-title') as HTMLHeadingElement;
    expect(headingEl.textContent?.trim()).toBe('No pending approvals');
  });

  it('shows or hides .empty-message cleanly based on message input', async () => {
    const fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('title', 'No records');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.empty-message')).toBeNull();
    const emptyActions = fixture.nativeElement.querySelector('.empty-actions') as HTMLElement;
    expect(emptyActions).toBeTruthy();
    expect(emptyActions.children.length).toBe(0);

    fixture.componentRef.setInput('message', 'There are no travel requests matching your filter.');
    fixture.componentRef.setInput('icon', 'search_off');
    await fixture.whenStable();

    const messageEl = fixture.nativeElement.querySelector('.empty-message') as HTMLElement;
    expect(messageEl).toBeTruthy();
    expect(messageEl.textContent?.trim()).toBe('There are no travel requests matching your filter.');

    const iconEl = fixture.nativeElement.querySelector('.icon-wrapper mat-icon') as HTMLElement;
    expect(iconEl.textContent?.trim()).toBe('search_off');
  });

  it('projects CTA content inside .empty-actions', async () => {
    const fixture = TestBed.createComponent(TestEmptyStateHost);
    await fixture.whenStable();

    const ctaBtn = fixture.nativeElement.querySelector(
      '.empty-actions button.projected-cta',
    ) as HTMLButtonElement;
    expect(ctaBtn).toBeTruthy();
    expect(ctaBtn.textContent?.trim()).toBe('New Travel Request');
  });
});

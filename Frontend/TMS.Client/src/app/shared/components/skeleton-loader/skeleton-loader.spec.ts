import { TestBed } from '@angular/core/testing';
import { SkeletonLoader } from './skeleton-loader';

describe('SkeletonLoader', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SkeletonLoader],
    }).compileComponents();
  });

  it('sets role="status", aria-busy="true", and default or custom aria-label', async () => {
    const fixture = TestBed.createComponent(SkeletonLoader);
    await fixture.whenStable();

    const container = fixture.nativeElement.querySelector('.skeleton-loader') as HTMLElement;
    expect(container.getAttribute('role')).toBe('status');
    expect(container.getAttribute('aria-busy')).toBe('true');
    expect(container.getAttribute('aria-label')).toBe('Loading content');

    fixture.componentRef.setInput('label', 'Loading travel requests');
    await fixture.whenStable();

    expect(container.getAttribute('aria-label')).toBe('Loading travel requests');
  });

  it('renders exact count of card placeholders for the cards variant', async () => {
    const fixture = TestBed.createComponent(SkeletonLoader);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.skeleton-card').length).toBe(4);

    fixture.componentRef.setInput('count', 6);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.skeleton-card').length).toBe(6);
  });

  it('renders table header and exact rows for the table variant', async () => {
    const fixture = TestBed.createComponent(SkeletonLoader);
    fixture.componentRef.setInput('variant', 'table');
    fixture.componentRef.setInput('rows', 7);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.skeleton-table-header')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.skeleton-table-row').length).toBe(7);
  });

  it('renders header, main, and rail sections for the detail variant', async () => {
    const fixture = TestBed.createComponent(SkeletonLoader);
    fixture.componentRef.setInput('variant', 'detail');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.skeleton-detail-header')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.skeleton-detail-main')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.skeleton-detail-rail')).toBeTruthy();
  });
});

import { TestBed } from '@angular/core/testing';
import { StatusBreakdownBar, StatusBreakdownSegment } from './status-breakdown-bar';

const SAMPLE_SEGMENTS: readonly StatusBreakdownSegment[] = [
  { key: 'draft', label: 'Draft', count: 2, colorVar: 'var(--tms-status-draft-fg)' },
  { key: 'pending', label: 'Pending', count: 3, colorVar: 'var(--tms-status-pending-fg)' },
  { key: 'approved', label: 'Approved', count: 5, colorVar: 'var(--tms-status-success-fg)' },
  {
    key: 'rejected',
    label: 'Rejected / Cancelled',
    count: 0,
    colorVar: 'var(--tms-status-rejected-fg)',
  },
];

describe('StatusBreakdownBar', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusBreakdownBar],
    }).compileComponents();
  });

  it('renders total count, proportional active segments, and full tabular legend', async () => {
    const fixture = TestBed.createComponent(StatusBreakdownBar);
    fixture.componentRef.setInput('segments', SAMPLE_SEGMENTS);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const region = host.querySelector('section[role="region"]') as HTMLElement;
    expect(region.getAttribute('aria-label')).toBe('Travel Request Status Breakdown');

    const totalEl = host.querySelector('.breakdown-total') as HTMLElement;
    expect(totalEl.classList.contains('tms-tabular')).toBe(true);
    expect(totalEl.textContent?.trim()).toBe('10 Total requests');

    const barSegments = Array.from(host.querySelectorAll('.breakdown-segment')) as HTMLElement[];
    expect(barSegments).toHaveLength(3);
    expect(barSegments[0].style.flexGrow).toBe('2');
    expect(barSegments[0].style.backgroundColor).toBe('var(--tms-status-draft-fg)');
    expect(barSegments[1].style.flexGrow).toBe('3');
    expect(barSegments[1].style.backgroundColor).toBe('var(--tms-status-pending-fg)');
    expect(barSegments[2].style.flexGrow).toBe('5');
    expect(barSegments[2].style.backgroundColor).toBe('var(--tms-status-success-fg)');

    const legendItems = Array.from(host.querySelectorAll('.legend-item')) as HTMLElement[];
    expect(legendItems).toHaveLength(4);
    expect(legendItems[3].querySelector('.legend-label')?.textContent?.trim()).toBe(
      'Rejected / Cancelled',
    );
    const zeroCountEl = legendItems[3].querySelector('.legend-count') as HTMLElement;
    expect(zeroCountEl.classList.contains('tms-tabular')).toBe(true);
    expect(zeroCountEl.textContent?.trim()).toBe('0');
    const zeroDot = legendItems[3].querySelector('.legend-dot') as HTMLElement;
    expect(zeroDot.style.backgroundColor).toBe('var(--tms-status-rejected-fg)');
  });

  it('guards percent() against zero totals and renders empty bar track safely', async () => {
    const fixture = TestBed.createComponent(StatusBreakdownBar);
    fixture.componentRef.setInput('segments', [
      { key: 'draft', label: 'Draft', count: 0, colorVar: 'var(--tms-status-draft-fg)' },
      { key: 'pending', label: 'Pending', count: -1, colorVar: 'var(--tms-status-pending-fg)' },
    ]);
    await fixture.whenStable();

    const instance = fixture.componentInstance as unknown as {
      totalCount: () => number;
      percent: (count: number) => number;
    };
    expect(instance.totalCount()).toBe(0);
    expect(instance.percent(0)).toBe(0);
    expect(instance.percent(4)).toBe(0);
    expect(Number.isNaN(instance.percent(0))).toBe(false);

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.breakdown-segment')).toHaveLength(0);
    expect(host.querySelectorAll('.legend-item')).toHaveLength(2);
    expect(host.querySelector('.breakdown-total')?.textContent?.trim()).toBe('0 Total requests');
  });

  it('supports custom title, totalLabel, and rounded percentage calculations', async () => {
    const fixture = TestBed.createComponent(StatusBreakdownBar);
    fixture.componentRef.setInput('title', 'Role Distribution');
    fixture.componentRef.setInput('totalLabel', 'Total staff');
    fixture.componentRef.setInput('segments', [
      { key: 'admin', label: 'Admin', count: 1, colorVar: 'var(--tms-brand-primary)' },
      { key: 'employee', label: 'Employee', count: 2, colorVar: 'var(--tms-status-draft-fg)' },
    ]);
    await fixture.whenStable();

    const instance = fixture.componentInstance as unknown as {
      percent: (count: number) => number;
    };
    expect(instance.percent(1)).toBe(33);
    expect(instance.percent(2)).toBe(67);

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.breakdown-title')?.textContent?.trim()).toBe('Role Distribution');
    expect(host.querySelector('section[role="region"]')?.getAttribute('aria-label')).toBe(
      'Role Distribution',
    );
    expect(host.querySelector('.breakdown-total')?.textContent?.trim()).toBe('3 Total staff');
  });
});

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { KpiCard, KpiDeltaTone } from './kpi-card';

describe('KpiCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KpiCard],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders label and value with .tms-tabular by default, and omits .tms-tabular when tabular is false', async () => {
    const fixture = TestBed.createComponent(KpiCard);
    fixture.componentRef.setInput('label', 'Total Spend');
    fixture.componentRef.setInput('value', '₹1,24,500');
    await fixture.whenStable();

    const labelEl = fixture.nativeElement.querySelector('.kpi-label') as HTMLElement;
    const valueEl = fixture.nativeElement.querySelector('.kpi-value') as HTMLElement;

    expect(labelEl.textContent).toContain('Total Spend');
    expect(valueEl.textContent).toContain('₹1,24,500');
    expect(valueEl.classList.contains('tms-tabular')).toBe(true);

    fixture.componentRef.setInput('tabular', false);
    await fixture.whenStable();

    expect(valueEl.classList.contains('tms-tabular')).toBe(false);
  });

  it('renders subtitle, icon, and delta with matching tone modifier class', async () => {
    const fixture = TestBed.createComponent(KpiCard);
    fixture.componentRef.setInput('label', 'Pending Approvals');
    fixture.componentRef.setInput('value', 12);
    fixture.componentRef.setInput('subtitle', 'Last 30 days');
    fixture.componentRef.setInput('icon', 'pending_actions');
    fixture.componentRef.setInput('delta', '+3 new');

    const tones: KpiDeltaTone[] = ['positive', 'warning', 'danger', 'neutral'];
    for (const tone of tones) {
      fixture.componentRef.setInput('deltaTone', tone);
      await fixture.whenStable();

      const subtitleEl = fixture.nativeElement.querySelector('.kpi-subtitle') as HTMLElement;
      const iconEl = fixture.nativeElement.querySelector('.kpi-icon mat-icon') as HTMLElement;
      const deltaEl = fixture.nativeElement.querySelector('.kpi-delta') as HTMLElement;

      expect(subtitleEl.textContent).toContain('Last 30 days');
      expect(iconEl.textContent?.trim()).toBe('pending_actions');
      expect(deltaEl.textContent).toContain('+3 new');
      expect(deltaEl.classList.contains(`kpi-delta--${tone}`)).toBe(true);
    }
  });

  it('renders anchor with href for routerLink, button for clickable, and div otherwise', async () => {
    const linkFixture = TestBed.createComponent(KpiCard);
    linkFixture.componentRef.setInput('label', 'My Trips');
    linkFixture.componentRef.setInput('value', 4);
    linkFixture.componentRef.setInput('routerLink', '/my-trips');
    linkFixture.componentRef.setInput('queryParams', { status: 'approved' });
    await linkFixture.whenStable();

    const anchorEl = linkFixture.nativeElement.querySelector('a.kpi-card') as HTMLAnchorElement;
    expect(anchorEl).toBeTruthy();
    expect(anchorEl.getAttribute('href')).toContain('/my-trips');
    expect(anchorEl.getAttribute('href')).toContain('status=approved');
    expect(linkFixture.nativeElement.querySelector('.kpi-arrow')).toBeTruthy();

    const buttonFixture = TestBed.createComponent(KpiCard);
    buttonFixture.componentRef.setInput('label', 'Action Items');
    buttonFixture.componentRef.setInput('value', 7);
    buttonFixture.componentRef.setInput('clickable', true);
    await buttonFixture.whenStable();

    const clickSpy = vi.fn();
    buttonFixture.componentInstance.cardClick.subscribe(clickSpy);

    const buttonEl = buttonFixture.nativeElement.querySelector(
      'button.kpi-card[type="button"]',
    ) as HTMLButtonElement;
    expect(buttonEl).toBeTruthy();
    buttonEl.click();
    expect(clickSpy).toHaveBeenCalledTimes(1);

    const staticFixture = TestBed.createComponent(KpiCard);
    staticFixture.componentRef.setInput('label', 'Approved Claims');
    staticFixture.componentRef.setInput('value', 9);
    await staticFixture.whenStable();

    expect(staticFixture.nativeElement.querySelector('div.kpi-card')).toBeTruthy();
    expect(staticFixture.nativeElement.querySelector('a.kpi-card')).toBeNull();
    expect(staticFixture.nativeElement.querySelector('button.kpi-card')).toBeNull();
  });

  it('applies .kpi-card--compact when compact is true', async () => {
    const fixture = TestBed.createComponent(KpiCard);
    fixture.componentRef.setInput('label', 'Active Trips');
    fixture.componentRef.setInput('value', 2);
    fixture.componentRef.setInput('compact', true);
    await fixture.whenStable();

    const cardEl = fixture.nativeElement.querySelector('.kpi-card') as HTMLElement;
    expect(cardEl.classList.contains('kpi-card--compact')).toBe(true);
  });
});

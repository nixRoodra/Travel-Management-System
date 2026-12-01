import { TestBed } from '@angular/core/testing';
import { ErrorBanner } from './error-banner';

describe('ErrorBanner', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorBanner],
    }).compileComponents();
  });

  it('renders role="alert" container and error message text', async () => {
    const fixture = TestBed.createComponent(ErrorBanner);
    fixture.componentRef.setInput(
      'message',
      'Unable to load travel data. Check your connection or select "Retry Request" to reload this view.',
    );
    await fixture.whenStable();

    const alertEl = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alertEl).toBeTruthy();
    expect(alertEl.getAttribute('aria-live')).toBe('polite');
    expect(alertEl.textContent).toContain(
      'Unable to load travel data. Check your connection or select "Retry Request" to reload this view.',
    );
  });

  it('renders optional title only when non-empty', async () => {
    const fixture = TestBed.createComponent(ErrorBanner);
    fixture.componentRef.setInput('message', 'Request failed');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.error-title')).toBeNull();

    fixture.componentRef.setInput('title', 'Connection Error');
    await fixture.whenStable();

    const titleEl = fixture.nativeElement.querySelector('.error-title') as HTMLElement;
    expect(titleEl).toBeTruthy();
    expect(titleEl.textContent).toContain('Connection Error');
  });

  it('emits retry output when the retry button is clicked and supports custom retryLabel', async () => {
    const fixture = TestBed.createComponent(ErrorBanner);
    fixture.componentRef.setInput('message', 'Failed to fetch records.');
    fixture.componentRef.setInput('retryLabel', 'Reload Queue');
    await fixture.whenStable();

    const retrySpy = vi.fn();
    fixture.componentInstance.retry.subscribe(retrySpy);

    const retryBtn = fixture.nativeElement.querySelector('button.retry-btn') as HTMLButtonElement;
    expect(retryBtn).toBeTruthy();
    expect(retryBtn.textContent).toContain('Reload Queue');

    retryBtn.click();
    expect(retrySpy).toHaveBeenCalledTimes(1);
  });

  it('hides the retry button when showRetry is false', async () => {
    const fixture = TestBed.createComponent(ErrorBanner);
    fixture.componentRef.setInput('message', 'Read-only error state.');
    fixture.componentRef.setInput('showRetry', false);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('button.retry-btn')).toBeNull();
  });
});

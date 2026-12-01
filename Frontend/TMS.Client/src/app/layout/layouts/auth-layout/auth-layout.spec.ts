import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
import { AuthLayout } from './auth-layout';

describe('AuthLayout', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  function setup() {
    TestBed.configureTestingModule({
      imports: [AuthLayout],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(AuthLayout);
    const themeService = TestBed.inject(ThemeService);
    return { fixture, themeService };
  }

  it('renders router-outlet inside the 440px auth card wrapper', async () => {
    const { fixture } = setup();
    await fixture.whenStable();

    const wrapper = fixture.nativeElement.querySelector('main.auth-card-wrapper');
    expect(wrapper).not.toBeNull();
    expect(wrapper?.querySelector('router-outlet')).not.toBeNull();
  });

  it('starts in Light mode and toggles to Dark mode via corner theme button', async () => {
    const { fixture, themeService } = setup();
    await fixture.whenStable();

    const toggleButton = fixture.nativeElement.querySelector(
      'button.auth-theme-toggle',
    ) as HTMLButtonElement;
    const icon = toggleButton.querySelector('mat-icon') as HTMLElement;

    expect(toggleButton).not.toBeNull();
    expect(themeService.isDark()).toBe(false);
    expect(toggleButton.getAttribute('aria-pressed')).toBe('false');
    expect(toggleButton.getAttribute('aria-label')).toBe('Switch to Dark theme');
    expect(icon.textContent?.trim()).toBe('dark_mode');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    toggleButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(themeService.isDark()).toBe(true);
    expect(toggleButton.getAttribute('aria-pressed')).toBe('true');
    expect(toggleButton.getAttribute('aria-label')).toBe('Switch to Light theme');
    expect(icon.textContent?.trim()).toBe('light_mode');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    toggleButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(themeService.isDark()).toBe(false);
    expect(toggleButton.getAttribute('aria-pressed')).toBe('false');
    expect(toggleButton.getAttribute('aria-label')).toBe('Switch to Dark theme');
    expect(icon.textContent?.trim()).toBe('dark_mode');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});

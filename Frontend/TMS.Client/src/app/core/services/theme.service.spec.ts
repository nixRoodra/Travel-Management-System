import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ACCENT_STORAGE_KEY, THEME_STORAGE_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-accent');
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-accent');
  });

  it('defaults to light theme and teal accent on documentElement', () => {
    const service = TestBed.inject(ThemeService);
    const doc = TestBed.inject(DOCUMENT);
    TestBed.flushEffects();

    expect(service.mode()).toBe('light');
    expect(service.accent()).toBe('teal');
    expect(service.isDark()).toBe(false);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    expect(doc.documentElement.getAttribute('data-accent')).toBe('teal');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(localStorage.getItem(ACCENT_STORAGE_KEY)).toBe('teal');
  });

  it('switches accent between teal, blue, and orange and persists changes', () => {
    const service = TestBed.inject(ThemeService);
    const doc = TestBed.inject(DOCUMENT);
    TestBed.flushEffects();

    service.setAccent('orange');
    TestBed.flushEffects();
    expect(service.accent()).toBe('orange');
    expect(doc.documentElement.getAttribute('data-accent')).toBe('orange');
    expect(localStorage.getItem(ACCENT_STORAGE_KEY)).toBe('orange');

    service.setAccent('blue');
    TestBed.flushEffects();
    expect(service.accent()).toBe('blue');
    expect(doc.documentElement.getAttribute('data-accent')).toBe('blue');
    expect(localStorage.getItem(ACCENT_STORAGE_KEY)).toBe('blue');
  });

  it('reads saved dark preference from localStorage on initialization', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    const service = TestBed.inject(ThemeService);
    const doc = TestBed.inject(DOCUMENT);
    TestBed.flushEffects();

    expect(service.mode()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('falls back to light theme when localStorage holds an invalid value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'high-contrast-tampered');

    const service = TestBed.inject(ThemeService);
    const doc = TestBed.inject(DOCUMENT);
    TestBed.flushEffects();

    expect(service.mode()).toBe('light');
    expect(service.isDark()).toBe(false);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('toggle() switches between light and dark and persists changes', () => {
    const service = TestBed.inject(ThemeService);
    const doc = TestBed.inject(DOCUMENT);
    TestBed.flushEffects();

    service.toggle();
    TestBed.flushEffects();

    expect(service.mode()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    service.toggle();
    TestBed.flushEffects();

    expect(service.mode()).toBe('light');
    expect(service.isDark()).toBe(false);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('setTheme() updates mode, isDark, data-theme attribute, and localStorage', () => {
    const service = TestBed.inject(ThemeService);
    const doc = TestBed.inject(DOCUMENT);
    TestBed.flushEffects();

    service.setTheme('dark');
    TestBed.flushEffects();

    expect(service.mode()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    service.setTheme('light');
    TestBed.flushEffects();

    expect(service.mode()).toBe('light');
    expect(service.isDark()).toBe(false);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });
});

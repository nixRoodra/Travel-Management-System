import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';
export type ThemeAccent = 'teal' | 'blue' | 'orange';
export const THEME_STORAGE_KEY = 'tms_theme_preference';
export const ACCENT_STORAGE_KEY = 'tms_accent_preference';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly mode = signal<ThemeMode>(this.readInitialTheme());
  readonly accent = signal<ThemeAccent>(this.readInitialAccent());
  readonly isDark = computed(() => this.mode() === 'dark');

  constructor() {
    effect(() => {
      const current = this.mode();
      this.document.documentElement.setAttribute('data-theme', current);
      this.persistTheme(current);
    });

    effect(() => {
      const currentAccent = this.accent();
      this.document.documentElement.setAttribute('data-accent', currentAccent);
      this.persistAccent(currentAccent);
    });
  }

  setTheme(mode: ThemeMode): void {
    this.mode.set(mode);
  }

  setAccent(accent: ThemeAccent): void {
    this.accent.set(accent);
  }

  toggle(): void {
    this.mode.update((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  private readInitialTheme(): ThemeMode {
    try {
      const saved = this.document.defaultView?.localStorage?.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage access restrictions
    }
    return 'light';
  }

  private readInitialAccent(): ThemeAccent {
    try {
      const saved = this.document.defaultView?.localStorage?.getItem(ACCENT_STORAGE_KEY);
      if (saved === 'teal' || saved === 'blue' || saved === 'orange') {
        return saved;
      }
    } catch {
      // Ignore storage access restrictions
    }
    return 'teal';
  }

  private persistTheme(mode: ThemeMode): void {
    try {
      this.document.defaultView?.localStorage?.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage access restrictions
    }
  }

  private persistAccent(accent: ThemeAccent): void {
    try {
      this.document.defaultView?.localStorage?.setItem(ACCENT_STORAGE_KEY, accent);
    } catch {
      // Ignore storage access restrictions
    }
  }
}

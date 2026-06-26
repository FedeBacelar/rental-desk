import { Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const storageKey = 'rental-desk-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly themeSignal = signal<ThemeMode>('light');
  readonly theme = this.themeSignal.asReadonly();

  init(): void {
    const stored = localStorage.getItem(storageKey) as ThemeMode | null;
    const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    this.setTheme(stored ?? (systemDark ? 'dark' : 'light'), false);
  }

  toggle(): void {
    this.setTheme(this.themeSignal() === 'dark' ? 'light' : 'dark');
  }

  setTheme(theme: ThemeMode, persist = true): void {
    this.themeSignal.set(theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset['theme'] = theme;

    if (persist) {
      localStorage.setItem(storageKey, theme);
    }
  }

  logoPath(): string {
    return this.themeSignal() === 'dark' ? 'assets/brand/logo-dark.png' : 'assets/brand/logo-light.png';
  }
}

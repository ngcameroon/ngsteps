import { DOCUMENT, Service, effect, inject, signal } from '@angular/core';

const KEY = 'theme';

/** Light or dark. Follows the operating system until the visitor chooses. */
@Service()
export class Theme {
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;

  readonly dark = signal(this.saved() ?? this.systemPrefersDark());

  constructor() {
    effect(() => this.document.documentElement.classList.toggle('dark', this.dark()));
  }

  toggle(): void {
    this.dark.update((dark) => !dark);
    try {
      this.window?.localStorage.setItem(KEY, this.dark() ? 'dark' : 'light');
    } catch {
      // Storage can be blocked. The choice then lasts until the page is closed.
    }
  }

  private saved(): boolean | undefined {
    try {
      const value = this.window?.localStorage.getItem(KEY);
      return value ? value === 'dark' : undefined;
    } catch {
      return undefined;
    }
  }

  private systemPrefersDark(): boolean {
    return this.window?.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }
}

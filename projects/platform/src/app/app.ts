import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMoon, lucideSun } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { SITE_NAME } from './site';
import { Theme } from './theme';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet, HlmButton, NgIcon],
  providers: [provideIcons({ lucideMoon, lucideSun })],
  template: `
    <header class="flex h-14 items-center justify-between border-b px-4 sm:px-6">
      <a
        routerLink="/"
        class="focus-visible:ring-ring flex items-center gap-2.5 rounded-sm text-lg font-bold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-offset-4"
      >
        <svg
          viewBox="0 0 24 24"
          class="size-5 fill-none stroke-current stroke-4"
          aria-hidden="true"
        >
          <path d="M2 5h9M6.5 12h9" class="opacity-45" />
          <path d="M11 19h11" />
        </svg>
        {{ siteName }}
      </a>
      <nav aria-label="Main" class="flex items-center gap-1">
        <a hlmBtn variant="ghost" routerLink="/codelabs">Codelabs</a>
        <a hlmBtn variant="ghost" routerLink="/write">Write</a>
        <button
          hlmBtn
          variant="ghost"
          size="icon"
          [attr.aria-label]="theme.dark() ? 'Switch to light mode' : 'Switch to dark mode'"
          (click)="theme.toggle()"
        >
          <ng-icon [name]="theme.dark() ? 'lucideSun' : 'lucideMoon'" aria-hidden="true" />
        </button>
      </nav>
    </header>
    <main>
      <router-outlet />
    </main>
  `,
})
export class App {
  protected readonly siteName = SITE_NAME;
  protected readonly theme = inject(Theme);
}

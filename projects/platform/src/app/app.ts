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
        class="focus-visible:ring-ring rounded-sm text-lg font-bold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-offset-4"
        >{{ siteName }}</a
      >
      <button
        hlmBtn
        variant="ghost"
        size="icon"
        [attr.aria-label]="theme.dark() ? 'Switch to light mode' : 'Switch to dark mode'"
        (click)="theme.toggle()"
      >
        <ng-icon [name]="theme.dark() ? 'lucideSun' : 'lucideMoon'" aria-hidden="true" />
      </button>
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

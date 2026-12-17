import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { injectSetStatus } from './server-response';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, HlmButton],
  template: `
    <div class="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-20 sm:px-6">
      <h1 class="text-3xl font-bold tracking-tight">This page doesn't exist</h1>
      <p class="text-muted-foreground">
        The link may be old, or the codelab may have been removed.
      </p>
      <a hlmBtn routerLink="/codelabs">See all codelabs</a>
    </div>
  `,
})
export class NotFound {
  constructor() {
    injectSetStatus()(404);
  }
}

import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { Account } from './account';

/** A creator's own codelabs. Empty until the editor exists. */
@Component({
  selector: 'app-my-codelabs-page',
  imports: [RouterLink, HlmButton],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h1 class="text-4xl font-bold tracking-tighter sm:text-6xl">Your codelabs</h1>
        <div class="flex items-center gap-3">
          <p>
            <span class="text-muted-foreground">Signed in as</span>
            {{ account.person()?.name }}
          </p>
          <button hlmBtn variant="outline" (click)="signOut()">Sign out</button>
        </div>
      </div>

      <section class="mt-12 rounded-xl border-2 border-dashed p-8 sm:p-12">
        <h2 class="text-2xl font-bold tracking-tight">Nothing here yet</h2>
        <p class="text-muted-foreground mt-3 max-w-xl text-lg leading-relaxed">
          The editor is the next thing we are building. Until then, see how a codelab is put
          together.
        </p>
        <div class="mt-6 flex flex-wrap gap-3">
          <a hlmBtn size="lg" class="px-5" routerLink="/codelabs/claat-sample"
            >How to write a codelab</a
          >
          <a hlmBtn size="lg" variant="outline" class="px-5" routerLink="/codelabs/tour"
            >What a codelab can contain</a
          >
        </div>
      </section>
    </div>
  `,
})
export class MyCodelabsPage {
  protected readonly account = inject(Account);
  private readonly router = inject(Router);

  protected async signOut(): Promise<void> {
    await this.account.signOut();
    await this.router.navigateByUrl('/');
  }
}

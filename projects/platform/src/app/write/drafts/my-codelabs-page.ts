import { Component, computed, inject, resource, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { Account } from '../account/account';
import { ImportButton, type MarkdownFile } from '../import/import-button';
import { importMarkdown, type Imported } from '../import/import-markdown';
import { Reviews } from '../review/reviews';
import { wholeMinutes, type Draft } from './draft';
import { Drafts } from './drafts';

const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function describeState({ status, comments, publishedAs }: Draft): string {
  if (status === 'review') return 'In review';
  if (status === 'published') return 'Published';
  if (comments.length > 0) return 'Changes asked';
  return publishedAs ? 'New version' : 'Draft';
}

@Component({
  selector: 'app-my-codelabs-page',
  imports: [RouterLink, HlmBadge, HlmButton, ImportButton],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <div class="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-sm">
        <p><span class="text-muted-foreground">Signed in as</span> {{ account.person()?.name }}</p>
        <div class="flex gap-1">
          @if (isReviewer.hasValue() && isReviewer.value()) {
            <a hlmBtn variant="outline" size="sm" routerLink="/write/review">Review codelabs</a>
          }
          <button hlmBtn variant="ghost" size="sm" (click)="signOut()">Sign out</button>
        </div>
      </div>
      <div class="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <h1 class="text-4xl leading-none font-bold tracking-tighter sm:text-6xl">Your codelabs</h1>
        <div class="flex flex-wrap gap-3">
          <app-import-button
            buttonClass="h-12 px-6 text-base"
            [disabled]="busy()"
            (chosen)="importFile($event)"
          />
          <button
            hlmBtn
            size="lg"
            class="h-12 px-6 text-base"
            [disabled]="busy()"
            (click)="create()"
          >
            New codelab
          </button>
        </div>
      </div>
      <p role="alert" class="mt-4 font-medium empty:hidden">{{ problem() }}</p>

      @if (drafts.error()) {
        <p role="alert" class="mt-12">Your codelabs could not be loaded. Try again in a moment.</p>
      } @else if (!drafts.hasValue()) {
        <p role="status" class="text-muted-foreground mt-12">Loading…</p>
      } @else if (rows().length > 0) {
        <ul class="mt-12 border-t">
          @for (draft of rows(); track draft.id) {
            <li
              class="hover:next-line has-focus-visible:ring-ring relative flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b px-4 py-5 has-focus-visible:ring-2 sm:px-6"
            >
              <div>
                <h2 class="text-xl font-bold tracking-tight">
                  <a
                    [routerLink]="['/write', draft.id]"
                    class="outline-none after:absolute after:inset-0"
                    >{{ draft.title }}</a
                  >
                </h2>
                <p class="text-muted-foreground mt-1 text-sm">
                  {{ draft.steps }}, {{ draft.minutes }} min. Changed {{ draft.changed }}.
                </p>
              </div>
              <span hlmBadge [variant]="draft.state === 'Draft' ? 'outline' : 'default'">{{
                draft.state
              }}</span>
            </li>
          }
        </ul>
      } @else {
        <section class="mt-12 rounded-xl border-2 border-dashed p-8 sm:p-12">
          <h2 class="text-2xl font-bold tracking-tight">Nothing here yet</h2>
          <p class="text-muted-foreground mt-3 max-w-xl text-lg leading-relaxed">
            Think of one small thing you can build in twenty minutes. Press
            <b class="text-foreground">New codelab</b> and write the first step.
          </p>
          <p class="mt-6">
            <a routerLink="/codelabs/tour" class="underline underline-offset-4"
              >See what a codelab can contain</a
            >
          </p>
        </section>
      }
    </div>
  `,
})
export class MyCodelabsPage {
  protected readonly account = inject(Account);
  private readonly store = inject(Drafts);
  private readonly reviews = inject(Reviews);
  private readonly router = inject(Router);

  protected readonly isReviewer = resource({
    params: () => this.account.person() ?? undefined,
    loader: ({ params: person }) => this.reviews.isReviewer(person),
  });

  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  protected readonly drafts = rxResource({
    params: () => this.account.person() ?? undefined,
    stream: ({ params: person }) => this.store.ownedBy(person),
  });
  protected readonly rows = computed(() =>
    (this.drafts.hasValue() ? this.drafts.value() : []).map((draft) => ({
      id: draft.id,
      title: draft.title.trim() || 'Untitled codelab',
      steps: draft.steps.length === 1 ? '1 step' : `${draft.steps.length} steps`,
      minutes: draft.steps.reduce((sum, step) => sum + wholeMinutes(step.minutes), 0),
      changed: dates.format(draft.updatedAt),
      state: describeState(draft),
    })),
  );

  protected async importFile({ name, text }: MarkdownFile): Promise<void> {
    try {
      await this.create({ name, ...importMarkdown(text, name) });
    } catch (error) {
      this.problem.set((error as Error).message);
    }
  }

  protected async create(imported?: Imported & { name: string }): Promise<void> {
    const person = this.account.person();
    if (!person) return;
    this.busy.set(true);
    this.problem.set('');
    try {
      const id = await this.store.create(person, imported?.content);
      const notice = imported && { name: imported.name, notes: imported.notes };
      await this.router.navigate(['/write', id], { info: notice });
    } catch {
      this.problem.set('A new codelab could not be made. Check your connection, then try again.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async signOut(): Promise<void> {
    // Leave first: the list may not be read any more after signing out.
    await this.router.navigateByUrl('/');
    await this.account.signOut();
  }
}

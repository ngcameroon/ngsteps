import { Component, computed, inject, resource, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { Account } from '../account/account';
import { Drafts } from '../drafts/drafts';
import { ImportButton, type MarkdownFile } from '../import/import-button';
import { importMarkdown, type Imported } from '../import/import-markdown';
import { Reviews } from '../review/reviews';
import { CodelabRow } from './codelab-row';
import { NextUp } from './next-up';
import { findNext, toOverview, type Stage } from './overview';

const GROUPS: readonly { stage: Stage; title: string }[] = [
  // The one to continue with is shown above the list.
  { stage: 'writing', title: 'Also writing' },
  { stage: 'review', title: 'In review' },
  { stage: 'published', title: 'Published' },
];

@Component({
  selector: 'app-my-codelabs-page',
  imports: [CodelabRow, HlmBadge, HlmButton, ImportButton, NextUp, NgIcon, RouterLink],
  providers: [provideIcons({ lucidePlus })],
  templateUrl: './my-codelabs-page.html',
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
  protected readonly waiting = rxResource({
    params: () => (this.isReviewer.hasValue() && this.isReviewer.value()) || undefined,
    stream: () => this.reviews.waiting(),
  });

  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  protected readonly drafts = rxResource({
    params: () => this.account.person() ?? undefined,
    stream: ({ params: person }) => this.store.ownedBy(person),
  });
  protected readonly codelabs = computed(() => {
    const now = Date.now();
    return (this.drafts.hasValue() ? this.drafts.value() : []).map((draft) =>
      toOverview(draft, now),
    );
  });
  protected readonly next = computed(() => findNext(this.codelabs()));
  protected readonly groups = computed(() => {
    const rest = this.codelabs().filter((codelab) => codelab !== this.next());
    return GROUPS.map(({ stage, title }) => ({
      stage,
      title,
      codelabs: rest.filter((codelab) => codelab.stage === stage),
    })).filter(({ codelabs }) => codelabs.length > 0);
  });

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

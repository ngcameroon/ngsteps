import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { Catalogue } from '../../catalogue/catalogue';
import { SITE_NAME } from '../../site';
import { findProblems, type Draft, type ReviewComment } from '../drafts/draft';
import { Drafts } from '../drafts/drafts';
import { DraftPreview } from '../editor/draft-preview';
import type { Decision } from './review-list-page';
import { ChangedSince, Reviews } from './reviews';

@Component({
  selector: 'app-review-page',
  imports: [DraftPreview, HlmButton, HlmLabel, HlmTextarea, RouterLink],
  templateUrl: './review-page.html',
  host: { '(window:beforeunload)': 'onUnload($event)' },
})
export class ReviewPage {
  readonly id = input.required<string>();

  private readonly store = inject(Drafts);
  private readonly reviews = inject(Reviews);
  private readonly catalogue = inject(Catalogue);
  private readonly router = inject(Router);

  protected readonly draft = resource({
    params: () => this.id(),
    loader: async ({ params: id }) => {
      const draft = await this.store.load(id);
      // Reviewers can load their own drafts at any time, but then there is nothing to decide.
      return draft?.status === 'review' ? draft : undefined;
    },
  });
  protected readonly selected = signal(-1);
  protected readonly lastStep = signal(0);

  private readonly written = signal<ReadonlyMap<number, string>>(new Map());
  protected readonly comment = computed(() => this.written().get(this.selected()) ?? '');
  protected readonly comments = computed<ReviewComment[]>(() => {
    const steps = this.draft.hasValue() ? (this.draft.value()?.steps ?? []) : [];
    return [...this.written()]
      .map(([step, text]) => ({ step, title: steps[step]?.title ?? '', text: text.trim() }))
      .filter((comment) => comment.text)
      .sort((a, b) => a.step - b.step);
  });

  protected readonly confirming = signal(false);
  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  private finished = false;

  constructor() {
    const pageTitle = inject(Title);
    effect(() => {
      const title = this.draft.hasValue() ? this.draft.value()?.title : undefined;
      if (title) pageTitle.setTitle(`Review: ${title} | ${SITE_NAME}`);
    });
  }

  canLeave(): boolean {
    return (
      !this.hasUnsent() || confirm('Your comments are not sent yet. Leave this page and lose them?')
    );
  }

  protected onUnload(event: Event): void {
    if (this.hasUnsent()) event.preventDefault();
  }

  protected show(part: number): void {
    this.selected.set(part);
    if (part >= 0) this.lastStep.set(part);
  }

  protected write(text: string): void {
    this.problem.set('');
    this.confirming.set(false);
    this.written.update((written) => new Map(written).set(this.selected(), text));
  }

  protected askToPublish(draft: Draft): void {
    const [missing] = findProblems(draft);
    if (this.comments().length > 0) {
      this.problem.set('You wrote comments. Send it back with them, or clear them to publish it.');
    } else if (missing) {
      this.problem.set(`It is not complete, so it has to go back. ${missing.text}`);
    } else {
      this.problem.set('');
      this.confirming.set(true);
    }
  }

  protected async publish(draft: Draft): Promise<void> {
    await this.finish(async () => {
      const { address, notice } = await this.reviews.publish(draft);
      this.catalogue.reload();
      return { title: draft.title, address, notice };
    });
  }

  protected async sendBack(draft: Draft): Promise<void> {
    this.confirming.set(false);
    if (this.comments().length === 0) {
      this.problem.set('Write at least one comment, so that the creator knows what to change.');
      return;
    }
    await this.finish(async () => {
      const notice = await this.reviews.sendBack(draft, this.comments());
      return { title: draft.title, notice };
    });
  }

  private async finish(decide: () => Promise<Decision>): Promise<void> {
    this.busy.set(true);
    this.problem.set('');
    try {
      const info = await decide();
      this.finished = true;
      await this.router.navigate(['/write/review'], { info });
    } catch (error) {
      this.confirming.set(false);
      this.problem.set(
        error instanceof ChangedSince
          ? 'Nothing was changed. After you opened this codelab, its creator took it back or someone else reviewed it.'
          : 'That did not work. Check your connection, then try again.',
      );
    } finally {
      this.busy.set(false);
    }
  }

  private hasUnsent(): boolean {
    return !this.finished && this.comments().length > 0;
  }
}

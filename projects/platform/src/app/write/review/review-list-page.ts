import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { wholeMinutes, type Draft } from '../drafts/draft';
import { describeNotice, type Notice } from '../notices/notices';
import { PublishedList } from './published-list';
import { Reviews } from './reviews';

const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export interface Decision {
  readonly title: string;
  readonly address?: string;
  readonly notice: Notice;
}

function describeKind({ publishedAs, comments }: Draft): string | undefined {
  if (publishedAs) return 'New version';
  return comments.length > 0 ? 'Sent again' : undefined;
}

@Component({
  selector: 'app-review-list-page',
  imports: [RouterLink, HlmBadge, HlmButton, PublishedList],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <a hlmBtn variant="ghost" size="sm" class="-ms-2" routerLink="/write">Your codelabs</a>
      <h1 class="mt-6 text-4xl leading-none font-bold tracking-tighter sm:text-6xl">
        Waiting for review
      </h1>
      <p class="text-muted-foreground mt-4 max-w-2xl text-lg text-pretty">
        Follow each codelab like a learner would. Then publish it, or tell the creator what to
        change.
      </p>

      @if (decision(); as done) {
        <p role="status" class="next-line mt-8 px-4 py-3">
          @if (done.address; as address) {
            “{{ done.title }}” is published.
            <a [routerLink]="['/codelabs', address]" class="underline underline-offset-4"
              >See it as a learner</a
            >
          } @else {
            “{{ done.title }}” went back to its creator with your comments.
          }
          {{ describeNotice(done.notice) }}
        </p>
      }

      @if (waiting.error()) {
        <p role="alert" class="mt-12">The codelabs could not be loaded. Try again in a moment.</p>
      } @else if (!waiting.hasValue()) {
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
                    [routerLink]="['/write/review', draft.id]"
                    class="outline-none after:absolute after:inset-0"
                    >{{ draft.title }}</a
                  >
                </h2>
                <p class="text-muted-foreground mt-1 text-sm">
                  By {{ draft.author }}. {{ draft.steps }}, {{ draft.minutes }} min. Sent
                  {{ draft.sent }}.
                </p>
              </div>
              @if (draft.kind; as kind) {
                <span hlmBadge variant="outline">{{ kind }}</span>
              }
            </li>
          }
        </ul>
      } @else {
        <p class="mt-12 rounded-xl border-2 border-dashed p-8 text-lg sm:p-12">
          Nothing is waiting. New codelabs appear here as soon as a creator sends them.
        </p>
      }
      <app-published-list class="mt-16 block" (unpublished)="decision.set(undefined)" />
    </div>
  `,
})
export class ReviewListPage {
  private readonly reviews = inject(Reviews);
  protected readonly describeNotice = describeNotice;

  protected readonly decision = signal(
    inject(Router).currentNavigation()?.extras.info as Decision | undefined,
  );
  protected readonly waiting = rxResource({ stream: () => this.reviews.waiting() });
  protected readonly rows = computed(() =>
    (this.waiting.hasValue() ? this.waiting.value() : []).map((draft) => ({
      id: draft.id,
      title: draft.title.trim() || 'Untitled codelab',
      author: draft.author,
      steps: draft.steps.length === 1 ? '1 step' : `${draft.steps.length} steps`,
      minutes: draft.steps.reduce((sum, step) => sum + wholeMinutes(step.minutes), 0),
      sent: dates.format(draft.updatedAt),
      kind: describeKind(draft),
    })),
  );
}

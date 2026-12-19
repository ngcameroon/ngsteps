import { Component, inject, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { Catalogue } from '../../catalogue/catalogue';
import type { CodelabSummary } from '../../catalogue/codelab-summary';
import { describeNotice } from '../notices/notices';
import { Reviews } from './reviews';

@Component({
  selector: 'app-published-list',
  imports: [RouterLink, HlmButton, HlmLabel, HlmTextarea],
  template: `
    <h2 class="text-2xl font-bold tracking-tight">Published</h2>
    <p role="status" class="next-line mt-4 px-4 py-3 empty:hidden">{{ done() }}</p>

    @if (catalogue.incomplete()) {
      <p role="alert" class="mt-4">
        The published codelabs could not be loaded. Try again in a moment.
      </p>
    } @else if (catalogue.byCreators(); as codelabs) {
      <ul class="mt-4 border-t empty:hidden">
        @for (codelab of codelabs; track codelab.id) {
          <li class="border-b px-4 py-4 sm:px-6">
            <div class="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
              <div>
                <h3 class="font-bold">
                  <a
                    [routerLink]="['/codelabs', codelab.id]"
                    class="focus-visible:ring-ring rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2"
                    >{{ codelab.title }}</a
                  >
                </h3>
                <p class="text-muted-foreground mt-1 text-sm">By {{ codelab.author }}</p>
              </div>
              @if (chosen() !== codelab.id) {
                <button
                  hlmBtn
                  variant="outline"
                  size="sm"
                  [attr.aria-label]="'Unpublish ' + codelab.title"
                  [disabled]="busy()"
                  (click)="choose(codelab.id)"
                >
                  Unpublish
                </button>
              }
            </div>
            @if (chosen() === codelab.id) {
              <div class="mt-4 max-w-2xl">
                <label hlmLabel for="reason">Why should it come off the site?</label>
                <p id="reason-help" class="text-muted-foreground mt-1 text-sm">
                  Learners can no longer open it. The creator gets it back as a draft, with your
                  reason.
                </p>
                <textarea
                  #reason
                  hlmTextarea
                  id="reason"
                  aria-describedby="reason-help"
                  rows="3"
                  maxlength="2000"
                  class="mt-2 text-base md:text-base"
                  (input)="problem.set('')"
                ></textarea>
                <p role="alert" class="mt-2 text-sm font-medium empty:hidden">{{ problem() }}</p>
                <div class="mt-3 flex gap-2">
                  <button hlmBtn [disabled]="busy()" (click)="unpublish(codelab, reason.value)">
                    Unpublish it
                  </button>
                  <button
                    hlmBtn
                    variant="outline"
                    [disabled]="busy()"
                    (click)="chosen.set(undefined)"
                  >
                    Keep it
                  </button>
                </div>
              </div>
            }
          </li>
        } @empty {
          <li class="text-muted-foreground border-b px-4 py-4 sm:px-6">
            No creator's codelab is published yet.
          </li>
        }
      </ul>
    } @else {
      <p class="text-muted-foreground mt-4">Loading…</p>
    }
  `,
})
export class PublishedList {
  readonly unpublished = output();

  private readonly reviews = inject(Reviews);
  protected readonly catalogue = inject(Catalogue);

  protected readonly chosen = signal<string | undefined>(undefined);
  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  protected readonly done = signal('');

  protected choose(id: string): void {
    this.problem.set('');
    this.done.set('');
    this.chosen.set(id);
  }

  protected async unpublish({ id, title }: CodelabSummary, reason: string): Promise<void> {
    if (!reason.trim()) {
      this.problem.set('Write a reason, so that the creator knows what to change.');
      return;
    }
    this.busy.set(true);
    this.problem.set('');
    try {
      const notice = await this.reviews.unpublish(id, reason.trim());
      this.catalogue.reload();
      this.unpublished.emit();
      this.chosen.set(undefined);
      this.done.set(`“${title}” is no longer on the site. ${describeNotice(notice)}`);
    } catch {
      this.problem.set('That did not work. Refresh the page, then try again.');
    } finally {
      this.busy.set(false);
    }
  }
}

import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { StepsCover } from '../../catalogue/steps-cover';
import type { Overview } from './overview';

@Component({
  selector: 'app-codelab-row',
  imports: [HlmBadge, HlmButton, RouterLink, StepsCover],
  template: `
    <div
      class="hover:next-line has-[h3_a:focus-visible]:ring-ring relative flex items-center gap-4 py-4 pe-3 has-[h3_a:focus-visible]:ring-2 sm:gap-6 sm:ps-4 sm:pe-4"
    >
      <app-steps-cover
        class="bg-background h-12 w-16 shrink-0 rounded-md border sm:h-16 sm:w-24"
        [minutes]="codelab().stepMinutes"
        [unfinished]="codelab().unfinished"
      />
      <div class="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div class="min-w-0">
          <h3 class="text-lg leading-snug font-bold tracking-tight wrap-anywhere">
            <!-- The link covers the whole row. -->
            <a
              [routerLink]="['/write', codelab().id]"
              class="outline-none after:absolute after:inset-0"
              >{{ codelab().title }}</a
            >
          </h3>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ codelab().size }}. {{ codelab().changed }}.
          </p>
        </div>
        <div class="flex items-center gap-3 text-sm">
          @if (codelab().stage !== 'published' && codelab().address) {
            <span hlmBadge variant="outline">New version</span>
          }
          @if (codelab().left; as left) {
            <span [class.font-semibold]="codelab().returned">{{ left }}</span>
          }
          @if (codelab().stage === 'published') {
            <a
              hlmBtn
              variant="outline"
              size="sm"
              class="relative"
              [routerLink]="['/codelabs', codelab().address]"
              [attr.aria-label]="'See it on the site: ' + codelab().title"
              >See it on the site</a
            >
          }
        </div>
      </div>
    </div>
  `,
})
export class CodelabRow {
  readonly codelab = input.required<Overview>();
}

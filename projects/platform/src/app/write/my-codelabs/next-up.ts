import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { StepsCover } from '../../catalogue/steps-cover';
import type { Overview } from './overview';

@Component({
  selector: 'app-next-up',
  imports: [HlmButton, RouterLink, StepsCover],
  template: `
    <section
      aria-labelledby="next-up"
      class="next-line grid overflow-hidden rounded-e-xl md:grid-cols-[3fr_2fr]"
    >
      <div class="flex flex-col items-start p-6 sm:p-8">
        <p class="text-muted-foreground text-sm">Continue with</p>
        <h2
          id="next-up"
          class="mt-1 text-2xl leading-tight font-bold tracking-tight text-balance wrap-anywhere sm:text-3xl"
        >
          {{ codelab().title }}
        </h2>
        <p class="mt-4 text-lg">{{ codelab().next }}</p>
        <a
          hlmBtn
          size="lg"
          class="mt-6 h-11 px-5 text-base"
          [routerLink]="['/write', codelab().id]"
        >
          {{ codelab().returned ? 'Read the comments' : 'Open it' }}
        </a>
        <p class="text-muted-foreground mt-auto pt-6 text-sm">
          {{ codelab().size }}. {{ codelab().changed }}.
        </p>
      </div>
      <app-steps-cover
        class="bg-background h-36 border-t md:h-auto md:min-h-64 md:border-s md:border-t-0"
        [minutes]="codelab().stepMinutes"
        [unfinished]="codelab().unfinished"
      />
    </section>
  `,
})
export class NextUp {
  readonly codelab = input.required<Overview>();
}

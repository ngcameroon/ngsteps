import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { LEVEL_LABELS, type CodelabSummary } from './codelab-summary';

@Component({
  selector: 'app-codelab-card',
  imports: [RouterLink, HlmBadge, HlmCardImports],
  host: { class: 'block h-full' },
  template: `
    <article
      hlmCard
      class="hover:ring-foreground/30 has-focus-visible:ring-ring relative h-full transition-shadow has-focus-visible:ring-2"
    >
      <div hlmCardHeader>
        <h2 hlmCardTitle class="text-lg leading-snug font-semibold">
          <!-- The link covers the whole card. -->
          <a
            [routerLink]="['/codelabs', codelab().id]"
            class="outline-none after:absolute after:inset-0"
            >{{ codelab().title }}</a
          >
        </h2>
        <p hlmCardDescription>{{ codelab().summary }}</p>
      </div>
      <ul hlmCardContent class="flex flex-wrap gap-1.5" aria-label="Level and topics">
        <li hlmBadge>{{ level() }}</li>
        @for (topic of codelab().topics; track topic) {
          <li hlmBadge variant="outline">{{ topic }}</li>
        }
      </ul>
      <div hlmCardFooter class="text-muted-foreground mt-auto flex-wrap gap-x-4 gap-y-1">
        <span>{{ codelab().durationMinutes }} min</span>
        @if (codelab().angularVersion; as version) {
          <span>Angular {{ version }}</span>
        }
        <span>By {{ codelab().author }}</span>
      </div>
    </article>
  `,
})
export class CodelabCard {
  readonly codelab = input.required<CodelabSummary>();
  protected readonly level = computed(() => LEVEL_LABELS[this.codelab().level]);
}

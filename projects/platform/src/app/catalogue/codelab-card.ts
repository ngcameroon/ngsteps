import { Component, booleanAttribute, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { totalMinutes, type CodelabSummary } from './codelab-summary';
import { LevelMark } from './level-mark';
import { StepsCover } from './steps-cover';

@Component({
  selector: 'app-codelab-card',
  imports: [RouterLink, HlmBadge, LevelMark, StepsCover],
  host: { class: 'block h-full' },
  template: `
    <article
      class="card has-focus-visible:ring-ring bg-card relative flex h-full flex-col overflow-hidden rounded-xl border has-focus-visible:ring-3"
      [class.featured]="featured()"
    >
      <div class="relative flex border-b" [class.flex-1]="featured()">
        <app-steps-cover class="cover w-full" [minutes]="codelab().stepMinutes" />
        <p class="time absolute top-4 left-5 leading-none font-bold tracking-tighter">
          {{ minutes() }}<span class="ms-1 text-base font-semibold tracking-normal">min</span>
        </p>
      </div>
      <div class="flex flex-col gap-2 p-5" [class]="featured() ? 'sm:p-7' : 'flex-1'">
        <div
          role="heading"
          [attr.aria-level]="headingLevel()"
          class="leading-tight font-bold tracking-tight"
          [class]="featured() ? 'text-2xl sm:text-4xl' : 'text-xl'"
        >
          <!-- The link covers the whole card. -->
          <a
            [routerLink]="['/codelabs', codelab().id]"
            class="outline-none after:absolute after:inset-0"
            >{{ codelab().title }}</a
          >
        </div>
        <p class="text-muted-foreground" [class.sm:text-lg]="featured()">
          {{ codelab().summary }}
        </p>
        <ul class="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-sm">
          <li><app-level-mark [level]="codelab().level" /></li>
          <li>
            {{
              codelab().stepMinutes.length === 1
                ? '1 step'
                : codelab().stepMinutes.length + ' steps'
            }}
          </li>
          @if (codelab().angularVersion; as version) {
            <li>Angular {{ version }}</li>
          }
        </ul>
        <div class="mt-auto pt-3">
          <div
            class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-4 text-sm"
          >
            <p>By {{ codelab().author }}</p>
            <ul class="flex flex-wrap gap-1.5" aria-label="Topics">
              @for (topic of codelab().topics; track topic) {
                <li hlmBadge variant="outline">{{ topic }}</li>
              }
            </ul>
          </div>
        </div>
      </div>
    </article>
  `,
  styles: `
    .card {
      transition:
        transform 200ms ease-out,
        box-shadow 200ms ease-out,
        border-color 200ms ease-out;
    }

    .card:hover,
    .card:has(:focus-visible) {
      border-color: var(--primary);
    }

    .cover {
      height: 10rem;
    }

    .time {
      font-size: 2.25rem;
    }

    @media (hover: hover) {
      .card:hover {
        box-shadow: 0.375rem 0.375rem 0 var(--primary);
        transform: translate(-0.1875rem, -0.1875rem);
      }
    }

    @media (min-width: 40rem) {
      .featured .cover {
        height: auto;
        min-height: 16rem;
      }

      .featured .time {
        font-size: 4.5rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .card {
        transition: none;
      }

      .card:hover {
        transform: none;
      }
    }
  `,
})
export class CodelabCard {
  readonly codelab = input.required<CodelabSummary>();
  /** Keeps the headings in order on pages where the cards are inside a section. */
  readonly headingLevel = input(2);
  /** Larger, for the codelab that we suggest first. */
  readonly featured = input(false, { transform: booleanAttribute });

  protected readonly minutes = computed(() => totalMinutes(this.codelab()));
}

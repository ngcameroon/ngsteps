import { Component, ViewEncapsulation, input } from '@angular/core';
import { Footer } from '../shared/footer';

export const CONTACT_EMAIL = 'angular.cameroon.dev@gmail.com';

@Component({
  selector: 'app-legal-page',
  imports: [Footer],
  // The text comes from the page that uses it, so these styles must reach it. They only apply
  // inside .legal.
  encapsulation: ViewEncapsulation.None,
  template: `
    <article class="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 class="text-4xl font-bold tracking-tight text-balance sm:text-5xl">{{ heading() }}</h1>
      <p class="text-muted-foreground mt-4">Last changed on {{ changed() }}.</p>
      <div class="legal mt-10">
        <ng-content />
      </div>
    </article>
    <app-footer />
  `,
  styles: `
    .legal {
      line-height: 1.75;
    }

    .legal h2 {
      margin-block: 2.5rem 0.75rem;
      font-size: 1.375rem;
      font-weight: 700;
      letter-spacing: -0.01em;
    }

    .legal p,
    .legal ul {
      margin-block-end: 1rem;
    }

    .legal ul {
      padding-inline-start: 1.25rem;
      list-style: disc;
    }

    .legal li {
      margin-block-end: 0.375rem;
    }

    .legal a {
      text-decoration: underline;
      text-underline-offset: 0.2em;
      border-radius: 0.125rem;
    }

    .legal a:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 2px;
    }
  `,
})
export class LegalPage {
  readonly heading = input.required<string>();
  readonly changed = input.required<string>();
}

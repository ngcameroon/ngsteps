import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LEVELS, LEVEL_LABELS } from '../catalogue/codelab-summary';
import { SITE_NAME } from '../site';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="overflow-clip border-t">
      <div class="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:pt-20">
        <div class="grid gap-12 lg:grid-cols-[2fr_3fr]">
          <div>
            <p class="text-2xl leading-tight font-bold tracking-tight text-balance">
              Learn Angular one step at a time.
            </p>
            <p class="text-muted-foreground mt-3 max-w-sm leading-relaxed">
              {{ siteName }} is free, and made by
              <a href="https://www.ngcameroon.com" class="maker">Angular Cameroon</a>. It is not run
              by Google or the Angular team.
            </p>
            <ul class="flex gap-6 text-sm">
              <li><a routerLink="/privacy">Privacy policy</a></li>
              <li><a routerLink="/terms">Terms of use</a></li>
            </ul>
          </div>
          <div class="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            <nav aria-labelledby="footer-learn">
              <h2 id="footer-learn" class="font-semibold">Learn</h2>
              <ul>
                <li><a routerLink="/codelabs">All codelabs</a></li>
                @for (item of levels; track item.level) {
                  <li>
                    <a routerLink="/codelabs" [queryParams]="{ level: item.level }">{{
                      item.label
                    }}</a>
                  </li>
                }
              </ul>
            </nav>
            <nav aria-labelledby="footer-write">
              <h2 id="footer-write" class="font-semibold">Write</h2>
              <ul>
                <li><a routerLink="/write">Your codelabs</a></li>
                <li><a routerLink="/codelabs/claat-sample">How to write a codelab</a></li>
                <li><a routerLink="/codelabs/tour">What a codelab can contain</a></li>
              </ul>
            </nav>
            <nav aria-labelledby="footer-angular">
              <h2 id="footer-angular" class="font-semibold">Angular</h2>
              <ul>
                <li><a href="https://angular.dev">Documentation</a></li>
                <li><a href="https://angular.dev/playground">Playground</a></li>
                <li><a href="https://blog.angular.dev">Blog</a></li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
      <!-- The name climbs, one letter at a time. -->
      <p class="wordmark" aria-hidden="true">
        @for (letter of letters; track $index; let i = $index) {
          <span [style.--i]="i">{{ letter }}</span>
        }
      </p>
    </footer>
  `,
  styles: `
    ul {
      margin-block-start: 0.5rem;
    }

    li a {
      display: inline-block;
      padding-block: 0.375rem;
      border-radius: 0.125rem;
      color: var(--muted-foreground);
      text-underline-offset: 0.25em;
    }

    li a:hover {
      color: var(--foreground);
      text-decoration: underline;
    }

    .maker {
      color: var(--foreground);
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }

    .maker:focus-visible,
    li a:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 2px;
    }

    .wordmark {
      display: flex;
      justify-content: center;
      margin-block: 0.42em -0.2em;
      font-size: clamp(4.5rem, 25vw, 26rem);
      font-weight: 800;
      line-height: 0.95;
      letter-spacing: -0.05em;
      user-select: none;
    }

    .wordmark span {
      /* From grey to solid, like the stairs on the codelab covers. */
      color: color-mix(
        in oklab,
        var(--primary) calc(8% + var(--i) * var(--i) * 2.55%),
        var(--background)
      );
      transform: translateY(calc(var(--i) * -0.045em));
    }
  `,
})
export class Footer {
  protected readonly siteName = SITE_NAME;
  protected readonly letters = [...SITE_NAME];
  protected readonly levels = LEVELS.map((level) => ({ level, label: LEVEL_LABELS[level] }));
}

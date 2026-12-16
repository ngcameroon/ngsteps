import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { BuildDemo } from './build-demo';
import { Cursor } from '../../shared/cursor';
import { StairBackdrop } from './stair-backdrop';

@Component({
  selector: 'app-hero',
  imports: [RouterLink, HlmButton, BuildDemo, Cursor, StairBackdrop],
  template: `
    <div class="relative">
      <app-stair-backdrop />
      <div
        class="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-14 sm:px-6 lg:min-h-[calc(100svh-3.5rem)] lg:grid-cols-2 lg:gap-12 lg:py-8"
      >
        <div>
          <h1 class="leading-[0.98] font-bold tracking-tighter">
            <span class="line">Build your first</span>
            <span class="line">Angular app</span>
            <span class="line">in 18 minutes<app-cursor #cursor watchful /></span>
          </h1>
          <p
            class="text-muted-foreground mt-7 max-w-md text-lg leading-relaxed text-pretty sm:text-xl"
          >
            Short, hands-on codelabs by Angular developers. Every step leaves you with something
            that works.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <a
              hlmBtn
              size="lg"
              class="h-13 px-7 text-base"
              routerLink="/codelabs/signal-counter"
              (pointerenter)="cursor.jump()"
              >Start building</a
            >
            <a
              hlmBtn
              size="lg"
              variant="outline"
              class="dark:bg-background h-13 px-7 text-base"
              routerLink="/codelabs"
              >See all codelabs</a
            >
          </div>
          <p class="text-muted-foreground mt-5 text-sm">Free, with no account needed.</p>
        </div>
        <app-build-demo
          class="min-w-0"
          (advanced)="cursor.jump({ cheer: $event.last })"
          (added)="cursor.jump()"
        />
      </div>
    </div>
  `,
  styles: `
    h1 {
      font-size: clamp(2.75rem, 12.5vw, 5rem);
    }

    .line {
      display: block;
      white-space: nowrap;
      animation: arrive 450ms ease-out backwards;
    }

    .line:nth-child(2) {
      animation-delay: 90ms;
    }

    .line:nth-child(3) {
      animation-delay: 180ms;
    }

    app-cursor {
      /* Out of the flow, so that it does not make its line taller. */
      position: absolute;
      margin-inline-start: 0.1em;
      margin-block-start: 0.03em;
    }

    @keyframes arrive {
      from {
        opacity: 0;
        transform: translateX(-1.5rem);
      }
    }

    @media (min-width: 64rem) {
      h1 {
        font-size: clamp(3.5rem, 5.9vw, 5.25rem);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .line {
        animation: none;
      }
    }
  `,
})
export class Hero {}

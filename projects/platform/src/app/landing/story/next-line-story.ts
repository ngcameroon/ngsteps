import { Component } from '@angular/core';
import { Cursor } from '../../shared/cursor';
import { ScrollSteps } from '../../shared/scroll-steps';

/** Four lines, each a step further in. The mark moves down them as the visitor scrolls. */
@Component({
  selector: 'app-next-line-story',
  imports: [Cursor, ScrollSteps],
  template: `
    <h2
      #scroll="scrollSteps"
      [appScrollSteps]="lines.length"
      class="leading-tight font-bold tracking-tighter"
    >
      @for (line of lines; track line; let i = $index) {
        <span class="line" [class.next-line]="i === scroll.current()" [style.--indent]="i"
          >{{ line }}
          @if (i === scroll.current()) {
            <app-cursor />
          }
        </span>
      }
    </h2>
  `,
  styles: `
    /* The longest line and the cursor fit next to each other on a 320px screen. */
    h2 {
      font-size: clamp(1.4rem, 7.2vw, 4.5rem);
      white-space: nowrap;
    }

    .line {
      display: block;
      margin-inline-start: calc(var(--indent) * clamp(0.75rem, 5vw, 5.5rem));
      padding: 0.1em 0.35em;
      color: var(--muted-foreground);
      transition:
        background-color 200ms ease-out,
        color 200ms ease-out;
    }

    /* Stronger than the line's own grey. */
    .line.next-line {
      color: var(--foreground);
    }

    app-cursor {
      /* Out of the flow, so that a line is as tall with the cursor as without it. */
      position: absolute;
      margin-inline-start: 0.12em;
      margin-block-start: 0.15em;
      animation: land 260ms cubic-bezier(0.3, 1.6, 0.6, 1);
    }

    @keyframes land {
      from {
        transform: translateY(-0.6em);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .line {
        transition: none;
      }

      app-cursor {
        animation: none;
      }
    }
  `,
})
export class NextLineStory {
  protected readonly lines = [
    'Watch a video.',
    'Nod along.',
    'Open an empty editor.',
    'Write the next line.',
  ];
}

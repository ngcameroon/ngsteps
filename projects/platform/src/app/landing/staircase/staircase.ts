import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { Cursor } from '../../shared/cursor';
import { GrowingApp } from './growing-app';
import { canMove } from '../../shared/motion';
import { ScrollSteps } from '../../shared/scroll-steps';

interface Stair {
  readonly title: string;
  readonly minutes: number;
  readonly text: string;
  /** What you write in this step. */
  readonly code?: string;
}

/** The steps of the "Build a counter with signals" codelab. A test keeps the times the same. */
export const STAIRS: readonly Stair[] = [
  { title: "What you'll build", minutes: 1, text: 'It starts as an idea, and a short list.' },
  {
    title: 'Create the project',
    minutes: 4,
    text: 'One command, and your own app is running.',
    code: 'ng new counter',
  },
  {
    title: 'Show a number',
    minutes: 4,
    text: 'Your first signal appears on the page.',
    code: 'signal(0)',
  },
  {
    title: 'Make the buttons work',
    minutes: 4,
    text: 'You click, and your code answers.',
    code: '(click)="change(1)"',
  },
  {
    title: 'Work out a second value',
    minutes: 4,
    text: 'The page keeps itself up to date.',
    code: 'computed(() => …)',
  },
  { title: "What you've learned", minutes: 1, text: 'You built an Angular app. Now change it.' },
];

/**
 * A full-screen staircase that starts as a drawing. As the page scrolls, each stair is built, the
 * cursor hops onto it, and the app gets what that step adds.
 */
@Component({
  selector: 'app-staircase',
  imports: [Cursor, GrowingApp, ScrollSteps],
  templateUrl: './staircase.html',
  styleUrl: './staircase.css',
})
export class Staircase {
  protected readonly stairs = STAIRS.map((stair, i) => ({
    ...stair,
    elapsed: STAIRS.slice(0, i + 1).reduce((sum, { minutes }) => sum + minutes, 0),
  }));
  protected readonly total = this.stairs[this.stairs.length - 1].elapsed;

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scroll = viewChild.required(ScrollSteps);
  private readonly cursor = viewChild.required(Cursor);
  protected readonly current = computed(() => this.scroll().current());

  constructor() {
    let previous = 0;
    effect(() => {
      const step = this.current();
      if (step === previous) return;
      const finished = step === this.stairs.length - 1 && step > previous;
      previous = step;
      // The CSS moves the cursor to its new stair. This adds the jump.
      this.cursor().jump({ cheer: finished });
      this.element.querySelector('.party')?.replaceChildren();
      if (finished) this.celebrate();
    });
  }

  /** Throws squares of paper into the air from the top stair. */
  private celebrate(): void {
    const top = this.element.querySelector<HTMLElement>('.party');
    if (!top || !canMove(top)) return;
    for (let i = 0; i < 22; i++) {
      const square = top.ownerDocument.createElement('i');
      const size = 6 + Math.random() * 10;
      square.style.cssText = `position:absolute;width:${size}px;height:${size}px;background:var(--${i % 3 ? 'primary' : 'muted-foreground'})`;
      top.append(square);
      const x = (Math.random() - 0.65) * 340;
      const y = -60 - Math.random() * 110;
      const turn = (Math.random() - 0.5) * 540;
      square.animate(
        [
          { transform: 'none', opacity: 1, easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)' },
          {
            transform: `translate(${x * 0.7}px, ${y}px) rotate(${turn / 2}deg)`,
            opacity: 1,
            easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
          },
          { transform: `translate(${x}px, ${y + 340}px) rotate(${turn}deg)`, opacity: 0 },
        ],
        // Starts when the cursor lands. Hidden until then.
        { duration: 1300 + Math.random() * 500, delay: 330, fill: 'backwards' },
      ).onfinish = () => square.remove();
    }
  }
}

import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { Cursor } from '../../shared/cursor';
import { canMove } from '../../shared/motion';
import { STAIRS } from '../staircase/staircase';

const MINUTE = 60_000;
const TOTAL = STAIRS.reduce((sum, { minutes }) => sum + minutes, 0);
/** How long the cursor takes to run along the minutes. Also in the CSS. */
const RUN = 1500;

const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

/** The last section: what time it would be if the visitor started the first codelab now. */
@Component({
  selector: 'app-closing',
  imports: [RouterLink, HlmButton, Cursor],
  templateUrl: './closing.html',
  styleUrl: './closing.css',
})
export class Closing {
  protected readonly total = TOTAL;
  /** The minutes of each step, numbered from the start of the codelab. */
  protected readonly steps = STAIRS.map((stair, i) => {
    const before = STAIRS.slice(0, i).reduce((sum, { minutes }) => sum + minutes, 0);
    return Array.from({ length: stair.minutes }, (_, minute) => before + minute);
  });

  // In whole minutes, so that the page only changes when the clock does.
  private readonly minute = signal(Math.floor(Date.now() / MINUTE));
  protected readonly now = computed(() => clock.format(this.minute() * MINUTE));
  protected readonly finish = computed(() => clock.format((this.minute() + TOTAL) * MINUTE));

  /** The minutes have been filled in. */
  protected readonly filled = signal(false);

  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly cursor = viewChild.required(Cursor);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const ticking = setInterval(
      () => this.minute.set(Math.floor(Date.now() / MINUTE)),
      MINUTE / 12,
    );
    destroyRef.onDestroy(() => clearInterval(ticking));

    afterNextRender(() => {
      const track = this.track().nativeElement;
      if (!canMove(track) || typeof IntersectionObserver === 'undefined') {
        this.filled.set(true);
        return;
      }
      let landing: ReturnType<typeof setTimeout>;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          this.filled.set(true);
          landing = setTimeout(() => this.cursor().jump({ cheer: true }), RUN);
        },
        { threshold: 1 },
      );
      observer.observe(track);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        clearTimeout(landing);
      });
    });
  }
}

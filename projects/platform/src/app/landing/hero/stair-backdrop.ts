import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { canMove } from '../../shared/motion';

/**
 * A staircase on squared paper, behind the hero. It rises once when the page opens, and the
 * square under the mouse lights up and fades.
 */
@Component({
  selector: 'app-stair-backdrop',
  host: { 'aria-hidden': 'true' },
  template: `
    @for (stair of stairs; track stair) {
      <div class="stair" [style.--stair]="stair"></div>
    }
  `,
  styles: `
    :host {
      --cell: 3rem;
      /* How many squares wide a stair is. */
      --wide: 1;

      position: absolute;
      inset: 0;
      overflow: clip;
      /* Measured from the bottom right corner, like the stairs. */
      background:
        linear-gradient(to left, var(--grid) 1px, transparent 1px) right bottom / var(--cell)
          var(--cell),
        linear-gradient(to top, var(--grid) 1px, transparent 1px) right bottom / var(--cell)
          var(--cell);
      --grid: color-mix(in oklab, var(--foreground) 5%, transparent);
    }

    .stair {
      position: absolute;
      inset-block-end: 0;
      right: calc((8 - var(--stair)) * var(--wide) * var(--cell));
      width: calc(var(--wide) * var(--cell));
      height: calc(var(--stair) * var(--cell));
      border-block-start: 2px solid color-mix(in oklab, var(--foreground) 22%, transparent);
      background: color-mix(in oklab, var(--foreground) 4%, transparent);
      animation: rise 700ms calc(var(--stair) * 70ms) cubic-bezier(0.2, 0.8, 0.3, 1) backwards;
    }

    /* Added by script, so it is not marked as belonging to this component. */
    :host ::ng-deep .lit {
      position: absolute;
      width: var(--cell);
      height: var(--cell);
      background: color-mix(in oklab, var(--foreground) 16%, transparent);
    }

    @keyframes rise {
      from {
        transform: translateY(100%);
      }
    }

    @media (min-width: 40rem) {
      :host {
        --wide: 2;
      }
    }

    @media (min-width: 64rem) {
      :host {
        --cell: 3.5rem;
      }
    }

    @media (min-width: 100rem) {
      :host {
        --wide: 3;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .stair {
        animation: none;
      }
    }
  `,
})
export class StairBackdrop {
  protected readonly stairs = [1, 2, 3, 4, 5, 6, 7, 8];

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private last = '';

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // The backdrop is behind the content, so the events come from what they share.
      const parent = this.element.parentElement;
      if (!parent || !canMove(this.element)) return;
      const light = (event: PointerEvent) => this.light(event);
      parent.addEventListener('pointermove', light, { passive: true });
      destroyRef.onDestroy(() => parent.removeEventListener('pointermove', light));
    });
  }

  private light({ clientX, clientY }: PointerEvent): void {
    const box = this.element.getBoundingClientRect();
    const size = this.element.firstElementChild!.getBoundingClientRect().height;
    const column = Math.floor((box.right - clientX) / size);
    const row = Math.floor((box.bottom - clientY) / size);
    const square = `${column},${row}`;
    if (square === this.last) return;
    this.last = square;

    const lit = this.element.ownerDocument.createElement('div');
    lit.className = 'lit';
    lit.style.right = `${column * size}px`;
    lit.style.bottom = `${row * size}px`;
    this.element.append(lit);
    lit.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish =
      () => lit.remove();
  }
}

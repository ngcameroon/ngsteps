import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
} from '@angular/core';
import { canMove } from './motion';

/** How far the eyes can move from the middle, in em. */
const REACH = 0.045;

/** The text cursor that shows where the next line goes. Sized by the font size around it. */
@Component({
  selector: 'app-cursor',
  host: { 'aria-hidden': 'true' },
  template: `<i></i><i></i>`,
  styles: `
    :host {
      display: inline-flex;
      justify-content: center;
      gap: 0.12em;
      width: 0.5em;
      height: 0.95em;
      padding-block-start: 0.2em;
      border-radius: 0.07em;
      background: var(--cursor, var(--primary));
      transform-origin: bottom;
    }

    i {
      width: 0.09em;
      height: 0.16em;
      border-radius: 0.05em;
      background: var(--cursor-eyes, var(--primary-foreground));
      transform: translate(var(--look-x, 0), var(--look-y, 0));
    }
  `,
})
export class Cursor {
  /** The eyes follow the mouse. */
  readonly watchful = input(false, { transform: booleanAttribute });

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (!this.watchful() || !canMove(this.element)) return;
      const window = this.element.ownerDocument.defaultView!;
      const look = (event: PointerEvent) => this.look(event);
      window.addEventListener('pointermove', look, { passive: true });
      destroyRef.onDestroy(() => window.removeEventListener('pointermove', look));
    });
  }

  /** Jumps on the spot. A cheer is a second, smaller jump. */
  jump({ cheer = false } = {}): void {
    if (!canMove(this.element)) return;
    const up = { easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' };
    const down = { easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' };
    const first = [
      { transform: 'none', ...up },
      { transform: 'translateY(-1.1em) scale(0.92, 1.08)', ...down },
      { transform: 'scale(1.18, 0.82)' },
    ];
    const second = [
      { transform: 'translateY(-0.7em) scale(0.95, 1.05)', ...down },
      { transform: 'scale(1.12, 0.88)' },
    ];
    this.element.getAnimations().forEach((animation) => animation.cancel());
    this.element.animate([...first, ...(cheer ? second : []), { transform: 'none' }], {
      duration: cheer ? 900 : 480,
    });
  }

  private look({ clientX, clientY }: PointerEvent): void {
    const box = this.element.getBoundingClientRect();
    const x = clientX - (box.left + box.width / 2);
    const y = clientY - (box.top + box.height / 3);
    // Looks straight ahead when the mouse is on top of it.
    const distance = Math.max(Math.hypot(x, y), 40);
    this.element.style.setProperty('--look-x', `${(x / distance) * REACH}em`);
    this.element.style.setProperty('--look-y', `${(y / distance) * REACH}em`);
  }
}

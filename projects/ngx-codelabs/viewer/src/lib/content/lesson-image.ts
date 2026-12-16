import { Component, ElementRef, afterRenderEffect, input, signal, viewChild } from '@angular/core';

/** An image with an optional caption. Opens at full size if the lesson has to shrink it. */
@Component({
  selector: 'cl-lesson-image',
  template: `
    @if (zoomable() && !inLink()) {
      <button
        type="button"
        class="zoom"
        [attr.aria-label]="'Enlarge image' + (alt() ? ': ' + alt() : '')"
        (click)="open.set(true)"
      >
        <img alt="" [src]="src()" [style.width.px]="widthPx()" />
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />
        </svg>
      </button>
    } @else {
      <img
        loading="lazy"
        [src]="src()"
        [alt]="alt()"
        [style.width.px]="widthPx()"
        (load)="measure($event)"
      />
    }
    @if (caption()) {
      <span class="caption">{{ caption() }}</span>
    }
    @if (open()) {
      <dialog #dialog [attr.aria-label]="alt() || 'Image'" (close)="open.set(false)">
        <!-- Focusable, so that a large image can be scrolled with the keyboard. -->
        <div
          class="scroll"
          role="group"
          aria-label="Full size"
          tabindex="0"
          (click)="dialog.close()"
        >
          <img [src]="src()" [alt]="alt()" />
        </div>
        <button type="button" class="close" autofocus (click)="dialog.close()">Close</button>
      </dialog>
    }
  `,
  styleUrl: './lesson-image.css',
})
export class LessonImage {
  readonly src = input.required<string>();
  readonly alt = input('');
  readonly caption = input<string>();
  readonly widthPx = input<number>();
  /** A linked image follows its link instead of opening. */
  readonly inLink = input(false);

  protected readonly zoomable = signal(false);
  protected readonly open = signal(false);

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterRenderEffect(() => {
      const dialog = this.dialog()?.nativeElement;
      if (dialog && !dialog.open) dialog.showModal();
    });
  }

  protected measure(event: Event): void {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    // Only worth opening if there is clearly more to see.
    this.zoomable.set(image.naturalWidth > image.clientWidth * 1.2);
  }
}

import { Component, computed, input } from '@angular/core';

/** The counter from the first codelab, as it looks after each of its steps. A picture, not a control. */
@Component({
  selector: 'app-growing-app',
  host: { 'aria-hidden': 'true' },
  template: `
    <div class="window" [class.plan]="step() === 0" [class.finished]="step() === 5">
      <div class="bar">
        <i></i><i></i><i></i>
        @if (step() > 0) {
          <span class="arrive">localhost:4200</span>
        }
      </div>
      <div class="page">
        @switch (step()) {
          @case (0) {
            <div class="sketch wide"></div>
            <div class="buttons">
              <div class="sketch"></div>
              <div class="sketch"></div>
              <div class="sketch"></div>
            </div>
          }
          @case (1) {
            <p class="arrive">Hello, counter</p>
          }
          @default {
            <p class="arrive">
              Count: <b>{{ count() }}</b>
              @if (step() > 3) {
                <span class="arrive"> ({{ count() % 2 ? 'odd' : 'even' }})</span>
              }
            </p>
            @if (step() > 2) {
              <div class="buttons arrive">
                <span>Take away 1</span>
                <span class="pressed">Add 1</span>
                <span>Reset</span>
              </div>
            }
          }
        }
      </div>
    </div>
  `,
  styleUrl: './growing-app.css',
})
export class GrowingApp {
  /** The codelab step, counted from 0. */
  readonly step = input.required<number>();
  /** As if someone pressed "Add 1" since the buttons started to work. */
  protected readonly count = computed(() => Math.max(this.step() - 2, 0));
}

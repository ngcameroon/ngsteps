import { Component, DestroyRef, computed, inject, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';

interface Line {
  readonly text: string;
  /** The step that adds this line, counted from 0. */
  readonly step: number;
  /** The line that runs when the visitor presses the button in the app. */
  readonly runs?: boolean;
}

const STEPS = ['Show a number', 'Make it count', 'Let it react'];

const EXPLANATIONS = [
  'A signal holds a value. Put it in the template and it shows up on the page.',
  'Now add a button. Press it in the app below and watch which line runs.',
  'A computed value follows the number by itself. Press the button again.',
];

const CODE: readonly Line[] = [
  { step: 0, text: '@Component({' },
  { step: 0, text: "  selector: 'app-root'," },
  { step: 0, text: '  template: `' },
  { step: 0, text: '    <p>{{ count() }}</p>' },
  { step: 2, text: '    <p>{{ parity() }}</p>' },
  { step: 1, text: '    <button (click)="add()">Add 1</button>' },
  { step: 0, text: '  `,' },
  { step: 0, text: '})' },
  { step: 0, text: 'export class App {' },
  { step: 0, text: '  count = signal(0);' },
  { step: 2, text: "  parity = computed(() => this.count() % 2 ? 'odd' : 'even');" },
  { step: 1, text: '  add() {' },
  { step: 1, text: '    this.count.update((n) => n + 1);', runs: true },
  { step: 1, text: '  }' },
  { step: 0, text: '}' },
];

/** A three-step codelab that runs on the landing page: the code grows, and so does the app. */
@Component({
  selector: 'app-build-demo',
  imports: [RouterLink, HlmButton],
  templateUrl: './build-demo.html',
  styleUrl: './build-demo.css',
})
export class BuildDemo {
  /** The visitor went to the next step. */
  readonly advanced = output<{ last: boolean }>();
  /** The visitor pressed the button in the app. */
  readonly added = output<void>();

  protected readonly steps = STEPS;
  protected readonly lineCount = CODE.length;
  protected readonly step = signal(0);
  protected readonly isLast = computed(() => this.step() === STEPS.length - 1);
  protected readonly explanation = computed(() => EXPLANATIONS[this.step()]);
  protected readonly lines = computed(() => CODE.filter((line) => line.step <= this.step()));

  // The app that the code describes.
  protected readonly count = signal(0);
  protected readonly parity = computed(() => (this.count() % 2 ? 'odd' : 'even'));
  protected readonly running = signal(false);

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected add(): void {
    this.count.update((n) => n + 1);
    this.added.emit();
    this.running.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.running.set(false), 600);
  }

  protected next(): void {
    if (this.isLast()) {
      this.count.set(0);
      this.step.set(0);
    } else {
      this.step.update((step) => step + 1);
      this.advanced.emit({ last: this.isLast() });
    }
  }
}

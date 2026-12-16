import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import type { CodeNode } from '@ngx-codelabs/core';

const FEEDBACK_MS = 2000;

/** A code or terminal block with a copy button. */
@Component({
  selector: 'cl-code-block',
  template: `
    <div class="bar">
      <span>{{ label() }}</span>
      <button type="button" (click)="copy()">Copy</button>
      <span class="status" role="status">{{ status() }}</span>
    </div>
    <pre tabindex="0" role="group" [attr.aria-label]="label()"><code>{{ node().value }}</code></pre>
  `,
  styles: `
    :host {
      display: block;
      margin-block: 1rem;
      border-radius: 0.5rem;
      overflow: hidden;
      background: var(--cl-code-background, #1b1f27);
      color: var(--cl-code-text, #e8eaf0);
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.375rem 1rem;
      border-bottom: 1px solid #3a4150;
      font-size: 0.8125rem;
    }
    button {
      order: 1;
      padding: 0.25rem 0.625rem;
      border: 1px solid #8a93a6;
      border-radius: 0.25rem;
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .status {
      margin-inline-start: auto;
    }
    pre {
      margin: 0;
      padding: 1rem;
      overflow-x: auto;
      white-space: pre;
      tab-size: 2;
      font: 0.875rem/1.6 var(--cl-code-font, ui-monospace, Consolas, monospace);
    }
    code {
      font: inherit;
    }
    button:focus-visible,
    pre:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: -2px;
    }
  `,
})
export class CodeBlock {
  readonly node = input.required<CodeNode>();

  protected readonly status = signal('');
  protected readonly label = computed(() =>
    this.node().terminal ? 'Terminal' : (this.node().language ?? 'Code'),
  );

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async copy(): Promise<void> {
    try {
      // Undefined outside secure contexts, which also lands in the catch block.
      await navigator.clipboard.writeText(this.node().value);
      this.status.set('Copied');
    } catch {
      this.status.set('Copy failed');
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.status.set(''), FEEDBACK_MS);
  }
}

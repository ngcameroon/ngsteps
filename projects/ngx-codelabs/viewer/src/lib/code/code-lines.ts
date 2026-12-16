import { Component, input } from '@angular/core';
import type { CodeLine } from './code-highlighter';

/**
 * The lines inside a `<pre>`. A separate component because Angular keeps template whitespace
 * inside `<pre>`, where it would show up in the code.
 */
@Component({
  selector: 'code[clCodeLines]',
  template: `
    @for (line of lines(); track $index) {
      <span [class.marked]="marked().has($index + 1)">
        @for (token of line; track $index) {
          <span
            [style.--light]="token.light"
            [style.--dark]="token.dark"
            [class.token]="token.light"
            [textContent]="token.text"
          ></span>
        }
      </span>
      @if (!$last) {
        <span [textContent]="newline"></span>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      width: max-content;
      min-width: 100%;
      padding: 1rem;
      box-sizing: border-box;
      font: inherit;
    }
    .token {
      color: light-dark(var(--light), var(--dark));
    }
    .marked {
      display: inline-block;
      box-sizing: content-box;
      width: 100%;
      margin-inline: -1rem;
      padding-inline: 1rem;
      background: var(--_code-marked);
      box-shadow: inset 0.1875rem 0 0 var(--_primary);
    }
  `,
})
export class CodeLines {
  readonly lines = input.required<readonly CodeLine[]>({ alias: 'clCodeLines' });
  /** Line numbers to emphasise, counting from 1. */
  readonly marked = input.required<ReadonlySet<number>>();

  protected readonly newline = '\n';
}

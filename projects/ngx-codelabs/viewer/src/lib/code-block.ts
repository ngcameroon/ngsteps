import { Component, DestroyRef, computed, inject, input, resource, signal } from '@angular/core';
import type { CodeNode } from '@ngx-codelabs/core';
import { CodeHighlighter, type CodeLine } from './code-highlighter';
import { CodeLines } from './code-lines';

const FEEDBACK_MS = 2000;

/** Display names for the short names that authors write. Others show as written. */
const LANGUAGE_NAMES = new Map([
  ['ts', 'TypeScript'],
  ['typescript', 'TypeScript'],
  ['angular-ts', 'TypeScript'],
  ['js', 'JavaScript'],
  ['javascript', 'JavaScript'],
  ['html', 'HTML'],
  ['angular-html', 'HTML'],
  ['css', 'CSS'],
  ['scss', 'SCSS'],
  ['json', 'JSON'],
  ['xml', 'XML'],
  ['yaml', 'YAML'],
  ['yml', 'YAML'],
  ['sql', 'SQL'],
  ['md', 'Markdown'],
  ['markdown', 'Markdown'],
  ['bash', 'Bash'],
  ['sh', 'Shell'],
  ['shell', 'Shell'],
  ['powershell', 'PowerShell'],
  ['docker', 'Dockerfile'],
  ['dockerfile', 'Dockerfile'],
  ['py', 'Python'],
  ['python', 'Python'],
  ['java', 'Java'],
  ['kt', 'Kotlin'],
  ['kotlin', 'Kotlin'],
  ['dart', 'Dart'],
  ['go', 'Go'],
  ['swift', 'Swift'],
]);

/** A code or terminal block with a copy button. */
@Component({
  selector: 'cl-code-block',
  imports: [CodeLines],
  host: { translate: 'no', '[class.terminal]': 'node().terminal' },
  template: `
    <div class="bar">
      <span class="label" [class.filename]="node().filename">{{ label() }}</span>
      <span role="status" [class.visually-hidden]="copyState() !== 'failed'">{{ status() }}</span>
      <button type="button" aria-label="Copy code" (click)="copy()">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          @if (copyState() === 'copied') {
            <path d="m5 13 4 4L19 7" />
          } @else {
            <path d="M9 9h11v11H9zM5 15H4V4h11v1" />
          }
        </svg>
        <span aria-hidden="true">{{ copyState() === 'copied' ? 'Copied' : 'Copy' }}</span>
      </button>
    </div>
    <pre
      tabindex="0"
      role="group"
      [attr.aria-label]="label()"
    ><code [clCodeLines]="lines()" [marked]="marked()"></code></pre>
  `,
  styleUrl: './code-block.css',
})
export class CodeBlock {
  readonly node = input.required<CodeNode>();

  /** Without the final line break, which would run a command as soon as it is pasted. */
  private readonly code = computed(() => this.node().value.replace(/\n$/, ''));

  protected readonly label = computed(() => {
    const { filename, terminal, language } = this.node();
    if (filename) return filename;
    if (terminal) return 'Terminal';
    return language ? (LANGUAGE_NAMES.get(language.toLowerCase()) ?? language) : 'Code';
  });
  protected readonly marked = computed(() => new Set(this.node().highlightedLines));

  private readonly highlighter = inject(CodeHighlighter);
  private readonly highlighted = resource({
    params: () => {
      const language = this.node().language;
      return language ? { code: this.code(), language } : undefined;
    },
    loader: ({ params }) => this.highlighter.highlight(params.code, params.language),
  });
  /** Plain text until the colours are ready. The layout is the same, so nothing jumps. */
  protected readonly lines = computed<readonly CodeLine[]>(() => {
    const highlighted = this.highlighted.hasValue() ? this.highlighted.value() : null;
    return (
      highlighted ??
      this.code()
        .split('\n')
        .map((text) => [{ text }])
    );
  });

  protected readonly copyState = signal<'idle' | 'copied' | 'failed'>('idle');
  protected readonly status = computed(
    () => ({ idle: '', copied: 'Copied', failed: 'Could not copy' })[this.copyState()],
  );
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async copy(): Promise<void> {
    try {
      // Undefined outside secure contexts, which also lands in the catch block.
      await navigator.clipboard.writeText(this.code());
      this.copyState.set('copied');
    } catch {
      this.copyState.set('failed');
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copyState.set('idle'), FEEDBACK_MS);
  }
}

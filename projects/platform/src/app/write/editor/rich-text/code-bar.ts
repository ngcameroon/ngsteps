import { Component, computed, input, output } from '@angular/core';
import { Picker, type PickerOption } from '../../../shared/picker';

export interface CodeSettings {
  readonly language: string;
  readonly filename: string;
  /** For example `2,4-6`. */
  readonly lines: string;
}

const LANGUAGES: readonly PickerOption[] = [
  { value: 'ts', label: 'TypeScript' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'scss', label: 'SCSS' },
  { value: 'json', label: 'JSON' },
  { value: 'bash', label: 'Shell' },
  { value: 'console', label: 'Terminal' },
  { value: '', label: 'Plain text' },
];

/** The settings above a code block in the editor. */
@Component({
  selector: 'app-code-bar',
  imports: [Picker],
  host: { contenteditable: 'false' },
  template: `
    <app-picker
      label="Language"
      labelHidden
      size="sm"
      triggerClass="w-32 border-0 bg-transparent shadow-none dark:bg-transparent"
      [options]="languages()"
      [value]="settings().language"
      [disabled]="locked()"
      (valueChange)="change({ language: $event })"
    />
    @if (settings().language !== 'console') {
      <input
        #filename
        aria-label="File name"
        placeholder="File name"
        class="name"
        [value]="settings().filename"
        [readOnly]="locked()"
        (input)="change({ filename: filename.value })"
      />
      <input
        #lines
        aria-label="Lines to mark, for example 2,4-6"
        placeholder="Mark lines 2,4-6"
        class="lines"
        [value]="settings().lines"
        [readOnly]="locked()"
        (input)="change({ lines: lines.value })"
      />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.25rem;
      padding: 0.25rem;
      background: var(--muted);
      font-size: 0.8125rem;
    }

    input {
      min-width: 0;
      height: 2rem;
      padding-inline: 0.5rem;
      border-radius: 0.375rem;
      background: transparent;
    }

    input::placeholder {
      color: var(--muted-foreground);
    }

    input:focus-visible {
      outline: 2px solid var(--ring);
    }

    .name {
      flex: 1 1 8rem;
      font-family: var(--font-mono);
    }

    .lines {
      flex: 0 1 8.5rem;
    }
  `,
})
export class CodeBar {
  readonly settings = input.required<CodeSettings>();
  readonly locked = input(false);
  readonly settingsChange = output<CodeSettings>();

  /** With the current one, if it is not in our list. */
  protected readonly languages = computed(() => {
    const { language } = this.settings();
    return LANGUAGES.some(({ value }) => value === language)
      ? LANGUAGES
      : [...LANGUAGES, { value: language, label: language }];
  });

  protected change(change: Partial<CodeSettings>): void {
    this.settingsChange.emit({ ...this.settings(), ...change });
  }
}

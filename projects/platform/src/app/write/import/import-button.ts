import { Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFileUp } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';

export interface MarkdownFile {
  readonly name: string;
  readonly text: string;
}

@Component({
  selector: 'app-import-button',
  imports: [HlmButton, NgIcon],
  providers: [provideIcons({ lucideFileUp })],
  template: `
    <button
      hlmBtn
      type="button"
      variant="outline"
      [class]="buttonClass()"
      [disabled]="disabled()"
      (click)="picker.click()"
    >
      <ng-icon name="lucideFileUp" aria-hidden="true" />
      Import .md file
    </button>
    <input
      #picker
      type="file"
      hidden
      accept=".md,.markdown,text/markdown"
      (change)="read(picker)"
    />
  `,
})
export class ImportButton {
  readonly disabled = input(false);
  readonly buttonClass = input('');
  readonly chosen = output<MarkdownFile>();

  protected async read(picker: HTMLInputElement): Promise<void> {
    const file = picker.files?.[0];
    if (!file) return;
    const text = await file.text();
    // So that the same file can be chosen again after it was changed.
    picker.value = '';
    this.chosen.emit({ name: file.name, text });
  }
}

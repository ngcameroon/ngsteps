import { Component, computed, input, output } from '@angular/core';
import { CodelabViewer } from '@ngx-codelabs/viewer';
import { CodelabCard } from '../../catalogue/codelab-card';
import { toCodelab, toSummary, type DraftContent } from '../drafts/draft';

@Component({
  selector: 'app-draft-preview',
  imports: [CodelabCard, CodelabViewer],
  template: `
    @if (step() < 0) {
      <div class="squared-paper h-full overflow-y-auto p-6 sm:p-10">
        <div class="mx-auto max-w-md">
          <p class="text-muted-foreground mb-4 text-sm">In the list of codelabs</p>
          <!-- A picture of the card. Its link does not go anywhere yet. -->
          <div inert><app-codelab-card [codelab]="summary()" /></div>
        </div>
      </div>
    } @else {
      <cl-codelab-viewer
        [codelab]="codelab()"
        [step]="step()"
        [trackProgress]="false"
        (stepChange)="stepChange.emit($event ?? 0)"
      />
    }
  `,
  styles: `
    :host {
      display: block;
      --cl-height: 100%;
    }
  `,
})
export class DraftPreview {
  readonly id = input.required<string>();
  readonly author = input.required<string>();
  readonly content = input.required<DraftContent>();
  readonly step = input.required<number>();
  readonly stepChange = output<number>();

  protected readonly codelab = computed(() => toCodelab(this.id(), this.author(), this.content()));
  protected readonly summary = computed(() => toSummary(this.id(), this.author(), this.content()));
}

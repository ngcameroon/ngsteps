import { httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';
import { parseCodelab } from '@ngx-codelabs/core';
import { CodelabViewer, StepQueryParam } from '@ngx-codelabs/viewer';

/** Loads a Markdown codelab and parses it in the browser. The builder will do this ahead of time. */
@Component({
  selector: 'demo-codelab-page',
  imports: [CodelabViewer, StepQueryParam],
  template: `
    @if (codelab.error()) {
      <p role="alert">This codelab could not be loaded.</p>
    } @else if (codelab.hasValue()) {
      @for (lab of [codelab.value()]; track lab) {
        <cl-codelab-viewer
          [codelab]="lab"
          [assetBaseUrl]="baseUrl()"
          stepQueryParam
          persistProgress
        />
      }
    } @else {
      <p role="status">Loading…</p>
    }
  `,
  styles: `
    :host {
      display: block;
      height: 100%;
      --cl-height: 100%;
    }
    p {
      padding: 1.5rem;
    }
  `,
})
export class CodelabPage {
  /** From the route. */
  readonly id = input.required<string>();

  protected readonly baseUrl = computed(() => `/codelabs/${encodeURIComponent(this.id())}`);
  protected readonly codelab = httpResource.text(() => `${this.baseUrl()}/codelab.md`, {
    parse: (markdown) => parseCodelab(markdown),
  });
}

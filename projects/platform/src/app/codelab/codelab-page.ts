import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { parseCodelab } from '@ngx-codelabs/core';
import { CodelabViewer, StepQueryParam } from '@ngx-codelabs/viewer';
import { Catalogue } from '../catalogue/catalogue';
import { NotFound } from '../not-found';
import { SITE_NAME } from '../site';

/** Loads a codelab's Markdown and shows it in the viewer. */
@Component({
  selector: 'app-codelab-page',
  imports: [CodelabViewer, StepQueryParam, NotFound],
  template: `
    @if (missing()) {
      <app-not-found />
    } @else if (catalogue.failed() || codelab.error()) {
      <p role="alert" class="p-6">This codelab could not be loaded. Try again in a moment.</p>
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
      <p role="status" class="p-6">Loading…</p>
    }
  `,
  styles: `
    /* Everything below the site's header, which is 3.5rem tall (h-14). */
    :host {
      display: block;
      --cl-height: calc(100dvh - 3.5rem);
    }
  `,
})
export class CodelabPage {
  /** From the route. */
  readonly id = input.required<string>();

  private readonly title = inject(Title);
  protected readonly catalogue = inject(Catalogue);

  private readonly summary = computed(() =>
    this.catalogue.codelabs()?.find((codelab) => codelab.id === this.id()),
  );
  protected readonly missing = computed(() => !!this.catalogue.codelabs() && !this.summary());
  protected readonly baseUrl = computed(() => `/codelabs/${encodeURIComponent(this.id())}`);
  protected readonly codelab = httpResource.text(
    () => (this.summary() ? `${this.baseUrl()}/codelab.md` : undefined),
    { parse: (markdown) => parseCodelab(markdown) },
  );

  constructor() {
    effect(() => {
      const name = this.missing() ? 'Page not found' : this.summary()?.title;
      if (name) this.title.setTitle(`${name} | ${SITE_NAME}`);
    });
  }
}

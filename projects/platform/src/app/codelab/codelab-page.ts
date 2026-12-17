import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { parseCodelab } from '@ngx-codelabs/core';
import { CodelabViewer, StepQueryParam } from '@ngx-codelabs/viewer';
import { Catalogue } from '../catalogue/catalogue';
import { publishedUrl, readCodelab } from '../catalogue/published';
import { NotFound } from '../not-found';
import { SITE_NAME } from '../site';

@Component({
  selector: 'app-codelab-page',
  imports: [CodelabViewer, StepQueryParam, NotFound],
  template: `
    @if (missing()) {
      <app-not-found />
    } @else if (failed()) {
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
  readonly id = input.required<string>();

  private readonly title = inject(Title);
  protected readonly catalogue = inject(Catalogue);

  private readonly summary = computed(() =>
    this.catalogue.codelabs()?.find((codelab) => codelab.id === this.id()),
  );
  private readonly notFound = computed(() => !!this.catalogue.codelabs() && !this.summary());
  protected readonly missing = computed(() => this.notFound() && !this.catalogue.incomplete());
  protected readonly failed = computed(
    () => this.catalogue.failed() || this.notFound() || this.codelab.error() !== undefined,
  );

  private readonly included = computed(() => this.catalogue.isIncluded(this.id()));
  protected readonly baseUrl = computed(() => `/codelabs/${encodeURIComponent(this.id())}`);
  protected readonly codelab = httpResource.text(
    () => {
      if (!this.summary()) return undefined;
      return this.included() ? `${this.baseUrl()}/codelab.md` : publishedUrl(this.id());
    },
    { parse: (text) => (this.included() ? parseCodelab(text) : readCodelab(text)) },
  );

  constructor() {
    effect(() => {
      const name = this.missing() ? 'Page not found' : this.summary()?.title;
      if (name) this.title.setTitle(`${name} | ${SITE_NAME}`);
    });
  }
}

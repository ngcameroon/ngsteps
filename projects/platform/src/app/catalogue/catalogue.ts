import { httpResource } from '@angular/common/http';
import { Service, computed } from '@angular/core';
import type { CodelabSummary } from './codelab-summary';
import { publishedList, readSummaries } from './published';

/** Codelabs that come with the site, and those that creators published. */
@Service()
export class Catalogue {
  private readonly included = httpResource<CodelabSummary[]>(() => '/catalogue.json');
  private readonly published = httpResource(() => publishedList, { parse: readSummaries });

  readonly failed = computed(() => this.included.error() !== undefined);
  /** Some codelabs are missing, because only those that come with the site could be loaded. */
  readonly incomplete = computed(() => this.published.error() !== undefined);
  /** Newest first. Undefined until loaded. */
  readonly codelabs = computed(() => {
    if (!this.included.hasValue()) return undefined;
    if (this.published.hasValue()) return [...this.published.value(), ...this.included.value()];
    return this.incomplete() ? this.included.value() : undefined;
  });
  readonly topics = computed(() =>
    [...new Set(this.codelabs()?.flatMap((codelab) => codelab.topics))].sort(),
  );

  /** Whether its content is a file of the site. */
  isIncluded(id: string): boolean {
    return this.included.hasValue() && this.included.value().some((codelab) => codelab.id === id);
  }

  /** Call it after publishing, so that the new codelab is there without a refresh. */
  reload(): void {
    this.published.reload();
  }
}

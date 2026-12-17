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
  readonly byCreators = computed(() =>
    this.published.hasValue() ? this.published.value() : undefined,
  );
  /** All of them, newest first. Undefined until loaded. */
  readonly codelabs = computed(() => {
    if (!this.included.hasValue()) return undefined;
    const byCreators = this.byCreators();
    if (byCreators) return [...byCreators, ...this.included.value()];
    return this.incomplete() ? this.included.value() : undefined;
  });
  readonly topics = computed(() =>
    [...new Set(this.codelabs()?.flatMap((codelab) => codelab.topics))].sort(),
  );

  /** Whether its content is a file of the site. */
  isIncluded(id: string): boolean {
    return this.included.hasValue() && this.included.value().some((codelab) => codelab.id === id);
  }

  /** Call it after publishing or unpublishing, so that visitors need no refresh. */
  reload(): void {
    this.published.reload();
  }
}

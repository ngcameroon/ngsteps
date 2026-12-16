import { httpResource } from '@angular/common/http';
import { Service, computed } from '@angular/core';
import type { CodelabSummary } from './codelab-summary';

/** The published codelabs. Read from a file until the platform has a database. */
@Service()
export class Catalogue {
  private readonly resource = httpResource<CodelabSummary[]>(() => '/catalogue.json');

  readonly failed = computed(() => this.resource.error() !== undefined);
  /** Undefined until loaded. */
  readonly codelabs = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  readonly topics = computed(() =>
    [...new Set(this.codelabs()?.flatMap((codelab) => codelab.topics))].sort(),
  );
}

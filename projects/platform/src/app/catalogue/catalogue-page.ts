import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { Catalogue } from './catalogue';
import { CodelabCard } from './codelab-card';
import { LEVELS, LEVEL_LABELS, filterCodelabs } from './codelab-summary';

/** Every codelab, with a search and filters that are kept in the URL so they can be shared. */
@Component({
  selector: 'app-catalogue-page',
  imports: [CodelabCard, HlmButton, HlmInput, HlmNativeSelectImports],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 class="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
        Learn Angular by building
      </h1>
      <p class="text-muted-foreground mt-4 max-w-2xl text-lg text-pretty">
        Step-by-step codelabs written by Angular developers. Pick one, follow the steps, and finish
        with something that works.
      </p>

      <search class="mt-10 flex flex-wrap items-center gap-3">
        <input
          hlmInput
          type="search"
          class="sm:max-w-xs"
          aria-label="Search codelabs"
          placeholder="Search codelabs"
          [value]="q() ?? ''"
          (input)="setFilter({ q: search.value })"
          #search
        />
        <div role="group" aria-label="Level" class="flex flex-wrap gap-1">
          @for (option of levels; track option.value) {
            <button
              hlmBtn
              type="button"
              [variant]="(level() || '') === option.value ? 'default' : 'ghost'"
              [attr.aria-pressed]="(level() || '') === option.value"
              (click)="setFilter({ level: option.value })"
            >
              {{ option.label }}
            </button>
          }
        </div>
        <label class="sr-only" for="topic">Topic</label>
        <hlm-native-select
          selectId="topic"
          [value]="topic() ?? ''"
          (valueChange)="setFilter({ topic: $event })"
        >
          <option hlmNativeSelectOption value="">All topics</option>
          @for (name of catalogue.topics(); track name) {
            <option hlmNativeSelectOption [value]="name" [selected]="name === topic()">
              {{ name }}
            </option>
          }
        </hlm-native-select>
      </search>

      <p class="text-muted-foreground mt-8 text-sm" role="status">{{ status() }}</p>

      @if (found().length > 0) {
        <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (codelab of found(); track codelab.id) {
            <li><app-codelab-card [codelab]="codelab" /></li>
          }
        </ul>
      } @else if (catalogue.codelabs()) {
        <button hlmBtn variant="outline" class="mt-4" (click)="clear()">Clear the filters</button>
      }
    </div>
  `,
})
export class CataloguePage {
  /** From the query string. */
  readonly q = input<string>();
  readonly level = input<string>();
  readonly topic = input<string>();

  private readonly router = inject(Router);
  protected readonly catalogue = inject(Catalogue);

  protected readonly levels = [
    { value: '', label: 'All levels' },
    ...LEVELS.map((value) => ({ value, label: LEVEL_LABELS[value] })),
  ];

  protected readonly found = computed(() =>
    filterCodelabs(this.catalogue.codelabs() ?? [], {
      text: this.q(),
      level: this.level(),
      topic: this.topic(),
    }),
  );

  protected readonly status = computed(() => {
    if (this.catalogue.failed()) return 'The codelabs could not be loaded. Try again in a moment.';
    if (!this.catalogue.codelabs()) return 'Loading codelabs…';
    const count = this.found().length;
    if (count === 0) return 'No codelabs match. Try fewer words or another level.';
    return count === 1 ? '1 codelab' : `${count} codelabs`;
  });

  protected setFilter(filter: { q?: string; level?: string; topic?: string | null }): void {
    // Empty values are removed from the URL. Typing must not fill up the browser history.
    const queryParams = Object.fromEntries(
      Object.entries(filter).map(([name, value]) => [name, value || null]),
    );
    void this.router.navigate([], {
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
      scroll: 'manual',
    });
  }

  protected clear(): void {
    this.setFilter({ q: '', level: '', topic: '' });
  }
}

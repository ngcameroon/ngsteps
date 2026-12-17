import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { Catalogue } from '../catalogue/catalogue';
import { CodelabCard } from '../catalogue/codelab-card';
import { LEVELS, LEVEL_LABELS, type Level } from '../catalogue/codelab-summary';
import { Footer } from '../shared/footer';
import { Closing } from './closing/closing';
import { Hero } from './hero/hero';
import { NextLineStory } from './story/next-line-story';
import { Staircase } from './staircase/staircase';

const LEVEL_PROMISES: Record<Level, string> = {
  beginner: 'You know some HTML and JavaScript. Build your first apps and see how Angular thinks.',
  intermediate: 'You have built a few things. Add forms, routing, data and tests to real projects.',
  advanced: 'You use Angular at work. Go deep on performance, architecture and larger systems.',
};

@Component({
  selector: 'app-landing-page',
  imports: [RouterLink, HlmButton, Hero, NextLineStory, Staircase, CodelabCard, Closing, Footer],
  templateUrl: './landing-page.html',
})
export class LandingPage {
  private readonly catalogue = inject(Catalogue);

  protected readonly levels = computed(() =>
    LEVELS.map((level) => ({
      level,
      label: LEVEL_LABELS[level],
      promise: LEVEL_PROMISES[level],
      count: this.catalogue.codelabs()?.filter((codelab) => codelab.level === level).length,
    })),
  );
  protected readonly featured = computed(() => {
    const codelabs = this.catalogue.codelabs() ?? [];
    const first = codelabs.filter((codelab) => codelab.id === 'signal-counter');
    return [...first, ...codelabs.filter((codelab) => !first.includes(codelab))].slice(0, 3);
  });
}

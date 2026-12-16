import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser';
import type { CodelabNode } from '@ngx-codelabs/core';
import { CodeBlock } from './code-block';
import { Survey } from './survey';
import { resolveAsset, safeIframeUrl, youTubeEmbedUrl } from './urls';

/** Renders a list of content nodes, recursing into nodes that have children. */
@Component({
  selector: 'cl-codelab-content',
  imports: [NgTemplateOutlet, CodeBlock, Survey],
  templateUrl: './codelab-content.html',
  styleUrl: './codelab-content.css',
})
export class CodelabContent {
  readonly nodes = input.required<readonly CodelabNode[]>();
  /** Hides nodes written for other environments. Shows everything if not set. */
  readonly environment = input<string>();
  /** Folder that relative image paths are resolved against. */
  readonly assetBaseUrl = input('');

  protected readonly visibleNodes = computed(() =>
    this.nodes().filter((node) => matchesEnvironment(node.env, this.environment())),
  );

  /**
   * HTML level of each header. Starts at h3, below the step title, and closes gaps: authors
   * often go straight from `##` to `####`, which screen reader users hear as a missing section.
   */
  protected readonly headingLevels = computed(() => {
    const levels = new Map<CodelabNode, number>();
    const open: number[] = [];
    for (const node of this.visibleNodes()) {
      if (node.type !== 'header') continue;
      while (open.length > 0 && open[open.length - 1] >= node.level) open.pop();
      open.push(node.level);
      levels.set(node, open.length + 2);
    }
    return levels;
  });

  private readonly sanitizer = inject(DomSanitizer);
  /** Keeps each URL object stable, so change detection does not reload the iframe. */
  private readonly trustedUrls = new Map<string, SafeResourceUrl>();

  protected asset(src: string): string {
    return resolveAsset(src, this.assetBaseUrl());
  }

  protected iframeUrl(url: string): SafeResourceUrl | null {
    return this.trust(safeIframeUrl(url));
  }

  protected youTubeUrl(videoId: string): SafeResourceUrl | null {
    return this.trust(youTubeEmbedUrl(videoId));
  }

  /** Only call with URLs that have passed the checks in `urls.ts`. */
  private trust(url: string | null): SafeResourceUrl | null {
    if (url === null) return null;
    let trusted = this.trustedUrls.get(url);
    if (!trusted) {
      trusted = this.sanitizer.bypassSecurityTrustResourceUrl(url);
      this.trustedUrls.set(url, trusted);
    }
    return trusted;
  }
}

/** Untagged content always matches, as does everything when no environment is set. */
export function matchesEnvironment(
  tags: readonly string[] | undefined,
  environment: string | undefined,
): boolean {
  return !environment || !tags?.length || tags.includes(environment);
}

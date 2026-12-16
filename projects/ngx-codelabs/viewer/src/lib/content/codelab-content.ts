import { NgTemplateOutlet } from '@angular/common';
import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser';
import type { CodelabNode, InfoboxNode, TableCell, TableNode } from '@ngx-codelabs/core';
import { CodeBlock } from '../code/code-block';
import { LessonImage } from './lesson-image';
import { Survey } from './survey';
import { resolveAsset, safeIframeUrl, youTubeEmbedUrl } from './urls';

/** Renders a list of content nodes, recursing into nodes that have children. */
@Component({
  selector: 'cl-codelab-content',
  imports: [NgTemplateOutlet, CodeBlock, LessonImage, Survey],
  templateUrl: './codelab-content.html',
  styleUrl: './codelab-content.css',
})
export class CodelabContent {
  readonly nodes = input.required<readonly CodelabNode[]>();
  /** Hides nodes written for other environments. Shows everything if not set. */
  readonly environment = input<string>();
  /** Folder that relative image paths are resolved against. */
  readonly assetBaseUrl = input('');
  /** The nodes are inside a link, so they cannot contain controls of their own. */
  readonly inLink = input(false, { transform: booleanAttribute });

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

  /** Authors often open a callout with their own label, such as "**Note:**". */
  protected startsWithLabel({ children: [block] }: InfoboxNode): boolean {
    if (block?.type !== 'paragraph') return false;
    const [first, second] = block.children;
    if (first?.type !== 'text' || !first.bold) return false;
    return /:\s*$/.test(first.value) || (second?.type === 'text' && /^\s*:/.test(second.value));
  }

  protected splitTable({ rows }: TableNode): { head: TableCell[][]; body: TableCell[][] } {
    const firstBodyRow = rows.findIndex((row) => !row.every((cell) => cell.header));
    const split = firstBodyRow === -1 ? rows.length : firstBodyRow;
    return { head: rows.slice(0, split), body: rows.slice(split) };
  }

  protected hostname(url: string): string {
    return new URL(url).hostname;
  }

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

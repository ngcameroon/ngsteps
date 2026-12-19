import { DOCUMENT, PLATFORM_ID, Service, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationStart, ResolveStart, Router } from '@angular/router';

/** Filled in by the build, different for each one. Undefined with `ng serve`. */
declare const BUILD_ID: string | undefined;

export const BUILD = BUILD_ID;
export const VERSION_PATH = '/version.json';

// Not more often than this, so that clicking around does not ask the server each time.
const CHECK_EVERY_MS = 60_000;
const RELOADED_KEY = 'reloaded-for-update';

/**
 * Loads the page again when a newer version of the site is online, so that a tab that stayed open
 * does not keep running the old one. It only does it when the visitor goes to another page, after
 * the page they leave has agreed to it, so that nothing they write is lost.
 */
@Service()
export class Updates {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly router = inject(Router);

  private outdated = false;
  private lastCheck = 0;

  start(): void {
    if (!this.browser || BUILD === undefined) return;
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) void this.check();
      // Guards have run by now, so leaving the page is allowed. A page that gets a message from the
      // one before it, such as the result of a review, would lose it.
      if (event instanceof ResolveStart && this.outdated) {
        if (this.router.currentNavigation()?.extras.info === undefined) {
          this.load(event.urlAfterRedirects);
        }
      }
    });
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible') void this.check();
    });
  }

  /**
   * After a new version, files of the old one are gone. Loads the page in full instead, once, so
   * that a file that is really missing does not reload it again and again.
   */
  recover(error: unknown, url: string): boolean {
    if (!this.browser || !isMissingFile(error)) return false;
    if (!this.firstTry(url)) return false;
    this.load(url);
    return true;
  }

  /** Whether this version has not loaded the page again for this reason yet. Prevents loops. */
  private firstTry(reason: string): boolean {
    const attempt = `${BUILD} ${reason}`;
    try {
      const storage = this.document.defaultView?.sessionStorage;
      if (storage?.getItem(RELOADED_KEY) === attempt) return false;
      storage?.setItem(RELOADED_KEY, attempt);
      return true;
    } catch {
      // Without storage nothing can stop a loop, so the visitor reloads the page themselves.
      return false;
    }
  }

  private async check(): Promise<void> {
    if (this.outdated || Date.now() - this.lastCheck < CHECK_EVERY_MS) return;
    this.lastCheck = Date.now();
    try {
      const response = await fetch(VERSION_PATH, { cache: 'no-store' });
      const { build } = (await response.json()) as { build?: string };
      this.outdated = typeof build === 'string' && build !== BUILD && this.firstTry(build);
    } catch {
      // Offline, or the server is busy. The next check tries again.
    }
  }

  private load(url: string): void {
    this.document.defaultView?.location.assign(url);
  }
}

/** How browsers describe a script file that could not be loaded. */
export function isMissingFile(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|Importing a module script failed|Loading chunk/i.test(
    message,
  );
}

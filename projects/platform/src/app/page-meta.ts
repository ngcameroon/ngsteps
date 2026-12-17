import { DOCUMENT, Service, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TitleStrategy, type RouterStateSnapshot } from '@angular/router';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from './site';

export interface PageDetails {
  /** With or without the name of the site. */
  readonly title: string;
  readonly description?: string;
  /** The one address that search engines should use for this page. */
  readonly path: string;
  /** Address of the picture, without the domain. */
  readonly picture?: string;
}

/** What search engines and shared links say about the page. */
@Service()
export class PageMeta {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  describe({ title, description, path, picture }: PageDetails): void {
    const about = description ?? SITE_DESCRIPTION;
    const url = SITE_URL + path;
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: about });
    // The name of the site is shown separately.
    this.meta.updateTag({ property: 'og:title', content: title.replace(` | ${SITE_NAME}`, '') });
    this.meta.updateTag({ property: 'og:description', content: about });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({
      property: 'og:image',
      content: SITE_URL + (picture ?? '/previews/site.png'),
    });
    this.setCanonical(url);
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel=canonical]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }
}

/**
 * Describes pages that have a `title` in their route, with `data.description` if there is one.
 * Pages without a title describe themselves.
 */
@Service()
export class RouteMeta extends TitleStrategy {
  private readonly pageMeta = inject(PageMeta);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot);
    if (!title) return;
    let route = snapshot.root;
    while (route.firstChild) route = route.firstChild;
    // Searches and filters show parts of the same page.
    const [path] = snapshot.url.split(/[?#]/);
    this.pageMeta.describe({ title, description: route.data['description'], path });
  }
}

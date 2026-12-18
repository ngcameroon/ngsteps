import type { CodelabSummary } from '../app/catalogue/codelab-summary';
import { SITE_URL, stepPath } from '../app/site';

/** Tells search engines about every page, and about every step, because steps have no links. */
export function toSitemap(codelabs: readonly CodelabSummary[]): string {
  const paths = [
    '/',
    '/codelabs',
    '/privacy',
    '/terms',
    ...codelabs.flatMap(({ id, stepMinutes }) => stepMinutes.map((_, step) => stepPath(id, step))),
  ];
  const urls = paths.map((path) => `<url><loc>${SITE_URL}${path}</loc></url>`);
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `${urls.join('\n')}\n</urlset>\n`
  );
}

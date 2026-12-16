/**
 * Copy of core's `IFRAME_ALLOWLIST`; a test keeps them equal. Importing it would pull the
 * Markdown parser into apps that only render compiled JSON.
 */
export const IFRAME_ALLOWLIST: readonly string[] = [
  'angular.dev',
  'carto.com',
  'codepen.io',
  'dartlang.org',
  'dartpad.dev',
  'demo.arcade.software',
  'github.com',
  'glitch.com',
  'google.com',
  'google.dev',
  'observablehq.com',
  'repl.it',
  'stackblitz.com',
  'vimeo.com',
  'web.dev',
];

/**
 * Embed URL for an iframe node, or null if it must not be embedded.
 *
 * The parser applies the same rules, but the viewer also accepts ready-made JSON, so
 * they are checked again before Angular's URL sanitiser is bypassed.
 */
export function safeIframeUrl(url: string): string | null {
  if (!URL.canParse(url)) return null;
  const { protocol, hostname, href } = new URL(url);
  return protocol === 'https:' && IFRAME_ALLOWLIST.includes(hostname) ? href : null;
}

export function youTubeEmbedUrl(videoId: string): string | null {
  return /^[\w-]+$/.test(videoId) ? `https://www.youtube.com/embed/${videoId}?rel=0` : null;
}

/** Resolves a relative image path against the folder the codelab came from. */
export function resolveAsset(src: string, baseUrl: string): string {
  const isRelative = !/^([a-z][a-z\d+.-]*:|\/|#)/i.test(src);
  return baseUrl && isRelative ? `${baseUrl.replace(/\/$/, '')}/${src}` : src;
}

import { RESPONSE_INIT, inject } from '@angular/core';

/**
 * Lets a page say that it is not what was asked for, so that search engines do not list it. Does
 * nothing in the browser. Must be called in an injection context.
 */
export function injectSetStatus(): (status: 404 | 503) => void {
  const response = inject(RESPONSE_INIT, { optional: true });
  return (status) => {
    if (!response) return;
    response.status = status;
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'no-store');
    response.headers = headers;
  };
}

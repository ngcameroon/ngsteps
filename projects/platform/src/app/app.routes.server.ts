import { RenderMode, type ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Only for people who are signed in, which the server does not know.
  { path: 'write/**', renderMode: RenderMode.Client },
  {
    path: '**',
    renderMode: RenderMode.Server,
    headers: {
      // Hosts with a cache make a page once a minute at most. After that they may show the old one
      // while they make the new one.
      'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
    },
  },
];

import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withNavigationErrorHandler,
} from '@angular/router';
import { routes } from './app.routes';
import { RouteMeta } from './page-meta';
import { Updates } from './updates';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withNavigationErrorHandler(({ error, url }) => inject(Updates).recover(error, url)),
    ),
    provideAppInitializer(() => inject(Updates).start()),
    { provide: TitleStrategy, useExisting: RouteMeta },
    // Clicks before the page is ready are not lost.
    provideClientHydration(withEventReplay()),
  ],
};

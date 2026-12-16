import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';

describe('demo app', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it('links to the codelabs', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('nav a').length).toBe(2);
  });

  it('loads and shows the codelab in the URL', async () => {
    const harness = await RouterTestingHarness.create('/codelabs/tour');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/codelabs/tour/codelab.md').flush('id: t\n\n# Tour\n\n## Start\n\nHi');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Tour');
  });

  it('reports a codelab that cannot be loaded', async () => {
    const harness = await RouterTestingHarness.create('/codelabs/nope');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/codelabs/nope/codelab.md').flush('', { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('[role=alert]')).not.toBeNull();
  });
});

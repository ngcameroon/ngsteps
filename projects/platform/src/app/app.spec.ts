import { provideHttpClient, type HttpRequest } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import catalogue from '../../public/catalogue.json';
import { routes } from './app.routes';
import { RouteMeta } from './page-meta';
import { STAIRS } from './landing/staircase/staircase';
import { filterCodelabs, totalMinutes, type CodelabSummary } from './catalogue/codelab-summary';

const summary = (id: string, changes: Partial<CodelabSummary> = {}): CodelabSummary => ({
  id,
  title: `Title ${id}`,
  summary: '',
  author: 'Ada',
  level: 'beginner',
  topics: [],
  stepMinutes: [2, 3],
  ...changes,
});
const codelabs = [
  summary('one', { topics: ['Signals'] }),
  summary('two', { level: 'advanced', topics: ['Forms'] }),
];

describe('filterCodelabs', () => {
  const ids = (filter: Parameters<typeof filterCodelabs>[1]) =>
    filterCodelabs(codelabs, filter).map((codelab) => codelab.id);

  it('returns everything without a filter', () => {
    expect(ids({})).toEqual(['one', 'two']);
  });

  it('needs every word, in any field and any case', () => {
    expect(ids({ text: 'ADA signals' })).toEqual(['one']);
    expect(ids({ text: 'ada routing' })).toEqual([]);
  });

  it('combines the level and the topic', () => {
    expect(ids({ level: 'advanced' })).toEqual(['two']);
    expect(ids({ level: 'advanced', topic: 'Signals' })).toEqual([]);
  });
});

describe('platform', () => {
  let http: HttpTestingController;
  // What a server would answer with.
  let response: ResponseInit;

  beforeEach(() => {
    response = {};
    TestBed.configureTestingModule({
      providers: [
        { provide: RESPONSE_INIT, useValue: response },
        provideRouter(routes, withComponentInputBinding()),
        { provide: TitleStrategy, useExisting: RouteMeta },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create(url);
    http.expectOne('/catalogue.json').flush(codelabs);
    answerPublished();
    await harness.fixture.whenStable();
    return harness;
  }

  const isList = (request: HttpRequest<unknown>) => request.url.endsWith('/documents/codelabs');
  const answerPublished = (documents?: object[]) => http.expectOne(isList).flush({ documents });
  const text = (stringValue: string) => ({ stringValue });
  const list = (values: object[]) => ({ arrayValue: { values } });
  /** As Firestore's web address returns it. */
  const published = {
    name: 'projects/p/databases/(default)/documents/codelabs/forms-that-help',
    fields: {
      title: text('Forms that help'),
      summary: text('You build a form.'),
      author: text('Rose'),
      level: text('beginner'),
      topics: list([text('Forms')]),
      angularVersion: text('22'),
      stepMinutes: list([{ integerValue: '2' }, { integerValue: '3' }]),
    },
  };

  it('lets visitors build an app on the landing page', async () => {
    const harness = await open('/');
    const demo = harness.routeNativeElement!.querySelector('app-build-demo')!;
    const press = async (name: string) => {
      [...demo.querySelectorAll('button')].find((b) => b.textContent?.includes(name))!.click();
      await harness.fixture.whenStable();
    };
    const code = () => demo.querySelector('pre')!.textContent;
    expect(code()).toContain('signal(0)');
    expect(code()).not.toContain('<button');

    await press('Next: make it count');
    expect(code()).toContain('<button (click)="add()">');
    await press('Add 1');
    expect(demo.querySelector('.running')?.textContent).toContain('update');

    await press('Next: let it react');
    expect(demo.textContent).toContain('odd');
    expect(demo.querySelector('a')?.getAttribute('href')).toBe('/codelabs/signal-counter');
  });

  it('promises the time that the first codelab takes', async () => {
    const counter = catalogue.find((codelab) => codelab.id === 'signal-counter')!;
    const harness = await open('/');
    const promise = `${totalMinutes(counter as CodelabSummary)} minutes`;
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toContain(promise);
  });

  it('says what time the visitor could be done', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(new Date(2026, 0, 1, 21, 42).getTime());
    const harness = await open('/');
    vi.restoreAllMocks();
    const closing = harness.routeNativeElement!.querySelector('app-closing')!;
    const done = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
    expect(closing.querySelector('h2')?.textContent).toContain(
      done.format(new Date(2026, 0, 1, 22, 0)),
    );
    expect(closing.querySelectorAll('i:not(app-cursor i)').length).toBe(18);
  });

  it('shows the real steps of the first codelab on the staircase', () => {
    const counter = catalogue.find((codelab) => codelab.id === 'signal-counter')!;
    expect(STAIRS.map((stair) => stair.minutes)).toEqual(counter.stepMinutes);
  });

  it('lists the codelabs and filters them from the URL', async () => {
    const harness = await open('/codelabs?level=advanced');
    const page = harness.routeNativeElement!;
    const titles = () =>
      [...page.querySelectorAll('article [role=heading]')].map((h) => h.textContent?.trim());
    expect(titles()).toEqual(['Title two']);

    page.querySelector<HTMLButtonElement>('[role=group] button')!.click();
    await harness.fixture.whenStable();
    expect(titles()).toEqual(['Title one', 'Title two']);
    expect(TestBed.inject(Router).url).toBe('/codelabs');
  });

  it('offers to clear the filters when nothing matches', async () => {
    const harness = await open('/codelabs?q=nothing');
    const page = harness.routeNativeElement!;
    expect(page.querySelector('[role=status]')?.textContent).toContain('No codelabs match');
    [...page.querySelectorAll('button')].at(-1)!.click();
    await harness.fixture.whenStable();
    expect(page.querySelectorAll('article').length).toBe(2);
  });

  it('opens a codelab and names the page after it', async () => {
    const harness = await RouterTestingHarness.create('/codelabs/one');
    http.expectOne('/catalogue.json').flush(codelabs);
    answerPublished();
    // Not whenStable(), which would wait for the request that the next line answers.
    const request = await vi.waitFor(() => {
      TestBed.tick();
      return http.expectOne('/content/one/codelab.md');
    });
    request.flush('id: t\n\n# Tour\n\n## Start\n\nHi');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Tour');
    expect(TestBed.inject(Title).getTitle()).toContain('Title one');
    const tag = (name: string) => TestBed.inject(Meta).getTag(`property="og:${name}"`)?.content;
    expect(tag('title')).toBe('Title one');
    expect(tag('image')).toBe('https://steps.ngcameroon.com/previews/one.png');
    expect(tag('url')).toBe('https://steps.ngcameroon.com/codelabs/one');
  });

  it('lists what creators published first', async () => {
    const harness = await RouterTestingHarness.create('/codelabs');
    http.expectOne('/catalogue.json').flush(codelabs);
    answerPublished([published]);
    await harness.fixture.whenStable();
    const cards = [...harness.routeNativeElement!.querySelectorAll('article')];
    expect(cards.length).toBe(3);
    expect(cards[0].textContent).toContain('Forms that help');
    expect(cards[0].querySelector('.time')?.textContent?.trim()).toBe('5min');
    expect(cards[0].querySelector('a')?.getAttribute('href')).toBe('/codelabs/forms-that-help');
  });

  it('shows a codelab that a creator published', async () => {
    const harness = await RouterTestingHarness.create('/codelabs/forms-that-help');
    http.expectOne('/catalogue.json').flush(codelabs);
    answerPublished([published]);
    const request = await vi.waitFor(() => {
      TestBed.tick();
      return http.expectOne((one) => one.url.endsWith('/codelabs/forms-that-help'));
    });
    const step = (title: string) => ({
      mapValue: {
        fields: {
          title: text(title),
          minutes: { integerValue: '2' },
          body: text('Type **this**.'),
        },
      },
    });
    const steps = list([step('Start'), step('Finish')]);
    request.flush(JSON.stringify({ ...published, fields: { ...published.fields, steps } }));
    await harness.fixture.whenStable();
    const page = harness.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toBe('Forms that help');
    expect(page.querySelector('strong')?.textContent).toBe('this');
  });

  it('keeps the other codelabs when the published ones cannot be loaded', async () => {
    const harness = await RouterTestingHarness.create('/codelabs');
    http.expectOne('/catalogue.json').flush(codelabs);
    http.expectOne(isList).error(new ProgressEvent('error'));
    await harness.fixture.whenStable();
    const page = harness.routeNativeElement!;
    expect(page.querySelectorAll('article').length).toBe(2);
    expect(page.querySelector('[role=alert]')?.textContent).toContain('could not be loaded');

    // It may well exist, so it must not say that it does not.
    await harness.navigateByUrl('/codelabs/forms-that-help');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement!.textContent).toContain('could not be loaded');
    // Search engines then try again, instead of forgetting it.
    expect(response.status).toBe(503);
  });

  it('gives each step its own title and address', async () => {
    await RouterTestingHarness.create('/codelabs/one?step=2');
    http.expectOne('/catalogue.json').flush(codelabs);
    answerPublished();
    const request = await vi.waitFor(() => {
      TestBed.tick();
      return http.expectOne('/content/one/codelab.md');
    });
    request.flush('id: t\n\n# Tour\n\n## Start\n\nHi\n\n## Go on\n\nMore');
    await vi.waitFor(() =>
      expect(TestBed.inject(Title).getTitle()).toBe('Go on: Title one | ngSteps'),
    );
    expect(document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.href).toBe(
      'https://steps.ngcameroon.com/codelabs/one?step=2',
    );
  });

  it('says so when the codelab does not exist', async () => {
    const harness = await open('/codelabs/nope');
    expect(harness.routeNativeElement?.textContent).toContain("This page doesn't exist");
    http.expectNone('/content/nope/codelab.md');
    expect(response.status).toBe(404);
  });
});

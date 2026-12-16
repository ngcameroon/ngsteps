import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import catalogue from '../../public/catalogue.json';
import { routes } from './app.routes';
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

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create(url);
    http.expectOne('/catalogue.json').flush(codelabs);
    await harness.fixture.whenStable();
    return harness;
  }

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
    // Not whenStable(), which would wait for the request that the next line answers.
    const request = await vi.waitFor(() => {
      TestBed.tick();
      return http.expectOne('/codelabs/one/codelab.md');
    });
    request.flush('id: t\n\n# Tour\n\n## Start\n\nHi');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Tour');
    expect(TestBed.inject(Title).getTitle()).toContain('Title one');
  });

  it('says so when the codelab does not exist', async () => {
    const harness = await open('/codelabs/nope');
    expect(harness.routeNativeElement?.textContent).toContain("This page doesn't exist");
    http.expectNone('/codelabs/nope/codelab.md');
  });
});

import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { parseCodelab } from '@ngx-codelabs/core';
import { CodelabViewer } from '../viewer/codelab-viewer';
import { ProgressStore } from './progress-store';
import { StepQueryParam } from './step-query-param';

const CODELAB = parseCodelab('id: lab\n\n# Lab\n\n## One\n\n## Two\n\n## Three\n');

@Component({
  imports: [CodelabViewer, StepQueryParam],
  template: `<cl-codelab-viewer [codelab]="codelab" stepQueryParam persistProgress />`,
})
class Page {
  readonly codelab = CODELAB;
}

describe('StepQueryParam', () => {
  let harness: RouterTestingHarness;
  let location: Location;

  async function open(url: string) {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'lab', component: Page }])],
    });
    harness = await RouterTestingHarness.create(url);
    location = TestBed.inject(Location);
    // The harness does not listen for browser navigation by itself.
    TestBed.inject(Router).setUpLocationChangeListener();
    await settle();
  }

  async function settle() {
    await harness.fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  }

  const title = () => harness.routeNativeElement?.querySelector('h2')?.textContent;
  const click = async (selector: string) => {
    harness.routeNativeElement?.querySelector<HTMLButtonElement>(selector)?.click();
    await settle();
  };

  beforeEach(() => localStorage.clear());

  it('opens the step in the URL', async () => {
    await open('/lab?step=2');
    expect(title()).toBe('Two');
    expect(location.path()).toBe('/lab?step=2');
  });

  it('follows Next, Back and Forward', async () => {
    await open('/lab?other=x');
    expect(location.path()).toBe('/lab?other=x&step=1');
    await click('.primary');
    await click('.primary');
    expect(location.path()).toBe('/lab?other=x&step=3');

    for (const [move, expected] of [
      ['back', 'Two'],
      ['back', 'One'],
      ['forward', 'Two'],
      ['forward', 'Three'],
    ] as const) {
      location[move]();
      await settle();
      expect(title()).toBe(expected);
    }
    expect(location.path()).toBe('/lab?other=x&step=3');
  });

  it.each(['0', '-1', 'abc', '1.5'])('replaces the invalid step "%s"', async (value) => {
    await open(`/lab?step=${value}`);
    expect(title()).toBe('One');
    expect(location.path()).toBe('/lab?step=1');
  });

  it('corrects a step past the end', async () => {
    await open('/lab?step=99');
    expect(title()).toBe('Three');
    expect(location.path()).toBe('/lab?step=3');
  });

  it('prefers the URL over saved progress, and saved progress over the first step', async () => {
    const save = () => TestBed.inject(ProgressStore).save('lab', { step: 2, completed: [0] });
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'lab', component: Page }])],
    });
    save();
    harness = await RouterTestingHarness.create('/lab?step=1');
    location = TestBed.inject(Location);
    await settle();
    expect(title()).toBe('One');

    save();
    await TestBed.inject(Router).navigateByUrl('/');
    await harness.navigateByUrl('/lab');
    await settle();
    expect(title()).toBe('Three');
    expect(location.path()).toBe('/lab?step=3');
  });
});

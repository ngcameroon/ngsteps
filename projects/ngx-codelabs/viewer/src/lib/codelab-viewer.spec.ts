import { TestBed } from '@angular/core/testing';
import type { Codelab } from '@ngx-codelabs/core';
import { CodelabViewer } from './codelab-viewer';

const codelab: Codelab = {
  id: 'sample',
  title: 'Sample codelab',
  summary: '',
  categories: [],
  tags: [],
  status: ['draft'],
  durationMinutes: 5,
  extra: {},
  steps: [
    { index: 0, title: 'Intro', durationMinutes: 2, tags: [], content: [] },
    { index: 1, title: 'Build it', durationMinutes: 3, tags: [], content: [] },
  ],
};

describe('CodelabViewer', () => {
  async function render() {
    const fixture = TestBed.createComponent(CodelabViewer);
    fixture.componentRef.setInput('codelab', codelab);
    await fixture.whenStable();
    return fixture;
  }

  it('starts on the first step with the full remaining time', async () => {
    const el: HTMLElement = (await render()).nativeElement;
    expect(el.querySelector('h2')?.textContent).toBe('Intro');
    expect(el.textContent).toContain('5 min remaining');
  });

  it('moves to the next step and updates the remaining time', async () => {
    const fixture = await render();
    fixture.componentInstance.next();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h2')?.textContent).toBe('Build it');
    expect(el.textContent).toContain('3 min remaining');
  });

  it('does not go past the last step', async () => {
    const fixture = await render();
    fixture.componentInstance.next();
    fixture.componentInstance.next();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h2')?.textContent).toBe('Build it');
  });
});

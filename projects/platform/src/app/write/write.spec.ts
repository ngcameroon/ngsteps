import { signal } from '@angular/core';
import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Account, explainSignInError, type Person } from './account/account';
import { emptyContent, type Draft, type DraftContent, type DraftStatus } from './drafts/draft';
import { Drafts } from './drafts/drafts';
import { writePages } from './write.routes';

class FakeAccount {
  readonly person = signal<Person | null>(null);
  readonly ready = Promise.resolve();
  /** What the next attempt to sign in returns. */
  problem?: string;
  succeeds = true;

  async signIn(): Promise<string | undefined> {
    if (this.succeeds) this.person.set({ id: '1', name: 'Ada' });
    return this.problem;
  }

  async signOut(): Promise<void> {
    this.person.set(null);
  }
}

class FakeDrafts {
  readonly all = new Map<string, Draft>();

  ownedBy() {
    return of([...this.all.values()]);
  }
  async load(id: string) {
    return this.all.get(id);
  }
  async create(_: Person, content?: DraftContent) {
    this.add('new', content);
    return 'new';
  }
  async save(id: string, content: DraftContent) {
    this.all.set(id, { ...this.all.get(id)!, ...content });
  }
  async setStatus(id: string, status: DraftStatus) {
    this.all.set(id, { ...this.all.get(id)!, status });
  }
  async remove(id: string) {
    this.all.delete(id);
  }

  add(id: string, content: Partial<Draft> = {}) {
    const details = { id, ownerId: '1', author: 'Ada', status: 'draft' as const, updatedAt: 0 };
    this.all.set(id, { ...emptyContent(), ...details, ...content });
  }
}

describe('writing area', () => {
  let account: FakeAccount;
  let drafts: FakeDrafts;

  beforeEach(() => {
    account = new FakeAccount();
    drafts = new FakeDrafts();
    TestBed.configureTestingModule({
      providers: [
        // The pages without Firebase.
        provideRouter([{ path: 'write', children: writePages }], withComponentInputBinding()),
        { provide: Account, useValue: account },
        { provide: Drafts, useValue: drafts },
      ],
    });
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    return harness;
  }

  async function press(harness: RouterTestingHarness, name: string) {
    const buttons = [...harness.routeNativeElement!.querySelectorAll('button')];
    buttons.find((button) => button.textContent?.includes(name))!.click();
    await harness.fixture.whenStable();
  }

  it('asks visitors to sign in, then takes them where they were going', async () => {
    const harness = await RouterTestingHarness.create('/write');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/write/sign-in?next=%2Fwrite');
    await press(harness, 'Google');
    expect(router.url).toBe('/write');
    expect(harness.routeNativeElement!.textContent).toContain('Ada');
  });

  it('explains a problem and stays on the page', async () => {
    account.succeeds = false;
    account.problem = 'It did not work.';
    const harness = await RouterTestingHarness.create('/write/sign-in');
    await press(harness, 'GitHub');
    const alert = harness.routeNativeElement!.querySelector('[role=alert]');
    expect(alert?.textContent).toBe('It did not work.');
  });

  it('closes the area again after signing out', async () => {
    account.person.set({ id: '1', name: 'Ada' });
    const harness = await RouterTestingHarness.create('/write');
    await account.signOut();
    await harness.navigateByUrl('/write/sign-in');
    await harness.navigateByUrl('/write');
    expect(TestBed.inject(Router).url).toBe('/write/sign-in?next=%2Fwrite');
  });

  it('says nothing when the visitor closes the sign-in window', () => {
    expect(explainSignInError('auth/popup-closed-by-user')).toBeUndefined();
    expect(explainSignInError('auth/popup-blocked')).toContain('pop-ups');
    expect(explainSignInError('something new')).toContain('Try again');
  });

  describe('editor', () => {
    const step = { title: 'Start', minutes: 2, body: 'Open a terminal.' };
    const complete = { title: 'A lab', summary: 'You build it.', topics: ['Forms'] };

    beforeEach(() => account.person.set({ id: '1', name: 'Ada' }));

    const field = (harness: RouterTestingHarness, id: string) =>
      harness.routeNativeElement!.querySelector<HTMLInputElement>(`#${id}`)!;

    async function type(harness: RouterTestingHarness, id: string, value: string) {
      field(harness, id).value = value;
      field(harness, id).dispatchEvent(new Event('input'));
      await harness.fixture.whenStable();
    }

    it('starts a new codelab and saves it when the creator leaves', async () => {
      const harness = await open('/write');
      await press(harness, 'New codelab');
      expect(TestBed.inject(Router).url).toBe('/write/new');
      await type(harness, 'title', 'Forms that help');
      await harness.navigateByUrl('/write');
      expect(drafts.all.get('new')?.title).toBe('Forms that help');
      expect(harness.routeNativeElement!.textContent).toContain('Forms that help');
    });

    it('adds, moves and deletes steps, and can undo the deletion', async () => {
      drafts.add('a', { steps: [step] });
      const harness = await open('/write/a');
      const titles = () =>
        [
          ...harness.routeNativeElement!.querySelectorAll(
            'nav[aria-label="Parts of the codelab"] li',
          ),
        ].map((li) => li.textContent?.trim().replace(/\s+/g, ' '));
      await press(harness, 'Add a step');
      await type(harness, 'step-title', 'Finish');
      expect(titles()).toEqual(['Details', '1Start', '2Finish']);
      await press(harness, 'Move up');
      expect(titles()).toEqual(['Details', '1Finish', '2Start']);
      await press(harness, 'Delete step');
      expect(titles()).toEqual(['Details', '1Start']);
      await press(harness, 'Undo');
      expect(titles()).toEqual(['Details', '1Finish', '2Start']);
      expect(field(harness, 'step-title').value).toBe('Finish');
    });

    it('lists what is missing instead of sending an unfinished codelab', async () => {
      drafts.add('a', { ...complete, steps: [step, { ...step, body: '## Oops' }] });
      const harness = await open('/write/a');
      await press(harness, 'Send for review');
      expect(drafts.all.get('a')?.status).toBe('draft');
      await press(harness, 'Step 2: use ###');
      // Shown as Markdown, because the visual editor has no headings that start a step.
      const markdown = harness.routeNativeElement!.querySelector<HTMLTextAreaElement>('textarea');
      expect(markdown?.value).toBe('## Oops');
    });

    it('locks a codelab while it is in review', async () => {
      drafts.add('a', { ...complete, steps: [step, step, step] });
      const harness = await open('/write/a');
      await press(harness, '3Start');
      await press(harness, 'Delete step');
      await press(harness, 'Send for review');
      expect(drafts.all.get('a')?.status).toBe('review');
      // The deleted step can no longer be put back.
      expect(harness.routeNativeElement!.textContent).not.toContain('Undo');
      expect(field(harness, 'step-title').readOnly).toBe(true);
      await press(harness, 'Take it back');
      expect(field(harness, 'step-title').readOnly).toBe(false);
    });

    /** As if the creator chose this file. */
    async function choose(harness: RouterTestingHarness, text: string) {
      const picker = harness.routeNativeElement!.querySelector<HTMLInputElement>('[type=file]')!;
      const files = [{ name: 'lab.md', text: async () => text }];
      Object.defineProperty(picker, 'files', { value: files });
      picker.dispatchEvent(new Event('change'));
      await new Promise((resolve) => setTimeout(resolve));
      await harness.fixture.whenStable();
    }
    const file = '# From a file\n\n## One\nDuration: 3\n\nHi\n\n## Two\nDuration: 1\n\nBye';

    it('imports a file into the open codelab, and can undo it', async () => {
      drafts.add('a', { ...complete, steps: [step] });
      const harness = await open('/write/a');
      await choose(harness, file);
      expect(field(harness, 'title').value).toBe('From a file');
      expect(harness.routeNativeElement!.textContent).toContain('“lab.md” was imported');
      await press(harness, 'Undo');
      expect(field(harness, 'title').value).toBe('A lab');
    });

    it('starts a new codelab from a file', async () => {
      const harness = await open('/write');
      await choose(harness, file);
      expect(TestBed.inject(Router).url).toBe('/write/new');
      expect(drafts.all.get('new')?.steps.map(({ title }) => title)).toEqual(['One', 'Two']);
      expect(harness.routeNativeElement!.textContent).toContain('“lab.md” was imported');
    });

    it('explains why a file cannot be imported', async () => {
      const harness = await open('/write');
      await choose(harness, '');
      expect(harness.routeNativeElement!.textContent).toContain('This file is empty.');
      expect(drafts.all.size).toBe(0);
    });

    it('says so when the codelab does not exist', async () => {
      const harness = await open('/write/nope');
      expect(harness.routeNativeElement!.textContent).toContain("This page doesn't exist");
    });
  });
});

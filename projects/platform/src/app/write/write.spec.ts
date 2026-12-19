import { signal } from '@angular/core';
import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import catalogue from '../../../public/catalogue.json';
import { Catalogue } from '../catalogue/catalogue';
import { Account, explainSignInError, shouldLink, type Person } from './account/account';
import {
  emptyContent,
  type Draft,
  type DraftContent,
  type DraftStatus,
  type ReviewComment,
} from './drafts/draft';
import { Drafts } from './drafts/drafts';
import type { Notice } from './notices/notices';
import { INCLUDED, findFreeAddress, toAddress } from './review/address';
import { ChangedSince, Reviews } from './review/reviews';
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
  async unpublish(id: string) {
    this.all.set(id, { ...this.all.get(id)!, status: 'draft', publishedAs: undefined });
  }
  async remove(id: string) {
    this.all.delete(id);
  }

  add(id: string, content: Partial<Draft> = {}) {
    const details = {
      id,
      ownerId: '1',
      author: 'Ada',
      status: 'draft' as const,
      updatedAt: 0,
      comments: [],
    };
    this.all.set(id, { ...emptyContent(), ...details, ...content });
  }
}

class FakeReviews {
  allowed = false;
  changedSince = false;

  constructor(private readonly drafts: FakeDrafts) {}

  async isReviewer() {
    return this.allowed;
  }
  waiting() {
    return of([...this.drafts.all.values()].filter(({ status }) => status === 'review'));
  }
  async sendBack({ id }: Draft, comments: readonly ReviewComment[]) {
    this.drafts.add(id, { ...this.drafts.all.get(id), status: 'draft', comments });
    return this.notice;
  }
  notice: Notice = 'sent';
  readonly unpublished: string[][] = [];
  async unpublish(address: string, reason: string) {
    this.unpublished.push([address, reason]);
    return this.notice;
  }
  async publish({ id }: Draft) {
    if (this.changedSince) throw new ChangedSince();
    const changes = { status: 'published' as const, publishedAs: 'a-lab', comments: [] };
    this.drafts.add(id, { ...this.drafts.all.get(id), ...changes });
    return { address: 'a-lab', notice: this.notice };
  }
}

describe('writing area', () => {
  let account: FakeAccount;
  let drafts: FakeDrafts;
  let reviews: FakeReviews;
  const reload = vi.fn();
  const byCreators = signal([{ id: 'a-lab', title: 'A lab', author: 'Ada' }]);

  beforeEach(() => {
    account = new FakeAccount();
    drafts = new FakeDrafts();
    reviews = new FakeReviews(drafts);
    reload.mockClear();
    TestBed.configureTestingModule({
      providers: [
        // The pages without Firebase.
        provideRouter([{ path: 'write', children: writePages }], withComponentInputBinding()),
        { provide: Account, useValue: account },
        { provide: Drafts, useValue: drafts },
        { provide: Reviews, useValue: reviews },
        { provide: Catalogue, useValue: { reload, byCreators, incomplete: () => false } },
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

  it('names the other button when the email address already has an account', () => {
    const message = explainSignInError('auth/account-exists-with-different-credential', 'github');
    expect(message).toContain('already has an account with Google');
    expect(message).toContain('GitHub is added to it');
  });

  it('only joins the accounts of one email address, from the other provider', () => {
    const fromGithub = { provider: 'github', email: 'ada@example.com' } as const;
    expect(shouldLink(fromGithub, 'google', 'Ada@Example.com')).toBe(true);
    expect(shouldLink(fromGithub, 'google', 'someone@example.com')).toBe(false);
    expect(shouldLink(fromGithub, 'github', 'ada@example.com')).toBe(false);
    expect(shouldLink({ provider: 'github' }, 'google', 'ada@example.com')).toBe(true);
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

    it('groups the codelabs, and starts with the next thing to do', async () => {
      drafts.add('a', { ...complete, title: 'Not yet', summary: '' });
      const comments = [{ step: -1, title: '', text: 'Clearer title.' }];
      drafts.add('b', { ...complete, title: 'Came back', steps: [step, step], comments });
      drafts.add('c', { ...complete, title: 'Sent', status: 'review' });
      drafts.add('d', { ...complete, title: 'Live', status: 'published', publishedAs: 'live' });
      const page = (await open('/write')).routeNativeElement!;
      const next = page.querySelector('app-next-up')!;
      expect(next.textContent).toContain('Came back');
      expect(next.querySelector('a')?.getAttribute('href')).toBe('/write/b');
      const groups = [...page.querySelectorAll('section[aria-labelledby] h2 + ul')].map((list) => [
        list.previousElementSibling?.textContent?.trim().replace(/\s+/g, ' '),
        ...[...list.querySelectorAll('h3')].map((title) => title.textContent?.trim()),
      ]);
      expect(groups).toEqual([
        ['Also writing 1', 'Not yet'],
        ['In review 1', 'Sent'],
        ['Published 1', 'Live'],
      ]);
      expect(page.querySelector('a[href="/codelabs/live"]')).toBeTruthy();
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

    it('shows what the reviewer said, also after the step has moved', async () => {
      const second = { ...step, title: 'Finish' };
      const comments = [
        { step: -1, title: '', text: 'Pick a clearer title.' },
        { step: 0, title: 'Start', text: 'Say why.' },
        { step: 5, title: 'Long gone', text: 'Too long.' },
      ];
      drafts.add('a', { ...complete, steps: [second, step], comments });
      const harness = await open('/write/a');
      const panel = harness.routeNativeElement!.querySelector('[aria-labelledby=comments]')!;
      expect(panel.textContent).toContain('Pick a clearer title.');
      expect(panel.textContent).toContain('Long gone');
      await press(harness, 'Step 2: Start');
      expect(field(harness, 'step-title').value).toBe('Start');
    });

    it('lets the creator change a published codelab, but not delete it', async () => {
      const published = { status: 'published' as const, publishedAs: 'a-lab' };
      drafts.add('a', { ...complete, steps: [step, step], ...published });
      const harness = await open('/write/a');
      expect(field(harness, 'title').readOnly).toBe(true);
      await press(harness, 'Change it');
      expect(drafts.all.get('a')?.status).toBe('draft');
      expect(field(harness, 'title').readOnly).toBe(false);
      const page = harness.routeNativeElement!;
      expect(page.querySelector('a[href="/codelabs/a-lab"]')).toBeTruthy();
      expect(page.textContent).not.toContain('Delete codelab');
    });

    it('lets the creator unpublish a codelab, after asking once more', async () => {
      const published = { status: 'published' as const, publishedAs: 'a-lab' };
      drafts.add('a', { ...complete, steps: [step, step], ...published });
      const harness = await open('/write/a');
      await press(harness, 'Unpublish');
      expect(drafts.all.get('a')?.status).toBe('published');
      await press(harness, 'Unpublish it');
      expect(drafts.all.get('a')?.status).toBe('draft');
      expect(reload).toHaveBeenCalledOnce();
      const page = harness.routeNativeElement!;
      expect(page.querySelector('a[href="/codelabs/a-lab"]')).toBeNull();
      expect(page.textContent).toContain('Delete codelab');
    });

    it('says so when the codelab does not exist', async () => {
      const harness = await open('/write/nope');
      expect(harness.routeNativeElement!.textContent).toContain("This page doesn't exist");
    });
  });

  describe('review', () => {
    const steps = [
      { title: 'Start', minutes: 2, body: 'Open a terminal.' },
      { title: 'Finish', minutes: 3, body: 'Close it.' },
    ];
    const sent = { title: 'A lab', summary: 'You build it.', topics: ['Forms'], steps };
    const url = () => TestBed.inject(Router).url;

    beforeEach(() => {
      account.person.set({ id: '2', name: 'Rose' });
      reviews.allowed = true;
      drafts.add('a', { ...sent, status: 'review' });
    });

    async function comment(harness: RouterTestingHarness, text: string) {
      const field = harness.routeNativeElement!.querySelector<HTMLTextAreaElement>('#comment')!;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await harness.fixture.whenStable();
    }

    it('is closed for everyone else', async () => {
      reviews.allowed = false;
      const harness = await open('/write/review/a');
      expect(url()).toBe('/write');
      expect(harness.routeNativeElement!.textContent).not.toContain('Review codelabs');
      await harness.navigateByUrl('/write/review');
      expect(url()).toBe('/write');
    });

    it('lists what is waiting', async () => {
      drafts.add('b', { title: 'Not sent' });
      const harness = await open('/write');
      await harness.fixture.whenStable();
      expect(harness.routeNativeElement!.textContent).toContain('Review codelabs');
      await harness.navigateByUrl('/write/review');
      await harness.fixture.whenStable();
      const rows = [...harness.routeNativeElement!.querySelectorAll('li')].filter(
        (row) => !row.closest('app-published-list'),
      );
      expect(rows.length).toBe(1);
      expect(rows[0].textContent).toContain('By Ada. 2 steps, 5 min.');
    });

    it('sends a codelab back with the comments on each part', async () => {
      const harness = await open('/write/review/a');
      await press(harness, 'Send back');
      expect(drafts.all.get('a')?.status).toBe('review');
      expect(harness.routeNativeElement!.textContent).toContain('Write at least one comment');

      await press(harness, 'Steps');
      await comment(harness, '   ');
      await press(harness, 'Next');
      await comment(harness, ' Say why. ');
      await press(harness, 'Details');
      await comment(harness, 'Clearer title.');
      // Back where the reviewer was.
      await press(harness, 'Steps');
      expect(harness.routeNativeElement!.textContent).toContain('About step 2');
      reviews.notice = 'no-address';
      await press(harness, 'Send back');
      expect(drafts.all.get('a')?.status).toBe('draft');
      expect(drafts.all.get('a')?.comments).toEqual([
        { step: -1, title: '', text: 'Clearer title.' },
        { step: 1, title: 'Finish', text: 'Say why.' },
      ]);
      expect(url()).toBe('/write/review');
      expect(harness.routeNativeElement!.textContent).toContain('went back to its creator');
      expect(harness.routeNativeElement!.textContent).toContain('No email went out');
    });

    it('publishes after asking once more', async () => {
      const harness = await open('/write/review/a');
      await press(harness, 'Publish');
      expect(drafts.all.get('a')?.status).toBe('review');
      await press(harness, 'Yes, publish it');
      expect(drafts.all.get('a')?.status).toBe('published');
      const page = harness.routeNativeElement!;
      expect(page.textContent).toContain('is published');
      expect(page.textContent).toContain('We told the creator by email.');
      expect(reload).toHaveBeenCalledOnce();
    });

    it('does not publish with open comments or missing parts', async () => {
      const harness = await open('/write/review/a');
      await comment(harness, 'Clearer title.');
      await press(harness, 'Publish');
      expect(harness.routeNativeElement!.textContent).toContain('You wrote comments');
      await comment(harness, '');

      drafts.add('b', { ...sent, summary: '', status: 'review' });
      await harness.navigateByUrl('/write/review/b');
      await harness.fixture.whenStable();
      await press(harness, 'Publish');
      expect(harness.routeNativeElement!.textContent).toContain('It is not complete');
      expect(harness.routeNativeElement!.textContent).not.toContain('Yes, publish it');
    });

    it('no longer says that a codelab is published after unpublishing it', async () => {
      const harness = await open('/write/review/a');
      await press(harness, 'Publish');
      await press(harness, 'Yes, publish it');
      await press(harness, 'Unpublish');
      harness.routeNativeElement!.querySelector<HTMLTextAreaElement>('#reason')!.value = 'Old.';
      await press(harness, 'Unpublish it');
      expect(harness.routeNativeElement!.textContent).not.toContain('is published.');
    });

    it('takes a codelab off the site, with a reason', async () => {
      const harness = await open('/write/review');
      await press(harness, 'Unpublish');
      await press(harness, 'Unpublish it');
      expect(reviews.unpublished).toEqual([]);
      expect(harness.routeNativeElement!.textContent).toContain('Write a reason');
      harness.routeNativeElement!.querySelector<HTMLTextAreaElement>('#reason')!.value = 'Old. ';
      await press(harness, 'Unpublish it');
      expect(reviews.unpublished).toEqual([['a-lab', 'Old.']]);
      expect(reload).toHaveBeenCalledOnce();
      expect(harness.routeNativeElement!.textContent).toContain('is no longer on the site');
    });

    it('explains that the codelab changed while it was being read', async () => {
      reviews.changedSince = true;
      const harness = await open('/write/review/a');
      await press(harness, 'Publish');
      await press(harness, 'Yes, publish it');
      expect(harness.routeNativeElement!.textContent).toContain('Nothing was changed');
      expect(url()).toBe('/write/review/a');
    });

    it('asks before comments are lost', async () => {
      const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
      const harness = await open('/write/review/a');
      await comment(harness, 'Clearer title.');
      await harness.navigateByUrl('/write/review').catch(() => undefined);
      expect(ask).toHaveBeenCalledOnce();
      expect(url()).toBe('/write/review/a');
      ask.mockRestore();
    });
  });

  describe('public addresses', () => {
    it('are made from the title', () => {
      expect(toAddress('Build a counter, with Signals!')).toBe('build-a-counter-with-signals');
      expect(toAddress('  Créer une éolienne ')).toBe('creer-une-eolienne');
      expect(toAddress('信号')).toBe('codelab');
      expect(toAddress('x'.repeat(100)).length).toBe(60);
    });

    it('are never used twice', async () => {
      const used = ['a-lab', 'a-lab-2'];
      expect(await findFreeAddress('A lab', async (one) => used.includes(one))).toBe('a-lab-3');
      // Already taken by a codelab that comes with the site.
      expect(await findFreeAddress('Tour', async () => false)).toBe('tour-2');
    });

    it('know all codelabs that come with the site', () => {
      expect(catalogue.map(({ id }) => id).sort()).toEqual([...INCLUDED].sort());
    });
  });
});

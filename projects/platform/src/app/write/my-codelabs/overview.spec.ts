import { emptyContent, type Draft } from '../drafts/draft';
import { describeTime, findNext, toOverview } from './overview';

const now = new Date(2026, 11, 17, 12, 0).getTime();
const step = { title: 'Start', minutes: 2, body: 'Open a terminal.' };
const draft = (changes: Partial<Draft> = {}): Draft => ({
  ...emptyContent(),
  id: 'a',
  ownerId: '1',
  author: 'Ada',
  status: 'draft',
  updatedAt: now,
  comments: [],
  title: 'A lab',
  summary: 'You build it.',
  topics: ['Forms'],
  steps: [step, step],
  ...changes,
});
const comments = [{ step: 0, title: 'Start', text: 'Say why.' }];

describe('overview of a codelab', () => {
  it('says what to do next, and which steps are not finished', () => {
    const steps = [step, { ...step, body: '' }, { title: '', minutes: 0, body: '' }];
    const overview = toOverview(draft({ steps }), now);
    expect(overview.next).toBe('Step 2: write what the reader has to do.');
    expect(overview.left).toBe('4 things left to do');
    expect(overview.unfinished).toEqual([1, 2]);
    expect(overview.size).toBe('3 steps, 4 min');
  });

  it('says when it can be sent', () => {
    expect(toOverview(draft(), now).left).toBe('Ready to send');
  });

  it('puts the comments of a reviewer first', () => {
    const overview = toOverview(draft({ comments, summary: '' }), now);
    expect(overview.next).toBe('The reviewer left 1 comment.');
    expect(overview.returned).toBe(true);
  });

  it('has nothing left to do in review or once published', () => {
    for (const status of ['review', 'published'] as const) {
      const overview = toOverview(draft({ status, comments, title: '' }), now);
      expect([overview.next, overview.left, overview.returned]).toEqual([
        undefined,
        undefined,
        false,
      ]);
    }
  });

  it('continues with what was sent back, then with the latest', () => {
    const all = [
      toOverview(draft({ id: 'live', status: 'published' }), now),
      toOverview(draft({ id: 'latest' }), now),
      toOverview(draft({ id: 'back', comments }), now),
    ];
    expect(findNext(all)?.id).toBe('back');
    expect(findNext(all.slice(0, 2))?.id).toBe('latest');
    expect(findNext(all.slice(0, 1))).toBeUndefined();
  });

  it('names recent days', () => {
    expect(describeTime(now - 60_000, now)).toContain('today');
    // Less than a day ago, but on the day before.
    expect(describeTime(now - 13 * 3_600_000, now)).toContain('yesterday');
    expect(describeTime(now - 5 * 86_400_000, now)).toContain('2026');
  });
});

import { emptyContent, findProblems, toCodelab, type DraftContent } from './draft';

const content = (changes: Partial<DraftContent> = {}): DraftContent => ({
  ...emptyContent(),
  title: 'A lab',
  summary: 'You build it.',
  topics: ['Forms'],
  steps: [
    { title: 'One', minutes: 2, body: 'Text.' },
    { title: 'Two', minutes: 3, body: '```md\n## Not a step\n```' },
  ],
  ...changes,
});

describe('draft', () => {
  it('becomes the codelab that the parser reads', () => {
    const codelab = toCodelab('abc', 'Ada', content());
    expect(codelab).toMatchObject({ id: 'abc', title: 'A lab', summary: 'You build it.' });
    expect(codelab.steps.map((step) => [step.title, step.durationMinutes])).toEqual([
      ['One', 2],
      ['Two', 3],
    ]);
  });

  it('keeps titles as they were typed', () => {
    const title = 'Use <app-root> & *all* of `@if` [here] #1';
    const codelab = toCodelab(
      'abc',
      'Ada',
      content({ title, steps: [{ ...content().steps[0], title }] }),
    );
    expect(codelab.title).toBe(title);
    expect(codelab.steps[0].title).toBe(title);
  });

  it('can be shown while it is still empty', () => {
    const steps = [{ title: '', minutes: NaN, body: '' }];
    const codelab = toCodelab('abc', '', { ...emptyContent(), steps });
    expect(codelab.steps).toHaveLength(1);
  });

  it('finds what is missing', () => {
    expect(findProblems(content())).toEqual([]);
    const steps = [{ title: ' ', minutes: 0, body: '' }];
    expect(findProblems(content({ title: '', topics: [], steps })).map((p) => p.step)).toEqual([
      -1, -1, -1, 0, 0, 0,
    ]);
  });
});

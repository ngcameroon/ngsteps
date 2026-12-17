import { emptyContent } from '../drafts/draft';
import { importMarkdown } from './import-markdown';

const codelab = `author: Ada
summary: You build a list.
id: my-lab
categories: Signals, web, forms
status: Published

# Filter a *list*

## Start with \`ng new\`
Duration: 0:04:30

Run it.

\`\`\`md
## Not a step
\`\`\`

## Finish
Environment: web

Duration: 2

### A heading

Done.
`;

describe('importMarkdown', () => {
  it("reads a codelab in Google's format", () => {
    const { content, notes } = importMarkdown(codelab, 'lab.md');
    expect(content).toMatchObject({
      title: 'Filter a list',
      summary: 'You build a list.',
      topics: ['Signals', 'Forms'],
    });
    expect(content.steps).toEqual([
      { title: 'Start with ng new', minutes: 5, body: 'Run it.\n\n```md\n## Not a step\n```' },
      { title: 'Finish', minutes: 2, body: 'Environment: web\n\n### A heading\n\nDone.' },
    ]);
    // Only the reminder: nothing is missing or different.
    expect(notes).toHaveLength(1);
  });

  it('reads settings between dashes, and Windows line ends', () => {
    const file =
      '---\r\nid: x\r\nsummary: "Short"\r\nlevel: Advanced\r\n---\r\n\r\n# T\r\n\r\n## S\r\nDuration: 1\r\n\r\nHi\r\n';
    const { content } = importMarkdown(file, 'x.md');
    expect(content).toMatchObject({ title: 'T', summary: 'Short', level: 'advanced' });
    expect(content.steps).toEqual([{ title: 'S', minutes: 1, body: 'Hi' }]);
  });

  it('finds the time next to other settings', () => {
    const { content } = importMarkdown('# T\n\n## S\nEnvironment: web\nDuration: 2\n\nHi', 'x.md');
    expect(content.steps[0]).toMatchObject({ minutes: 2, body: 'Environment: web\n\nHi' });
  });

  it('reads other Markdown', () => {
    const { content, notes } = importMarkdown('Hello.\n\nSet up\n------\n\nGo.', 'my notes.md');
    expect(content.title).toBe('my notes');
    expect(content.steps).toEqual([
      { title: 'Introduction', minutes: 0, body: 'Hello.' },
      { title: 'Set up', minutes: 0, body: 'Go.' },
    ]);
    expect(notes).toContain('Say how many minutes 2 steps take.');
  });

  it('keeps what the file does not say', () => {
    const base = { ...emptyContent(), summary: 'Mine', angularVersion: '21', topics: ['Testing'] };
    const { content } = importMarkdown('# T\n\n## S\n\nHi', 'x.md', base);
    expect(content).toMatchObject({ summary: 'Mine', angularVersion: '21', topics: ['Testing'] });
  });

  it('points out what readers would not see', () => {
    const file =
      '# T\n\n## S\nDuration: 1\n\n- ![a](img/a.png)\n\n<<other.md>>\n\n![b](https://x.org/b.png)';
    const { notes } = importMarkdown(file, 'x.md');
    expect(notes.some((note) => note.startsWith('1 picture is a file'))).toBe(true);
    expect(notes.some((note) => note.includes('<<file.md>>'))).toBe(true);
  });

  it('refuses an empty file', () => {
    expect(() => importMarkdown(' \n', 'x.md')).toThrow('empty');
  });
});

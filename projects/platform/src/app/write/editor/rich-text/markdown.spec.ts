import { parseFragment } from '@ngx-codelabs/core';
import type { JSONContent } from '@tiptap/core';
import { readMarkdown, writeMarkdown } from './markdown';

const text = (value: string, ...marks: string[]): JSONContent => ({
  type: 'text',
  text: value,
  marks: marks.map((type) => ({ type })),
});
const paragraph = (...content: JSONContent[]): JSONContent => ({ type: 'paragraph', content });
const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content });
/** What readers would see. */
const shown = (markdown: string) =>
  parseFragment(markdown).map((node) => ('children' in node ? node.children : node));

describe('readMarkdown and writeMarkdown', () => {
  it.each([
    ['nothing', ''],
    ['text', 'Plain, **bold**, *italic*, ***both*** and `code`.'],
    ['nested marks', '**bold with *italic* inside** and [a **link**](https://angular.dev/guide)'],
    ['a hard break', 'One\\\ntwo'],
    ['headings', '### Big\n\n#### Small'],
    ['lists', '1. One\n2. Two\n   - nested\n   - again\n3. Three'],
    ['a list with code', '1. Run this:\n\n   ```console\n   npm start\n   ```\n\n2. Look.'],
    ['a list that starts later', '4. Four\n5. Five'],
    ['code', '```ts title="src/app/app.ts" {1,3}\nconst a = 1;\n\nconst b = 2;\n```'],
    ['a list of settings', '- Durations: how long\n- Environments: where it runs'],
    ['code in code', '````md\n```ts\nx\n```\n````'],
    ['a terminal', '```console\nnpm start\n```'],
    ['callouts', 'Positive\n: A **tip**.\n\nNegative\n: Careful.'],
    ['a long callout', '<aside class="negative">\n\nOne\n\nTwo\n\n</aside>'],
    ['a picture in a sentence', 'Press ![gear](https://example.com/gear.png) now.'],
    ['two pictures', '![a](https://x.org/a.png) ![b](https://x.org/b.png)'],
    ['an image', '![A chart](https://example.com/a.png "Sales in 2026")'],
  ])('keeps %s as it is', (_, markdown) => {
    const read = readMarkdown(markdown);
    expect(read).not.toBeNull();
    expect(writeMarkdown(read!)).toBe(markdown);
  });

  it.each([
    ['a table', '| a | b |\n|---|---|\n| 1 | 2 |'],
    ['a question', '<form>\n<name>Ready?</name>\n<input value="Yes">\n</form>'],
    ['a step heading', '## Next step'],
  ])('leaves %s to Markdown', (_, markdown) => {
    expect(readMarkdown(markdown)).toBeNull();
  });

  it.each([
    'Use <app-root> and *stars* and _lines_ and `ticks` and [brackets](x)',
    'snake_case_name &amp; a \\ backslash',
    '# not a heading',
    '1. not a list',
    '- not a list',
    '> not a quote',
    '<<file.md>>',
    'ng build -- --watch',
  ])('shows typed text as text: %s', (typed) => {
    expect(shown(writeMarkdown(doc(paragraph(text(typed)))))).toEqual([
      [{ type: 'text', value: typed }],
    ]);
  });

  it('keeps marks apart when they touch', () => {
    const written = writeMarkdown(
      doc(
        paragraph(text('bold', 'bold'), text('italic', 'italic'), text('both', 'bold', 'italic')),
      ),
    );
    expect(shown(written)).toEqual([
      [
        { type: 'text', value: 'bold', bold: true },
        { type: 'text', value: 'italic', italic: true },
        { type: 'text', value: 'both', bold: true, italic: true },
      ],
    ]);
  });

  it('puts spaces outside of bold text', () => {
    const written = writeMarkdown(doc(paragraph(text('a'), text(' b ', 'bold'), text('c'))));
    expect(written).toBe('a **b** c');
  });

  it('does not lose a paragraph that looks like a step setting', () => {
    expect(writeMarkdown(doc(paragraph(text('Duration: 5'))))).toContain('Duration: 5');
    expect(shown(writeMarkdown(doc(paragraph(text('Duration: 5')))))).toHaveLength(1);
  });
});

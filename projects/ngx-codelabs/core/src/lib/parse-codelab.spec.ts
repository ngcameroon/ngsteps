import type { CodelabNode } from './codelab.model';
import { splitSpaceLeft, splitSpaceRight } from './node-list';
import { CodelabParseError, parseCodelab, parseFragment } from './parse-codelab';

const HEADER = `---
id: codelab
summary: summary

---
# Codelab Title
`;

/** Parses `markdown` as the body of a single step. */
function content(markdown: string): CodelabNode[] {
  return parseCodelab(`${HEADER}\n## Step\n\n${markdown}`).steps[0].content;
}

function paragraph(value: string): CodelabNode {
  return { type: 'paragraph', children: [{ type: 'text', value }] };
}

function errorCode(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof CodelabParseError) return error.code;
    throw error;
  }
  return undefined;
}

// Ported from googlecodelabs/tools: claat/parser/md/parse_test.go and
// claat/parser/trim_test.go. Copyright 2016 Google Inc., Apache License 2.0.
describe('claat conformance', () => {
  it('reads the title', () => {
    expect(parseCodelab('# Egret').title).toBe('Egret');
  });

  it.each([
    ['1:00', 1],
    ['13:37', 14],
    ['00:90', 2],
    ['00:90:00', 90],
    ['0', 0],
    ['100:00:00', 6000],
    ['', 0],
    ['Complete nonsense.', 0],
  ])('reads duration "%s" as %d minutes', (input, minutes) => {
    const codelab = parseCodelab(`${HEADER}\n## Step Title\nDuration: ${input}\n`);
    expect(codelab.durationMinutes).toBe(minutes);
  });

  it.each([
    [['45:00', '90:00', '15:00'], 150],
    [['0', '00', '00:00', '00:00:00'], 0],
  ])('sums step durations %j to %d', (durations, total) => {
    const steps = durations.map((d) => `\n## Step Title\nDuration: ${d}\n`).join('');
    expect(parseCodelab(HEADER + steps).durationMinutes).toBe(total);
  });

  const METADATA = `---
id: zyxwvut
authors: john smith
summary: abcdefghij
categories: not, really
environments: kiosk, web
analytics_account: 12345
analytics_ga4_account: 54321
feedback_link: https://www.google.com
extra_field_one: aaaaa
extra_field_two: bbbbb

---
# Codelab Title`;

  it('reads metadata', () => {
    expect(parseCodelab(METADATA)).toEqual({
      id: 'zyxwvut',
      title: 'Codelab Title',
      authors: 'john smith',
      summary: 'abcdefghij',
      categories: ['not', 'really'],
      tags: ['kiosk', 'web'],
      status: [],
      feedbackUrl: 'https://www.google.com',
      ga: '12345',
      ga4: '54321',
      durationMinutes: 0,
      extra: {},
      steps: [],
    });
  });

  it('keeps only the extra metadata that was asked for', () => {
    const { extra } = parseCodelab(METADATA, { passMetadata: ['extra_field_two'] });
    expect(extra).toEqual({ extra_field_two: 'bbbbb' });
  });

  it.each([
    ['an empty string', '', undefined],
    ['broken markdown', '**this is kinda broken*', undefined],
    [
      'valid markdown',
      '\n### This is cool\n![Image Title](image path)\n#### Level more\n<video id="dQw4w9WgXcQ"></video>\n<!--won\'t show-->\n',
      undefined,
    ],
    [
      'nested imports',
      '\nI want nested imports\n<</path/to/something else.md>>',
      'fragment-import',
    ],
    [
      'metadata-like text',
      "\n---\nid: zyxwvut\nauthors: john smith\n\n---\nWe don't parse the above!",
      undefined,
    ],
    ['a step', '## This is not allowed', 'fragment-step'],
    ['a title', '# This is not allowed', 'fragment-step'],
  ])('parses a fragment with %s', (_name, input, code) => {
    expect(errorCode(() => parseFragment(input))).toBe(code);
  });

  it.each([
    [
      'valid imports',
      '\n## Step 1\nbefore\n\n<<import1.md>>\n\nafter\n<<example/import2.md>>\nwith space\n<<space/is allowed.md>>\n## Step 2\n<<import_another_file.md>>',
      ['import1.md', 'example/import2.md', 'space/is allowed.md', 'import_another_file.md'],
    ],
    [
      'an import outside a step',
      '\n<<should_not_work.md>>\n\n## Step 1\n<<allowed.md>>\n\t\t',
      ['allowed.md'],
    ],
    [
      'an import that shares its line',
      "\n## Step 1 <<This is not allowed>>\n<<not like this>><<not like this>>\n<<this is ok.md>>\n<<but not this>>this line\n\n<<strange case is here and should not be allowed>>## Step 2\n<<you cannot do this ## Step 3>> Otherwise it's really broken.\n\t\t",
      ['this is ok.md'],
    ],
    [
      'an import between indented fences',
      '\n## Step 1\n\t\t```\n<<I guess we should consider it here.md>>\n\t\t```\n\t\t',
      ['I guess we should consider it here.md'],
    ],
    [
      'HTML injection',
      '\n## Step 1\nI\'m going to inject some HTML\n<<-->alert("yup")>>\n<</>})<script>alert("gotcha")</script>>>>\n<<"});alert("how aobut this?">>>\n<script>\n<<--document.write("random stuff")>>\n</script>\n',
      [],
    ],
    ['a non-Markdown file', '\n## Step 1\n<<nonmd file.gdoc>>\n<<somemd.md>>', ['somemd.md']],
  ])('finds imports given %s', (_name, body, expected) => {
    const urls = parseCodelab(HEADER + body)
      .steps.flatMap((step) => step.content)
      .flatMap((node) => (node.type === 'import' ? [node.url] : []));
    expect(urls).toEqual(expected);
  });

  it.each([
    ['  some space  ', 'some space  ', '  '],
    ['       ', '', '       '],
    ['', '', ''],
    ['x', 'x', ''],
  ])('splits leading space from %j', (input, rest, space) => {
    expect(splitSpaceLeft(input)).toEqual([rest, space]);
  });

  it.each([
    ['basic test case', 'basic test case', ''],
    ['  some space  ', '  some space', '  '],
    ['some less common spaces\t\n\r', 'some less common spaces', '\t\n\r'],
    [' 🙂 a smiley space ', ' 🙂 a smiley space', ' '],
    ['       ', '', '       '],
    ['', '', ''],
  ])('splits trailing space from %j', (input, rest, space) => {
    expect(splitSpaceRight(input)).toEqual([rest, space]);
  });
});

// Expectations derived from reading claat's parse.go; see docs/claat-parser-map.md §5.
describe('content', () => {
  it('reads inline styles and keeps spaces out of inline code', () => {
    expect(content('a **b** *c* ***d*** `e` f')).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'a ' },
          { type: 'text', value: 'b ', bold: true },
          { type: 'text', value: 'c ', italic: true },
          { type: 'text', value: 'd ', bold: true, italic: true },
          { type: 'text', value: 'e', code: true },
          { type: 'text', value: ' f' },
        ],
      },
    ]);
  });

  it('joins soft-wrapped lines and keeps hard breaks', () => {
    expect(content('one\ntwo')).toEqual([paragraph('one two')]);
    expect(content('one  \ntwo')).toEqual([paragraph('one\n two')]);
  });

  it('reads links', () => {
    expect(content('**[docs](https://angular.dev)**')).toEqual([
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: 'https://angular.dev',
            target: '_blank',
            children: [{ type: 'text', value: 'docs', bold: true }],
          },
        ],
      },
    ]);
  });

  it('marks paragraphs that only hold images', () => {
    expect(content('![A cat](img/cat.png "Cat")\n<img src="b.png" width="40">')).toEqual([
      {
        type: 'paragraph',
        imagesOnly: true,
        children: [
          { type: 'image', src: 'img/cat.png', alt: 'A cat', title: 'Cat' },
          { type: 'image', src: 'b.png', widthPx: 40 },
        ],
      },
    ]);
  });

  it('reads code blocks and console output', () => {
    expect(content('```ts\nconst a = "<b>" -- 1;\n\nb\n```\n\n```console\nnpm i\n```')).toEqual([
      { type: 'code', value: 'const a = "<b>" -- 1;\n\nb\n', terminal: false, language: 'ts' },
      { type: 'code', value: 'npm i\n', terminal: true },
    ]);
  });

  it.each([
    [
      'ts title="src/app/app.ts" {2,4-5}',
      { filename: 'src/app/app.ts', highlightedLines: [2, 4, 5] },
    ],
    ['ts {1-999999999}', { highlightedLines: [1, 2, 3, 4, 5] }],
    ['ts {9, 0, 3-1, x}', {}],
    ['ts title=""', {}],
    ['ts', {}],
  ])('reads the code options in "%s"', (info, expected) => {
    const value = 'a\nb\nc\nd\ne\n';
    expect(content(`\`\`\`${info}\n${value}\`\`\``)).toEqual([
      { type: 'code', value, terminal: false, language: 'ts', ...expected },
    ]);
  });

  it('shifts header levels', () => {
    expect(content('### Three\n\n###### Six')).toMatchObject([
      { type: 'header', level: 2 },
      { type: 'header', level: 5 },
    ]);
  });

  it.each([
    ["What you'll learn", 'checklist'],
    ["What we've covered", 'checklist'],
    ['Frequently Asked Questions', 'faq'],
    ['Constructor', undefined],
  ])('styles the list under "%s" as %s', (heading, variant) => {
    const [header, list] = content(`### ${heading}\n- one\n- two`);
    expect(header).toMatchObject({ type: 'header' });
    expect('variant' in header ? header.variant : undefined).toBe(variant);
    expect('variant' in list ? list.variant : undefined).toBe(variant);
  });

  it('reads nested and numbered lists', () => {
    expect(content('3. three\n4. four\n   - nested')).toEqual([
      {
        type: 'list',
        ordered: true,
        listType: '1',
        start: 3,
        items: [
          [{ type: 'text', value: 'three' }],
          [
            { type: 'text', value: 'four ' },
            { type: 'list', ordered: false, items: [[{ type: 'text', value: 'nested' }]] },
          ],
        ],
      },
    ]);
  });

  it.each([
    ['an aside element', '<aside class="negative">\n\nMind the **gap**.\n\n</aside>'],
    ['an aside blockquote', '> aside negative\n> Mind the **gap**.'],
    ['an aside blockquote with a blank line', '> aside negative\n>\n> Mind the **gap**.'],
    ['a definition', 'Negative\n: Mind the **gap**.'],
  ])('reads an infobox written as %s', (_name, markdown) => {
    expect(content(markdown)).toEqual([
      {
        type: 'infobox',
        kind: 'negative',
        children: [
          {
            type: 'paragraph',
            children: [
              { type: 'text', value: 'Mind the ' },
              { type: 'text', value: 'gap', bold: true },
              { type: 'text', value: '.' },
            ],
          },
        ],
      },
    ]);
  });

  it('leaves ordinary blockquotes and words alone', () => {
    expect(content('> quoted\n\nPositive thinking')).toEqual([
      paragraph('quoted'),
      paragraph('Positive thinking'),
    ]);
  });

  it.each([
    '<button>[Download SDK](https://example.com)</button>',
    '<button>\n  [Download SDK](https://example.com)\n</button>',
  ])('reads the download button %j', (markdown) => {
    expect(content(markdown)).toEqual([
      {
        type: 'paragraph',
        children: [
          {
            type: 'button',
            href: 'https://example.com',
            download: true,
            children: [{ type: 'text', value: 'Download SDK' }],
          },
        ],
      },
    ]);
  });

  it('reads tables', () => {
    expect(content('| A | B |\n|---|---|\n| 1 |  |')).toEqual([
      {
        type: 'table',
        rows: [
          [
            { header: true, colspan: 1, rowspan: 1, children: [paragraph('A')] },
            { header: true, colspan: 1, rowspan: 1, children: [paragraph('B')] },
          ],
          [
            { colspan: 1, rowspan: 1, children: [paragraph('1')] },
            { colspan: 1, rowspan: 1, children: [] },
          ],
        ],
      },
    ]);
  });

  it('numbers surveys across steps', () => {
    const form = '<form>\n<name>Level?</name>\n<input value="New">\n<input value="Pro">\n</form>';
    const { steps } = parseCodelab(`${HEADER}\n## A\n\n${form}\n\n## B\n\n${form}`);
    const groups = [{ name: 'Level?', options: ['New', 'Pro'] }];
    expect(steps.map((step) => step.content)).toEqual([
      [{ type: 'survey', id: 'codelab-1', groups }],
      [{ type: 'survey', id: 'codelab-2', groups }],
    ]);
  });

  it('reads embeds', () => {
    expect(
      content(
        [
          '<video id="abc123"></video>',
          '![https://www.youtube.com/watch?v=xyz-9](thumb.png)',
          '![https://stackblitz.com/edit/demo](thumb.png)',
          '![https://angular.dev/playground](thumb.png)',
          '![https://evil.example/x](thumb.png)',
        ].join('\n\n'),
      ),
    ).toMatchObject([
      { type: 'youtube', videoId: 'abc123' },
      { type: 'youtube', videoId: 'xyz-9' },
      { type: 'iframe', url: 'https://stackblitz.com/edit/demo' },
      { type: 'iframe', url: 'https://angular.dev/playground' },
      { type: 'paragraph', children: [{ type: 'image', src: 'thumb.png' }] },
    ]);
  });

  it('tags nodes with their environment until the next header', () => {
    const { steps, tags } = parseCodelab(
      `${HEADER}\n## S\n\n### H\n\nEnvironment: Web, kiosk\n\nscoped\n\n### H2\n\nopen`,
    );
    const env = ['kiosk', 'web'];
    expect(tags).toEqual(env);
    expect(steps[0].tags).toEqual(env);
    expect(steps[0].content.map((node) => node.env)).toEqual([env, env, undefined, undefined]);
  });

  it('leaves import lines inside code fences as code', () => {
    expect(content('```\n<<a.md>>\n```')).toEqual([
      { type: 'code', value: '<<a.md>>\n', terminal: false },
    ]);
  });

  it('converts dashes in text but not in code or autolinks', () => {
    expect(content('a -- b `--` <https://x.dev/a--b>')).toMatchObject([
      {
        children: [
          { value: 'a – b ' },
          { value: '--' },
          { value: ' ' },
          { href: 'https://x.dev/a--b', children: [{ value: 'https://x.dev/a--b' }] },
        ],
      },
    ]);
  });
});

describe('documented differences from claat', () => {
  it('accepts "author" and metadata after inline markup', () => {
    const codelab = parseCodelab('author: Ada\nsummary: Use `ng` now\nid: x\n\n# T');
    expect(codelab).toMatchObject({ authors: 'Ada', summary: 'Use ng now', id: 'x' });
  });

  it.each(['\n', '\r\n'])('accepts front matter with no blank line before --- (%j)', (eol) => {
    const source = ['---', 'id: x', 'summary: y', '---', '# T', '## Only step'].join(eol);
    const codelab = parseCodelab(source);
    expect(codelab).toMatchObject({ id: 'x', summary: 'y', title: 'T' });
    expect(codelab.steps.map((step) => step.title)).toEqual(['Only step']);
  });

  it('keeps titles with inline markup on one line', () => {
    const codelab = parseCodelab('id: x\n\n# Use *signals* now\n\n## Run `ng new`');
    expect(codelab.title).toBe('Use signals now');
    expect(codelab.steps[0].title).toBe('Run ng new');
  });

  it('keeps separate paragraphs in a list item apart', () => {
    expect(content('- one\n\n  two')).toMatchObject([
      { type: 'list', items: [[paragraph('one'), paragraph('two')]] },
    ]);
  });

  it('rejects metadata without an id', () => {
    expect(errorCode(() => parseCodelab('summary: y\n\n# T'))).toBe('missing-id');
  });
});

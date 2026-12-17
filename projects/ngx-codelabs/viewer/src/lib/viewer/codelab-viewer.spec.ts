import { TestBed } from '@angular/core/testing';
import {
  type Codelab,
  type CodelabNode,
  IFRAME_ALLOWLIST as CORE_IFRAME_ALLOWLIST,
  parseCodelab,
} from '@ngx-codelabs/core';
import axe from 'axe-core';
import { CodelabViewer } from './codelab-viewer';
import { IFRAME_ALLOWLIST } from '../content/urls';

const TWO_STEPS = parseCodelab(
  'id: sample\n\n# Sample codelab\n\n## Intro\nDuration: 2\n\n## Build it\nDuration: 3\n',
);

async function render(codelab: Codelab, inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(CodelabViewer);
  fixture.componentRef.setInput('codelab', codelab);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

/** Renders `markdown` as a single step and returns the step's section. */
async function renderStep(markdown: string, inputs?: Record<string, unknown>) {
  const codelab = parseCodelab(`id: x\n\n# Title\n\n## Step\n\n${markdown}`);
  const { element } = await render(codelab, inputs);
  return element.querySelector('section')!;
}

async function renderNodes(content: CodelabNode[]) {
  const step = { index: 0, title: 'Step', durationMinutes: 0, tags: [], content };
  const { element } = await render({ ...TWO_STEPS, steps: [step] });
  return element.querySelector('section')!;
}

describe('CodelabViewer navigation', () => {
  it('starts on the first step with the full remaining time', async () => {
    const { element } = await render(TWO_STEPS);
    expect(element.querySelector('h2')?.textContent).toBe('Intro');
    expect(element.querySelector('header')?.textContent).toMatch(/Step 1 of 2.*5 min remaining/);
  });

  it('moves between steps, focuses the new title and stops at the end', async () => {
    const { fixture, element } = await render(TWO_STEPS);
    document.body.append(element);
    const [back, next] = element.querySelectorAll<HTMLButtonElement>(
      '[aria-label="Step navigation"] button',
    );
    expect(back.disabled).toBe(true);
    next.click();
    await fixture.whenStable();
    const title = element.querySelector('h2');
    expect(title?.textContent).toBe('Build it');
    expect(document.activeElement).toBe(title);
    fixture.componentInstance.next();
    expect(fixture.componentInstance.step()).toBe(1);
  });

  it('lists the steps, marks finished ones and jumps to any of them', async () => {
    const { fixture, element } = await render(TWO_STEPS);
    const items = () => [...element.querySelectorAll<HTMLButtonElement>('cl-step-list li button')];
    expect(items().map((b) => b.getAttribute('aria-current'))).toEqual(['step', null]);
    expect(element.querySelector('progress')?.value).toBe(0);

    fixture.componentInstance.next();
    await fixture.whenStable();
    expect(items().map((b) => b.getAttribute('aria-current'))).toEqual([null, 'step']);
    expect(items()[0].textContent).toContain('(done)');
    expect(element.querySelector('progress')?.value).toBe(1);

    items()[0].click();
    await fixture.whenStable();
    expect(element.querySelector('h2')?.textContent).toBe('Intro');
  });

  it('opens and closes the step panel used on narrow screens', async () => {
    const { fixture, element } = await render(TWO_STEPS);
    document.body.append(element);
    const menu = element.querySelector<HTMLButtonElement>('.menu')!;
    const expanded = () => menu.getAttribute('aria-expanded');
    menu.click();
    await fixture.whenStable();
    expect(expanded()).toBe('true');
    expect(document.activeElement?.getAttribute('aria-current')).toBe('step');

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    document.activeElement!.dispatchEvent(escape);
    await fixture.whenStable();
    expect(expanded()).toBe('false');
    expect(document.activeElement).toBe(menu);

    menu.click();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('.actions .primary')!.focus();
    await fixture.whenStable();
    expect(expanded()).toBe('false');
  });

  it('says what comes next', async () => {
    const { element } = await render(TWO_STEPS);
    expect(element.querySelector('.up-next')?.textContent).toBe('Up next: Build it');
  });

  it('finishes the codelab', async () => {
    const { fixture, element } = await render(TWO_STEPS);
    const finished = vi.fn();
    fixture.componentInstance.finished.subscribe(finished);
    fixture.componentInstance.next();
    await fixture.whenStable();
    const button = element.querySelector<HTMLButtonElement>('.primary')!;
    expect(button.textContent).toBe('Finish');
    button.click();
    await fixture.whenStable();
    expect(finished).toHaveBeenCalledOnce();
    expect(element.querySelector('.finished')?.textContent).toContain('completed this codelab');
  });

  it('marks nothing as done in a preview', async () => {
    const { fixture, element } = await render(TWO_STEPS, { trackProgress: false });
    fixture.componentInstance.next();
    await fixture.whenStable();
    expect(element.querySelector('h2')?.textContent).toBe('Build it');
    expect(element.textContent).not.toContain('(done)');
    expect(element.querySelector('progress')?.value).toBe(0);
  });

  it('clamps an out-of-range step', async () => {
    const { element } = await render(TWO_STEPS, { step: 99 });
    expect(element.querySelector('h2')?.textContent).toBe('Build it');
  });

  it('handles a codelab without steps', async () => {
    const { element } = await render({ ...TWO_STEPS, steps: [] });
    expect(element.textContent).toContain('no steps');
  });
});

describe('CodelabViewer saved progress', () => {
  const key = 'ngx-codelabs:progress:sample';
  beforeEach(() => localStorage.clear());

  it('resumes where the reader left off', async () => {
    const first = await render(TWO_STEPS, { persistProgress: true });
    first.fixture.componentInstance.next();
    await first.fixture.whenStable();
    first.fixture.destroy();

    const { element } = await render(TWO_STEPS, { persistProgress: true });
    expect(element.querySelector('h2')?.textContent).toBe('Build it');
    expect(element.querySelector('progress')?.value).toBe(1);
  });

  it('stores nothing unless asked to', async () => {
    await render(TWO_STEPS);
    expect(localStorage.length).toBe(0);
  });

  it.each(['not json', '{"step":"1","completed":[]}', '{"step":7,"completed":[9]}'])(
    'copes with the saved value %s',
    async (value) => {
      localStorage.setItem(key, value);
      const { element } = await render(TWO_STEPS, { persistProgress: true });
      expect(element.querySelector('h2')?.textContent).toBe('Intro');
      expect(element.querySelector('progress')?.value).toBe(0);
    },
  );
});

describe('CodelabViewer content', () => {
  it('renders inline text without adding or losing spaces', async () => {
    const section = await renderStep('a **b**, *c* ***d*** `e`. [f](https://x.dev)!');
    const p = section.querySelector('p')!;
    expect(p.textContent).toBe('a b, c d e. f!');
    expect(p.querySelector('strong em')?.textContent?.trim()).toBe('d');
    expect(p.querySelector('code')?.textContent).toBe('e');
    expect(p.querySelector('a')?.getAttribute('href')).toBe('https://x.dev');
  });

  it('keeps code exactly as written', async () => {
    const section = await renderStep('```ts\nif (a) {\n  b("{{ c }}");\n}\n```');
    expect(section.querySelector('pre')?.textContent).toBe('if (a) {\n  b("{{ c }}");\n}');
  });

  it('colours code, including Angular templates inside components', async () => {
    const section = await renderStep(
      '```ts title="app.ts" {2}\n@Component({\n  template: \'@if (ok()) { <b>hi</b> }\',\n})\nclass A {}\n```',
    );
    const tokens = [...section.querySelectorAll<HTMLElement>('pre .token')];
    const colour = (text: string) =>
      tokens.find((t) => t.textContent?.trim() === text)?.style.getPropertyValue('--light');
    expect(colour('class')).toBeTruthy();
    expect(colour('@if')).toBeTruthy();
    expect(colour('@if')).not.toBe(colour('hi'));
    expect(section.querySelector('.label')?.textContent).toBe('app.ts');
    expect(section.querySelector('.marked')?.textContent).toContain('template:');
    expect(section.querySelectorAll('.marked').length).toBe(1);
  });

  it('shows code in an unknown language without colours', async () => {
    const section = await renderStep('```nonsense\na b\n```');
    expect(section.querySelector('pre')?.textContent).toBe('a b');
    expect(section.querySelector('.token')).toBeNull();
    expect(section.querySelector('.label')?.textContent).toBe('nonsense');
  });

  it('copies code and reports the result', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    try {
      const section = await renderStep('```\nnpm i\n```');
      section.querySelector('button')!.click();
      await vi.waitFor(() =>
        expect(section.querySelector('[role=status]')?.textContent).toBe('Copied'),
      );
      expect(writeText).toHaveBeenCalledWith('npm i');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('nests headings under the step title', async () => {
    const section = await renderStep('### A\n\n#### B');
    expect(section.querySelector('h3')?.textContent).toBe('A');
    expect(section.querySelector('h4')?.textContent).toBe('B');
  });

  it('closes gaps in heading levels', async () => {
    const section = await renderStep('#### A\n\n###### B\n\n#### C\n\n### D');
    const tags = [...section.querySelectorAll('h3, h4, h5, h6')].map((h) => h.tagName);
    expect(tags).toEqual(['H3', 'H4', 'H3', 'H3']);
  });

  it('renders lists, infoboxes and tables', async () => {
    const section = await renderStep(
      "### What you'll learn\n- one\n\ntext\n\n3. three\n\nNegative\n: careful\n\n| A |\n|---|\n| 1 |",
    );
    expect(section.querySelector('ul.checklist > li')?.textContent).toBe('one');
    expect(section.querySelector('ol')?.getAttribute('start')).toBe('3');
    expect(section.querySelector('.infobox.negative')?.textContent).toMatch(/Warning\s*careful/);
    expect(section.querySelector('th')?.textContent).toBe('A');
    expect(section.querySelector('td')?.textContent).toBe('1');
  });

  it("keeps the author's own callout label instead of adding one", async () => {
    const section = await renderStep(
      'Negative\n: **Caution:** hot\n\nPositive\n: **Note**: cold\n\nPositive\n: **Bold** start',
    );
    const labels = [...section.querySelectorAll('.infobox')].map(
      (box) => box.querySelector('.infobox-label')?.textContent?.trim() ?? null,
    );
    expect(labels).toEqual([null, null, 'Tip']);
  });

  it('puts header rows in the table head', async () => {
    const section = await renderStep('| A | B |\n|---|---|\n| 1 | 2 |');
    expect(section.querySelectorAll('thead th[scope=col]').length).toBe(2);
    expect(section.querySelectorAll('tbody td').length).toBe(2);
  });

  it('enlarges images that had to be shrunk, except inside links', async () => {
    const section = await renderStep(
      '![Screen](a.png "The finished app")\n\n[![Linked](b.png)](https://x.dev)\n\n![Small](c.png)',
    );
    const size = (img: Element, natural: number, shown: number) => {
      Object.defineProperty(img, 'naturalWidth', { value: natural });
      Object.defineProperty(img, 'clientWidth', { value: shown });
      img.dispatchEvent(new Event('load'));
    };
    const [large, linked, small] = section.querySelectorAll('img');
    size(large, 2000, 600);
    size(linked, 2000, 600);
    size(small, 300, 300);
    await vi.waitFor(() => expect(section.querySelector('.zoom')).not.toBeNull());
    const buttons = [...section.querySelectorAll('.zoom')].map((b) => b.getAttribute('aria-label'));
    expect(buttons).toEqual(['Enlarge image: Screen']);
    expect(section.querySelector('.caption')?.textContent).toBe('The finished app');
  });

  it('resolves relative images only', async () => {
    const section = await renderStep('![a](img/a.png) ![b](https://x.dev/b.png)', {
      assetBaseUrl: '/labs/one/',
    });
    const sources = [...section.querySelectorAll('img')].map((img) => img.getAttribute('src'));
    expect(sources).toEqual(['/labs/one/img/a.png', 'https://x.dev/b.png']);
  });

  it('hides content for other environments', async () => {
    const markdown =
      '### A\n\nEnvironment: kiosk\n\nkiosk only\n\n### B\n\nEnvironment: web\n\nweb only';
    expect((await renderStep(markdown, { environment: 'web' })).textContent).not.toContain('kiosk');
    expect((await renderStep(markdown)).textContent).toContain('kiosk only');
  });
});

describe('CodelabViewer security', () => {
  it('uses the same iframe allowlist as the parser', () => {
    expect(IFRAME_ALLOWLIST).toEqual(CORE_IFRAME_ALLOWLIST);
  });

  it('embeds only allowed pages, even from hand-made JSON', async () => {
    const section = await renderNodes([
      { type: 'iframe', url: 'https://stackblitz.com/edit/a' },
      { type: 'iframe', url: 'https://evil.example/' },
      { type: 'iframe', url: 'javascript:alert(1)' },
      { type: 'youtube', videoId: 'abc-1' },
      { type: 'youtube', videoId: '../evil?x' },
    ]);
    const sources = [...section.querySelectorAll('iframe')].map((f) => f.getAttribute('src'));
    expect(sources).toEqual([
      'https://stackblitz.com/edit/a',
      'https://www.youtube.com/embed/abc-1?rel=0',
    ]);
  });

  it('neutralises script links', async () => {
    const section = await renderStep('<a href="javascript:alert(1)">x</a>');
    expect(section.querySelector('a')?.getAttribute('href')).toMatch(/^unsafe:/);
  });
});

describe('CodelabViewer accessibility', () => {
  it('passes axe', async () => {
    // Colour contrast needs a real browser, so axe skips it here.
    const { element } = await render(
      parseCodelab(
        [
          'id: x\n\n# Title\n\n## Step',
          "### What you'll learn\n- one",
          'Positive\n: tip',
          '```ts\na\n```\n\n```ts\nb\n```',
          '| A | B |\n|---|---|\n| 1 | 2 |',
          '<form><name>Level?</name><input value="New"><input value="Pro"></form>',
          '<button>[Download it](https://x.dev)</button>',
          '![A cat](cat.png)',
        ].join('\n\n'),
      ),
    );
    document.body.append(element);
    const { violations } = await axe.run(element);
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
  });
});

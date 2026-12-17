import { parseFragment, type CodelabNode, type TextNode } from '@ngx-codelabs/core';
import type { JSONContent } from '@tiptap/core';

/**
 * Translates a step's text between Markdown, which is what we store, and the visual editor's
 * document. Reading goes through the codelab parser, so the editor shows what readers will see.
 */

/**
 * The editor's document, or null when the text has something that the editor cannot show without
 * losing it, such as a table or a question.
 */
export function readMarkdown(markdown: string): JSONContent | null {
  let nodes: CodelabNode[];
  try {
    nodes = parseFragment(markdown);
  } catch {
    // For example a ## heading, which would start a new step.
    return null;
  }
  const content = toBlocks(nodes);
  if (!content) return null;
  const doc = { type: 'doc', content: content.length > 0 ? content : [{ type: 'paragraph' }] };
  // The proof that nothing is lost: what we would save gives the same codelab.
  return JSON.stringify(parseFragment(writeMarkdown(doc))) === JSON.stringify(nodes) ? doc : null;
}

export function writeMarkdown(doc: JSONContent): string {
  return writeBlocks(doc.content ?? []);
}

// Reading

/** Every function here returns null for something that the editor does not have. */

const INLINE = new Set(['text', 'link', 'image']);

/** Text that is not inside a paragraph, as in a list item, gets one. */
function toBlocks(nodes: readonly CodelabNode[]): JSONContent[] | null {
  const blocks: JSONContent[] = [];
  for (let i = 0; i < nodes.length; i++) {
    let block: JSONContent | null;
    if (INLINE.has(nodes[i].type)) {
      const start = i;
      while (i + 1 < nodes.length && INLINE.has(nodes[i + 1].type)) i++;
      block = withInline('paragraph', nodes.slice(start, i + 1));
    } else {
      block = toBlock(nodes[i]);
    }
    if (!block) return null;
    blocks.push(block);
  }
  return blocks;
}

function toBlock(node: CodelabNode): JSONContent | null {
  if (node.env?.length) return null;
  switch (node.type) {
    case 'paragraph':
      return withInline('paragraph', node.children);
    case 'header':
      // The parser counts one level lower than the Markdown.
      return node.level > 3
        ? null
        : withInline('heading', node.children, { level: node.level + 1 });
    case 'list': {
      const items = node.items.map(toBlocks);
      if (items.some((item) => !item?.length || item[0].type !== 'paragraph')) return null;
      return {
        type: node.ordered ? 'orderedList' : 'bulletList',
        ...(node.ordered && { attrs: { start: node.start ?? 1 } }),
        content: items.map((item) => ({ type: 'listItem', content: item! })),
      };
    }
    case 'code': {
      const text = node.value.replace(/\n$/, '');
      return {
        type: 'codeBlock',
        attrs: {
          language: node.terminal ? 'console' : (node.language ?? ''),
          filename: node.filename ?? '',
          lines: node.highlightedLines?.join(',') ?? '',
        },
        ...(text && { content: [{ type: 'text', text }] }),
      };
    }
    case 'infobox': {
      const content = toBlocks(node.children);
      if (!content?.length || content.some(({ type }) => type !== 'paragraph')) return null;
      return { type: 'callout', attrs: { kind: node.kind }, content };
    }
    default:
      return null;
  }
}

function withInline(
  type: string,
  nodes: readonly CodelabNode[],
  attrs?: Record<string, unknown>,
): JSONContent | null {
  const content: JSONContent[] = [];
  for (const node of nodes) {
    if (node.env?.length) return null;
    if (node.type === 'text') {
      content.push(...toText(node));
    } else if (node.type === 'link') {
      const link = { type: 'link', attrs: { href: node.href } };
      for (const child of node.children) {
        if (child.type !== 'text') return null;
        content.push(...toText(child, link));
      }
    } else if (node.type === 'image' && !node.widthPx) {
      const { src, alt = '', title = '' } = node;
      content.push({ type: 'image', attrs: { src, alt, title } });
    } else {
      return null;
    }
  }
  return { type, ...(attrs && { attrs }), ...(content.length > 0 && { content }) };
}

function toText(node: TextNode, link?: Mark): JSONContent[] {
  const marks: Mark[] = [];
  if (link) marks.push(link);
  if (node.bold) marks.push({ type: 'bold' });
  if (node.italic) marks.push({ type: 'italic' });
  if (node.code) marks.push({ type: 'code' });
  return node.value.split('\n').flatMap((text, i) => [
    ...(i > 0 ? [{ type: 'hardBreak' }] : []),
    // A hard break leaves the space that started the next line.
    ...(text ? [{ type: 'text', text: i > 0 ? text.trimStart() : text, marks }] : []),
  ]);
}

// Writing

type Mark = NonNullable<JSONContent['marks']>[number];

function writeBlocks(blocks: readonly JSONContent[], separator = '\n\n'): string {
  return blocks.map(writeBlock).filter(Boolean).join(separator);
}

function writeBlock(block: JSONContent): string {
  const { type, attrs = {}, content = [] } = block;
  switch (type) {
    case 'heading':
      return `${'#'.repeat(attrs['level'])} ${writeInline(content).replace(/\\\n/g, ' ')}`.trimEnd();
    case 'bulletList':
      return writeList(content, () => '- ');
    case 'orderedList':
      return writeList(content, (i) => `${(attrs['start'] ?? 1) + i}. `);
    case 'codeBlock':
      return writeCode(attrs, content.map(({ text }) => text).join(''));
    case 'callout':
      return writeCallout(attrs['kind'], writeBlocks(content));
    default:
      return writeParagraph(content);
  }
}

function writeParagraph(content: readonly JSONContent[]): string {
  return (
    writeInline(content)
      .replace(/^(?:\s|\\\n)+|(?:\s|\\\n)+$/g, '')
      // Characters that only mean something at the start of a line.
      .replace(/^([#>+=-]|~~~|: )/gm, '\\$1')
      .replace(/^(\d+)([.)])(?=\s|$)/gm, '$1\\$2')
      // The parser takes these out, because a step's time and environment look like this. An
      // invisible character in front makes it ordinary text.
      .replace(/^(?=(duration|environment):)/i, '\u2060')
  );
}

function writeList(items: readonly JSONContent[], marker: (i: number) => string): string {
  const texts = items.map(({ content = [] }, i) => {
    const simple = content.filter(({ type }) => type === 'paragraph').length < 2;
    const text = writeBlocks(content, simple && content.every(isPartOfList) ? '\n' : '\n\n');
    const indent = ' '.repeat(marker(i).length);
    return (marker(i) + text.replace(/\n(?=[^\n])/g, `\n${indent}`)).trimEnd();
  });
  return texts.join(texts.some((text) => text.includes('\n\n')) ? '\n\n' : '\n');
}

const isPartOfList = ({ type }: JSONContent) => type === 'paragraph' || !!type?.endsWith('List');

function writeCode(attrs: Record<string, string>, text: string): string {
  // Longer than any fence inside the code.
  const longest = Math.max(2, ...(text.match(/`{3,}/g) ?? []).map(({ length }) => length));
  const fence = '`'.repeat(longest + 1);
  const language = attrs['language'] || (attrs['filename'] || attrs['lines'] ? 'text' : '');
  const filename = attrs['filename']?.replace(/["`]/g, '').trim();
  const lines = attrs['lines']?.replace(/[^\d,-]/g, '');
  const info = [language, filename && `title="${filename}"`, lines && `{${lines}}`];
  return `${fence}${info.filter(Boolean).join(' ')}\n${text}\n${fence}`;
}

function writeCallout(kind: string, text: string): string {
  if (!text) return '';
  // The short form has room for one paragraph of one line.
  return text.includes('\n')
    ? `<aside class="${kind}">\n\n${text}\n\n</aside>`
    : `${kind === 'negative' ? 'Negative' : 'Positive'}\n: ${text}`;
}

interface Run {
  /** For an image, its Markdown. */
  readonly text: string;
  readonly isImage?: boolean;
  readonly marks: readonly Mark[];
}

/** From the outside to the inside. */
const ORDER = ['link', 'bold', 'italic'];

function writeInline(content: readonly JSONContent[]): string {
  const runs = content.map(({ type, text = '', marks = [], attrs = {} }): Run => {
    if (type === 'image') return { text: writeImage(attrs), marks: [], isImage: true };
    return { text: type === 'hardBreak' ? '\n' : text, marks: text.trim() ? marks : [] };
  });
  return writeRuns(runs, 0, '', '');
}

/** Wraps neighbours that share a mark together, so that `**a *b* c**` stays one bold text. */
function writeRuns(runs: readonly Run[], depth: number, before: string, after: string): string {
  if (depth === ORDER.length) return runs.map(writeLeaf).join('');
  const groups: { mark?: Mark; runs: Run[] }[] = [];
  for (const run of runs) {
    const mark = run.marks.find(({ type }) => type === ORDER[depth]);
    const last = groups.at(-1);
    if (last && sameMark(last.mark, mark)) last.runs.push(run);
    else groups.push({ mark, runs: [run] });
  }
  let written = '';
  groups.forEach((group, i) => {
    const next = groups[i + 1]?.runs[0].text[0] ?? after;
    const previous = groups[i - 1]?.runs.at(-1)?.text.at(-1) ?? before;
    const inner = writeRuns(group.runs, depth + 1, previous, next);
    written += group.mark ? wrap(group.mark, inner, previous, next) : inner;
  });
  return written;
}

function sameMark(a?: Mark, b?: Mark): boolean {
  return a?.type === b?.type && a?.attrs?.['href'] === b?.attrs?.['href'];
}

function wrap(mark: Mark, text: string, before: string, after: string): string {
  // Spaces at the edges belong outside: `** bold**` is not bold.
  const [, start, inner, end] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
  if (!inner) return text;
  if (mark.type === 'link') return `${start}[${inner}](${writeUrl(mark.attrs?.['href'])})${end}`;
  const stars = mark.type === 'bold' ? '**' : '*';
  // Next to a letter or another star it is not always clear which text the stars belong to.
  const clear =
    (start || !/[\p{L}\p{N}*]/u.test(before)) &&
    (end || !/[\p{L}\p{N}*]/u.test(after)) &&
    (/^[^*]([\s\S]*[^*])?$/.test(inner) || (mark.type === 'bold' && /^\*[^*]+\*$/.test(inner)));
  const tag = mark.type === 'bold' ? 'strong' : 'em';
  return clear
    ? `${start}${stars}${inner}${stars}${end}`
    : `${start}<${tag}>${inner}</${tag}>${end}`;
}

function writeImage(attrs: Record<string, string>): string {
  const title = attrs['title'] ? ` "${attrs['title'].replace(/["\\]/g, '\\$&')}"` : '';
  return `![${escape(attrs['alt'] ?? '')}](${writeUrl(attrs['src'])}${title})`;
}

function writeLeaf({ text, marks, isImage }: Run): string {
  if (isImage) return text;
  if (text === '\n') return '\\\n';
  if (!marks.some(({ type }) => type === 'code')) return escape(text);
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map(({ length }) => length));
  const ticks = '`'.repeat(longest + 1);
  const space = /^`|`$|^ .* $/.test(text) ? ' ' : '';
  return ticks + space + text + space + ticks;
}

/** Keeps what someone typed as text from being read as Markdown or HTML. */
function escape(text: string): string {
  return (
    text
      .replace(/[\\`*[\]<]/g, '\\$&')
      .replace(/&(?=#?\w+;)/g, '\\&')
      // The parser turns these into a dash and a quotation mark.
      .replace(/-(?=-)|>(?=>)/g, '\\$&')
      .replace(/(^|[^\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, (match) => match.replace('_', '\\_'))
  );
}

function writeUrl(url = ''): string {
  return url.replace(/[\s()<>\\]/g, (character) => `%${character.charCodeAt(0).toString(16)}`);
}

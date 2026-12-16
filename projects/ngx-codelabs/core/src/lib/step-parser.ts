import type {
  ButtonNode,
  CodelabNode,
  CodelabStep,
  HeaderNode,
  ListNode,
  SurveyNode,
  TableCell,
  TextNode,
} from './codelab.model';
import {
  attr,
  cleanText,
  closestAncestor,
  findAll,
  type HtmlElement,
  type HtmlNode,
  isElement,
  isText,
  lineText,
  rawText,
} from './html-dom';
import { FILENAME_ATTRIBUTE, IMPORT_COMMENT_PREFIX, LINES_ATTRIBUTE } from './markdown-to-html';
import { type BlockMap, blockNodes, compactNodes } from './node-list';

/** Hosts that may be embedded with `![https://host/...](image)`. claat's list plus angular.dev. */
export const IFRAME_ALLOWLIST: readonly string[] = [
  'angular.dev',
  'carto.com',
  'codepen.io',
  'dartlang.org',
  'dartpad.dev',
  'demo.arcade.software',
  'github.com',
  'glitch.com',
  'google.com',
  'google.dev',
  'observablehq.com',
  'repl.it',
  'stackblitz.com',
  'vimeo.com',
  'web.dev',
];

const BLOCK_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'p', 'div']);
const BOLD_TAGS = new Set(['strong', 'b']);
const ITALIC_TAGS = new Set(['em', 'i']);
const PRE_TAGS = new Set(['pre']);

/** Shared "block" of inline nodes that have no block element around them. */
const NO_BLOCK = {};

/** Header variants, by lowercase heading text. */
const HEADER_VARIANTS = new Map<string, HeaderNode['variant']>([
  ["what you'll learn", 'checklist'],
  ["what we've covered", 'checklist'],
  ['frequently asked questions', 'faq'],
]);

const DIRECTIVE = /^(duration|environment):/i;
const ASIDE_MARKER = /^aside (positive|negative)\s*/i;
/** A Markdown link on its own, left unparsed inside a raw HTML element. */
const LITERAL_LINK = /^\s*\[([^\]]+)\]\(([^()\s]+)\)\s*$/;
const DEFINITION_MARKER = /^(positive|negative)[ \t]*\n[ \t]*:[ \t]*/i;

/** Turns the HTML that follows a step heading into the step's content. */
export class StepParser {
  hasImport = false;

  private readonly blocks: BlockMap = new WeakMap();
  /** Environments from the last `Environment:` directive; a header resets them. */
  private env: string[] = [];
  private lastNode: CodelabNode | undefined;

  constructor(
    private readonly step: CodelabStep,
    /** Returns a survey ID that is unique within the codelab. */
    private readonly nextSurveyId: () => string,
  ) {}

  /** Parses one top-level node and appends the result to the step. */
  add(node: HtmlNode): void {
    const nodes = compactNodes(this.parseNode(node), this.blocks);
    if (nodes.length === 0) return;
    if (this.env.length > 0) {
      for (const n of nodes) n.env = [...this.env];
    }
    this.step.content.push(...nodes);
    this.lastNode = nodes.at(-1);
  }

  finish(): void {
    this.step.tags = sortedUnique(this.step.tags);
    this.step.content = this.toBlocks(this.step.content);
  }

  private toBlocks(nodes: CodelabNode[]): CodelabNode[] {
    return compactNodes(blockNodes(nodes, this.blocks), this.blocks);
  }

  private parseChildren(element: HtmlElement): CodelabNode[] {
    return element.childNodes.flatMap((child) => this.parseNode(child));
  }

  private parseNode(node: HtmlNode): CodelabNode[] {
    if (isText(node)) {
      if (node.value === '\n') return [];
      if (DIRECTIVE.test(node.value)) {
        this.applyDirective(node.value);
        return [];
      }
      return [this.text(node, node.value.replace(/\n/g, ' '))];
    }
    if (!isElement(node)) return 'data' in node ? this.importNode(node.data) : [];

    switch (node.tagName) {
      case 'br':
        return [this.text(node, '\n')];
      case 'a':
        return [this.link(node)];
      case 'img':
        return this.image(node);
      case 'button':
        return this.button(node);
      // Levels shift up by one, because `##` starts a step.
      case 'h3':
        return this.header(node, 2);
      case 'h4':
        return this.header(node, 3);
      case 'h5':
        return this.header(node, 4);
      case 'h6':
        return this.header(node, 5);
      case 'ul':
      case 'ol':
        return this.list(node);
      case 'code':
        return this.code(node);
      case 'aside':
        return this.infobox(
          attr(node, 'class').split(/\s+/).includes('negative') ? 'negative' : 'positive',
          node,
        );
      case 'blockquote':
        return this.markedInfobox(node, node.childNodes.find(isElement), ASIDE_MARKER);
      case 'p':
        return this.markedInfobox(node, node, DEFINITION_MARKER);
      case 'form':
        return this.survey(node);
      case 'table':
        return this.table(node);
      case 'video': {
        const videoId = attr(node, 'id');
        return videoId ? [{ type: 'youtube', videoId }] : [];
      }
      default:
        // Unknown elements are unwrapped.
        return this.parseChildren(node);
    }
  }

  private applyDirective(text: string): void {
    const separator = text.indexOf(':');
    const value = text.slice(separator + 1).trim();
    if (text.slice(0, separator).toLowerCase() === 'duration') {
      this.step.durationMinutes = parseDurationMinutes(value);
      return;
    }
    this.env = sortedUnique(
      value
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    );
    this.step.tags.push(...this.env);
    if (this.lastNode?.type === 'header') this.lastNode.env = [...this.env];
  }

  /** Registers the block that an inline node belongs to. */
  private inline<T extends CodelabNode>(source: HtmlNode, node: T): T {
    this.blocks.set(node, closestAncestor(source, BLOCK_TAGS) ?? NO_BLOCK);
    return node;
  }

  private text(source: HtmlNode, value: string, code = false): TextNode {
    const node: TextNode = { type: 'text', value: cleanText(value) };
    if (closestAncestor(source, BOLD_TAGS)) node.bold = true;
    if (closestAncestor(source, ITALIC_TAGS)) node.italic = true;
    if (code) node.code = true;
    return this.inline(source, node);
  }

  private link(element: HtmlElement): CodelabNode {
    const name = attr(element, 'name');
    return this.inline(element, {
      type: 'link',
      href: attr(element, 'href'),
      ...(name && { name }),
      target: attr(element, 'target') || '_blank',
      children: compactNodes(this.parseChildren(element), this.blocks),
    });
  }

  /** An image, or an embed if the alt text is a YouTube or allowlisted URL. */
  private image(element: HtmlElement): CodelabNode[] {
    const alt = attr(element, 'alt');
    const embed = parseUrl(alt);
    if (embed) {
      const videoId = youTubeVideoId(embed);
      if (videoId) return [{ type: 'youtube', videoId }];
      if (embed.protocol === 'https:' && IFRAME_ALLOWLIST.includes(embed.hostname)) {
        return [{ type: 'iframe', url: embed.href }];
      }
    }
    const src = attr(element, 'src');
    if (!src) return [];
    const title = attr(element, 'title');
    const widthPx = Number(attr(element, 'width'));
    return [
      this.inline(element, {
        type: 'image',
        src,
        ...(alt && { alt }),
        ...(title && { title }),
        ...(widthPx > 0 && { widthPx }),
      }),
    ];
  }

  private button(element: HtmlElement): CodelabNode[] {
    const anchor = findAll(element, 'a').at(0);
    if (!anchor) {
      // The form claat documents: CommonMark does not parse the link if <button> is on its own line.
      const link = LITERAL_LINK.exec(rawText(element));
      if (!link) return [this.text(element, rawText(element))];
      const label = this.text(element, link[1]);
      return [this.inline(element, buttonNode(link[2], link[1], [label]))];
    }
    const href = attr(anchor, 'href');
    const children = compactNodes(this.parseChildren(anchor), this.blocks);
    if (!href || children.length === 0) return [];
    return [this.inline(element, buttonNode(href, lineText(anchor), children))];
  }

  private header(element: HtmlElement, level: HeaderNode['level']): CodelabNode[] {
    const children = compactNodes(this.parseChildren(element), this.blocks);
    if (children.length === 0) return [];
    this.env = [];
    const variant = HEADER_VARIANTS.get(lineText(element).toLowerCase());
    return [{ type: 'header', level, ...(variant && { variant }), children }];
  }

  private list(element: HtmlElement): CodelabNode[] {
    const items = element.childNodes
      .filter(isElement)
      .filter((child) => child.tagName === 'li')
      .map((li) => {
        const nodes = this.parseChildren(li);
        // Keep separate paragraphs apart; claat runs them together.
        const paragraphs = li.childNodes.filter((c) => isElement(c) && c.tagName === 'p');
        return paragraphs.length > 1 ? this.toBlocks(nodes) : compactNodes(nodes, this.blocks);
      })
      .filter((item) => item.length > 0);
    if (items.length === 0) return [];

    const ordered = element.tagName === 'ol';
    const listType = attr(element, 'type') || (ordered ? '1' : '');
    const start = Number.parseInt(attr(element, 'start'), 10);
    const variant = this.lastNode?.type === 'header' ? this.lastNode.variant : undefined;
    const list: ListNode = {
      type: 'list',
      ordered,
      ...(listType && { listType }),
      ...(start > 0 && { start }),
      ...(variant && { variant }),
      items,
    };
    return [list];
  }

  private code(element: HtmlElement): CodelabNode[] {
    const pre = closestAncestor(element, PRE_TAGS);
    if (!pre) return [this.text(element, rawText(element), true)];
    const language = attr(element, 'class')
      .split(/\s+/)
      .find((name) => name.startsWith('language-'))
      ?.slice('language-'.length);
    const terminal = language === 'console';
    const value = cleanText(rawText(element));
    const filename = attr(element, FILENAME_ATTRIBUTE);
    const highlightedLines = parseLineNumbers(
      attr(element, LINES_ATTRIBUTE),
      value.trimEnd().split('\n').length,
    );
    const node: CodelabNode = {
      type: 'code',
      value,
      terminal,
      ...(language && !terminal && { language }),
      ...(filename && { filename }),
      ...(highlightedLines.length > 0 && { highlightedLines }),
    };
    this.blocks.set(node, pre);
    return [node];
  }

  private infobox(kind: 'positive' | 'negative', element: HtmlElement): CodelabNode[] {
    const children = this.toBlocks(this.parseChildren(element));
    return children.length > 0 ? [{ type: 'infobox', kind, children }] : [];
  }

  /** An infobox if `holder`'s text starts with `marker`; otherwise unwraps `element`. */
  private markedInfobox(
    element: HtmlElement,
    holder: HtmlElement | undefined,
    marker: RegExp,
  ): CodelabNode[] {
    const first = holder?.childNodes.at(0);
    if (!first || !isText(first)) return this.parseChildren(element);
    const match = marker.exec(first.value);
    if (!match) return this.parseChildren(element);
    first.value = first.value.slice(match[0].length);
    return this.infobox(match[1].toLowerCase() === 'negative' ? 'negative' : 'positive', element);
  }

  private survey(element: HtmlElement): CodelabNode[] {
    const groups: SurveyNode['groups'] = [];
    for (const name of findAll(element, 'name')) {
      const siblings = (name.parentNode?.childNodes ?? []).filter(isElement);
      const options: string[] = [];
      for (const sibling of siblings.slice(siblings.indexOf(name) + 1)) {
        if (sibling.tagName === 'name') break;
        const value = sibling.tagName === 'input' ? attr(sibling, 'value') : '';
        if (value) options.push(value);
      }
      if (options.length > 0) groups.push({ name: lineText(name), options });
    }
    if (groups.length === 0) return this.parseChildren(element);
    return [{ type: 'survey', id: this.nextSurveyId(), groups }];
  }

  private table(element: HtmlElement): CodelabNode[] {
    const rows = findAll(element, 'tr').map((tr) =>
      tr.childNodes
        .filter(isElement)
        .filter((cell) => cell.tagName === 'td' || cell.tagName === 'th')
        .map((cell): TableCell => ({
          ...(cell.tagName === 'th' && { header: true }),
          colspan: Number.parseInt(attr(cell, 'colspan'), 10) || 1,
          rowspan: Number.parseInt(attr(cell, 'rowspan'), 10) || 1,
          children: this.toBlocks(this.parseChildren(cell)),
        })),
    );
    return rows.length > 0 ? [{ type: 'table', rows }] : [];
  }

  private importNode(comment: string): CodelabNode[] {
    if (!comment.startsWith(IMPORT_COMMENT_PREFIX)) return [];
    this.hasImport = true;
    return [{ type: 'import', url: comment.slice(IMPORT_COMMENT_PREFIX.length) }];
  }
}

function buttonNode(href: string, label: string, children: CodelabNode[]): ButtonNode {
  return { type: 'button', href, download: /^download /i.test(label), children };
}

export function sortedUnique(values: readonly string[]): string[] {
  return [...new Set(values)].sort();
}

/** `M`, `M:S` or `H:M:S`, rounded up to the whole minute. Non-numeric parts count as 0. */
function parseDurationMinutes(value: string): number {
  const parts = value.split(':').map((part) => (/^\d+$/.test(part) ? Number(part) : 0));
  if (parts.length === 1) parts.push(0);
  const [seconds = 0, minutes = 0, hours = 0] = parts.reverse();
  return Math.ceil((hours * 3600 + minutes * 60 + seconds) / 60);
}

/** Reads `2,4-6` as 2, 4, 5 and 6. Leaves out lines that do not exist. */
function parseLineNumbers(value: string, lineCount: number): number[] {
  const lines = new Set<number>();
  for (const part of value.split(',')) {
    const range = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    if (!range) continue;
    const start = Math.max(1, Number(range[1]));
    const end = Math.min(lineCount, Number(range[2] ?? range[1]));
    for (let line = start; line <= end; line++) lines.add(line);
  }
  return [...lines].sort((a, b) => a - b);
}

function parseUrl(value: string): URL | undefined {
  return /^https?:\/\/\S+$/.test(value) && URL.canParse(value) ? new URL(value) : undefined;
}

function youTubeVideoId(url: URL): string | undefined {
  if (!/^(www\.|m\.)?youtube\.com$/.test(url.hostname) || url.pathname !== '/watch') {
    return undefined;
  }
  const id = url.searchParams.get('v');
  return id && /^[\w-]+$/.test(id) ? id : undefined;
}

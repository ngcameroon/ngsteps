/**
 * Codelab data model.
 *
 * Mirrors claat's `types.Meta` / `types.Codelab` (see docs/claat-parser-map.md §6),
 * with camelCase field names. Step content is a typed node tree rather than an
 * HTML string, so the viewer can render it with Angular components.
 */

/** Publication status values understood by claat. Stored lowercased. */
export type CodelabStatus = 'draft' | 'published' | 'deprecated' | 'hidden' | (string & {});

export interface CodelabMeta {
  /** Required. Also used as the codelab's URL segment. */
  id: string;
  title: string;
  summary: string;
  /** Free-form authorship text (`authors:`; `author:` accepted as an alias). */
  authors?: string;
  /** claat JSON key: `category`. */
  categories: string[];
  /** Environments plus `tags:` metadata. claat JSON key: `tags`. */
  tags: string[];
  /** claat emits an array, e.g. `["published"]`. */
  status: CodelabStatus[];
  feedbackUrl?: string;
  /** Source document reference (`source:` metadata). */
  source?: string;
  /** Sum of step durations, in whole minutes. */
  durationMinutes: number;
  /** Google Analytics IDs (`analytics_account`, `analytics_ga4_account`). */
  ga?: string;
  ga4?: string;
  /** Extra metadata keys the author opted to pass through. */
  extra: Record<string, string>;
}

export interface Codelab extends CodelabMeta {
  steps: CodelabStep[];
}

export interface CodelabStep {
  /** Zero-based position in the codelab. */
  index: number;
  title: string;
  /** Rounded up to the whole minute, as claat does. */
  durationMinutes: number;
  /** Environment tags from `Environment:` directives in this step. */
  tags: string[];
  content: CodelabNode[];
}

/**
 * Content node tree. One variant per claat node type (`claat/nodes/*.go`).
 * Every node may carry environment tags; the viewer hides nodes that don't
 * match the active environment.
 */
export type CodelabNode =
  | TextNode
  | ParagraphNode
  | LinkNode
  | ImageNode
  | ButtonNode
  | CodeNode
  | HeaderNode
  | ListNode
  | InfoboxNode
  | TableNode
  | SurveyNode
  | YouTubeNode
  | IframeNode
  | ImportNode;

interface BaseNode {
  env?: string[];
}

export interface TextNode extends BaseNode {
  type: 'text';
  /** `\n` is a hard line break (`<br>`); soft wraps are already spaces. */
  value: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
}

/** A block of inline nodes (claat's block `ListNode`, rendered as `<p>`). */
export interface ParagraphNode extends BaseNode {
  type: 'paragraph';
  children: CodelabNode[];
  /** True when the paragraph holds only images (`<p class="image-container">`). */
  imagesOnly?: boolean;
}

export interface LinkNode extends BaseNode {
  type: 'link';
  href: string;
  name?: string;
  target?: string;
  children: CodelabNode[];
}

export interface ImageNode extends BaseNode {
  type: 'image';
  src: string;
  alt?: string;
  title?: string;
  widthPx?: number;
}

export interface ButtonNode extends BaseNode {
  type: 'button';
  href: string;
  /** Link text starts with "Download". */
  download: boolean;
  children: CodelabNode[];
}

export interface CodeNode extends BaseNode {
  type: 'code';
  value: string;
  /** ```` ```console ```` blocks: terminal output, no highlighting. */
  terminal: boolean;
  /** Language hint without the `language-` prefix, e.g. `ts`. */
  language?: string;
  /** From `title="..."` after the language. Not in claat. */
  filename?: string;
  /** Lines to emphasise, counting from 1. From `{2,4-6}` after the language. Not in claat. */
  highlightedLines?: number[];
}

export interface HeaderNode extends BaseNode {
  type: 'header';
  /** 2–5: claat shifts `###`…`######` down one level. */
  level: 2 | 3 | 4 | 5;
  /** "What you'll learn" / "What we've covered" → checklist; "Frequently Asked Questions" → faq. */
  variant?: 'checklist' | 'faq';
  children: CodelabNode[];
}

export interface ListNode extends BaseNode {
  type: 'list';
  ordered: boolean;
  /** `<ol type>` value, e.g. "1", "a". */
  listType?: string;
  start?: number;
  variant?: 'checklist' | 'faq';
  items: CodelabNode[][];
}

export interface InfoboxNode extends BaseNode {
  type: 'infobox';
  /** claat renders these as `<aside class="special">` / `<aside class="warning">`. */
  kind: 'positive' | 'negative';
  children: CodelabNode[];
}

export interface TableNode extends BaseNode {
  type: 'table';
  rows: TableCell[][];
}

export interface TableCell {
  /** True for `<th>` cells. */
  header?: boolean;
  colspan: number;
  rowspan: number;
  children: CodelabNode[];
}

export interface SurveyNode extends BaseNode {
  type: 'survey';
  /** `<codelab-id>-<n>`, unique within the codelab. */
  id: string;
  groups: { name: string; options: string[] }[];
}

export interface YouTubeNode extends BaseNode {
  type: 'youtube';
  videoId: string;
}

export interface IframeNode extends BaseNode {
  type: 'iframe';
  /** https only, host on the iframe allowlist (docs/claat-parser-map.md §5). */
  url: string;
}

/** A `<<file.md>>` line. The parser does no I/O; the host resolves it with `parseFragment`. */
export interface ImportNode extends BaseNode {
  type: 'import';
  url: string;
}

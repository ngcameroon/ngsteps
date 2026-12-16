import { parse } from 'parse5';
import type { Codelab, CodelabMeta, CodelabNode, CodelabStep } from './codelab.model';
import { cleanText, type HtmlNode, isElement, lineText, rawText } from './html-dom';
import { markdownToHtml, normalizeFrontMatter } from './markdown-to-html';
import { sortedUnique, StepParser } from './step-parser';

export interface ParseOptions {
  /** Unrecognised metadata keys (lowercase) to keep in `extra`. claat: `--pass_metadata`. */
  passMetadata?: readonly string[];
}

export type CodelabParseErrorCode = 'missing-id' | 'fragment-step' | 'fragment-import';

/** Thrown when a document breaks a rule that its author has to fix. */
export class CodelabParseError extends Error {
  override readonly name = 'CodelabParseError';

  constructor(
    readonly code: CodelabParseErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Parses claat-format Markdown into a {@link Codelab}.
 *
 * Follows claat's parser; docs/claat-parser-map.md specifies the format and lists the
 * places where this parser is deliberately more forgiving.
 *
 * @throws {CodelabParseError} if the metadata block has no `id`.
 */
export function parseCodelab(markdown: string, options: ParseOptions = {}): Codelab {
  const codelab: Codelab = {
    id: '',
    title: '',
    summary: '',
    categories: [],
    tags: [],
    status: [],
    durationMinutes: 0,
    extra: {},
    steps: [],
  };
  let surveyCount = 0;
  const nextSurveyId = () => `${codelab.id}-${++surveyCount}`;
  let parser: StepParser | undefined;

  for (const node of bodyNodes(normalizeFrontMatter(markdown))) {
    const tag = isElement(node) ? node.tagName : '';
    if (tag === 'h1' && !codelab.title) {
      codelab.title = lineText(node);
    } else if (tag === 'p' && !codelab.id) {
      applyMetadata(codelab, rawText(node), options);
    } else if (tag === 'h2') {
      const title = lineText(node);
      if (!title) continue;
      parser?.finish();
      const step = newStep(title, codelab.steps.length);
      codelab.steps.push(step);
      parser = new StepParser(step, nextSurveyId);
    } else {
      // Anything before the first step is dropped.
      parser?.add(node);
    }
  }
  parser?.finish();

  codelab.tags = sortedUnique([...codelab.tags, ...codelab.steps.flatMap((step) => step.tags)]);
  codelab.durationMinutes = codelab.steps.reduce((sum, step) => sum + step.durationMinutes, 0);
  return codelab;
}

/**
 * Parses the content of a file imported with `<<file.md>>`.
 *
 * @throws {CodelabParseError} if the fragment declares a title or step, or imports a file.
 */
export function parseFragment(markdown: string): CodelabNode[] {
  const step = newStep('fragment', 0);
  let surveyCount = 0;
  const parser = new StepParser(step, () => `fragment-${++surveyCount}`);
  for (const node of bodyNodes(markdown)) {
    if (isElement(node) && (node.tagName === 'h1' || node.tagName === 'h2')) {
      throw new CodelabParseError(
        'fragment-step',
        'Imported files cannot contain # or ## headings',
      );
    }
    parser.add(node);
  }
  parser.finish();
  if (parser.hasImport) {
    throw new CodelabParseError('fragment-import', 'Imported files cannot import other files');
  }
  return step.content;
}

function bodyNodes(markdown: string): HtmlNode[] {
  const html = parse(markdownToHtml(markdown)).childNodes.find(isElement);
  return html?.childNodes.filter(isElement).find((el) => el.tagName === 'body')?.childNodes ?? [];
}

function newStep(title: string, index: number): CodelabStep {
  return { index, title, durationMinutes: 0, tags: [], content: [] };
}

function applyMetadata(meta: CodelabMeta, text: string, options: ParseOptions): void {
  for (const line of text.split('\n')) {
    const match = /(.+?):(.+)/.exec(line);
    if (!match) continue;
    const key = match[1].trim().toLowerCase();
    const value = cleanText(match[2]).trim();
    switch (key.replace(/[\s_-]+/g, '_')) {
      case 'id':
        meta.id = value;
        break;
      case 'author':
      case 'authors':
        meta.authors = value;
        break;
      case 'summary':
        meta.summary = value;
        break;
      case 'categories':
        meta.categories.push(...normalizedSplit(value));
        break;
      case 'environments':
      case 'tags':
        meta.tags.push(...normalizedSplit(value));
        break;
      case 'status':
        meta.status = normalizedSplit(value);
        break;
      case 'feedback_link':
        meta.feedbackUrl = value;
        break;
      case 'analytics_account':
        meta.ga = value;
        break;
      case 'analytics_ga4_account':
        meta.ga4 = value;
        break;
      case 'source':
        meta.source = value;
        break;
      case 'duration':
        // Always replaced by the sum of the step durations.
        break;
      default:
        if (options.passMetadata?.includes(key)) meta.extra[key] = value;
    }
  }
  if (!meta.id) {
    throw new CodelabParseError('missing-id', 'Codelab metadata must include an "id"');
  }
}

/** Port of claat's `NormalizedSplit`: removes all whitespace, lowercases and de-duplicates. */
function normalizedSplit(value: string): string[] {
  return [...new Set(value.replace(/\s/g, '').toLowerCase().split(',').filter(Boolean))];
}

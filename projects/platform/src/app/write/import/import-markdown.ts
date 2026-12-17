import { parseCodelab, parseFragment, type CodelabNode } from '@ngx-codelabs/core';
import { LEVELS, type Level } from '../../catalogue/codelab-summary';
import {
  MAX_TOPICS,
  TOPICS,
  emptyContent,
  toCodelab,
  type DraftContent,
  type DraftStep,
} from '../drafts/draft';

export interface Imported {
  readonly content: DraftContent;
  /** What the creator should look at. */
  readonly notes: readonly string[];
}

/** Firestore keeps at most 1 MB for a codelab, and the rules at most 60 steps. */
const MAX_LENGTH = 900_000;
const MAX_STEPS = 60;

/**
 * Turns a Markdown file into a draft: a codelab in Google's format, or any other Markdown with
 * headings. What the file does not say is taken from `base`.
 *
 * @throws {Error} with a message for the creator, when there is nothing to import.
 */
export function importMarkdown(
  file: string,
  fileName: string,
  base: DraftContent = emptyContent(),
): Imported {
  if (file.length > MAX_LENGTH) throw new Error('This file is too large. The limit is 900 KB.');
  const { meta, body } = splitMeta(file.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
  const { title, intro, sections } = splitSteps(body);
  const steps = sections.map(toStep);
  // Google's format has no text before the first step, but other Markdown often does.
  if (intro.trim()) steps.unshift({ title: 'Introduction', minutes: 0, body: intro.trim() });
  if (steps.length === 0) throw new Error('This file is empty.');
  if (steps.length > MAX_STEPS) {
    throw new Error(`This file has ${steps.length} steps. The limit is ${MAX_STEPS}.`);
  }

  const topics = words(meta.get('categories') ?? meta.get('category') ?? '');
  const level = meta.get('level')?.toLowerCase();
  const found = TOPICS.filter((topic) => topics.includes(topic.toLowerCase()));
  const content: DraftContent = {
    title: (title ? plainText(title) : fileName.replace(/\.[^.]*$/, '')).slice(0, 100),
    summary: (meta.get('summary') ?? base.summary).slice(0, 200),
    level: LEVELS.includes(level as Level) ? (level as Level) : base.level,
    topics: found.length > 0 ? found.slice(0, MAX_TOPICS) : base.topics,
    angularVersion: base.angularVersion,
    steps,
  };
  return { content, notes: findNotes(content, file, !!intro.trim()) };
}

/** The settings at the top: `key: value` lines, with or without `---` around them. */
function splitMeta(text: string): { meta: Map<string, string>; body: string } {
  const meta = new Map<string, string>();
  const lines = text.trimStart().split('\n');
  const fenced = lines[0].trim() === '---';
  let i = fenced ? 1 : 0;
  for (; i < lines.length; i++) {
    const line = lines[i].trim();
    if (fenced && line === '---') {
      i++;
      break;
    }
    const [, key, value] = /^([a-z][\w -]*?)\s*:\s*(.*)$/i.exec(line) ?? [];
    if (key) meta.set(key.toLowerCase(), value.replace(/^(["'])(.*)\1$/, '$2'));
    else if (line && !fenced) break;
  }
  return { meta, body: lines.slice(i).join('\n') };
}

interface Section {
  readonly title: string;
  readonly body: string;
}

/** Cuts at the # and ## headings that are not inside code. */
function splitSteps(text: string): { title: string; intro: string; sections: Section[] } {
  let title = '';
  const intro: string[] = [];
  const sections: { title: string; lines: string[] }[] = [];
  let fence = '';
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const mark = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (mark && !fence) fence = mark[1];
    else if (mark && mark[1].startsWith(fence) && !mark[2].trim()) fence = '';

    let [, level, heading] = (!fence && /^ {0,3}(#{1,2})\s+(.*?)(?:\s+#+)?\s*$/.exec(line)) || [];
    // The other way to write headings: underlined with === or ---.
    const underline = !fence && line.trim() && /^ {0,3}(=+|-{2,})\s*$/.exec(lines[i + 1] ?? '');
    if (!level && underline && isPlainLine(line) && !lines[i - 1]?.trim()) {
      level = underline[1][0] === '=' ? '#' : '##';
      heading = line.trim();
      i++;
    }

    if (level === '#' && !title && sections.length === 0) title = heading;
    // A second # heading also starts a step.
    else if (level) sections.push({ title: heading, lines: [] });
    else (sections.at(-1)?.lines ?? intro).push(line);
  }
  return {
    title,
    intro: intro.join('\n'),
    sections: sections.map((section) => ({ title: section.title, body: section.lines.join('\n') })),
  };
}

/** Not a list, a quote, a table or anything else that a line of dashes can follow. */
const isPlainLine = (line: string) => !/^\s*([-*+>|#<]|\d+[.)]|\w+:)/.test(line);

function toStep({ title, body }: Section): DraftStep {
  // A step can start with settings: its time, and the environments that it is for.
  const isSetting = (line: string) => /^\s*(duration|environments?)\s*:/i.test(line);
  const lines = body.split('\n');
  const start = lines.findIndex((line) => line.trim() && !isSetting(line));
  const settings = lines.splice(0, start < 0 ? lines.length : start).filter(isSetting);
  const duration = settings.find((line) => /^\s*duration/i.test(line));
  const others = settings.filter((line) => line !== duration);
  return {
    title: plainText(title),
    minutes: duration ? toMinutes(duration) : 0,
    body: [...others, lines.join('\n').trim()].filter(Boolean).join('\n\n'),
  };
}

/** Read by the codelab parser, which knows all the ways to write a time. */
function toMinutes(duration: string): number {
  return parseCodelab(`id: x\n\n# x\n\n## x\n${duration.trim()}\n`).steps[0].durationMinutes;
}

/** A heading without its Markdown. */
function plainText(heading: string): string {
  const text = (nodes: readonly CodelabNode[]): string =>
    nodes
      .map((node) => {
        if (node.type === 'text') return node.value;
        return 'children' in node ? text(node.children) : '';
      })
      .join('');
  return text(parseFragment(`### ${heading}`)).trim();
}

const words = (list: string) => list.toLowerCase().split(/\s*,\s*/);

function findNotes(content: DraftContent, file: string, hasIntro: boolean): string[] {
  const notes = ['Check the details: the level, the Angular version and the topics.'];
  const codelab = toCodelab('import', '', content);
  const all = flatten(codelab.steps.flatMap((step) => step.content));

  const pictures = all.filter(
    (node) => node.type === 'image' && !/^https?:/i.test(node.src),
  ).length;
  if (pictures > 0) {
    const are = pictures === 1 ? '1 picture is a file' : `${pictures} pictures are files`;
    notes.push(`${are} on your computer. Give each one a web address, or readers won't see it.`);
  }
  if (all.some((node) => node.type === 'import')) {
    notes.push('Text from other files (<<file.md>>) is not included. Copy it into the steps.');
  }
  const untimed = content.steps.filter((step) => step.minutes === 0).length;
  if (untimed > 0) {
    notes.push(`Say how many minutes ${untimed === 1 ? '1 step takes' : `${untimed} steps take`}.`);
  }
  if (!isSame(file, codelab.steps.slice(hasIntro ? 1 : 0))) {
    notes.push('Some of it may look different from the original. Read through each step.');
  }
  return notes;
}

/** Whether a codelab in Google's format still has the same steps. Others cannot be compared. */
function isSame(file: string, steps: ReturnType<typeof parseCodelab>['steps']): boolean {
  // The questions in a codelab are numbered with its ID.
  const compare = (list: typeof steps) =>
    JSON.stringify(
      list.map(({ title, durationMinutes, content }) => [title, durationMinutes, content]),
      (key, value) => (key === 'id' ? undefined : value),
    );
  try {
    return compare(parseCodelab(file).steps) === compare(steps);
  } catch {
    return true;
  }
}

/** Every node, including those inside others. */
function flatten(nodes: readonly CodelabNode[]): CodelabNode[] {
  return nodes.flatMap((node) => {
    if (node.type === 'list') return [node, ...flatten(node.items.flat())];
    if (node.type === 'table') {
      return [node, ...flatten(node.rows.flat().flatMap((cell) => cell.children))];
    }
    return 'children' in node ? [node, ...flatten(node.children)] : [node];
  });
}

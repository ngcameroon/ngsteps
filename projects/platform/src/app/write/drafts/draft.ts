import { parseCodelab, type Codelab } from '@ngx-codelabs/core';
import type { CodelabSummary, Level } from '../../catalogue/codelab-summary';

/** A fixed list, so that the filters in the catalogue stay useful. */
export const TOPICS = [
  'Components',
  'Signals',
  'Forms',
  'Routing',
  'Data and HTTP',
  'Styling',
  'Accessibility',
  'Testing',
  'Server rendering',
  'Performance',
  'Architecture',
  'Firebase',
  'Tooling',
] as const;
export const MAX_TOPICS = 3;

export interface DraftStep {
  title: string;
  minutes: number;
  /** Markdown, without the step's title and time. */
  body: string;
}

/** What the creator writes. Also the model of the editor's form, so nothing is optional. */
export interface DraftContent {
  title: string;
  summary: string;
  level: Level;
  topics: string[];
  /** Major version, or empty when the codelab has no Angular code. */
  angularVersion: string;
  steps: DraftStep[];
}

/**
 * `review`: the creator has sent it and cannot change it until it comes back.
 * `published`: a reviewer approved it, and everyone can read it.
 */
export type DraftStatus = 'draft' | 'review' | 'published';

/** What a reviewer wants to see changed. */
export interface ReviewComment {
  /** Position of the step when it was reviewed, or -1 for the details of the codelab. */
  readonly step: number;
  /** The step's title at that moment, because steps can be moved afterwards. */
  readonly title: string;
  readonly text: string;
}

export interface Draft extends DraftContent {
  readonly id: string;
  readonly ownerId: string;
  readonly author: string;
  readonly status: DraftStatus;
  /** Milliseconds since 1970. */
  readonly updatedAt: number;
  /** From the last time it was sent back. */
  readonly comments: readonly ReviewComment[];
  /** Its address among the public codelabs. Stays when the creator starts changing it again. */
  readonly publishedAs?: string;
  /** The creator's email address, encrypted by the server, so that reviewers can reply. */
  readonly contact?: string;
}

/** A codelab that a reviewer approved, as it is stored. Its ID is its address on the site. */
export interface PublishedCodelab extends DraftContent {
  readonly draftId: string;
  readonly author: string;
  /** So that cards can be shown without loading the steps. */
  readonly stepMinutes: readonly number[];
}

export function emptyContent(): DraftContent {
  return {
    title: '',
    summary: '',
    level: 'beginner',
    topics: [],
    angularVersion: '22',
    steps: [{ title: "What you'll build", minutes: 1, body: '' }],
  };
}

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Titles are plain text, so characters that mean something in Markdown are escaped. */
const plain = (text: string) => oneLine(text).replace(/[\\`*_<>[\]#&|~]/g, '\\$&');

/** The number field is empty, and not a number, while someone is typing in it. */
export const wholeMinutes = (minutes: number) => Math.max(0, Math.round(Number(minutes) || 0));

/** The codelab in claat's format, which is what the parser reads. */
export function toMarkdown(id: string, author: string, content: DraftContent): string {
  return [
    `id: ${id}\nauthor: ${oneLine(author)}\nsummary: ${oneLine(content.summary)}\n`,
    `# ${plain(content.title) || 'Untitled codelab'}\n`,
    ...content.steps.map(
      (step) =>
        `## ${plain(step.title) || 'Untitled step'}\n` +
        `Duration: ${wholeMinutes(step.minutes)}\n\n${step.body.trim()}\n`,
    ),
  ].join('\n');
}

export function toCodelab(id: string, author: string, content: DraftContent): Codelab {
  return parseCodelab(toMarkdown(id, author, content));
}

/** How the draft would look in the catalogue. */
export function toSummary(id: string, author: string, content: DraftContent): CodelabSummary {
  return {
    id,
    title: content.title.trim() || 'Untitled codelab',
    summary: content.summary.trim() || 'What the reader will build or learn, in one sentence.',
    author,
    level: content.level,
    topics: content.topics,
    stepMinutes: content.steps.map((step) => wholeMinutes(step.minutes)),
    angularVersion: content.angularVersion ? Number(content.angularVersion) : undefined,
  };
}

/** What everyone gets to read once it is approved. The security rules want an exact copy. */
export function toPublished(draft: Draft): PublishedCodelab {
  const { id, author, title, summary, level, topics, angularVersion, steps } = draft;
  const stepMinutes = steps.map((step) => wholeMinutes(step.minutes));
  return {
    draftId: id,
    author,
    title,
    summary,
    level,
    topics,
    angularVersion,
    steps,
    stepMinutes,
  };
}

export interface Problem {
  /** Position of the step, or -1 for the details of the codelab. */
  readonly step: number;
  readonly text: string;
}

/** What has to be done before the codelab can be sent for review. */
export function findProblems(content: DraftContent): Problem[] {
  const problems: Problem[] = [];
  const details = (text: string) => problems.push({ step: -1, text });
  if (!content.title.trim()) details('Give the codelab a title.');
  if (!content.summary.trim()) {
    details('Say in one sentence what the reader will build or learn.');
  }
  if (content.topics.length === 0) details('Pick at least one topic.');
  if (content.steps.length < 2) details('Split the codelab into at least two steps.');

  content.steps.forEach((step, i) => {
    const add = (text: string) => problems.push({ step: i, text: `Step ${i + 1}: ${text}` });
    if (!step.title.trim()) add('give it a title.');
    if (wholeMinutes(step.minutes) < 1) add('say how many minutes it takes.');
    if (!step.body.trim()) add('write what the reader has to do.');
    else if (hasStepHeading(step)) add('use ### for headings. ## starts a new step.');
  });
  return problems;
}

/** Where the step that a comment is about is now. Undefined when it was deleted or renamed. */
export function findCommented(
  comment: ReviewComment,
  steps: readonly DraftStep[],
): number | undefined {
  if (comment.step < 0 || steps[comment.step]?.title === comment.title) return comment.step;
  const moved = steps.findIndex((step) => step.title === comment.title);
  return moved < 0 ? undefined : moved;
}

/** Whether the text would be split into more than one step. */
function hasStepHeading(step: DraftStep): boolean {
  return toCodelab('check', '', { ...emptyContent(), steps: [step] }).steps.length !== 1;
}

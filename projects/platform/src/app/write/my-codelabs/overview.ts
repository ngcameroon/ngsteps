import { findProblems, wholeMinutes, type Draft } from '../drafts/draft';

export type Stage = 'writing' | 'review' | 'published';

/** What the list says about one codelab. */
export interface Overview {
  readonly id: string;
  readonly title: string;
  readonly stage: Stage;
  readonly stepMinutes: readonly number[];
  /** Positions of the steps that still need something. */
  readonly unfinished: readonly number[];
  readonly size: string;
  readonly changed: string;
  /** What is left, in a few words. Only while writing. */
  readonly left?: string;
  /** The very next thing to do. Only while writing. */
  readonly next?: string;
  /** The reviewer asked for changes. */
  readonly returned: boolean;
  /** Where everyone can read it. */
  readonly address?: string;
}

const STAGES = { draft: 'writing', review: 'review', published: 'published' } as const;
const VERBS: Record<Stage, string> = {
  writing: 'Changed',
  review: 'Sent',
  published: 'Published',
};

const count = (amount: number, one: string, more = `${one}s`) =>
  `${amount} ${amount === 1 ? one : more}`;

const days = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const times = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** For example "today, 11:40 AM" or "Dec 3, 2026". */
export function describeTime(time: number, now: number): string {
  const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);
  // Rounded, because a day can have 23 or 25 hours.
  const ago = Math.round((midnight(now) - midnight(time)) / 86_400_000);
  return ago === 0 || ago === 1
    ? `${days.format(-ago, 'day')}, ${times.format(time)}`
    : dates.format(time);
}

export function toOverview(draft: Draft, now: number): Overview {
  const stage = STAGES[draft.status];
  const stepMinutes = draft.steps.map((step) => wholeMinutes(step.minutes));
  const total = stepMinutes.reduce((sum, minutes) => sum + minutes, 0);
  const problems = stage === 'writing' ? findProblems(draft) : [];
  const returned = stage === 'writing' && draft.comments.length > 0;

  let left: string | undefined;
  let next: string | undefined;
  if (returned) {
    left = `${count(draft.comments.length, 'comment')} to read`;
    next = `The reviewer left ${count(draft.comments.length, 'comment')}.`;
  } else if (problems.length > 0) {
    left = `${count(problems.length, 'thing')} left to do`;
    next = problems[0].text;
  } else if (stage === 'writing') {
    left = 'Ready to send';
    next = 'Everything is there. Send it for review.';
  }

  return {
    id: draft.id,
    title: draft.title.trim() || 'Untitled codelab',
    stage,
    stepMinutes,
    unfinished: [...new Set(problems.map(({ step }) => step))].filter((step) => step >= 0),
    size: `${count(stepMinutes.length, 'step')}, ${total} min`,
    changed: `${VERBS[stage]} ${describeTime(draft.updatedAt, now)}`,
    left,
    next,
    returned,
    address: draft.publishedAs,
  };
}

/** What to continue with: first what a reviewer is waiting for, then the latest. */
export function findNext(newestFirst: readonly Overview[]): Overview | undefined {
  const writing = newestFirst.filter(({ stage }) => stage === 'writing');
  return writing.find(({ returned }) => returned) ?? writing[0];
}

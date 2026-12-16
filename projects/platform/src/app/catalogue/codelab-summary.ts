export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

/** What the catalogue knows about a codelab without loading its content. */
export interface CodelabSummary {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly author: string;
  readonly level: Level;
  readonly topics: readonly string[];
  /** How long each step takes. */
  readonly stepMinutes: readonly number[];
  /** Major Angular version it was written for, if it contains Angular code. */
  readonly angularVersion?: number;
}

export function totalMinutes({ stepMinutes }: CodelabSummary): number {
  return stepMinutes.reduce((sum, minutes) => sum + minutes, 0);
}

export interface CodelabFilter {
  readonly text?: string;
  readonly level?: string;
  readonly topic?: string;
}

/** Every word of the text must appear in the title, summary, author or topics. */
export function filterCodelabs(
  codelabs: readonly CodelabSummary[],
  { text, level, topic }: CodelabFilter,
): CodelabSummary[] {
  const words = (text ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return codelabs.filter((codelab) => {
    if (level && codelab.level !== level) return false;
    if (topic && !codelab.topics.includes(topic)) return false;
    const searched = [codelab.title, codelab.summary, codelab.author, ...codelab.topics]
      .join(' ')
      .toLowerCase();
    return words.every((word) => searched.includes(word));
  });
}

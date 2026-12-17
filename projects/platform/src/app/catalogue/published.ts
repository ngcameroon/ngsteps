import type { HttpResourceRequest } from '@angular/common/http';
import type { Codelab } from '@ngx-codelabs/core';
import { firebaseConfig, usesEmulators } from '../firebase-config';
import { toCodelab, type PublishedCodelab } from '../write/drafts/draft';
import type { CodelabSummary } from './codelab-summary';

// Firestore's web address. Reading from it directly means that learners never download Firebase.
const host = usesEmulators ? 'http://127.0.0.1:8085' : 'https://firestore.googleapis.com';
const codelabsUrl = `${host}/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/codelabs`;

/** The cards of all published codelabs, newest first, without their steps. */
export const publishedList: HttpResourceRequest = {
  url: codelabsUrl,
  params: {
    // The most that Firestore returns at once. More codelabs than this need paging.
    pageSize: 300,
    orderBy: 'publishedAt desc',
    'mask.fieldPaths': [
      'title',
      'summary',
      'author',
      'level',
      'topics',
      'angularVersion',
      'stepMinutes',
    ],
  },
};

export const publishedUrl = (id: string) => `${codelabsUrl}/${encodeURIComponent(id)}`;

interface RestDocument {
  readonly name: string;
  readonly fields: Record<string, RestValue>;
}

/** Firestore wraps each value in an object that names its type. */
interface RestValue {
  readonly stringValue?: string;
  readonly integerValue?: string;
  readonly doubleValue?: number;
  readonly arrayValue?: { readonly values?: readonly RestValue[] };
  readonly mapValue?: { readonly fields?: Record<string, RestValue> };
}

function read(value: RestValue): unknown {
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(read);
  if (value.mapValue) return readFields(value.mapValue.fields ?? {});
  if (value.integerValue !== undefined) return Number(value.integerValue);
  return value.stringValue ?? value.doubleValue;
}

function readFields(fields: Record<string, RestValue>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, read(value)]));
}

function readDocument({ name, fields }: RestDocument): PublishedCodelab & { id: string } {
  const codelab = readFields(fields) as unknown as PublishedCodelab;
  return { ...codelab, id: name.slice(name.lastIndexOf('/') + 1) };
}

export function readSummaries(response: unknown): CodelabSummary[] {
  // Without any codelabs, Firestore answers with an empty object.
  const { documents = [] } = response as { documents?: RestDocument[] };
  return documents.map(readDocument).map((codelab) => ({
    id: codelab.id,
    title: codelab.title,
    summary: codelab.summary,
    author: codelab.author,
    level: codelab.level,
    topics: codelab.topics,
    stepMinutes: codelab.stepMinutes,
    angularVersion: codelab.angularVersion ? Number(codelab.angularVersion) : undefined,
  }));
}

export function readCodelab(json: string): Codelab {
  const codelab = readDocument(JSON.parse(json) as RestDocument);
  return toCodelab(codelab.id, codelab.author, codelab);
}

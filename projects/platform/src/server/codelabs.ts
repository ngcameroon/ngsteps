import included from '../../public/catalogue.json';
import type { CodelabSummary } from '../app/catalogue/codelab-summary';
import { publishedList, publishedUrl, readSummaries } from '../app/catalogue/published';

function withParams(url: string, params: object): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    for (const one of [value].flat()) query.append(name, String(one));
  }
  // Firestore does not read a plus as a space.
  return `${url}?${query.toString().replaceAll('+', '%20')}`;
}

/** Everything on the site, newest first. */
export async function loadCodelabs(): Promise<CodelabSummary[]> {
  const response = await fetch(withParams(publishedList.url, publishedList.params!));
  if (!response.ok) throw new Error(`The codelabs could not be loaded: ${response.status}`);
  return [...readSummaries(await response.json()), ...(included as CodelabSummary[])];
}

export async function findCodelab(id: string): Promise<CodelabSummary | undefined> {
  const file = (included as CodelabSummary[]).find((codelab) => codelab.id === id);
  if (file) return file;
  const { 'mask.fieldPaths': fields } = publishedList.params as Record<string, string[]>;
  const response = await fetch(withParams(publishedUrl(id), { 'mask.fieldPaths': fields }));
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`The codelab could not be loaded: ${response.status}`);
  return readSummaries({ documents: [await response.json()] })[0];
}

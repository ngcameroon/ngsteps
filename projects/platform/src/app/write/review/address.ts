/** The codelabs that come with the site, in `public/codelabs`. */
export const INCLUDED = ['signal-counter', 'tour', 'claat-sample'];

/** The part of the public address that names the codelab, made from its title. */
export function toAddress(title: string): string {
  const words = title
    .normalize('NFKD')
    // Accents, which are now separate from their letters.
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '')
    .slice(0, 60)
    .replace(/-$/, '');
  return words || 'codelab';
}

/** The first address that is not used yet. */
export async function findFreeAddress(
  title: string,
  isUsed: (address: string) => Promise<boolean>,
): Promise<string> {
  const address = toAddress(title);
  for (let i = 1; ; i++) {
    const candidate = i === 1 ? address : `${address}-${i}`;
    if (!INCLUDED.includes(candidate) && !(await isUsed(candidate))) return candidate;
  }
}

import type { Codelab } from './codelab.model';

/**
 * Parses claat-format Markdown into a {@link Codelab}.
 *
 * Not implemented yet: the behaviour to reproduce is specified in
 * docs/claat-parser-map.md, and the conformance fixtures will be ported
 * from claat's parser/md tests before the implementation is written.
 */
export function parseCodelab(_markdown: string): Codelab {
  throw new Error('parseCodelab is not implemented yet');
}

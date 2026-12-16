import type { DefaultTreeAdapterTypes as Dom } from 'parse5';

export type HtmlNode = Dom.ChildNode;
export type HtmlElement = Dom.Element;
export type HtmlText = Dom.TextNode;

export function isElement(node: Dom.Node): node is HtmlElement {
  return 'tagName' in node;
}

export function isText(node: Dom.Node): node is HtmlText {
  return node.nodeName === '#text';
}

export function attr(element: HtmlElement, name: string): string {
  return element.attrs.find((a) => a.name === name)?.value ?? '';
}

/** Every descendant element with the given tag name, in document order. */
export function findAll(root: HtmlElement, tagName: string): HtmlElement[] {
  return root.childNodes.filter(isElement).flatMap((child) => {
    const nested = findAll(child, tagName);
    return child.tagName === tagName ? [child, ...nested] : nested;
  });
}

/** Nearest ancestor element (excluding `node` itself) whose tag name is in `tagNames`. */
export function closestAncestor(
  node: HtmlNode,
  tagNames: ReadonlySet<string>,
): HtmlElement | undefined {
  let parent: Dom.ParentNode | null = node.parentNode;
  while (parent && isElement(parent)) {
    if (tagNames.has(parent.tagName)) return parent;
    parent = parent.parentNode;
  }
  return undefined;
}

/** Concatenated text of a node. `<br>` becomes a newline. */
export function rawText(node: HtmlNode): string {
  if (isText(node)) return node.value;
  if (!isElement(node)) return '';
  if (node.tagName === 'br') return '\n';
  return node.childNodes.map(rawText).join('');
}

/** Replaces typographic quotes, ellipses and non-breaking spaces with plain characters. */
export function cleanText(value: string): string {
  return value
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[ \u0085]/g, ' ');
}

/** Text of a heading or label on a single line. */
export function lineText(node: HtmlNode): string {
  return cleanText(rawText(node)).replace(/\s+/g, ' ').trim();
}

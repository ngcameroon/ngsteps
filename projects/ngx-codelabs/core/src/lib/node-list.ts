import type {
  CodeNode,
  CodelabNode,
  LinkNode,
  ListNode,
  ParagraphNode,
  TextNode,
} from './codelab.model';

/**
 * Remembers which HTML block element each node came from, so neighbours from the same
 * block can be joined. Port of the `Block()` property on claat's nodes.
 */
export type BlockMap = WeakMap<CodelabNode, object>;

/** Port of claat's `BlockNodes`: wraps runs of inline nodes from one block in a paragraph. */
export function blockNodes(nodes: readonly CodelabNode[], blocks: BlockMap): CodelabNode[] {
  const result: CodelabNode[] = [];
  let i = 0;
  while (i < nodes.length) {
    const first = nodes[i];
    const block = isInline(first) ? blocks.get(first) : undefined;
    if (block === undefined) {
      result.push(first);
      i++;
      continue;
    }
    const run: CodelabNode[] = [];
    while (i < nodes.length && isInline(nodes[i]) && blocks.get(nodes[i]) === block) {
      run.push(nodes[i++]);
    }
    const children = trimRun(run);
    if (children.length === 0) continue;
    const paragraph: ParagraphNode = { type: 'paragraph', children };
    if (children.every((n) => n.type === 'image' || (n.type === 'text' && isEmpty(n)))) {
      paragraph.imagesOnly = true;
    }
    if (first.env) paragraph.env = [...first.env];
    result.push(paragraph);
  }
  return result;
}

/** Port of claat's `CompactNodes`: merges neighbouring nodes that belong together. */
export function compactNodes(nodes: readonly CodelabNode[], blocks: BlockMap): CodelabNode[] {
  const result: CodelabNode[] = [];
  for (const node of nodes) {
    if (node.type === 'paragraph') {
      node.children = compactNodes(node.children, blocks);
    } else if (node.type === 'list') {
      node.items = node.items.map((item) => compactNodes(item, blocks));
    }
    const last = result.at(-1);
    if (last && merge(last, node, blocks)) continue;
    if (node.type === 'code') node.value = node.value.replace(/^\n+/, '');
    result.push(node);
  }
  return result;
}

/** True if the node would render nothing visible. Port of claat's `Empty()` methods. */
export function isEmpty(node: CodelabNode): boolean {
  switch (node.type) {
    case 'text':
    case 'code':
      return node.value.trim() === '';
    case 'image':
      return node.src.trim() === '';
    case 'list':
      return node.items.every((item) => item.every(isEmpty));
    case 'table':
      return node.rows.every((row) => row.every((cell) => cell.children.every(isEmpty)));
    case 'survey':
      return node.groups.every((group) => group.options.length === 0);
    case 'youtube':
      return node.videoId === '';
    case 'iframe':
    case 'import':
      return node.url === '';
    default:
      return node.children.every(isEmpty);
  }
}

/** Splits off leading whitespace: `[rest, space]`. */
export function splitSpaceLeft(value: string): [string, string] {
  const rest = value.trimStart();
  return [rest, value.slice(0, value.length - rest.length)];
}

/** Splits off trailing whitespace: `[rest, space]`. */
export function splitSpaceRight(value: string): [string, string] {
  const rest = value.trimEnd();
  return [rest, value.slice(rest.length)];
}

function isInline(node: CodelabNode): boolean {
  return (
    node.type === 'text' || node.type === 'link' || node.type === 'image' || node.type === 'button'
  );
}

/** Removes blank nodes and whitespace from both ends of a paragraph. */
function trimRun(run: readonly CodelabNode[]): CodelabNode[] {
  let start = 0;
  let end = run.length;
  while (start < end && isEmpty(run[start])) start++;
  while (end > start && isEmpty(run[end - 1])) end--;
  const nodes = run.slice(start, end);
  const first = nodes.at(0);
  const last = nodes.at(-1);
  if (first?.type === 'text') first.value = first.value.trimStart();
  if (last?.type === 'text') last.value = last.value.trimEnd();
  return nodes;
}

/** Merges `b` into `a` where possible. Returns true if `b` has been absorbed. */
function merge(a: CodelabNode, b: CodelabNode, blocks: BlockMap): boolean {
  if (a.type === 'text' && b.type === 'text') return mergeText(a, b, blocks);
  if (a.type === 'code' && b.type === 'code') return mergeCode(a, b, blocks);
  if (a.type === 'code' && b.type === 'text') return isEmpty(b);
  if (a.type === 'link' && b.type === 'link') return mergeLink(a, b, blocks);
  if (a.type === 'list' && b.type === 'list') return mergeList(a, b);
  return false;
}

function mergeText(a: TextNode, b: TextNode, blocks: BlockMap): boolean {
  if (blocks.get(a) !== blocks.get(b)) return false;
  // Keep whitespace out of inline code.
  const [aRest, aSpace] = splitSpaceRight(a.value);
  const [bRest, bSpace] = splitSpaceLeft(b.value);
  if (a.code && !b.code && aSpace) {
    a.value = aRest;
    b.value = aSpace + b.value;
    return false;
  }
  if (!a.code && b.code && bSpace) {
    b.value = bRest;
    a.value += bSpace;
    return false;
  }
  const sameStyle = a.code === b.code && a.bold === b.bold && a.italic === b.italic;
  if (!sameStyle && (a.code || !isEmpty(b))) return false;
  a.value += b.value;
  return true;
}

function mergeCode(a: CodeNode, b: CodeNode, blocks: BlockMap): boolean {
  if (blocks.get(a) !== blocks.get(b) || a.terminal !== b.terminal || a.language !== b.language) {
    return false;
  }
  a.value += b.value;
  return true;
}

function mergeLink(a: LinkNode, b: LinkNode, blocks: BlockMap): boolean {
  if (blocks.get(a) !== blocks.get(b) || a.href !== b.href || a.name !== b.name) return false;
  a.children = compactNodes([...a.children, ...b.children], blocks);
  return true;
}

function mergeList(a: ListNode, b: ListNode): boolean {
  if (a.ordered !== b.ordered || a.listType !== b.listType) return false;
  // Numbered lists only merge if the numbering carries on.
  if (a.listType && a.start && b.start && b.start - a.items.length !== 1) return false;
  a.items.push(...b.items);
  return true;
}

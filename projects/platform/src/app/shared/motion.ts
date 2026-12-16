/** Whether things may move. False without a browser, or when the visitor asks for reduced motion. */
export function canMove(element: Element): boolean {
  const window = element.ownerDocument.defaultView;
  return (
    typeof element.animate === 'function' &&
    !window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

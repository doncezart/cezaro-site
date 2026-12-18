/**
 * Moves an element to the end of <body>. Desktop folders and menus use it so
 * they can sit above the dock: inside <main> they would share its stacking
 * context, which is below the dock's.
 */
export function portal(node: HTMLElement) {
  document.body.appendChild(node);
  return {
    destroy() {
      node.remove();
    }
  };
}

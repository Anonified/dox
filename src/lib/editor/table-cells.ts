/**
 * Shared cell-fill attribute so exported HTML keeps the colours people pick
 * inside the editor's table toolbar.
 */
export const cellBackgroundAttribute = {
  default: null,
  parseHTML: (element: HTMLElement) =>
    element.getAttribute("data-bg") || element.style.backgroundColor || null,
  renderHTML: (attributes: Record<string, unknown>) => {
    if (!attributes.backgroundColor) return {};
    return {
      "data-bg": String(attributes.backgroundColor),
      style: `background-color: ${attributes.backgroundColor as string}`,
    };
  },
};

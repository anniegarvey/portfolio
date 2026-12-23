/** The heading row, or the paragraph or bullet itself, for a linked id. */
const headingRow = (el: Element) => el.closest("[data-doc-heading]");

const levelOf = (row: Element) => Number(row.getAttribute("data-doc-heading"));

const headingText = (row: Element | null | undefined) =>
  row?.querySelector("h2, h3")?.textContent?.trim() ?? "";

/** Everything under a heading, up to the next one at its level or above. */
function sectionAfter(row: Element): Element[] {
  const section: Element[] = [];
  let next = row.nextElementSibling;
  while (
    next &&
    !(next.matches("[data-doc-heading]") && levelOf(next) <= levelOf(row))
  ) {
    section.push(next);
    next = next.nextElementSibling;
  }
  return section;
}

/** What to call a linked section, term, paragraph or bullet. */
export function previewTitle(id: string): string {
  const target = document.getElementById(id);
  if (!target) return "";
  const term = target.querySelector("dt [data-term-name]");
  if (term) return term.textContent ?? "";
  const own = headingRow(target);
  if (own) return headingText(own);
  const above = [...document.querySelectorAll("[data-doc-heading]")].filter(
    (row) =>
      row.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  return headingText(above.at(-1));
}

/** Copies of the nodes a link points to, safe to show a second time. */
export function previewNodes(id: string): Node[] {
  const target = document.getElementById(id);
  if (!target) return [];
  const row = headingRow(target);
  const definition = target.querySelector("dd");
  let source: Node[] = [target];
  if (row) source = sectionAfter(row);
  else if (definition || target.matches("li"))
    source = [...(definition ?? target).childNodes];

  return source.map((node) => {
    const copy = node.cloneNode(true);
    if (copy instanceof Element) {
      copy.removeAttribute("id");
      for (const el of copy.querySelectorAll("[id]")) el.removeAttribute("id");
      for (const el of copy.querySelectorAll("[data-copy-link]")) el.remove();
    }
    return copy;
  });
}

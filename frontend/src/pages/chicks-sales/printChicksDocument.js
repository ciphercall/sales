export function buildChicksPrintRoot(
  element,
  { copies = 1, labels = [], pageBreakBetween = true } = {},
) {
  const root = document.createElement("div");
  root.id = "chicks-print-root";
  if (element.classList.contains("pos-receipt-container"))
    root.classList.add("chicks-print-pos");
  for (let index = 0; index < copies; index += 1) {
    const section = document.createElement("section");
    section.className = "chicks-print-copy";
    if (index > 0)
      section.classList.add(
        pageBreakBetween ? "chicks-print-new-page" : "chicks-print-cut",
      );
    if (labels[index]) {
      const badge = document.createElement("p");
      badge.className = "chicks-print-label";
      badge.textContent = labels[index];
      section.append(badge);
    }
    section.append(element.cloneNode(true));
    root.append(section);
  }
  return root;
}

// Print in the current tab without replacing the React application.
export async function printChicksDocument(element, options = {}) {
  if (!element || document.getElementById("chicks-print-root")) return;
  const root = buildChicksPrintRoot(element, options);
  document.body.append(root);
  document.body.classList.add("printing-chicks-document");
  try {
    await Promise.all(
      Array.from(root.querySelectorAll("img")).map((image) =>
        image.decode?.().catch(() => {}),
      ),
    );
    window.print();
  } finally {
    root.remove();
    document.body.classList.remove("printing-chicks-document");
  }
}

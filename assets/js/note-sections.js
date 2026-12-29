document.addEventListener("DOMContentLoaded", () => {
  const content = document.querySelector("#notes-entry-container content");

  if (!content) return;

  const headings = Array.from(content.querySelectorAll("h2, h3, h4, h5, h6"));

  if (headings.length === 0) return;

  const levels = headings.map((heading) => Number(heading.tagName.slice(1)));
  const minimumLevel = Math.min(...levels);
  const usedIds = new Set();

  const slugify = (text) =>
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_-]+/g, "-");

  headings.forEach((heading, index) => {
    if (!heading.id) {
      const baseId = slugify(heading.textContent) || `section-${index + 1}`;
      let id = baseId;
      let suffix = 2;

      while (usedIds.has(id) || document.getElementById(id)) {
        id = `${baseId}-${suffix}`;
        suffix += 1;
      }

      heading.id = id;
    }

    usedIds.add(heading.id);
  });

  headings.forEach((heading) => {
    const anchor = document.createElement("a");
    anchor.className = "wiki-section-anchor";
    anchor.href = `#${heading.id}`;
    anchor.setAttribute("aria-label", `Link to ${heading.textContent.trim()}`);
    anchor.textContent = "§";
    heading.append(anchor);
  });

  const toc = document.createElement("nav");
  toc.className = "wiki-toc";
  toc.setAttribute("aria-label", "Contents");

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "wiki-toc-toggle";
  toggle.setAttribute("aria-expanded", "false");
  toggle.textContent = "Contents";

  const tocList = document.createElement("ol");
  tocList.className = "wiki-toc-list";
  tocList.id = "wiki-toc-list";
  tocList.hidden = true;
  toggle.setAttribute("aria-controls", tocList.id);

  headings.forEach((heading) => {
    const level = Number(heading.tagName.slice(1));
    const nestedLevel = level - minimumLevel;
    const item = document.createElement("li");
    item.className = `wiki-toc-item wiki-toc-level-${nestedLevel + 1}`;

    const link = document.createElement("a");
    link.href = `#${heading.id}`;

    const label = heading.cloneNode(true);
    label.querySelector(".wiki-section-anchor")?.remove();

    link.textContent = label.textContent.trim();
    item.append(link);
    tocList.append(item);
  });

  const setTocOpen = (isOpen) => {
    tocList.hidden = !isOpen;
    toggle.setAttribute("aria-expanded", String(isOpen));
  };

  toggle.addEventListener("click", () => {
    setTocOpen(tocList.hidden);
  });

  tocList.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      setTocOpen(false);
    }
  });

  toc.append(toggle, tocList);
  const titleRow = document.querySelector(".note-title-row");
  const articleTools = titleRow?.querySelector(".wiki-article-tools");

  if (articleTools) {
    articleTools.prepend(toc);
  } else if (titleRow) {
    titleRow.append(toc);
  } else {
    content.prepend(toc);
  }

  document.addEventListener("click", (event) => {
    if (event.target instanceof Node && !toc.contains(event.target)) {
      setTocOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !tocList.hidden) {
      setTocOpen(false);
      toggle.focus();
    }
  });

  content.classList.add("wiki-section-content");
});

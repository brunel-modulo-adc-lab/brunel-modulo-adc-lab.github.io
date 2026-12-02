/*
  fill sidebar with current page's sections, highlight section in view, and
  fade sidebar out when footer comes into view
*/

{
  const onLoad = () => {
    const toc = document.querySelector(".toc");
    const list = document.querySelector(".toc-sections");
    if (!toc || !list) return;

    // list h2/h3 headings of page (anchors.js may have moved id to parent section)
    const headings = [...document.querySelectorAll("main h2, main h3")].filter(
      (heading) => heading.id || heading.parentElement.id
    );
    const links = headings.map((heading) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#" + (heading.id || heading.parentElement.id);
      link.textContent = heading.textContent.trim();
      if (heading.tagName === "H3") item.classList.add("toc-sub");
      item.append(link);
      list.append(item);
      return link;
    });

    // place sidebar just below visible part of header (home header is tall
    // and scrolls away, other headers are sticky)
    const place = () => {
      const header = document.querySelector("header");
      const bottom = header ? header.getBoundingClientRect().bottom : 0;
      const top = Math.max(bottom, 0) + 30;
      toc.style.top = top + "px";
      toc.style.maxHeight = window.innerHeight - top - 20 + "px";
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });

    // give entries that pass over a dark banner section the dark-mode colors
    const banners = [
      ...document.querySelectorAll('main section[data-dark="true"]'),
    ];
    const entries = [...toc.querySelectorAll(".toc-heading, a")];
    const recolor = () => {
      const boxes = banners.map((banner) => banner.getBoundingClientRect());
      entries.forEach((entry) => {
        const { top, bottom } = entry.getBoundingClientRect();
        const middle = (top + bottom) / 2;
        if (boxes.some((box) => middle > box.top && middle < box.bottom))
          entry.setAttribute("data-dark", "true");
        else entry.removeAttribute("data-dark");
      });
    };
    if (banners.length) {
      recolor();
      window.addEventListener("resize", recolor);
      window.addEventListener("scroll", recolor, { passive: true });
      // lazy images and charts change the page height without scrolling
      new ResizeObserver(recolor).observe(document.body);
    }

    // highlight last heading scrolled past
    const highlight = () => {
      let active = 0;
      headings.forEach((heading, index) => {
        if (heading.getBoundingClientRect().top < window.innerHeight * 0.3)
          active = index;
      });
      links.forEach((link, index) => {
        if (index === active) link.setAttribute("data-active", "");
        else link.removeAttribute("data-active");
      });

      // hide when footer overlaps sidebar
      const footer = document.querySelector("footer");
      const overlap =
        footer &&
        footer.getBoundingClientRect().top < toc.getBoundingClientRect().bottom;
      if (overlap) toc.setAttribute("data-hidden", "");
      else toc.removeAttribute("data-hidden");
    };
    highlight();
    window.addEventListener("scroll", highlight, { passive: true });
  };

  // after page loads
  window.addEventListener("DOMContentLoaded", onLoad);
}

/*
  team page: swipeable carousels of photos or videos.
  adds arrows and dots; for videos, plays only the slide in view.
*/

{
  const onLoad = () => {
    for (const carousel of document.querySelectorAll(".team-carousel")) {
      const track = carousel.querySelector(".carousel-track");
      const slides = [...track.querySelectorAll(".carousel-slide")];
      const dots = carousel.querySelector(".carousel-dots");
      const prev = carousel.querySelector(".carousel-prev");
      const next = carousel.querySelector(".carousel-next");

      const current = () => Math.round(track.scrollLeft / track.clientWidth);
      const go = (index) => {
        const i = (index + slides.length) % slides.length;
        track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
      };

      const dotButtons = slides.map((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("aria-label", `Show video ${i + 1}`);
        dot.addEventListener("click", () => go(i));
        dots.append(dot);
        return dot;
      });

      prev.addEventListener("click", () => go(current() - 1));
      next.addEventListener("click", () => go(current() + 1));

      // play the slide that is mostly in view, pause the rest
      const observer = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) {
            const video = target.tagName === "VIDEO";
            if (isIntersecting) {
              if (video) {
                target.preload = "auto";
                target.play().catch(() => {});
              }
              dotButtons.forEach((dot, i) =>
                dot.toggleAttribute("data-active", slides[i] === target)
              );
            } else if (video) target.pause();
          }
        },
        { threshold: 0.6 }
      );
      slides.forEach((slide) => observer.observe(slide));
    }
  };

  window.addEventListener("load", onLoad);
}

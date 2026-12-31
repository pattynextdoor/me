export function setupShowcase(signal) {
  const projects = document.querySelector("#projects");
  const panel = projects.querySelector(".showcase");
  const gallery = panel.querySelector(".gallery");
  const views = panel.querySelectorAll(".views [aria-pressed]");
  const studies = gallery.querySelectorAll(".study");
  const entries = [...gallery.querySelectorAll(".project")].map((row, i) => {
    const pick = row.querySelector(".pick");
    pick.onclick = () => jump(i);
    pick.onkeydown = (event) => {
      const next = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: entries.length - 1 }[
        event.key
      ];
      if (next === undefined) return;
      event.preventDefault();
      jump(Math.max(0, Math.min(entries.length - 1, next)));
      entries[active].pick.focus({ preventScroll: true });
    };
    return { row, pick, study: studies[i], color: pick.style.getPropertyValue("--paper") };
  });
  let active = entries.findIndex(({ row }) => row.classList.contains("active")),
    start,
    step;
  const motion = panel.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const progress = panel.querySelector(".progress");
  const fill = progress.firstElementChild;
  let swap, outgoing;

  function settle() {
    if (!swap) return;
    swap.onfinish = null;
    swap.cancel();
    outgoing.inert = false;
    delete outgoing.dataset.side;
    delete entries[active].study.dataset.side;
    swap = outgoing = null;
  }

  function transition(previous, next, forward) {
    if (next === outgoing) {
      outgoing.inert = false;
      outgoing = previous;
      outgoing.inert = true;
      swap.reverse();
      return;
    }
    settle();
    if (
      !previous ||
      reduced.matches ||
      motion.hasAttribute("data-paused") ||
      !gallery.hasAttribute("data-moving") ||
      !CSS.registerProperty
    )
      return;
    outgoing = previous;
    outgoing.inert = true;
    previous.dataset.side = forward ? "before" : "after";
    next.dataset.side = forward ? "after" : "before";
    swap = gallery.animate([{ "--swap": 0 }, { "--swap": 1 }], {
      duration: 380,
      easing: "ease-in-out",
      direction: forward ? "normal" : "reverse",
      fill: "both",
    });
    swap.onfinish = settle;
  }
  motion.addEventListener("change", settle, { signal });
  reduced.addEventListener("change", settle, { signal });
  document.addEventListener("visibilitychange", settle, { signal });
  function select(index) {
    if (index === active) return;
    const previous = entries[active];
    transition(previous?.study, entries[index].study, index > active);
    if (previous) {
      previous.pick.setAttribute("aria-pressed", "false");
      previous.row.classList.remove("active");
      previous.study.classList.remove("current");
    }
    active = index;
    const entry = entries[index];
    gallery.style.setProperty("--paper", entry.color);
    entry.row.classList.add("active");
    entry.pick.setAttribute("aria-pressed", "true");
    entry.study.classList.add("current");
  }
  function follow() {
    if (projects.classList.contains("index")) return;
    const last = entries.length - 1;
    const position = Math.max(0, Math.min(last, (scrollY - start) / step));
    const fraction = position / last;
    fill.style.transform = `scaleX(${fraction})`;
    progress.setAttribute("aria-valuenow", Math.round(fraction * 100));
    const index = Math.round(position);
    const changed = index !== active;
    select(index);
    // Each portrait enters at -1, faces forward at 0 and exits at 1.
    const still = reduced.matches || motion.hasAttribute("data-paused");
    if (!still || changed) {
      entries[index].study.style.setProperty("--travel", still ? 0 : 2 * (position - index));
    }
  }
  function measure() {
    if (projects.classList.contains("index")) return;
    const pin = Math.min(100, Math.floor((innerHeight - panel.offsetHeight) / 2));
    projects.style.setProperty("--pin", `${pin}px`);
    start = scrollY + projects.getBoundingClientRect().top - pin;
    // On tall screens the footer can arrive before the sticky section runs out.
    const remaining = document.documentElement.scrollHeight - innerHeight - start;
    const travel = Math.min(projects.offsetHeight - panel.offsetHeight, remaining);
    step = travel / (entries.length - 1);
    follow();
  }
  function jump(index) {
    // Move to the same point in the document a natural scroll would reach.
    scrollTo({ top: start + step * index, behavior: "instant" });
    follow();
  }
  for (const view of views)
    view.onclick = () => {
      if (view.getAttribute("aria-pressed") === "true") return;
      const index = view.id === "index";
      settle();
      const top = panel.getBoundingClientRect().top;
      const selected = active;
      projects.classList.toggle("index", index);
      for (const item of views) item.setAttribute("aria-pressed", item === view);
      if (index) {
        scrollTo({
          top: scrollY + projects.getBoundingClientRect().top - Math.max(12, top),
          behavior: "instant",
        });
      } else {
        measure();
        if (selected || scrollY >= start) jump(selected);
      }
    };
  measure();
  const size = new ResizeObserver(measure);
  size.observe(document.body);
  signal.addEventListener("abort", () => {
    settle();
    size.disconnect();
  });
  window.addEventListener("resize", measure, { signal });
  window.addEventListener("scroll", follow, { passive: true, signal });
  motion.addEventListener("change", follow, { signal });
  reduced.addEventListener("change", follow, { signal });
}

async function fetchModel(model, signal) {
  const response = await fetch("/portraits/" + model + ".glb", { signal });
  if (!response.ok) throw new Error("Could not load portrait: " + response.status);
  return response.arrayBuffer();
}

export async function loadPortrait(canvas, model, motion, signal) {
  const [{ mount }, buffer] = await Promise.all([import("./viewer"), fetchModel(model, signal)]);
  if (!signal.aborted) return mount(canvas, model, buffer, motion, signal);
}

export function setupGallery(signal) {
  const motion = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tiles = document.querySelectorAll(".media");
  const gallery = document.querySelector(".gallery");
  let inView = false;
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === gallery) inView = entry.isIntersecting;
      else if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    start();
  });
  const pending = new Map();
  function prepare(tile) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const fallback = () => {
      visible.delete(tile);
      observer.unobserve(tile);
      tile.disabled = true;
      tile.closest(".study").querySelector(".expand").href = tile.querySelector("img").src;
      canvas.remove();
      tile.classList.remove("live");
    };
    if (!canvas.getContext("webgl2", { alpha: true, antialias: true })) {
      fallback();
      return;
    }
    tile.prepend(canvas);
    let ready;
    function startModel() {
      visible.delete(tile);
      observer.unobserve(tile);
      pending.delete(tile);
      ready ||= loadPortrait(canvas, tile.dataset.model, motion, signal).catch((error) => {
        if (!signal.aborted) {
          fallback();
          console.error(error);
        }
      });
      return ready;
    }
    tile.addEventListener(
      "click",
      async () => {
        const activate = await startModel();
        if (!signal.aborted) activate?.();
      },
      { signal },
    );
    signal.addEventListener("abort", () => canvas.remove());
    pending.set(tile, startModel);
  }
  function start() {
    const moving = !document.hidden && !reduced.matches && !motion.hasAttribute("data-paused");
    gallery.toggleAttribute("data-moving", inView && moving);
    if (document.hidden) return;
    for (const tile of visible) {
      if (!pending.has(tile)) prepare(tile);
      if (moving) pending.get(tile)?.();
    }
  }
  signal.addEventListener("abort", () => observer.disconnect());
  observer.observe(gallery);
  for (const tile of tiles) observer.observe(tile);
  reduced.addEventListener("change", start, { signal });
  motion.addEventListener("change", start, { signal });
  document.addEventListener("visibilitychange", start, { signal });
}

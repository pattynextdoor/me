import * as T from "three";
import { toys } from "./toys";

// One small render target for the shelf. Keep only the last frame on each button.
function createStage() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setSize(384, 384, false);
  const camera = new T.OrthographicCamera(-2.48, 2.48, 2.48, -2.48, .1, 20);
  camera.position.z = 8;
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xfff3dc, 2.12);
  key.position.set(-4, 7, 5);
  const rim = new T.DirectionalLight(0xc9e3ff, 2.35);
  rim.position.set(4, 2, -3);
  scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0x918aae, 1.75));
  const models = new Map();
  function render(id, amount) {
    if (!models.has(id)) {
      const root = new T.Group();
      models.set(id, { root, pose: toys[id](root) });
    }
    const { root, pose } = models.get(id);
    pose(amount);
    scene.add(root);
    renderer.render(scene, camera);
    scene.remove(root);
    return canvas;
  }
  function dispose() {
    const assets = new Set();
    for (const { root } of models.values()) {
      root.traverse((part) => {
        if (part.isMesh) {
          assets.add(part.geometry);
          assets.add(part.material);
        }
      });
    }
    for (const asset of assets) asset.dispose();
    renderer.dispose();
  }
  return { canvas, render, dispose };
}

export function setupToys(list, signal) {
  const stage = createStage();
  if (!stage) return;
  const motion = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pending = new Set();
  const buttons = list.querySelectorAll("button[data-toy]");
  let visible = false, frame, last;
  function sync() {
    cancelAnimationFrame(frame);
    last = undefined;
    if (!visible || document.hidden || !pending.size) return;
    frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    const still = reduced.matches || motion.hasAttribute("data-paused");
    const step = still ? 1 : Math.min(64, now - (last ?? now)) / 850;
    last = now;
    for (const toy of pending) {
      const { button, ctx, target } = toy;
      toy.value = target ? Math.min(1, toy.value + step) : Math.max(0, toy.value - step);
      const pose = T.MathUtils.smoothstep(toy.value, 0, 1);
      const image = stage.render(button.dataset.toy, pose);
      ctx.clearRect(0, 0, image.width, image.height);
      ctx.drawImage(image, 0, 0);
      if (toy.value === target) pending.delete(toy);
    }
    if (pending.size) frame = requestAnimationFrame(draw);
  }
  for (const button of buttons) {
    button.disabled = false;
    const toy = { button, value: 0, target: 0 };
    button.addEventListener("click", () => {
      if (!toy.ctx) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = stage.canvas.width;
        canvas.setAttribute("aria-hidden", "true");
        toy.ctx = canvas.getContext("2d");
        button.append(canvas);
        button.querySelector("img").hidden = true;
      }
      toy.target = 1 - toy.target;
      button.setAttribute("aria-pressed", String(!!toy.target));
      pending.add(toy);
      sync();
    }, { signal });
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(list);
  document.addEventListener("visibilitychange", sync, { signal });
  motion.addEventListener("change", sync, { signal });
  reduced.addEventListener("change", sync, { signal });
  function reset() {
    signal.removeEventListener("abort", reset);
    pending.clear();
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const button of buttons) {
      button.disabled = true;
      button.setAttribute("aria-pressed", "false");
      button.querySelector("canvas")?.remove();
      button.querySelector("img").hidden = false;
    }
    stage.dispose();
  }
  stage.canvas.addEventListener("webglcontextlost", reset, { signal, once: true });
  signal.addEventListener("abort", reset, { once: true });
}

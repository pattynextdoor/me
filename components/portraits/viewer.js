import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { bind as meetingmind } from "./instrument-motion";
import { bind as tp } from "./transmitter-motion";
import { bind as stockingfish } from "./biosphere-motion";
import { bind as ditto } from "./matter-motion";
const bindings = { meetingmind, tp, stockingfish, ditto };

export async function mount(canvas, model, buffer, motion, signal) {
  const bind = bindings[model];
  const tile = motion ? canvas.parentElement : null;
  const button = motion || canvas.closest("button");

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 30);
  camera.position.z = 12;
  const { scene: instrument, animations } = await new GLTFLoader().parseAsync(buffer, "");
  if (signal.aborted) return;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  instrument.animations = animations;
  scene.add(instrument);
  // Broad pigment bands and warm edge light instead of a photoreal studio environment.
  const paints = new Map();
  instrument.traverse((m) => {
    if (!m.isMesh) return;
    const src = m.material;
    if (!paints.has(src)) {
      const luminous = ["Ganglion", "Filament", "Signal", "Indicator"].includes(src.name);
      const molded = ["Graphite", "Casing", "Keycap"].includes(src.name);
      const ink = new T.ShaderMaterial({
        name: src.name,
        uniforms: {
          pigment: { value: src.color },
          opacity: { value: src.opacity },
          pulse: { value: luminous ? 1 : 0 },
          grain: { value: molded ? 0.095 : 0 },
        },
        transparent: src.transparent,
        depthWrite: !src.transparent,
        vertexShader: `varying vec3 n,p;
        void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 n,p;
        uniform vec3 pigment;uniform float opacity,pulse,grain;
        void main(){
          vec3 surface=normalize(n);
          float key=dot(surface,normalize(vec3(-.44,.78,.77)));
          float light=.24+.19*smoothstep(-.48,-.33,key)+.31*smoothstep(.10,.27,key)+.29*smoothstep(.60,.80,key);
          vec3 shade=mix(vec3(.81,.85,.96),vec3(1.),light);
          float edge=.058*smoothstep(.85,.96,1.-abs(surface.z));
          vec3 cell=fract(floor(p*82.)*vec3(.1031,.1030,.0973));
          cell+=dot(cell,cell.yxz+33.33);
          float fleck=fract((cell.x+cell.y)*cell.z)-.5;
          vec3 c=pigment*(light*shade*(1.+grain*fleck)+pulse)+vec3(edge);
          gl_FragColor=vec4(c,opacity);
          #include <colorspace_fragment>
        }`,
      });
      paints.set(src, ink);
    }
    m.material = paints.get(src);
  });
  const shadow = button.querySelector(".shadow");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let elapsed = 0,
    last,
    frame,
    visible = false,
    paused = button.hasAttribute("data-paused");
  const cue = tile?.querySelector(".cue") || document.querySelector("#card");
  const { pose, activate } = bind(instrument, cue);
  // The scene leans toward the pointer; each gadget keeps its own animated pose.
  let pitch = 0,
    yaw = 0;
  function release() {
    pitch = yaw = 0;
  }
  const stage = tile || button;
  if (tile || bind === stockingfish) {
    const aim = (event) => {
      if (event.pointerType !== "mouse" || paused || reduced.matches) return;
      const bounds = stage.getBoundingClientRect();
      const radius = 0.38 * Math.min(bounds.width, bounds.height);
      yaw =
        0.24 * T.MathUtils.clamp((event.clientX - bounds.left - bounds.width / 2) / radius, -1, 1);
      pitch =
        0.13 * T.MathUtils.clamp((event.clientY - bounds.top - bounds.height / 2) / radius, -1, 1);
    };
    stage.addEventListener("pointerenter", aim, { signal });
    stage.addEventListener("pointermove", aim, { signal });
    stage.addEventListener("pointerleave", release, { signal });
    stage.addEventListener("pointercancel", release, { signal });
    window.addEventListener("blur", release, { signal });
  }
  function interact() {
    activate(elapsed, paused || reduced.matches);
    draw();
  }
  function draw() {
    const rise = Math.sin(elapsed * 1.18);
    pose(elapsed, rise);
    if (tile) {
      tile.style.setProperty("--scale", 1 - 0.08 * rise);
      tile.style.setProperty("--opacity", 0.3 - 0.045 * rise);
    } else {
      shadow.style.transform = `translate(-50%,-50%) scale(${1 - 0.08 * rise})`;
      shadow.style.opacity = 0.3 - 0.045 * rise;
    }
    renderer.render(scene, camera);
  }
  function tick(now) {
    const dt = last === undefined ? 0 : Math.min(now - last, 80) / 1000;
    elapsed += dt;
    const travel = tile ? Number(tile.parentElement.style.getPropertyValue("--travel")) : 0;
    const turn = yaw + 0.42 * travel;
    const tilt = scene.rotation;
    if (tilt.x !== pitch || tilt.y !== turn) {
      const ease = 1 - Math.exp(-10 * dt);
      const x = tilt.x + (pitch - tilt.x) * ease;
      const y = tilt.y + (turn - tilt.y) * ease;
      tilt.set(Math.abs(x - pitch) < 0.0001 ? pitch : x, Math.abs(y - turn) < 0.0001 ? turn : y, 0);
    }
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = undefined;
    if (
      visible &&
      !signal.aborted &&
      !document.hidden &&
      !renderer.getContext().isContextLost() &&
      !paused &&
      !reduced.matches
    )
      frame = requestAnimationFrame(tick);
    else release();
    if (tile) return;
    button.disabled = reduced.matches;
    button.setAttribute(
      "aria-label",
      reduced.matches
        ? `${canvas.getAttribute("aria-label")}, still view`
        : paused
          ? "Resume motion"
          : "Pause motion",
    );
  }
  const size = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const unit = Math.min(w / 6.35, h / 6.56);
    camera.left = -(camera.right = w / (2 * unit));
    camera.bottom = -(camera.top = h / (2 * unit));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    draw();
  });
  size.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  visibility.observe(canvas);
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      stage.classList.remove("live");
      sync();
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      stage.classList.add("live");
      sync();
      draw();
    },
    { signal },
  );
  if (tile) {
    button.addEventListener(
      "change",
      () => {
        paused = button.hasAttribute("data-paused");
        sync();
      },
      { signal },
    );
    tile.classList.add("live");
  } else {
    button.onclick = () => {
      paused = !paused;
      sync();
    };
    if (cue) cue.addEventListener("click", interact, { signal });
  }
  document.addEventListener("visibilitychange", sync, { signal });
  reduced.addEventListener("change", sync, { signal });
  sync();
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    visibility.disconnect();
    if (!tile) button.onclick = null;
    (tile || button).classList.remove("live");
    const materials = new Set(),
      geometries = new Set();
    instrument.traverse((part) => {
      if (part.isMesh) {
        materials.add(part.material);
        geometries.add(part.geometry);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
  });
  return interact;
}

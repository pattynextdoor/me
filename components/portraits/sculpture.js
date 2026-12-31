export function setupSculpture(signal) {
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "numeric",
    minute: "2-digit",
  });
  const now = document.querySelector("#now");
  const updateClock = () => {
    now.textContent = clock.format(new Date());
  };
  updateClock();
  const timer = setInterval(updateClock, 30000);
  const control = document.querySelector(".art");
  const motion = document.querySelector("#motion");
  const canvas = control.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cycle = 5.4;
  const forms = [[], [], []];
  // Each latitude keeps its point identities as the surface changes topology.
  for (let row = -10; row <= 10; row++) {
    const t = (row * Math.PI) / 22;
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI) / 36;
      function ring(index, r, y) {
        forms[index].push(r * Math.cos(a), y, r * Math.sin(a));
      }
      ring(0, 78 * Math.cos(t), 76 * Math.sin(t));
      ring(1, 66 + 27 * Math.cos(2 * t), 27 * Math.sin(2 * t));
      ring(2, 61 + row * 3.7 * Math.cos(a / 2), row * 3.7 * Math.sin(a / 2));
    }
  }
  const pigment = getComputedStyle(control).color;
  let time = 0,
    last,
    frame,
    visible = false,
    paused = false;
  function draw() {
    const step = Math.floor(time / cycle);
    const from = forms[step % forms.length],
      to = forms[(step + 1) % forms.length];
    const phase = Math.max(0, (time - step * cycle - 3) / (cycle - 3));
    const mix = phase * phase * (3 - 2 * phase);
    const angle = time * 0.34,
      tilt = 0.43 - 0.33 * Math.cos((time * Math.PI) / cycle);
    const c = Math.cos(angle),
      s = Math.sin(angle),
      u = Math.cos(tilt),
      v = Math.sin(tilt);
    ctx.clearRect(-140, -110, 280, 220);
    for (let i = 0; i < from.length; i += 3) {
      const x = from[i] + mix * (to[i] - from[i]);
      const y = from[i + 1] + mix * (to[i + 1] - from[i + 1]);
      const z = from[i + 2] + mix * (to[i + 2] - from[i + 2]);
      const depth = x * s + z * c;
      const light = (depth * u + y * v + 100) / 200;
      ctx.globalAlpha = 0.1 + 0.9 * light;
      ctx.beginPath();
      ctx.arc(x * c - z * s, y * u - depth * v, 0.44 + 1.14 * light, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  function animate(now) {
    if (last !== undefined) time += Math.min(now - last, 64) / 1000;
    last = now;
    draw();
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = undefined;
    control.setAttribute(
      "aria-label",
      reduced.matches ? "Change shape" : paused ? "Resume motion" : "Pause motion",
    );
    if (visible && !document.hidden && !reduced.matches && !paused)
      frame = requestAnimationFrame(animate);
  }
  control.onclick = () => {
    if (reduced.matches) {
      time = ((Math.floor(time / cycle) + 1) % forms.length) * cycle;
      draw();
    } else {
      paused = !paused;
      motion.toggleAttribute("data-paused", paused);
      motion.title = paused ? "Resume motion" : "Pause motion";
      motion.setAttribute("aria-label", motion.title);
      motion.dispatchEvent(new Event("change"));
    }
    sync();
  };
  motion.onclick = control.onclick;
  const size = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2.5);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    const scale = Math.min(canvas.width / 210, canvas.height / 178);
    ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
    ctx.fillStyle = pigment;
    draw();
  });
  size.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  visibility.observe(canvas);
  signal.addEventListener("abort", () => {
    clearInterval(timer);
    size.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
    control.onclick = motion.onclick = null;
  });
  document.addEventListener("visibilitychange", sync, { signal });
  reduced.addEventListener(
    "change",
    () => {
      time = 0;
      sync();
      draw();
    },
    { signal },
  );
  sync();
}

import { useEffect, useRef } from "react";

export default function Halo() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motion = document.querySelector("#motion")!;
    const disclosure = document.querySelector("#bio-toggle")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const tau = Math.PI * 2;
    let time = 0;
    let orbit = 0;
    let pulseStart = -Infinity;
    let initialPulse = 0;
    let pulse = 0;
    let initialBoost = 0;
    let boost = 0;
    let visible = false;
    let frame = 0;
    let previous = 0;
    let columns = 0;
    let rows = 0;

    function energize() {
      if (!frame) return;
      initialPulse = pulse;
      initialBoost = boost;
      pulseStart = performance.now();
    }

    function draw() {
      if (!ctx || !columns) return;
      ctx.clearRect(-145, -48, 290, 96);
      const tilt = 0.19 + 0.038 * Math.sin(time * 0.69);
      const roll = -0.095 + 0.04 * Math.sin(time * 0.46);
      const dot = 82 / columns;
      for (let i = 0; i < columns; i++) {
        const angle = tau * i / columns + orbit * 0.43;
        const x = Math.cos(angle);
        const z = Math.sin(angle);
        const twist = 2 * angle - orbit * 1.32;
        for (let j = 0; j < rows; j++) {
          const section = tau * j / rows + twist;
          const radius = 88 + 12 * pulse + 6.2 * Math.cos(section);
          const y = 6.2 * Math.sin(section);
          const light = 0.5 + 0.32 * z + 0.18 * Math.cos(section + 0.8);
          ctx.globalAlpha = 0.22 + 0.78 * light;
          ctx.beginPath();
          ctx.arc(radius * x, radius * (z * tilt + x * roll) + y, dot * (0.86 + 0.77 * light), 0, tau);
          ctx.fill();
        }
      }
    }

    function envelope(ms: number, from: number, rise: number, release: number, end: number) {
      if (ms >= end) return 0;
      if (ms < rise) return 1 - (1 - from) * (1 - ms / rise) ** 2;
      if (ms < release) return 1;
      return (1 + Math.cos(Math.PI * (ms - release) / (end - release))) / 2;
    }

    function tick(now: number) {
      if (now - previous >= 32) {
        const dt = previous ? Math.min(0.08, (now - previous) / 1000) : 0;
        const elapsed = Math.max(0, now - pulseStart);
        pulse = envelope(elapsed, initialPulse, 150, 150, 480);
        boost = envelope(elapsed, initialBoost, 400, 600, 1300);
        time += dt;
        orbit += dt * (1 + 5 * boost);
        previous = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      pulseStart = -Infinity;
      boost = 0;
      if (pulse) {
        pulse = 0;
        draw();
      }
      if (visible && !document.hidden && !reduced.matches && !motion.hasAttribute("data-paused")) {
        frame = requestAnimationFrame(tick);
      }
    }

    const resize = new ResizeObserver(() => {
      const scale = Math.min(3, devicePixelRatio);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      const factor = canvas.width / 276;
      ctx.setTransform(factor, 0, 0, factor, canvas.width / 2, canvas.height / 2);
      ctx.fillStyle = getComputedStyle(canvas).color;
      columns = Math.min(96, Math.max(36, Math.round(canvas.clientWidth * 0.39)));
      rows = columns < 52 ? 4 : 8;
      draw();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    visibility.observe(canvas);
    disclosure.addEventListener("click", energize);
    motion.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      disclosure.removeEventListener("click", energize);
      motion.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return <canvas className="halo" aria-hidden="true" ref={ref} />;
}

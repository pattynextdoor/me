export function bind(instrument) {
  const pulse = instrument.getObjectByName("Pulse");
  const dials = ["Input", "Focus", "Index", "Output"].map((name) =>
    instrument.getObjectByName(name),
  );
  // Keep the status light above each dial fixed to the faceplate.
  for (const dial of dials) {
    const led = dial.children.find((part) => part.position.y > 0.4);
    dial.parent.attach(led);
  }
  let start = -1,
    level = 0,
    from = 0,
    target = 0;
  function activate(elapsed, still) {
    from = level;
    target++;
    start = still ? elapsed - 1 : elapsed;
  }
  function pose(elapsed, rise) {
    const t = Math.min(1, (elapsed - start) * 1.36);
    level = target + (from - target) * (1 - t) ** 3;
    const signal = Math.sin(t * Math.PI);
    for (let i = 0; i < dials.length; i++) dials[i].rotation.z = level * (i % 2 ? 1.75 : -1.42);
    const beat = Math.pow(0.5 + 0.5 * Math.cos(2.5 * elapsed), 5);
    instrument.rotation.set(
      0.31 + 0.07 * Math.cos(elapsed * 0.72),
      -0.48 + 0.24 * Math.sin(0.72 * elapsed) + 0.32 * signal,
      -0.55 + 0.04 * rise + 0.14 * signal,
      "ZXY",
    );
    instrument.position.set(0, 0.18 + rise * 0.098, 0);
    pulse.scale.set(
      0.04 + 0.008 * beat + 0.06 * signal,
      0.052 + 0.022 * beat + 0.33 * signal,
      0.04,
    );
    pulse.material.uniforms.pulse.value = 0.44 + 1.5 * beat + signal * 3;
  }
  return { pose, activate };
}

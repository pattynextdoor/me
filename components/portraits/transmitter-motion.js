import * as T from "three";

const smooth = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

const pulseInterval = 0.82;
const beamLead = 0.055;
const expansion = 0.17;
const afterglow = 0.32;
const burstDuration = 2 * pulseInterval + beamLead + expansion + afterglow;
const lockTime = 4.45;

function projector(emitter) {
  const laser = new T.Group();
  laser.position.y = 0.36;
  emitter.add(laser);
  const light = new T.MeshBasicMaterial({ color: 0xcbffff });
  const beam = new T.Mesh(new T.CylinderGeometry(0.012, 0.023, 1, 12), light);
  const focus = new T.Mesh(new T.SphereGeometry(0.054, 16, 12), light);
  const glow = new T.Mesh(
    new T.CylinderGeometry(0.049, 0.075, 1, 12),
    new T.MeshBasicMaterial({ color: 0x00dfff, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  laser.add(beam, glow, focus);

  // Warp the leading edge in model space so the discharge turns with the transmitter.
  const strength = { value: 0 };
  const phase = { value: 0 };
  const wave = new T.Mesh(
    new T.SphereGeometry(1, 72, 48),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { strength, phase },
      vertexShader: `
        uniform float phase;
        varying vec3 axis, facing;
        varying vec2 screen;
        void main(){
          axis = normal;
          facing = normalMatrix * normal;
          float bend = .088 * sin(dot(axis, vec3(3., 5., -2.)) + phase)
                     + .049 * sin(dot(axis, vec3(-7., 4., 3.)) - phase)
                     + .019 * sin(dot(axis, vec3(15., 9., -8.)) + phase);
          vec3 front = position * (1. + bend);
          front.x += .21 * front.y;
          front.y *= .88;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(front, 1.);
          screen = gl_Position.xy / gl_Position.w;
        }`,
      fragmentShader: `
        uniform float strength, phase;
        varying vec3 axis, facing;
        varying vec2 screen;
        float trace(float d) {
          float width = max(.006, fwidth(d) * .78);
          return 1. - smoothstep(.0, width * 1.5, abs(d));
        }
        void main(){
          vec3 p = normalize(axis);
          float angle = abs(normalize(facing).z);
          float surge = sin(dot(p, vec3(5., -3., 2.)) + phase)
                      + .55 * sin(dot(p, vec3(7., 11., -4.)) - phase);
          float arc = smoothstep(-.72, .34, surge);
          float rim = 1. - smoothstep(.075, .22, angle);
          float split = .36 + .085 * sin(11. * p.x + 4. * p.z + phase);
          float filament = trace(angle - split) * smoothstep(-.6, .65, -surge);
          float energy = max(rim * arc, filament * (gl_FrontFacing ? .94 : .46));
          vec3 color = mix(vec3(.0,.62,.92), vec3(.68,1.,1.), energy * energy);
          float opacity = max(energy, pow(1. - angle, 4.) * (.045 + .54 * arc));
          float falloff = 1. - smoothstep(.91, 1., max(abs(screen.x), abs(screen.y)));
          gl_FragColor = vec4(color, strength * opacity * falloff);
          #include <colorspace_fragment>
        }`,
    }),
  );
  laser.add(wave);

  return (lock, age) => {
    emitter.position.y = 1.08 + 0.165 * lock;
    laser.visible = age > 0 && age < burstDuration;
    if (!laser.visible) return;

    const tick = age % pulseInterval;
    const reach = 0.64 * smooth(age / 0.1) * smooth((burstDuration - age) / 0.12);
    beam.scale.y = glow.scale.y = reach;
    beam.position.y = glow.position.y = reach / 2;
    focus.position.y = reach;
    focus.scale.setScalar(1 + 0.9 * Math.sin(Math.PI * smooth(tick / 0.14)));
    const elapsed = tick - beamLead;
    wave.visible = elapsed > 0 && elapsed < expansion + afterglow;
    if (!wave.visible) return;
    const progress = Math.min(1, elapsed / expansion);
    const travel = 1 - (1 - progress) ** 1.6;
    const decay = Math.max(0, (elapsed - expansion) / afterglow);
    const wrap = 1 - (1 - travel) ** 2;
    wave.position.set(
      -emitter.position.x * wrap,
      reach - (emitter.position.y + laser.position.y + reach) * wrap,
      0,
    );
    wave.scale.setScalar(0.04 + 3.56 * travel + 0.34 * decay);
    phase.value = Math.floor(age / pulseInterval) * 2.1 + 0.55 * travel + decay;
    strength.value = smooth(progress * 6) * (1 - smooth(decay));
  };
}

export function bind(instrument, key) {
  const card = instrument.getObjectByName("Cartridge");
  const transmit = projector(instrument.getObjectByName("Emitter"));
  const framing = Number(getComputedStyle(key).getPropertyValue("--signal-frame")) || 1;
  const outer = instrument.getObjectByName("Azimuth");
  const inner = instrument.getObjectByName("Range");
  let carrier;
  instrument.traverse((node) => {
    if (node.isMesh && node.material.name === "Carrier") carrier = node.material;
  });
  let last = 0,
    phase = 0,
    target = null,
    lit,
    action,
    origin = 0;
  const seated = () => phase >= 1;
  function activate(elapsed, still) {
    target = (target === null ? seated() : target === 2) ? 0 : 2;
    if (still) {
      // Show the signal mid-flight without running an animation.
      origin = elapsed - (target === 2 ? lockTime + beamLead + expansion : 0);
      phase = target;
      target = null;
    }
    last = elapsed;
  }
  function pose(elapsed, rise) {
    const cycle = (elapsed - origin) % 10;
    // One continuous track: insert first, align second. Reverse the track to eject.
    if (target === null)
      phase = Math.max(0, Math.min(2, (cycle - 1.85) / 1.3, (9.45 - cycle) / 1.14));
    else {
      phase +=
        Math.sign(target - phase) * Math.min(Math.abs(target - phase), (elapsed - last) * 2.5);
      if (phase === target) {
        origin = elapsed - (target === 2 ? lockTime : 0);
        target = null;
      }
    }
    last = elapsed;
    const insert = smooth(phase),
      lock = smooth(phase - 1);
    card.position.y = 1.33 - 1.61 * insert;
    outer.rotation.z = -2.46 * (1 - lock);
    inner.rotation.z = 1.86 * (1 - lock);
    const aligned = lock > 0.996;
    if (lit !== aligned) {
      lit = aligned;
      carrier.uniforms.pigment.value.setHex(lit ? 0x57f6ff : 0x576168);
      carrier.uniforms.pulse.value = lit ? 1.4 : 0;
    }
    transmit(lock, aligned && target === null ? (elapsed - origin) % 10 - lockTime : -1);
    const next = (target === null ? seated() : target === 2)
      ? "Eject cartridge"
      : "Insert cartridge";
    if (action !== next) key.textContent = action = next;
    instrument.rotation.set(
      0.41 + 0.055 * Math.cos(elapsed * 0.8),
      -0.4 + 0.17 * Math.sin(elapsed * 0.62),
      -0.222 + 0.038 * rise,
      "ZXY",
    );
    instrument.scale.setScalar(framing * (1 - (framing === 1 ? 0.18 : 0.06) * lock));
    instrument.position.set(-0.057, 0.18 + rise * 0.075 + insert * 0.14 - 0.4 * lock, 0);
    instrument.position.multiplyScalar(framing);
  }
  return { pose, activate };
}

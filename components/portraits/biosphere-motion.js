import * as T from "three";

// Transparent layers are drawn from the water's far wall out to the glass envelope.
const vertexShader = `varying vec3 n,p;
void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

// Crossing swells, pinned to the glass. Bubble releases send a shorter wave
// across the surface from the central bubble stream.
const waterVertex = `
  uniform float time, burst, radius, lipHeight;
  varying vec3 n,p;
  void main() {
    p = position;
    vec2 q = p.xz;
    float bank = smoothstep(.72, 1., length(q) / radius);
    vec3 phase = vec3(
      dot(q, vec2(3.4, 4.2)) - 2.15*time,
      dot(q, vec2(-4.8, 2.5)) - 1.57*time,
      dot(q, vec2(2., 9.)) + 2.65*time
    );
    vec2 source = q - vec2(-.03, 1.);
    float distanceToBurst = length(source);
    float ring = 14.*distanceToBurst - 9.*burst;
    float wake = smoothstep(0., .38, burst) * (1. - smoothstep(1., 2.4, burst))
               * (1. - smoothstep(1.9*burst, 1.9*burst+.35, distanceToBurst));
    vec3 amplitude = vec3(.022, .014, .008);
    float height = dot(amplitude, sin(phase)) + .027*wake*sin(ring);
    p.y += mix(height, lipHeight, bank);
    vec3 slope = amplitude * cos(phase);
    vec2 gradient = vec2(dot(slope, vec3(3.4,-4.8,2.)), dot(slope, vec3(4.2,2.5,9.)));
    gradient += .378*wake*cos(ring)*source/max(.001, distanceToBurst);
    gradient *= 1.-bank;
    n = normalMatrix * vec3(-gradient.x, 1., -gradient.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`;

const caustics = `
  float caustics(vec2 q) {
    vec2 flow = q + .18*sin(q.yx*3. + vec2(.9,-.72)*time);
    float crossing = sin(6.*flow.x + time) + sin(5.*flow.y - 1.3*time);
    return 1. - smoothstep(.06, .44, abs(crossing));
  }`;

const surfaces = {
  Lagoon: `
    float depth=smoothstep(-1.2,1.42,p.y);
    vec3 water=mix(vec3(.009,.016,.054),vec3(.037,.134,.315),depth);
    float ray=sin(6.*p.x-2.*p.y+.82*sin(1.3*time+p.z)+time*.7);
    water+=vec3(.026,.065,.091)*smoothstep(.44,1.,ray)*depth;
    water+=vec3(.025,.07,.085)*caustics(p.xy)*depth;
    gl_FragColor=vec4(water,1.);`,
  "Water surface": `
    vec3 sky = reflect(vec3(0.,0.,-1.),N);
    float glint = smoothstep(.74,.96,sky.y-.35*sky.x);
    float shimmer = smoothstep(.29,.47,sky.y);
    vec3 water = mix(vec3(.055,.26,.59),vec3(.19,.65,.92),shimmer);
    gl_FragColor = vec4(mix(water,vec3(.84,1.,1.),glint),.36+.1*shimmer+.48*glint);`,
  Meniscus: `gl_FragColor=vec4(vec3(.51,.82,1.),.92);`,
  "Crystal glass": `
    float edge=1.-max(0.,N.z);
    float rim=smoothstep(.57,.95,edge);
    vec3 tint=mix(vec3(.046,.22,.65),vec3(.37,.69,1.),smoothstep(.08,.29,N.z));
    float a=.04+.22*edge+.54*rim;
    float wet=1.-smoothstep(1.29,1.32,dot(p,waterUp));
    tint=mix(vec3(.26,.74,.84),tint,wet);
    float arc=smoothstep(.805,.824,edge)*(1.-smoothstep(.861,.884,edge));
    float edgeLight=arc*smoothstep(-.52,.78,N.y-N.x*.61);
    vec2 uv=N.xy;
    float angle=atan(uv.y,uv.x);
    float l=length(uv);
    float slash=1.-smoothstep(.92,1.,length(vec2((l-.907)/.022,(angle-2.73)/.244)));
    slash+=1.-smoothstep(.93,1.,length(vec2((l-.855)/.008,(angle-2.625)/.108)));
    slash+=1.-smoothstep(.89,1.,length(vec2((l-.912)/.013,(angle+.215)/.238)));
    float glint=clamp(edgeLight+slash,0.,1.);
    gl_FragColor=vec4(mix(tint,vec3(1.),glint),max(.8*a,glint*.88));`,
  Air: `
    float edge=1.-smoothstep(.11,.73,N.z);
    float spot=smoothstep(.87,.96,dot(N,normalize(vec3(-.52,.56,.65))));
    gl_FragColor=vec4(mix(vec3(.68,1.,1.),vec3(1.),spot),.055+.64*edge+.87*spot);`,
  Sand: `
    float t=smoothstep(-1.31,-1.079,p.y);
    float layer=smoothstep(-2.,-1.24,p.y+.026*sin(9.*p.x)+.016*sin(5.*p.z));
    vec3 c=mix(vec3(.084,.051,.036),vec3(.51,.367,.217),layer);
    float pool=.49+.51*smoothstep(-.38,1.21,p.z);
    c=mix(c,vec3(1.,.86,.58)*pool,t);
    vec3 cell=fract(floor(p*65.)*vec3(.1031,.103,.0973));
    cell+=dot(cell,cell.yxz+33.33);
    float k=fract((cell.x+cell.y)*cell.z);
    float light = .78+.29*k-.36*step(.94,k)+.18*t*caustics(p.xz);
    gl_FragColor=vec4(c*light,1.);`,
  Coral: `
    float key=abs(dot(N,normalize(vec3(-.43,.79,.44))));
    float light=.8+.39*key+.20*smoothstep(.77,.93,key);
    gl_FragColor=vec4(vColor*light+vec3(.003,.007,.026)*(1.-key),1.);`,
  Colony: `
    vec3 normal=gl_FrontFacing?N:-N;
    float sun=dot(normal,normalize(vec3(-.26,.94,.36)));
    float light=.62+.24*smoothstep(.03,.13,sun)+.28*smoothstep(.61,.71,sun);
    float shade=mix(.58,1.19,smoothstep(-1.31,.85,localY));
    gl_FragColor=vec4(vColor*light*shade,1.);`,
};
function optical(mat, water) {
  const name = mat.name;
  const surface = name === "Water surface";
  const soft = name === "Coral" || name === "Leather";
  const organic = name === "Colony" || soft,
    opaque = name === "Lagoon" || name === "Sand" || organic;
  const material = new T.ShaderMaterial({
    name,
    defines: soft ? { SOFT_CORAL: 1, LEATHER: name === "Leather" ? 1 : 0 } : {},
    vertexShader: organic
      ? `
    uniform float time;
    varying vec3 n,p,vColor; varying float localY;
    void main(){
      n=normalMatrix*normal;p=position;vColor=color;localY=(modelMatrix*vec4(position,1.)).y;
      #ifdef SOFT_CORAL
        float current=sin(time*1.83+modelMatrix[3].x*4.+p.y*1.75);
        // The leather is rooted at y=0. Button tentacles flex beyond the rim of each disc.
        #if LEATHER
          p.x+=.035*current*max(p.y,0.);
        #else
          float fringe=smoothstep(.72,1.05,length(p.xy));
          p.z+=.095*fringe*current;
          p.xy*=1.+.049*current*fringe;
        #endif
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`
      : surface
        ? waterVertex
        : vertexShader,
    uniforms: water,
    vertexColors: organic,
    side: organic || surface ? T.DoubleSide : name === "Lagoon" ? T.BackSide : T.FrontSide,
    transparent: !opaque,
    depthWrite: opaque,
    fragmentShader: `varying vec3 n,p;uniform float time;${organic ? "varying vec3 vColor; varying float localY;" : ""}
    ${name === "Sand" || name === "Lagoon" ? caustics : ""}
    ${name === "Crystal glass" ? "uniform vec3 waterUp;" : ""}
    void main(){vec3 N=normalize(n);${surfaces[soft ? "Coral" : name]}
    #include <colorspace_fragment>
    }`,
  });
  mat.dispose();
  return material;
}

// The spill clears the rim, hangs for half a beat, then snaps back inside.
function spill(tank, water) {
  const spray = new T.Group();
  tank.add(spray);
  spray.visible = false;
  const sphere = new T.SphereGeometry(1, 20, 12);
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader: `
      varying vec3 n;
      void main() {
        vec3 N = normalize(n);
        float edge = pow(1.-clamp(N.z,0.,1.), 2.);
        vec3 blue = mix(vec3(.026,.25,.68),vec3(.2,.79,1.),.5-.5*N.y);
        float glint = smoothstep(.9,.95,dot(N,vec3(-.41,.58,.7)));
        gl_FragColor = vec4(mix(blue,vec3(.9,1.,1.),max(edge,glint)),.84+.16*glint);
        #include <colorspace_fragment>
      }`,
  });
  // Radius, travel, height and sideways spread, from the leading drop to the spray.
  const drops = [
    [.15, 1.18, .53, 0],
    [.084, .91, .88, -.15],
    [.058, 1.38, .79, .16],
    [.074, .66, .39, .26],
  ].map(([size, travel, height, spread]) => {
    const drop = new T.Mesh(sphere, glass);
    drop.renderOrder = 5;
    spray.add(drop);
    return { drop, size, travel, height, spread };
  });
  let start = -Infinity;
  return (time, roll, tilt) => {
    if (!spray.visible) {
      // Test the unconstrained slope before the waterline is capped at the lip.
      if (time - start < 1.45 || Math.hypot(roll, tilt) * water.radius.value < .126) return;
      start = time;
      spray.visible = true;
      spray.rotation.y = Math.atan2(tilt, roll);
    }
    const age = time - start;
    if (age >= 1.16) {
      spray.visible = false;
      return;
    }
    for (let i = 0; i < drops.length; i++) {
      const { drop, size, travel, height, spread } = drops[i];
      const t = age - i * .026;
      const out = T.MathUtils.clamp(t / .37, 0, 1);
      const back = T.MathUtils.clamp((t - .82) / .26, 0, 1);
      const path = 1 - (1 - out) ** 2 - back ** 2;
      const r = size * T.MathUtils.smoothstep(path, 0, .32);
      drop.visible = r > 0;
      if (!drop.visible) continue;
      const stretch = 1 + 1.55 * Math.sin(Math.PI * back);
      drop.scale.set(r * stretch, r / Math.sqrt(stretch), r);
      drop.rotation.z = Math.atan2(height, travel);
      drop.position.set(
        1.55 + travel * path,
        1.29 + height * path + .34 * Math.sin(Math.PI * path),
        spread * path,
      );
    }
  };
}

// Rotate the liquid about the sphere's centre, not the centre of the disc.
// A damped spring keeps a short memory of the bowl's actual angular motion.
function slosh(world, liquid, water) {
  const splash = spill(liquid.parent, water);
  let previousTime = 0;
  let pitch = 0, yaw = 0;
  let roll = 0, tilt = 0, rollSpeed = 0, tiltSpeed = 0;
  return (elapsed) => {
    const dt = elapsed - previousTime;
    if (!dt) return;
    previousTime = elapsed;
    const rotation = world.parent.rotation;
    rollSpeed -= 4.7 * (rotation.y - yaw);
    tiltSpeed -= 5.2 * (rotation.x - pitch);
    pitch = rotation.x;
    yaw = rotation.y;
    // Small steps keep the same rebound at low frame rates.
    const steps = Math.ceil(dt * 90);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      rollSpeed -= (84 * roll + 4.4 * rollSpeed) * h;
      tiltSpeed -= (84 * (tilt + 0.32 * pitch) + 4.4 * tiltSpeed) * h;
      roll += rollSpeed * h;
      tilt += tiltSpeed * h;
    }
    splash(elapsed, roll, tilt);
    const scale = 0.06 / Math.hypot(0.06, roll, tilt);
    liquid.rotation.set(tilt * scale, 0, roll * scale);
    water.waterUp.value.set(0, 1, 0).applyQuaternion(liquid.quaternion);
  };
}

export function bind(world) {
  const up = new T.Vector3(0, 1, 0);
  const water = {
    time: { value: 0 },
    burst: { value: 0 },
    radius: { value: 0 },
    lipHeight: { value: 0 },
    waterUp: { value: up },
  };
  const liquid = new T.Group();
  const paint = new Map(),
    grass = [],
    bubbles = [];
  world.traverse((m) => {
    if (m.name.startsWith("Algae")) grass.push(m);
    if (!m.isMesh) return;
    const name = m.material.name;
    if (name in surfaces || name === "Leather") {
      if (!paint.has(name)) paint.set(name, optical(m.material, water));
      m.material = paint.get(name);
      m.renderOrder = ["Air", "Water surface", "Meniscus", "Crystal glass"].indexOf(name) + 1;
    }
    if (name === "Air") bubbles.push({ m, x: m.position.x, y: m.position.y, r: m.scale.x });
  });
  const tank = world.getObjectByName("Glass");
  const surface = tank.getObjectByName("Surface");
  const { min, max } = surface.geometry.boundingBox;
  const line = tank.children.find(
    (m) => m.material.name === "Meniscus" && Math.abs(m.position.y - max.y) < 0.001,
  );
  // The exported disc is a triangle fan. Subdivide it once for vertex waves.
  water.radius.value = max.x;
  water.lipHeight.value = max.y - min.y;
  surface.geometry.dispose();
  surface.geometry = new T.RingGeometry(0, max.x, 96, 32)
    .rotateX(-Math.PI / 2)
    .translate(0, min.y, 0);
  tank.add(liquid);
  liquid.add(surface, tank.getObjectByName("Water"), line);
  const moveWater = slosh(world, liquid, water);
  let start = -3,
    offset = 0;
  // Keep the extra distance travelled after the burst has subsided.
  const advance = (t) => 1 - Math.cos(Math.min(1, t / 2.4) * Math.PI);
  function activate(elapsed, still) {
    offset = (offset + advance(elapsed - start)) % 2.209;
    start = elapsed - (still ? 0.86 : 0);
  }
  function pose(elapsed, rise) {
    const age = elapsed - start;
    const current = age < 2.4 ? Math.sin((age / 2.4) * Math.PI) : 0;
    const distance = offset + advance(age);
    moveWater(elapsed);
    water.time.value = elapsed;
    water.burst.value = Math.min(age, 2.4);
    world.rotation.set(
      0.232 + 0.035 * Math.sin(elapsed * 0.47),
      0.215 * Math.sin(elapsed * 0.33),
      0,
      "XYZ",
    );
    world.position.y = -0.26 + 0.066 * rise;
    for (let i = 0; i < grass.length; i++)
      grass[i].rotation.z =
        (0.019 + current * 0.035) *
        Math.sin(elapsed * 1.39 + grass[i].position.x * 1.76 + i * 0.15);
    for (let i = 0; i < bubbles.length; i++) {
      const { m, x, y, r } = bubbles[i];
      const v = (y + 0.94 + elapsed * (0.21 + 0.042 * (i % 5)) + distance) % 2.209;
      m.position.x = x + (0.043 + 0.076 * current) * Math.sin(v * 5 + i);
      const wave = -(up.x * m.position.x + up.z * m.position.z) / up.y;
      m.position.y = v - 0.94 + wave * (v / 2.209);
      m.scale.setScalar((r + 0.072 * current) * Math.min(1, v * 5, (2.209 - v) * 9));
    }
  }
  return { pose, activate };
}

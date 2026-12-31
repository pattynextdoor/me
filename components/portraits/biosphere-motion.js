import * as T from "three";

// Transparent layers are drawn from the water's far wall out to the glass envelope.
const vertexShader = `varying vec3 n,p;
void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const surfaces = {
  Lagoon: `
    float depth=smoothstep(-1.2,1.42,p.y);
    vec3 water=mix(vec3(.009,.016,.054),vec3(.037,.134,.315),depth);
    float ray=sin(11.*p.x-4.*p.y+.28*sin(time*.54+p.z));
    water+=vec3(.03,.046,.051)*smoothstep(.7,1.,ray)*depth;
    gl_FragColor=vec4(water,1.);`,
  "Water surface": `
    float r=length(p.xz);
    float ripple=sin(32.*r+.81*sin(4.*p.x+time*.65)-time*1.1);
    float reflection=smoothstep(.87,.98,ripple)*smoothstep(.4,1.6,r)*.29;
    gl_FragColor=vec4(vec3(.22,.51,.98)+reflection,.28+reflection*.68);`,
  Meniscus: `gl_FragColor=vec4(vec3(.51,.82,1.),.92);`,
  "Crystal glass": `
    float edge=1.-max(0.,N.z);
    float rim=smoothstep(.57,.95,edge);
    vec3 tint=mix(vec3(.046,.22,.65),vec3(.37,.69,1.),smoothstep(.08,.29,N.z));
    float a=.04+.22*edge+.54*rim;
    float wet=1.-smoothstep(1.29,1.32,p.y);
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
    gl_FragColor=vec4(c*(.78+.29*k-.36*step(.94,k)),1.);`,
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
function optical(mat, clock) {
  const name = mat.name;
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
      : vertexShader,
    uniforms: { time: clock },
    vertexColors: organic,
    side: organic ? T.DoubleSide : name === "Lagoon" ? T.BackSide : T.FrontSide,
    transparent: !opaque,
    depthWrite: opaque,
    fragmentShader: `varying vec3 n,p;uniform float time;${organic ? "varying vec3 vColor; varying float localY;" : ""}
    void main(){vec3 N=normalize(n);${surfaces[soft ? "Coral" : name]}
    #include <colorspace_fragment>
    }`,
  });
  mat.dispose();
  return material;
}
export function bind(world) {
  const clock = { value: 0 },
    paint = new Map(),
    grass = [],
    bubbles = [];
  world.traverse((m) => {
    if (m.name.startsWith("Algae")) grass.push(m);
    if (!m.isMesh) return;
    const name = m.material.name;
    if (name in surfaces || name === "Leather") {
      if (!paint.has(name)) paint.set(name, optical(m.material, clock));
      m.material = paint.get(name);
      m.renderOrder = ["Air", "Water surface", "Meniscus", "Crystal glass"].indexOf(name) + 1;
    }
    if (name === "Air") bubbles.push({ m, x: m.position.x, y: m.position.y, r: m.scale.x });
  });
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
    clock.value = elapsed;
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
      m.position.y = v - 0.94;
      m.scale.setScalar((r + 0.072 * current) * Math.min(1, v * 5, (2.209 - v) * 9));
    }
  }
  return { pose, activate };
}

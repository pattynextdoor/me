import * as T from "three";

export function bind(world) {
  const body = world.getObjectByName("Ditto");
  const mixer = new T.AnimationMixer(world);
  mixer.clipAction(world.animations[0]).play();
  body.material.dispose();
  body.material = new T.ShaderMaterial({
    vertexColors: true,
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      varying vec3 surfaceNormal, opal, grain;
      void main(){
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        surfaceNormal = normalMatrix * objectNormal;
        opal = color;
        grain = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed,1.);
      }`,
    fragmentShader: `
      varying vec3 surfaceNormal, opal, grain;
      void main(){
        vec3 n = normalize(surfaceNormal);
        vec3 r = reflect(vec3(0.,0.,-1.), n);
        float rim = pow(1.-clamp(n.z,0.,1.), 2.5);
        float key = dot(n,normalize(vec3(-.55,.81,.38)));
        // The mineral bands follow the surface; light shifts across them as it turns.
        float layer = dot(grain,vec3(-1.7,2.3,.9)) + 6.*opal.g;
        float sheen = .5 + .5*cos(layer + 4.*n.z);
        vec3 fire = mix(vec3(.74,.53,1.),vec3(.23,.95,.91),sheen);
        vec3 c = opal * (.48 + .53*key) + .09*fire;
        c += .08*sheen*sheen + vec3(.09,.085,.18)*smoothstep(.28,1.,-n.y);
        c = mix(c,vec3(.78,.9,1.),.68*rim);

        // Broad softbox reflection and a narrow strip along the polished edge.
        float window = dot(r,normalize(vec3(-.67,.69,.3)));
        float strip = abs(r.x-.16*r.y-.63);
        c += vec3(.9,.95,1.) * (.24*smoothstep(.72,.96,window)
            + .72*smoothstep(.92,.97,window)
            + .65*(1.-smoothstep(.018,.08,strip))*smoothstep(.1,.46,r.y));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  // Seek along the authored clip rather than swapping meshes at the click.
  let offset = 0,
    start = -1,
    from = 0,
    target = 0;
  function activate(elapsed, still) {
    start = elapsed;
    from = elapsed + offset;
    target = (Math.floor(from / 4) + 1) * 4;
    if (still) {
      offset = target - elapsed;
      start = -1;
    } else if (target - from < 0.75) target += 4;
  }
  function pose(elapsed, rise) {
    if (start >= 0) {
      const t = Math.min(1, (elapsed - start) / 0.78);
      offset = from + (target - from) * t - elapsed;
      if (t === 1) start = -1;
    }
    mixer.setTime(elapsed + offset);
    world.rotation.set(
      0.354 + 0.086 * Math.sin(elapsed * 0.36),
      -0.58 - 0.255 * Math.sin(elapsed * 0.41),
      -0.225 + 0.115 * Math.sin(elapsed * 0.32),
      "XYZ",
    );
    world.position.y = 0.06 + 0.067 * rise;
  }
  return { pose, activate };
}

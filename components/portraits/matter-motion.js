import * as T from "three";

export function bind(world) {
  const body = world.getObjectByName("Ditto");
  const mixer = new T.AnimationMixer(world);
  mixer.clipAction(world.animations[0]).play();
  body.material.dispose();
  body.material = new T.ShaderMaterial({
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      varying vec3 N,P;
      varying vec2 cell;
      void main(){
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        N=normalMatrix*objectNormal;
        P=(modelViewMatrix*vec4(transformed,1.)).xyz;
        cell=uv*8.;
        gl_Position=projectionMatrix*vec4(P,1.);
      }`,
    fragmentShader: `
      varying vec3 N,P;
      varying vec2 cell;
      float panel(float d,float width,float feather){return 1.-smoothstep(width,width+feather,abs(d));}
      vec3 studio(vec3 r){
        float h=r.y+.14*r.x+.11*r.z;
        vec3 dark=vec3(.014,.015,.031);
        vec3 c=mix(vec3(.072,.076,.112),vec3(.62,.669,.8),smoothstep(-.96,-.46,h));
        c=mix(c,dark,smoothstep(-.51,-.155,h));
        c=mix(c,vec3(.095,.11,.166),smoothstep(-.08,.08,h));
        c=mix(c,vec3(.83,.84,.92),smoothstep(.065,.81,h));
        c*=1.-.32*smoothstep(.78,1.04,h);
        c+=vec3(.55,.48,.78)*panel(h+.46,.019,.115);
        c+=vec3(1.48,1.53,1.7)*panel(r.x+.57-.28*r.y,.055,.045)*smoothstep(.1,.42,r.z);
        c+=vec3(.50,.45,.66)*panel(r.x+.39-.28*r.y,.01,.024)*smoothstep(.1,.42,r.z);
        c*=1.-.91*panel(r.x-.61+.14*r.y,.12,.18)*smoothstep(.06,.57,r.y);
        c+=vec3(.76,.87,1.2)*panel(h-.51,.027,.036)*smoothstep(-.4,.7,r.x);
        c+=vec3(.85,.55,.34)*panel(h+.16,.008,.019)*smoothstep(.19,.7,r.x);
        return c;
      }
      void main(){
        vec2 q=fract(cell)-.5;
        vec2 fw=max(fwidth(cell),vec2(.0001));
        vec2 gap=.5-abs(q);
        vec2 pixels=gap/fw;
        float nearest=min(pixels.x,pixels.y);
        float detail=1.-smoothstep(.065,.23,max(fw.x,fw.y));
        vec3 n=normalize(N);
        // Bevel each engraved cell in its deformed tangent plane.
        vec3 du=normalize(dFdx(P)*dFdy(cell.y)-dFdy(P)*dFdx(cell.y));
        vec3 dv=normalize(dFdy(P)*dFdx(cell.x)-dFdx(P)*dFdy(cell.x));
        float side=sign(dFdx(cell.x)*dFdy(cell.y)-dFdy(cell.x)*dFdx(cell.y));
        vec2 bevel=sign(q)*(.025*abs(q)+.081*exp(-gap*26.))*detail;
        n=normalize(n+side*(du*bevel.x+dv*bevel.y));
        vec3 r=reflect(vec3(0.,0.,-1.),n);
        vec3 c=studio(r);
        float fresnel=pow(1.-max(0.,n.z),3.);
        c=mix(c,vec3(.31,.29,.53),fresnel*.57);
        float seam=1.-smoothstep(.04,.69,nearest);
        c=mix(c,vec3(.008,.009,.019),seam*detail*.8);
        gl_FragColor=vec4(c,1.);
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

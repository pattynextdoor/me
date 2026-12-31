import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const tau = 2 * Math.PI;
const paper = 0xfff5dd, ink = 0x36313d, brass = 0xeaa650;

function place(parent, object, x, y, z) {
  parent.add(object);
  object.position.set(x, y, z);
  return object;
}
function group(parent, x = 0, y = 0, z = 0) {
  return place(parent, new T.Group(), x, y, z);
}
function mesh(parent, geometry, color, x, y, z) {
  const material = color.isMaterial ? color : new T.MeshPhongMaterial({ color, shininess: 38 });
  return place(parent, new T.Mesh(geometry, material), x, y, z);
}
function block(parent, color, w, h, d, x, y, z, r = 0) {
  const geometry = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d);
  return mesh(parent, geometry, color, x, y, z);
}
function disc(parent, color, r, depth, x, y, z) {
  const geometry = new T.CylinderGeometry(r, r, depth, 24).rotateX(Math.PI / 2);
  return mesh(parent, geometry, color, x, y, z);
}
function ring(parent, color, r, thickness, z = 0) {
  return mesh(parent, new T.TorusGeometry(r, thickness, 8, 64), color, 0, 0, z);
}

// A raised anatomical plate on the reader's cover, a nod to Blood.
function heartPlate(cover) {
  const heart = group(cover, .02, .14, .066);
  const ruby = new T.MeshPhongMaterial({ color: 0xba122f, specular: 0x975055, shininess: 52 });
  const artery = new T.MeshPhongMaterial({ color: 0xe23b44, shininess: 28 });
  const vein = new T.MeshPhongMaterial({ color: 0x69243e });
  const ivory = new T.MeshPhongMaterial({ color: 0xffb292 });

  // Taper the apex and keep the vessels on the same curved surface.
  function surface(x, y, z) {
    return new T.Vector3(.71 * x * (1 + .35 * y) - .31 * y, .78 * y - .13, .43 * z + .12);
  }
  const body = new T.SphereGeometry(1, 32, 24);
  const positions = body.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const p = surface(positions.getX(i), positions.getY(i), positions.getZ(i));
    positions.setXYZ(i, p.x, p.y, p.z);
  }
  body.computeVertexNormals();
  mesh(heart, body, ruby, 0, 0, 0);

  function vessel(color, radius, points) {
    const curve = new T.CatmullRomCurve3(points);
    mesh(heart, new T.TubeGeometry(curve, 16, radius, 8), color, 0, 0, 0);
  }
  const v = (x, y, z) => new T.Vector3(x, y, z);
  vessel(vein, .13, [v(-.55, .2, .14), v(-.66, .57, .16), v(-.68, .92, .22)]);
  vessel(artery, .152, [v(-.36, .36, .24), v(-.27, .82, .23), v(.13, .84, .19), v(.28, .36, .11)]);
  for (const x of [-.23, -.04, .15]) {
    vessel(artery, .061, [v(x, .8, .22), v(x * 1.34, 1.13, .26)]);
  }
  vessel(vein, .107, [v(-.26, .27, .4), v(.1, .54, .43), v(.56, .64, .36)]);

  const point = (x, y) => surface(x, y, Math.sqrt(1 - x*x - y*y));
  vessel(ivory, .036, [point(-.18, .76), point(.03, .44), point(.03, .1), point(.16, -.3), point(.12, -.84)]);
  vessel(ivory, .023, [point(.03, .1), point(.38, .18), point(.68, .36)]);
  vessel(ivory, .02, [point(.16, -.3), point(-.21, -.34), point(-.49, -.57)]);
  return heart;
}

// A stained transverse section, set between the cover and the manuscript.
function tissueSlide(page) {
  const slice = group(page, .09, -.09, .048);
  const tissue = new T.Shape();
  tissue.moveTo(-.91, .04);
  tissue.bezierCurveTo(-.9, 1.26, .62, 1.26, .87, .34);
  tissue.bezierCurveTo(1.12, -.56, .48, -1.19, -.23, -.96);
  tissue.bezierCurveTo(-.6, -.84, -.92, -.49, -.91, .04);
  const left = new T.Path();
  left.absellipse(.29, -.19, .34, .47, 0, tau, false, -.32);
  const right = new T.Path();
  right.moveTo(-.32, -.64);
  right.bezierCurveTo(-.99, .04, -.48, .85, .29, .63);
  right.bezierCurveTo(-.26, .44, -.33, -.13, -.32, -.64);
  tissue.holes.push(left, right);
  const section = mesh(slice, new T.ExtrudeGeometry(tissue, {
    depth: .07, bevelSize: .025, bevelThickness: .02, bevelSegments: 2,
  }), 0xda2740, 0, 0, .024);
  for (const side of [-1, 1]) {
    block(slice, 0x8e2030, .32, .06, .014, side * .79, side * 1.23, .009);
  }
  return section;
}

function microtome(root) {
  const red = 0xd52f41;
  const pages = [];
  const backing = block(root, 0x791726, 2.44, 3.06, .19, 0, 0, -.39, .075);
  for (let i = 0; i < 5; i++) {
    const page = group(root, 0, 0, -.24 + .115 * i);
    pages.push(page);
    block(page, i % 2 ? 0xe6d4b3 : paper, 2.27, 2.9, .091, 0, 0, 0, .042);
    block(page, i === 4 ? red : 0xba2336, .26, .39, .06, 1.145, -.96 + i * .47, .009, .026);
  }
  const section = tissueSlide(pages[2]);
  for (const [i, w] of [1.63, 1.74, 1.49, 1.68, 1.04].entries()) {
    block(pages[1], i ? ink : red, w, i ? .065 : .15, .014, w/2 - .88, -.05 - i*.24, .055);
  }
  const cover = pages[4];
  const heart = heartPlate(cover);
  block(cover, red, .5, .45, .024, -.69, -1.07, .054);
  for (const side of [-1, 1]) {
    block(cover, paper, .045, .32, .02, -.69 + side * .075, -1.07, .08).rotation.z = -.17;
    block(cover, paper, .33, .043, .02, -.69, -1.07 + side * .062, .08);
    disc(cover, ink, .13, .11, side * .78, 1.29, .083);
    disc(cover, brass, .075, .15, side * .78, 1.29, .104);
  }
  for (const [i, w] of [1.24, .91, 1.06].entries()) {
    block(cover, i === 0 ? ink : 0x988979, w, i === 0 ? .09 : .055, .015, w/2 - .3, -.92 - i*.15, .056);
  }
  const iso = -Math.acos(1 / Math.sqrt(3));
  return (t) => {
    // Tilt first, then separate the three layers along the cover normal.
    const turn = T.MathUtils.smoothstep(t, 0, .82);
    const lift = T.MathUtils.smoothstep(t, .16, 1);
    root.rotation.set(
      T.MathUtils.lerp(-.52, iso, turn),
      -.42 * (1 - turn),
      T.MathUtils.lerp(-.24, -Math.PI / 4, turn),
    );
    root.scale.setScalar(1 - .16 * lift);
    root.position.y = .09 * lift;
    backing.position.z = -.39 - 1.49 * lift;
    pages[0].position.z = -.24 - 1.44 * lift;
    pages[1].position.z = -.125 - 1.39 * lift;
    pages[3].position.z = .105 + 1.39 * lift;
    pages[4].position.z = .22 + 1.44 * lift;
    section.visible = lift > 0;
    section.scale.z = Math.min(1, lift * 8);
    const beat = Math.sin(Math.PI * t);
    heart.scale.setScalar(1 + .16 * beat ** 8);
    heart.position.z = .066 + .25 * beat ** 4;
  };
}

// Two terminal readouts: live activity and per-session context usage.
function toph(root) {
  const shell = 0x405261;
  block(root, shell, 3.26, 2.4, 1.68, 0, 0, 0, .24);
  block(root, 0x1b232b, 3.31, 2.44, .49, 0, 0, .68, .17);
  block(root, 0x667988, 3.25, 2.38, .38, 0, 0, .8, .15);
  block(root, 0x101b20, 2.93, 1.65, .18, 0, .19, .96, .086);
  block(root, 0x123639, 2.71, 1.43, .11, 0, .19, 1.03, .054);
  for (let i = 0; i < 8; i++) block(root, 0x16252f, .115, .025, .81, -.91 + .26*i, 1.2, -.13, .012);
  for (let i = 0; i < 6; i++) block(root, 0x172228, .064, .21, .025, -.3 + i*.13, -.87, 1.002);
  const lamp = new T.MeshBasicMaterial({color: 0x70ffd0});
  disc(root, lamp, .068, .035, -1.16, -.86, 1.01);
  disc(root, 0x202836, .21, .18, 1.09, -.86, 1.05);
  const needle = block(root, paper, .041, .26, .021, 1.09, -.86, 1.15);
  const bars = group(root), sessions = group(root);
  const mint = new T.MeshBasicMaterial({ color: 0x58ffc9 });
  const lime = new T.MeshBasicMaterial({ color: 0xc6ff84 });
  for (let i = 0; i < 15; i++) {
    const h = .24 + .53*(1 + Math.sin(1.47*i)*.55 + Math.sin(.7*i)*.45);
    block(bars, i % 5 === 2 ? lime : mint, .112, h, .012, (i-7)*.164, -.41+h/2, 1.095);
  }
  for (const [i, w] of [1.48, 1.91, .78, 1.19].entries()) {
    disc(sessions, lime, .075, .012, -1.09, .66-i*.31, 1.095);
    block(sessions, i === 1 ? lime : mint, w, .14, .012, -.86+w/2, .66-i*.31, 1.095);
  }
  return (t) => {
    root.rotation.set(.32 + .12*Math.sin(t*Math.PI), -.46 + .66*t, .08);
    bars.visible = t < .5;
    sessions.visible = !bars.visible;
    const screen = bars.visible ? bars : sessions;
    screen.scale.y = Math.abs(2*t-1);
    screen.position.y = .19 * (1 - screen.scale.y);
    needle.rotation.z = 1.18 - 2.4*t;
  };
}

function dossier(root) {
  block(root, 0xc67e33, 3.19, 2.31, .13, 0, -.2, -.34, .065);
  block(root, 0xe6a342, 1.23, .44, .13, -.91, 1, -.34, .065);
  block(root, ink, .69, .053, .013, -.98, 1.1, -.267);
  const notes = [0x548cad, 0xe16b48, 0x379887].map((color,i) => {
    const sheet = group(root, 0, 0, -.2 + .146*i);
    block(sheet, paper, 2.49, 2.13, .064, 0, 0, 0, .032);
    block(sheet, color, .59, .24, .068, .88, .99, 0, .034);
    block(sheet, color, .41, .41, .01, -.83, .58, .04);
    for (let j=0; j<3; j++) block(sheet, ink, 1.28-j*.18, .054, .01, .19-j*.09, .74-.16*j, .04);
    return sheet;
  });
  const flap = group(root, 0, -1.35, .28);
  block(flap, 0xf2ad46, 3.22, 2.04, .14, 0, 1.02, 0, .07);
  block(flap, 0xffce69, 3.04, .063, .023, 0, 1.915, .07);
  block(flap, paper, 1.21, .5, .033, -.75, 1.47, .081, .016);
  for (let i=0; i<11; i++) block(flap, ink, i%3 ? .039 : .081, .268, .012, -1.19+i*.085, 1.47, .104);
  block(flap, 0x8b452b, .094, 1.97, .03, 1.02, 1.02, .088);
  disc(flap, 0xa5482b, .239, .08, 1.02, .85, .118);
  disc(flap, brass, .093, .082, 1.02, .85, .164);
  return (t) => {
    root.rotation.set(.22 + .09*t, -.44 + .17*t, -.13 + .17*t);
    root.position.y = -.32*t;
    flap.rotation.x = .12 + .64*t;
    notes.forEach((sheet,i) => {
      sheet.rotation.z = (1-i)*(.055+.36*t);
      sheet.position.x = (i-1)*(.12+.34*t);
      sheet.position.y = (i===1 ? 1.04 : .63)*t;
    });
  };
}

// Project the sixteen corners of a rotating 4D cube into three dimensions.
function uberfetch(root) {
  const joint = new T.SphereGeometry(.073, 12, 8);
  const node = new T.MeshBasicMaterial({ color: 0xffefbd });
  const points = Array.from({length:16}, () => mesh(root, joint, node, 0, 0, 0).position);
  const rod = new T.CylinderGeometry(.029, .029, 1, 8);
  const up = new T.Vector3(0,1,0), axis = new T.Vector3();
  const wires = [0xff6540, 0xffae64, 0xff8792].map(color => new T.MeshBasicMaterial({color}));
  const edges = [];
  for (let i=0; i<16; i++) {
    for (let bit=1; bit<=8; bit*=2) {
      if (i & bit) continue;
      const color = wires[bit===8 ? 2 : i>>3];
      edges.push({ a:points[i], b:points[i|bit], bar:mesh(root, rod, color, 0, 0, 0) });
    }
  }
  return (t) => {
    const angle = t*Math.PI;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    root.rotation.set(.39+.44*t, -.61+1.45*t, .21-.53*t);
    points.forEach((point,i) => {
      const x = i&1 ? 1 : -1, w = i&8 ? 1 : -1;
      const depth = 2.8 - (w*cos + x*sin);
      point.set(x*cos - w*sin, i&2 ? 1 : -1, i&4 ? 1 : -1).multiplyScalar(2.01/depth);
    });
    for (const {a,b,bar} of edges) {
      bar.position.lerpVectors(a,b,.5);
      axis.subVectors(a,b);
      bar.scale.y = axis.length();
      bar.quaternion.setFromUnitVectors(up,axis.normalize());
    }
  };
}

function vesper(root) {
  const gold = new T.MeshPhongMaterial({ color: 0xeeb758, specular: 0xffe9aa, shininess: 16 });
  const outer = group(root), inner = group(root), orbit = group(root);
  ring(outer,gold,1.63,.069);
  ring(outer,brass,1.49,.021);
  ring(inner,gold,1.34,.061);
  ring(orbit,brass,1.25,.045);
  for (let i=0;i<36;i++) {
    const a = tau*i/36;
    block(outer,gold,.034,i%3 ? .089 : .216,.047,1.53*Math.sin(a),1.53*Math.cos(a),.036).rotation.z=-a;
  }
  const star = group(root);
  for (let i=0;i<8;i++) {
    const spike = group(star);
    spike.rotation.z = i*tau/8;
    const length = i % 2 ? .48 : .85;
    mesh(spike, new T.ConeGeometry(.125,length,4),gold,0,.27+length/2,0);
  }
  mesh(star, new T.OctahedronGeometry(.48),0x30ceab,0,0,.1);
  mesh(orbit, new T.SphereGeometry(.14,16,10),0xfff2bb,1.25,0,0);
  mesh(orbit, new T.SphereGeometry(.105,16,10),0xf0694e,-1.25,0,0);
  return (t) => {
    outer.rotation.set(.46*(1-t),-.52*(1-t),.37+Math.PI*t);
    inner.rotation.set(-.68*(1-t),.64*(1-t)+tau*t,0);
    orbit.rotation.set(1.28*(1-t),0,-.53+tau*t);
    star.rotation.set(.23*(1-t),.34*(1-t),-.28*(1-t)+t*Math.PI);
  };
}

export const toys = { microtome, toph, dossier, uberfetch, vesper };

// A cube cut out of a Mumbai local station: basalt, sea, a train, and a duck who fishes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, surface, waterTop, waterSide } from './shading.js';
import SIGN from './sign.json';

const FLOOR = -3.3, HALF = 5, TAU = Math.PI * 2;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + (b - a) * rnd();
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

export function buildStation() {
  seed = 7;
  const root = new THREE.Group(), solids = [], bake = [], tick = [];
  const solid = (x0, x1, y0, y1, z0, z1) => solids.push([x0, x1, y0, y1, z0, z1]);

  // ---- helpers
  const tint = (g, color, vary = 0) => {
    g = g.index ? g.toNonIndexed() : g;
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3), k = 1 + R(-vary, vary);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
  };
  const box = (x0, x1, y0, y1, z0, z1, color, r = .03, vary = .05) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d, Math.ceil(w / .5), Math.ceil(h / .5), Math.ceil(d / .5));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return tint(g, color, vary);
  };
  const add = (geos, mat, { cast = true, receive = true, ao = true, parent = root } = {}) => {
    const m = new THREE.Mesh(Array.isArray(geos) ? mergeGeometries(geos) : geos, mat);
    m.castShadow = cast; m.receiveShadow = receive; parent.add(m); if (ao) bake.push(m); return m;
  };

  // ---- basalt: stacks of worn blocks, flush where the cube is cut
  const rock = [], turf = [], tops = [];
  const BAS = ['#5d5650', '#6a6057', '#524d4a', '#746759', '#5a5552', '#665a4e'];
  const column = (x0, x1, z0, z1, top, { grass = true, low = FLOOR } = {}) => {
    solid(x0, x1, low, top, z0, z1);
    let y = low; const g = .012;
    while (y < top - .02) {
      let h = Math.min(R(.55, 1.25), top - y); if (top - y - h < .3) h = top - y;
      const j = () => R(0, .07), cut = (v) => Math.abs(Math.abs(v) - HALF) < .01;
      const a0 = cut(x0) ? 0 : j(), a1 = cut(x1) ? 0 : j(), b0 = cut(z0) ? 0 : j(), b1 = cut(z1) ? 0 : j();
      const split = (x1 - x0 > .8 && rnd() < .42), mid = x0 + (x1 - x0) * R(.4, .6);
      for (const [p, q] of split ? [[x0, mid], [mid, x1]] : [[x0, x1]])
        rock.push(box(p + g + (p === x0 ? a0 : 0), q - g - (q === x1 ? a1 : 0), y + g, y + h - g, z0 + g + b0, z1 - g - b1, BAS[Math.floor(rnd() * BAS.length)], .07, .12));
      y += h;
    }
    if (grass && top > .3) {
      const s = new RoundedBoxGeometry(x1 - x0 + .05, .2, z1 - z0 + .05, 3, .09); const p = s.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) - .11 * (Math.sin(p.getX(i) * 9 + x0 * 5) * Math.sin(p.getZ(i) * 8 + z0 * 7) + .6));
      s.translate((x0 + x1) / 2, top + .02, (z0 + z1) / 2); s.computeVertexNormals(); clampToCube(s);
      turf.push(tint(s, rnd() < .5 ? '#6f9a2c' : '#7da634', .1)); tops.push([x0, x1, z0, z1, top + .1]);
    }
  };
  const clampToCube = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, clamp(p.getX(i), -HALF, HALF), p.getY(i), clamp(p.getZ(i), -HALF, HALF)); };

  const DECK = 1.8, PLAT = 2.15, HILL = 3.85;
  // left bank steps down into the sea
  [[2.7, 1.9], [1.95, 1.05], [1.25, .42], [.55, -.45], [-.35, -1.3], [-1.25, -2.1]].forEach(([a, b], i) => {
    const z = -.7 + i * .95; column(-5, -4.02, z, z + .95, a); column(-4.02, -3.1, z, z + .95, b);
  });
  // right bank, outside the stairs
  [3.3, 2.45, 1.6, .85, .1, -.9].forEach((a, i) => { const z = -.7 + i * .95; column(4.02, 5, z, z + .95, a); });
  column(3.1, 4.02, 3.1, 4.05, -.5); column(3.1, 4.02, 4.05, 5, -1.6); column(2.2, 3.1, 3.6, 5, -2.2); column(-3.1, -2.2, 3.5, 5, -2.5);
  // headlands the train runs through
  for (const [x0, x1, s] of [[-5, -3.1, -1], [3.1, 5, 1]]) {
    const m = (x0 + x1) / 2, h = s < 0 ? 3.6 : HILL;
    column(x0, m, -1.0, -.7, h); column(m, x1, -1.0, -.7, h - (s < 0 ? .25 : 0));
    column(x0, m, -2.6, -2.35, h); column(m, x1, -2.6, -2.35, h);
    column(x0, m, -2.35, -1.0, h, { low: 3.2 }); column(m, x1, -2.35, -1.0, h - (s < 0 ? .25 : 0), { low: 3.2 });
    column(x0, x1, -2.35, -1.0, DECK, { grass: false });
    if (s > 0) column(4.75, 5, -2.35, -1.0, h, { low: DECK });
  }
  // back wall and hill
  for (let x = -5; x < 1.3; x += 1.05) column(x, Math.min(x + 1.05, 1.3), -5, -3.5, PLAT - .1, { grass: false });
  column(1.3, 2.3, -5, -3.6, 2.7); column(2.3, 3.1, -5, -3.6, 3.35);
  column(3.1, 4.05, -5, -3.8, HILL); column(4.05, 5, -5, -3.8, HILL); column(3.1, 4.05, -3.8, -2.6, HILL); column(4.05, 5, -3.8, -2.6, HILL);

  // ---- seabed, with its section showing on the two cut faces
  const bed = (x, z) => -2.75 + .32 * Math.sin(x * .9 + 1) * Math.cos(z * .8) + .16 * Math.sin(x * 2.3 + z * 1.7) - .25 * smooth(2, 5, z + x * .5);
  { const N = 70, p = [], q = (x, z, y) => p.push(x, y, z), s = 10 / N;
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const x = -5 + i * s, z = -5 + k * s, X = x + s, Z = z + s;
      q(x, z, bed(x, z)); q(x, Z, bed(x, Z)); q(X, z, bed(X, z)); q(X, z, bed(X, z)); q(x, Z, bed(x, Z)); q(X, Z, bed(X, Z)); }
    for (let i = 0; i < N; i++) { const a = -5 + i * s, b = a + s;
      q(a, 5, FLOOR); q(b, 5, FLOOR); q(a, 5, bed(a, 5)); q(b, 5, FLOOR); q(b, 5, bed(b, 5)); q(a, 5, bed(a, 5));
      q(5, b, FLOOR); q(5, a, FLOOR); q(5, b, bed(5, b)); q(5, a, FLOOR); q(5, a, bed(5, a)); q(5, b, bed(5, b)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    add(tint(g, '#b49a72'), surface({ vertexColors: true }, { grain: .9, bump: .8, scale: .9 }), { cast: false });
    for (let i = 0; i < 26; i++) { const r = R(.09, .3), x = R(-3, 4.6), z = R(-.3, 4.6), s2 = new THREE.IcosahedronGeometry(r, 2); s2.scale(1, R(.5, .8), R(.8, 1.2)); s2.translate(x, bed(x, z) + r * .2, z); rock.push(tint(s2, BAS[i % 6], .15)); }
    solid(-5, 5, FLOOR - 1, FLOOR, -5, 5);
  }

  // ---- viaduct with three arches
  { const s = new THREE.Shape(), y0 = FLOOR, sp = .35, w = 1.62, gap = (6.2 - 3 * w) / 4; s.moveTo(-3.1, y0);
    for (let i = 0; i < 3; i++) { const x = -3.1 + gap + i * (w + gap); s.lineTo(x, y0); s.lineTo(x, sp); s.absarc(x + w / 2, sp, w / 2, Math.PI, 0, true); s.lineTo(x + w, y0); }
    s.lineTo(3.1, y0); s.lineTo(3.1, DECK); s.lineTo(-3.1, DECK); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: false, curveSegments: 18 }); g.translate(0, 0, -2.55);
    const brick = surface({ vertexColors: true }, { grain: .8, bump: .5, extra: `
      {vec3 b=vWp;float side=step(.5,abs(normalize(cross(dFdx(vWp),dFdy(vWp))).z));vec2 q=vec2(b.x,b.y)*vec2(3.2,5.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);
      float j=smoothstep(.40,.485,max(f.x*1.02,f.y));diffuseColor.rgb*=mix(1.,mix(.84+.32*h31(vec3(floor(q),1.)),.55,j),side);}` });
    add(tint(g, '#a88a68'), brick);
    const ring = []; for (let i = 0; i < 3; i++) { const cx = -3.1 + gap + i * (w + gap) + w / 2; solid(cx - w / 2 - gap, cx - w / 2, FLOOR, DECK, -2.55, -.75);
      for (let k = 0; k < 13; k++) { const a = Math.PI * (k + .5) / 13, b = new RoundedBoxGeometry(.2, .2, 1.94, 1, .02); b.rotateZ(a); b.translate(cx + Math.cos(a) * (w / 2 + .1), sp + Math.sin(a) * (w / 2 + .1), -1.65); ring.push(tint(b, '#c9b08a', .1)); } }
    solid(3.1 - gap, 3.1, FLOOR, DECK, -2.55, -.75); solid(-3.1, 3.1, 1.3, DECK, -2.55, -.75);
    ring.push(box(-3.1, 3.1, DECK - .02, DECK + .1, -.86, -.68, '#c9b08a', .02)); rock.push(box(-3.1, 3.1, DECK - .05, DECK + .06, -2.4, -.86, '#6b6058', .02));
    for (let x = -3.1; x < 3; x += .775) { ring.push(box(x + .02, x + .1, DECK + .1, DECK + .42, -.81, -.73, '#c9b08a', .015)); }
    ring.push(box(-3.1, 3.1, DECK + .38, DECK + .44, -.82, -.72, '#c9b08a', .015));
    add(ring, surface({ vertexColors: true }, { grain: .7, bump: .4 }));
    for (let z = -5; z < -2.55; z += 5) solid(-3.1, 3.1, FLOOR, 1.9, -3.5, -2.55);
    rock.push(box(-3.1, 3.1, FLOOR, 1.2, -3.5, -2.56, '#4c4743', .02));
  }

  // ---- track, platform, canopy
  const metal = [], conc = [], wood = [], white = [];
  for (let x = -5; x < 5; x += .26) wood.push(box(x, x + .13, DECK + .05, DECK + .1, -2.15, -1.05, '#54453a', .01, .2));
  for (const z of [-1.9, -1.3]) metal.push(box(-5, 5, DECK + .1, DECK + .16, z - .025, z + .025, '#9aa0a8', 0));
  conc.push(box(-3.1, 3.1, 1.2, PLAT, -3.52, -2.42, '#b8b0a2', .02)); solid(-3.1, 3.1, 1.2, PLAT, -3.52, -2.42);
  conc.push(box(-3.1, 3.1, PLAT, PLAT + .02, -2.52, -2.42, '#f2c21a', 0));
  { const zig = new THREE.Shape(), n = 14, x0 = -3.0, x1 = -.3, w = (x1 - x0) / n; zig.moveTo(x0, 0); zig.lineTo(x1, 0);
    for (let i = n; i > 0; i--) { zig.lineTo(x0 + (i - .5) * w, -.2); zig.lineTo(x0 + (i - 1) * w, -.07); } zig.closePath();
    const g = new THREE.ExtrudeGeometry(zig, { depth: .03, bevelEnabled: false }); g.translate(0, 3.52, -2.3); white.push(tint(g, '#f4efe2'));
    const roof = box(-3.02, -.28, 0, .05, -.62, .62, '#8d4a35', .02), p = roof.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .012 * Math.sin(p.getX(i) * 42)); roof.rotateX(-.09); roof.translate(0, 3.56, -2.88); metal.push(roof); solid(-3, -.3, 3.5, 3.65, -3.5, -2.3);
    for (const x of [-2.75, -1.6, -.45]) { metal.push(box(x - .035, x + .035, PLAT, 3.6, -2.95, -2.88, '#2f5d50', .01)); metal.push(box(x - .02, x + .02, 3.36, 3.4, -3.3, -2.4, '#2f5d50', 0)); }
    for (const x of [-2.2, -1.02]) { wood.push(box(x - .28, x + .28, PLAT + .17, PLAT + .21, -3.3, -3.1, '#8a5a34', .01)); metal.push(box(x - .22, x - .19, PLAT, PLAT + .17, -3.28, -3.12, '#333a40', 0), box(x + .19, x + .22, PLAT, PLAT + .17, -3.28, -3.12, '#333a40', 0)); }
  }
  // overhead line
  for (const x of [-3.0, -.12]) { metal.push(box(x - .03, x + .03, PLAT, 4.25, -2.36, -2.3, '#6d747c', .01), box(x - .02, x + .02, 4.02, 4.06, -2.33, -1.5, '#6d747c', 0)); }
  metal.push(box(-3.1, 3.1, 3.93, 3.945, -1.607, -1.593, '#3a3f45', 0), box(-3.1, 3.1, 4.04, 4.05, -1.605, -1.595, '#3a3f45', 0));

  // the station sign
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 420; const g = c.getContext('2d');
    g.fillStyle = '#15130c'; g.fillRect(0, 0, 1024, 420); g.fillStyle = '#ffd21a'; g.fillRect(14, 14, 996, 392); g.strokeStyle = '#15130c'; g.lineWidth = 7; g.strokeRect(34, 34, 956, 352); g.fillStyle = '#15130c';
    const put = (d, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.fill(new Path2D(d)); g.restore(); };
    let k = .165; put(SIGN.mr.d, 512 - SIGN.mr.w * k / 2, 172, k); k = .142; for (const [x, d] of SIGN.en.g) put(d, 512 - SIGN.en.w * k / 2 + x * k, 332, k);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const face = new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.62, 1.07, .07), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? face : new THREE.MeshStandardMaterial({ color: '#15130c' })));
    b.position.set(1.42, 4.0, -2.72); b.castShadow = true; root.add(b); tick.push((l, n) => { face.emissiveIntensity = n * .42; });
    for (const x of [.42, 2.42]) metal.push(box(x - .04, x + .04, PLAT, 4.5, -2.83, -2.77, '#3c434b', .01)); }

  // ---- towers behind the platform
  { const PAINT = ['#e9d9b8', '#d98f78', '#a9c6bd', '#f0e6d2', '#b9c3d6'];
    [[-4.4, 2.35, 1.05], [-3.25, 3.4, 1.0], [-2.1, 2.55, 1.05], [-.95, 3.95, 1.05], [.2, 2.9, 1.0]].forEach(([x, h, w], i) => {
      const y0 = PLAT - .1, z0 = -4.95, d = 1.1 - (i % 2) * .12, col = PAINT[i], c = document.createElement('canvas'), e = document.createElement('canvas');
      const cols = 4, rows = Math.round(h / .34); c.width = e.width = 128; c.height = e.height = rows * 32; const a = c.getContext('2d'), b = e.getContext('2d');
      a.fillStyle = col; a.fillRect(0, 0, 128, c.height); b.fillStyle = '#000'; b.fillRect(0, 0, 128, c.height);
      for (let r = 0; r < rows; r++) { a.fillStyle = 'rgba(0,0,0,.10)'; a.fillRect(0, r * 32, 128, 3); for (let k = 0; k < cols; k++) { const lit = rnd() < .62; a.fillStyle = '#31465a'; a.fillRect(k * 32 + 8, r * 32 + 9, 16, 16); a.fillStyle = 'rgba(255,255,255,.35)'; a.fillRect(k * 32 + 8, r * 32 + 9, 16, 4); if (lit) { b.fillStyle = ['#ffc766', '#ffdb94', '#ffb24d'][k % 3]; b.fillRect(k * 32 + 8, r * 32 + 9, 16, 16); } } }
      const T = [c, e].map(q => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
      const m = new THREE.MeshStandardMaterial({ map: T[0], emissiveMap: T[1], emissive: '#ffffff', emissiveIntensity: 0, roughness: .85 }), top = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).multiplyScalar(.8), roughness: .9 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [m, m, top, top, m, m]); mesh.position.set(x + .1, y0 + h / 2, z0 + d / 2); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh); tick.push((l, n) => { m.emissiveIntensity = n * 1.5; });
      solid(x + .1 - w / 2, x + .1 + w / 2, y0, y0 + h, z0, z0 + d);
      for (let r = 1; r < rows; r++) { const yy = y0 + r * h / rows; conc.push(box(x + .1 - w / 2, x + .1 + w / 2 + .035, yy - .018, yy + .018, z0 + .02, z0 + d + .035, col, 0, .02)); if (rnd() < .5) { const ax = x + .1 + R(-.35, .3); white.push(box(ax, ax + .13, yy + .03, yy + .12, z0 + d, z0 + d + .08, '#dcdcd6', .01)); } }
      const ty = y0 + h, cx = x + .1, cz = z0 + d / 2; conc.push(box(cx - w / 2 - .03, cx + w / 2 + .03, ty - .02, ty + .07, z0, z0 + d + .03, col, .02));
      if (i % 2) { conc.push(box(cx - .3, cx + .3, ty + .05, ty + .3, cz - .3, cz + .3, col, .03), box(cx - .17, cx + .17, ty + .28, ty + .5, cz - .17, cz + .17, col, .03)); metal.push(box(cx - .012, cx + .012, ty + .5, ty + .95, cz - .012, cz + .012, '#555b62', 0)); }
      else { const tank = new THREE.CylinderGeometry(.17, .17, .26, 20); tank.translate(cx + .15, ty + .3, cz); metal.push(tint(tank, '#23272c')); for (const [p, q] of [[.05, -.1], [.25, -.1], [.05, .1], [.25, .1]]) metal.push(box(cx + p - .012, cx + p + .012, ty + .05, ty + .18, cz + q - .012, cz + q + .012, '#4b4f55', 0)); }
    }); }

  // ---- bungalow on the hill
  { const x0 = 3.35, x1 = 4.7, z0 = -4.35, z1 = -3.2, y = HILL + .06, h = .82; white.push(box(x0, x1, y, y + h, z0, z1, '#f3ead8', .02)); solid(x0, x1, y, y + h, z0, z1);
    const tile = surface({ vertexColors: true, side: THREE.DoubleSide }, { grain: .6, bump: .3, extra: `{float rz=abs(sin(vWp.x*26.));float ry=fract(vWp.y*9.);diffuseColor.rgb*=.72+.34*rz-.18*smoothstep(.75,1.,ry);}` });
    const xm0 = x0 - .16, xm1 = x1 + .16, zc = (z0 + z1) / 2, e = y + h - .05, p = y + h + .62, zf = z1 + .2, zb = z0 - .2, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([xm0, e, zf, xm1, e, zf, xm0, p, zc, xm1, e, zf, xm1, p, zc, xm0, p, zc, xm1, e, zb, xm0, e, zb, xm1, p, zc, xm0, e, zb, xm0, p, zc, xm1, p, zc], 3)); g.computeVertexNormals(); add(tint(g, '#b8512f'), tile);
    const gable = new THREE.BufferGeometry(); gable.setAttribute('position', new THREE.Float32BufferAttribute([x1, y + h - .02, z1, x1, y + h - .02, z0, x1, p - .06, zc, x0, y + h - .02, z0, x0, y + h - .02, z1, x0, p - .06, zc], 3)); gable.computeVertexNormals(); white.push(tint(gable, '#f3ead8'));
    wood.push(box(3.9, 4.15, y, y + .55, z1 - .01, z1 + .03, '#256d5b', .01)); const glow = new THREE.MeshStandardMaterial({ color: '#3a5062', emissive: '#ffb648', emissiveIntensity: 0, roughness: .3 }); tick.push((l, n) => { glow.emissiveIntensity = n * 2.1; });
    const win = (x, yy, z, w, hh, side) => { const m = new THREE.Mesh(new THREE.BoxGeometry(side ? .02 : w, hh, side ? w : .02), glow); m.position.set(x, yy, z); root.add(m); const s = .09;
      for (const q of [-1, 1]) wood.push(side ? box(x - .005, x + .03, yy - hh / 2, yy + hh / 2, z + q * (w / 2 + s / 2) - s / 2, z + q * (w / 2 + s / 2) + s / 2, '#256d5b', .005) : box(x + q * (w / 2 + s / 2) - s / 2, x + q * (w / 2 + s / 2) + s / 2, yy - hh / 2, yy + hh / 2, z - .005, z + .03, '#256d5b', .005)); };
    win(3.62, y + .42, z1 + .005, .2, .28); win(4.43, y + .42, z1 + .005, .2, .28); win(x1 + .005, y + .42, -3.55, .22, .28, 1); win(x1 + .005, y + .42, -4.0, .22, .28, 1);
    white.push(box(4.35, 4.52, p - .25, p + .16, zc - .28, zc - .1, '#e8dcc6', .02)); }

  // ---- stairs down to the jetty
  { const n = 15, z0 = -.68, dz = .25, y0 = HILL - .08, dy = (y0 - .42) / (n - 1);
    for (let i = 0; i < n; i++) { const y = y0 - i * dy, z = z0 + i * dz; rock.push(box(3.14, 4.0, Math.max(FLOOR, y - .55), y, z, z + dz + .02, i % 2 ? '#9a8a74' : '#a79780', .03, .08)); solid(3.12, 4.02, FLOOR, y, z, z + dz); }
    rock.push(box(3.12, 3.9, FLOOR, -.2, -.68, 3.06, '#544e4a', .05)); }
  for (let x = 1.55; x < 3.6; x += .19) wood.push(box(x, x + .165, .34, .4, 2.36, 3.06, ['#9b7650', '#8c6843', '#a98259'][Math.floor(rnd() * 3)], .01, .08));
  solid(1.55, 3.6, .3, .4, 2.36, 3.06); wood.push(box(1.55, 3.5, .26, .34, 2.44, 2.5, '#6d5236', 0), box(1.55, 3.5, .26, .34, 2.92, 2.98, '#6d5236', 0));
  for (const [x, z] of [[1.66, 2.4], [1.66, 3.02], [2.6, 2.4], [2.6, 3.02]]) { const p = new THREE.CylinderGeometry(.055, .06, 3.5, 10); p.translate(x, -1.1, z); wood.push(tint(p, '#6d5236', .1)); }

  // ---- palms
  const leaf = [], palm = (x, y, z, h, lean, ph) => {
    const pts = [0, .35, .7, 1].map(k => new THREE.Vector3(x + lean * k * k, y + h * k, z + lean * .4 * k * k)), tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, .055, 7), p = tube.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - y) / h, c = pts[0].clone().lerp(pts[3], k); c.x = x + lean * k * k; c.z = z + lean * .4 * k * k; const s = 1.25 - .5 * k + .1 * Math.sin(k * 60); p.setX(i, c.x + (p.getX(i) - c.x) * s); p.setZ(i, c.z + (p.getZ(i) - c.z) * s); } tube.computeVertexNormals(); wood.push(tint(tube, '#8d7350', .08));
    const top = pts[3], v = [];
    for (let f = 0; f < 11; f++) { const a = ph + f / 11 * TAU + R(-.15, .15), L = R(.75, 1.0), up = R(.15, .5), dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), sd = new THREE.Vector3(-dir.z, 0, dir.x), at = k => top.clone().addScaledVector(dir, L * k).add(new THREE.Vector3(0, up * Math.sin(k * 2.2) * .8 - k * k * .62, 0));
      for (let k = .08; k < 1; k += .06) { const q = at(k), n = at(k + .05), l = .3 * Math.sin(Math.PI * Math.min(1, k * .85 + .12)); for (const s of [-1, 1]) { const tip = q.clone().addScaledVector(sd, s * l).addScaledVector(dir, l * .55).add(new THREE.Vector3(0, -l * .5, 0)); v.push(...q.toArray(), ...n.toArray(), ...tip.toArray()); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); leaf.push(tint(g, '#4f8a2e', .15)); };
  palm(-4.45, 3.6, -1.5, 1.7, .35, 0); palm(-3.65, 3.3, -2.1, 1.25, -.3, 1); palm(4.62, HILL, -1.35, 1.25, .12, 2); palm(-4.6, 1.95, .8, 1.15, .3, .5);

  // ---- grass and flowers
  { const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-.014, 0, 0, .014, 0, 0, .004, .6, .05, .014, 0, 0, .02, .55, .04, .004, .6, .05, -.014, 0, .01, .0, 1, .16, .012, 0, .01], 3)); blade.computeVertexNormals();
    const area = tops.map(t => (t[1] - t[0]) * (t[3] - t[2])), sum = area.reduce((a, b) => a + b), N = 7000, m = new THREE.InstancedMesh(blade, surface({ side: THREE.DoubleSide, roughness: 1 }, { grain: .25, bump: 0 }), N), o = new THREE.Object3D(), c = new THREE.Color(), base = []; let i = 0;
    tops.forEach((t, j) => { const n = Math.round(N * area[j] / sum); for (let k = 0; k < n && i < N; k++, i++) { const edge = rnd() < .45, x = edge ? (rnd() < .5 ? R(t[0], t[0] + .1) : R(t[1] - .1, t[1])) : R(t[0], t[1]), z = R(t[2], t[3]); o.position.set(clamp(x, -4.97, 4.97), t[4] - .02, clamp(z, -4.97, 4.97)); o.rotation.set(R(-.3, .3), R(0, TAU), R(-.3, .3)); const s = R(.09, .26); o.scale.set(1.3, s, 1.3); o.updateMatrix(); m.setMatrixAt(i, o.matrix); c.set(['#7fae33', '#96bf3f', '#5f8f28', '#a9c94a', '#b9c65a'][Math.floor(rnd() * 5)]).multiplyScalar(R(.8, 1.1)); m.setColorAt(i, c); } });
    m.count = i; m.castShadow = false; m.receiveShadow = true; root.add(m);
    const F = 150, f = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.03, 1), new THREE.MeshStandardMaterial({ roughness: .7 }), F); for (let k = 0; k < F; k++) { const t = tops[Math.floor(rnd() * tops.length)]; o.position.set(R(t[0] + .05, t[1] - .05), t[4] + R(.08, .2), R(t[2] + .05, t[3] - .05)); o.rotation.set(0, 0, 0); o.scale.setScalar(R(.6, 1.2)); o.updateMatrix(); f.setMatrixAt(k, o.matrix); f.setColorAt(k, c.set(['#ffffff', '#ff7eb0', '#ffd75e', '#ff8a5c'][k % 4])); } root.add(f); }
  // bougainvillea and shrubs
  const shrub = (x, y, z, r, a, b) => { for (let i = 0; i < 90; i++) { const u = R(-1, 1), t = R(0, TAU), s = Math.sqrt(1 - u * u), g = new THREE.TetrahedronGeometry(R(.05, .1), 0); g.rotateX(R(0, 3)); g.rotateY(R(0, 3)); g.translate(x + r * s * Math.cos(t), y + r * .75 * Math.abs(u), z + r * s * Math.sin(t)); clampToCube(g); g.computeVertexNormals(); leaf.push(tint(g, rnd() < .5 ? a : b, .15)); } };
  shrub(3.35, HILL + .1, -2.85, .24, '#d6417f', '#e86aa0'); shrub(4.75, HILL + .1, -2.7, .2, '#55842a', '#6c9c38'); shrub(1.75, 2.8, -4.1, .3, '#4e7d2a', '#6c9c38'); shrub(2.7, 3.45, -4.2, .28, '#d6417f', '#5b8a2e'); shrub(-4.5, 2.8, -.3, .22, '#4e7d2a', '#7da634'); shrub(4.6, 1.7, 1.6, .2, '#d6417f', '#6c9c38'); shrub(-3.6, 2.0, -.2, .18, '#e86aa0', '#6c9c38');

  add(rock, surface({ vertexColors: true }, { grain: 1, bump: 1 })); add(turf, surface({ vertexColors: true, roughness: 1 }, { grain: .8, bump: .9, scale: 1.6 }));
  add(conc, surface({ vertexColors: true }, { grain: .35, bump: .15 })); add(white, surface({ vertexColors: true }, { grain: .22, bump: .1 }));
  add(wood, surface({ vertexColors: true }, { grain: .7, bump: .25, scale: 1.5 })); add(metal, surface({ vertexColors: true, roughness: .55, metalness: .15 }, { grain: .3, bump: 0 }), { cast: true });
  add(leaf, surface({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }, { grain: .3, bump: 0 }));

  // ---- occupancy grid: contact shading and distance to shore
  const N = 84, H = 92, S = 10 / N, occ = new Uint8Array(N * N * H), at = (x, y, z) => { const i = Math.floor((x + 5) / S), j = Math.floor((y + 3.4) / S), k = Math.floor((z + 5) / S); return i < 0 || k < 0 || j < 0 || i >= N || k >= N || j >= H ? 0 : occ[(j * N + k) * N + i]; };
  for (const [a, b, c, d, e, f] of solids) for (let j = Math.max(0, Math.ceil((c + 3.4) / S - .5)); j < Math.min(H, (d + 3.4) / S - .5); j++) for (let k = Math.max(0, Math.ceil((e + 5) / S - .5)); k < Math.min(N, (f + 5) / S - .5); k++) for (let i = Math.max(0, Math.ceil((a + 5) / S - .5)); i < Math.min(N, (b + 5) / S - .5); i++) occ[(j * N + k) * N + i] = 1;
  const rays = []; for (let i = 0; i < 26; i++) { const u = 1 - (i + .5) / 13, r = Math.sqrt(1 - u * u), a = i * 2.39996; rays.push([r * Math.cos(a), u, r * Math.sin(a)]); }
  for (const mesh of bake) { const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal, c = mesh.geometry.attributes.color, memo = new Map(), wet = new Float32Array(p.count); mesh.geometry.setAttribute('wet', new THREE.BufferAttribute(wet, 1));
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)},${nx.toFixed(1)},${ny.toFixed(1)},${nz.toFixed(1)}`; let ao = memo.get(key);
      if (ao === undefined) { let hit = 0, tot = 0; for (const r of rays) { const w = r[0] * nx + r[1] * ny + r[2] * nz; if (w <= .05) continue; tot += w; for (let s = 1.3; s < 11; s += 1.25) { const q = s * S; if (at(x + nx * S * .8 + r[0] * q, y + ny * S * .8 + r[1] * q, z + nz * S * .8 + r[2] * q)) { hit += w * (1 - s / 13); break; } } } ao = tot ? 1 - hit / tot : 1; memo.set(key, ao); }
      wet[i] = y < .05 && !at(clamp(x + nx * .2, -4.85, 4.85), y + ny * .2, clamp(z + nz * .2, -4.85, 4.85)) ? 1 : 0;
      const k = .24 + .76 * Math.pow(ao, 1.15); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }
  const D = 200, dist = new Float32Array(D * D).fill(9), cell = 10 / D;
  for (let k = 0; k < D; k++) for (let i = 0; i < D; i++) { const x = -5 + (i + .5) * cell, z = -5 + (k + .5) * cell; if (solids.some(b => x > b[0] && x < b[1] && z > b[4] && z < b[5] && b[2] < -.1 && b[3] > -.12)) dist[k * D + i] = 0; }
  for (const dirn of [1, -1]) for (let a = 0; a < D; a++) for (let b = 0; b < D; b++) { const k = dirn > 0 ? a : D - 1 - a, i = dirn > 0 ? b : D - 1 - b, id = k * D + i; for (const [dk, di, w] of [[-dirn, 0, 1], [0, -dirn, 1], [-dirn, -dirn, 1.414], [-dirn, dirn, 1.414]]) { const K = k + dk, I = i + di; if (K >= 0 && I >= 0 && K < D && I < D) dist[id] = Math.min(dist[id], dist[K * D + I] + w * cell); } }
  const shore = new THREE.DataTexture(Uint8Array.from(dist, v => clamp(v / 2.5) * 255), D, D, THREE.RedFormat); shore.minFilter = shore.magFilter = THREE.LinearFilter; shore.unpackAlignment = 1; shore.needsUpdate = true;

  // ---- the sea
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), waterTop(shore)); sea.renderOrder = 2; root.add(sea);
  // only draw the cut face of the water where there is water behind it
  const sm = waterSide(), sideGeo = probe => { const v = []; for (let j = 2; j * S < 3.4; j++) for (let i = 0; i < N; i++) { const y0 = j * S - 3.4, u0 = i * S - 5; let open = false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (!probe(clamp(u0 + S * (.5 + a), -4.99, 4.99), Math.max(y0 + S * (.5 + b), -2.75))) open = true;
    if (!open) continue; const y1 = Math.min(0, y0 + S), u1 = u0 + S; v.push(u0, y0, 0, u1, y0, 0, u1, y1, 0, u0, y0, 0, u1, y1, 0, u0, y1, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; };
  const s1 = new THREE.Mesh(sideGeo((u, y) => at(u, y, 4.9)), sm); s1.position.z = HALF - .03; const s2 = new THREE.Mesh(sideGeo((u, y) => at(4.9, y, -u)), sm); s2.rotation.y = Math.PI / 2; s2.position.x = HALF - .03; s1.renderOrder = s2.renderOrder = 1; root.add(s1, s2);

  // ---- the local
  const train = new THREE.Group(), LEN = 3.7, planes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 4.72), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 4.72)];
  { const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = 1024; c.height = e.height = 256; const a = c.getContext('2d'), b = e.getContext('2d');
    a.fillStyle = '#efecf5'; a.fillRect(0, 0, 1024, 256); a.fillStyle = '#7a3e9d'; a.fillRect(0, 158, 1024, 34); a.fillStyle = '#c9a6de'; a.fillRect(0, 196, 1024, 7); a.fillStyle = '#4b4458'; a.fillRect(0, 232, 1024, 24); b.fillStyle = '#000'; b.fillRect(0, 0, 1024, 256);
    for (const x of [150, 470, 790]) { a.fillStyle = '#241f31'; a.fillRect(x, 44, 88, 188); b.fillStyle = '#c98b3a'; b.fillRect(x, 44, 88, 188); a.fillStyle = '#b9b3c6'; a.fillRect(x + 41, 44, 6, 188); }
    for (const x of [26, 86, 262, 326, 390, 582, 646, 710, 902, 962]) { a.fillStyle = '#2d4157'; a.fillRect(x, 58, 44, 62); a.fillStyle = 'rgba(255,255,255,.4)'; for (let k = 1; k < 4; k++) a.fillRect(x, 58 + k * 15, 44, 2); b.fillStyle = '#ffdc96'; b.fillRect(x, 58, 44, 62); }
    const T = [c, e].map(q => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
    const side = new THREE.MeshStandardMaterial({ map: T[0], emissiveMap: T[1], emissive: '#fff', emissiveIntensity: 0, roughness: .42, metalness: .1, clippingPlanes: planes }), plain = col => new THREE.MeshStandardMaterial({ color: col, roughness: .5, clippingPlanes: planes }), shell = plain('#e3dfea'), dark = plain('#2c2836');
    tick.push((l, n) => { side.emissiveIntensity = n * 1.35; });
    for (let i = 0; i < 3; i++) { const x = -i * (LEN + .1), body = new THREE.Mesh(new THREE.BoxGeometry(LEN, 1.0, .94), [shell, shell, shell, dark, side, side]); body.position.set(x, .74, 0); const roof = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, LEN - .02, 20, 1, false, -.86, 1.72).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), plain('#a7a1b5')); roof.position.set(x, .82, 0);
      const roof2 = new THREE.Mesh(new RoundedBoxGeometry(LEN - .1, .16, .8, 2, .07), plain('#a7a1b5')); roof2.position.set(x, 1.27, 0); train.add(body, roof2);
      for (const q of [-1.2, 1.2]) { const u = new THREE.Mesh(new THREE.BoxGeometry(.72, .2, .7), dark); u.position.set(x + q, .14, 0); train.add(u); for (const w of [-.22, .22]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .74, 18).rotateX(Math.PI / 2), dark); k.position.set(x + q + w, .12, 0); train.add(k); } }
      if (i === 1) { const pts = [[0, 1.36], [.25, 1.66], [-.02, 1.98]].map(([p, y]) => new THREE.Vector3(x + p, y, 0)); const pg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 10, .018, 6), dark), bar = new THREE.Mesh(new THREE.BoxGeometry(.05, .02, .6), dark); bar.position.set(x - .02, 1.98, 0); train.add(pg, bar); } }
    const glass = new THREE.Mesh(new RoundedBoxGeometry(.05, .4, .74, 2, .02), plain('#1b2638')), nose = LEN / 2 + .005; glass.position.set(nose, .93, 0); const band = new THREE.Mesh(new THREE.BoxGeometry(.03, .16, .94), plain('#7a3e9d')); band.position.set(nose, .54, 0); train.add(glass, band);
    const lampM = new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#fff0c0', emissiveIntensity: .4, clippingPlanes: planes }); tick.push((l, n) => { lampM.emissiveIntensity = .5 + n * 4; });
    for (const z of [-.3, .3]) { const k = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 10), lampM); k.position.set(nose, .4, z); train.add(k); }
    train.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); train.position.set(0, DECK + .16, -1.6); root.add(train);
    const head = new THREE.PointLight('#ffe6b0', 0, 4, 1.6); head.position.set(nose + .4, .5, 0); train.add(head);
    tick.push((l, n) => { const x = -7.4 + 24.6 * clamp((l - .04) / .82); train.position.x = x; head.intensity = Math.abs(x + nose) < 4.6 ? n * 5 : 0; }); }

  // ---- boat
  const boat = new THREE.Group();
  { const hull = new THREE.BufferGeometry(), v = [], cc = [], SEG = 26, prof = t => { const s = Math.pow(Math.sin(Math.PI * clamp(.06 + t * .94)), .62); return [s * .34 * (t < .5 ? 1 : 1), .16 + .22 * Math.pow(Math.abs(t * 2 - 1), 2.6), -.17 + .2 * Math.pow(Math.abs(t * 2 - 1), 3)]; };
    const put = (p, c) => { v.push(...p); cc.push(...new THREE.Color(c).toArray()); }, quad = (a, b, c, d, col) => { put(a, col); put(b, col); put(c, col); put(a, col); put(c, col); put(d, col); };
    for (let i = 0; i < SEG; i++) { const t0 = i / SEG, t1 = (i + 1) / SEG, A = prof(t0), B = prof(t1), x0 = -.95 + 1.9 * t0, x1 = -.95 + 1.9 * t1; for (const s of [1, -1]) { const lv = (P, k) => [P[0] * (k < 1 ? .45 + .55 * Math.sqrt(k) : 1) * s, P[2] + (P[1] - P[2]) * k]; let prev = 0; for (const [k, col] of [[.34, '#7d2f22'], [.68, '#b8422c'], [.84, '#f0c23a'], [1, '#1f6f8b']]) { const a = lv(A, prev), b = lv(B, prev), c = lv(B, k), d = lv(A, k); s > 0 ? quad([x0, a[1], a[0]], [x1, b[1], b[0]], [x1, c[1], c[0]], [x0, d[1], d[0]], col) : quad([x1, b[1], b[0]], [x0, a[1], a[0]], [x0, d[1], d[0]], [x1, c[1], c[0]], col); prev = k; } }
      quad([x0, A[2] + .1, -A[0] * .7], [x0, A[2] + .1, A[0] * .7], [x1, B[2] + .1, B[0] * .7], [x1, B[2] + .1, -B[0] * .7], '#8a6a47'); }
    hull.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); hull.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); hull.computeVertexNormals(); boat.add(new THREE.Mesh(hull, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .6 })));
    const W = new THREE.MeshStandardMaterial({ color: '#a27a4e', roughness: .8 }); for (const x of [-.4, .1, .5]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.13, .03, .5), W); b.position.set(x, .13, 0); boat.add(b); }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.014, .02, .95, 8), W); mast.position.set(.72, .55, 0); const fl = new THREE.Mesh(new THREE.PlaneGeometry(.34, .2, 8, 1).translate(-.17, 0, 0), new THREE.MeshStandardMaterial({ color: '#ff7a1a', side: THREE.DoubleSide })); fl.position.set(.71, .9, 0); boat.add(mast, fl); const fp = fl.geometry.attributes.position, f0 = fp.array.slice();
    boat.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); boat.rotation.y = .5; boat.position.set(-.35, .02, 1.75); root.add(boat);
    tick.push(l => { const t = l * TAU; boat.position.y = .03 + .028 * Math.sin(t * 2); boat.rotation.z = .035 * Math.sin(t * 2 + 1); boat.rotation.x = .05 * Math.sin(t * 3); boat.rotation.y = .5 + .05 * Math.sin(t); for (let i = 0; i < fp.count; i++) { const x = f0[i * 3]; fp.setZ(i, .05 * x * -3 * Math.sin(t * 8 + x * 16)); } fp.needsUpdate = true; }); }

  // ---- the duck, with rod
  { const d = new THREE.Group(), M = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), Y = M('#f4c63f'), ball = (r, x, y, z, sx, sy, sz, m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 20), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; d.add(o); return o; };
    ball(.2, 0, .17, 0, 1.15, .9, 1, Y); ball(.14, .06, .44, 0, 1, 1.02, 1, Y); ball(.1, -.2, .24, 0, 1.1, .6, .7, Y); ball(.1, .0, .2, .17, 1.2, .8, .45, M('#e9b52f')); ball(.1, .0, .2, -.17, 1.2, .8, .45, M('#e9b52f')); ball(.065, .2, .41, 0, 1.25, .5, 1.15, M('#e8843a', .5)); for (const s of [1, -1]) ball(.021, .165, .49, s * .07, 1, 1, 1, M('#1d1610', .2)); ball(.05, .2, .02, .08, 1.5, .4, 1, M('#e8843a')); ball(.05, .2, .02, -.08, 1.5, .4, 1, M('#e8843a'));
    const st = new THREE.Mesh(new THREE.CylinderGeometry(.01, .012, .1, 6), M('#3d9a4a')); st.position.set(.05, .62, 0); d.add(st); for (const s of [1, -1]) { const l = ball(.055, .05, .68, s * .055, .75, .35, 1.15, M('#43b254', .5)); l.rotation.x = s * -.45; }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.006, .014, 1.35, 6).translate(0, .675, 0), M('#6b4a2a')); rod.position.set(.14, .2, .1); rod.rotation.z = -.95; d.add(rod);
    d.position.set(1.78, .4, 2.72); d.rotation.y = 2.75 + Math.PI * .28; d.scale.setScalar(1.18); root.add(d); d.updateMatrixWorld(true); const tip = rod.localToWorld(new THREE.Vector3(0, 1.35, 0)), lineG = new THREE.CylinderGeometry(.004, .004, 1, 4), line = new THREE.Mesh(lineG, M('#e8eef2')); root.add(line); const bob = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 12), M('#e5392f', .4)); root.add(bob);
    buildStation.bob = new THREE.Vector2(tip.x, tip.z); tick.push(l => { const y = .03 + .02 * Math.sin(l * TAU * 4); bob.position.set(tip.x, y, tip.z); line.position.set(tip.x, (tip.y + y) / 2, tip.z); line.scale.y = tip.y - y; d.rotation.z = .02 * Math.sin(l * TAU * 2); }); }

  // ---- lamps, gulls, fish
  const lights = [], lamp = (x, y, z, h, i, r) => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.018, .026, h, 8), new THREE.MeshStandardMaterial({ color: '#2b3a40' })); pole.position.set(x, y + h / 2, z); pole.castShadow = true; const m = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffc46a', emissiveIntensity: 0 }), g = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 12), m); g.position.set(x, y + h + .05, z); const p = new THREE.PointLight('#ffb761', 0, r, 1.7); p.position.set(x, y + h + .02, z + .12); root.add(pole, g, p); tick.push((l, n) => { m.emissiveIntensity = n * 5; p.intensity = n * i; }); };
  { const p = new THREE.PointLight('#ffcf8a', 0, 2.6, 1.6); p.position.set(1.75, 1.15, 3.55); root.add(p); tick.push((l, n) => { p.intensity = n * 2.6; }); }
  lamp(-3.0, PLAT, -2.62, 1.0, 5, 3.6); lamp(.2, PLAT, -2.62, 1.0, 6, 4); lamp(1.66, .38, 2.46, .8, 5, 3.6); lamp(4.2, HILL + .05, -2.75, .7, 4, 3);
  { const G = new THREE.MeshStandardMaterial({ color: '#fbfbf7', side: THREE.DoubleSide }); for (let i = 0; i < 3; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .06, 0, 0, -.05, .2, 0, -.05, 0, 0, -.05, 0, 0, .06, -.2, 0, -.05], 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, G), p = g.attributes.position; root.add(m); const r = 2.1 + i * .7, y = 6.3 + i * .3; tick.push(l => { const a = l * TAU + i * 2.2; m.position.set(-.8 + Math.cos(a) * r, y + .15 * Math.sin(a * 2), .5 + Math.sin(a) * r * .8); m.rotation.y = -a; const f = .1 * Math.sin(l * TAU * (10 + i) + i); p.setY(2, f); p.setY(5, f); p.needsUpdate = true; }); }
    const FM = new THREE.MeshStandardMaterial({ color: '#ff8b3d', emissive: '#ff6a1f', emissiveIntensity: .35 }); for (let i = 0; i < 5; i++) { const g = mergeGeometries([new THREE.SphereGeometry(.12, 12, 8).scale(1.7, .8, .45).toNonIndexed(), new THREE.ConeGeometry(.1, .17, 4).rotateZ(-Math.PI / 2).scale(1, 1, .3).translate(-.24, 0, 0).toNonIndexed()]), m = new THREE.Mesh(g, FM); root.add(m); tick.push(l => { const a = l * TAU + i * .5 + (i > 2 ? 2.6 : 0), r = 1.0 + .16 * i; m.position.set(.35 + Math.cos(a) * r * 1.25, -1.15 - .2 * (i % 3) + .07 * Math.sin(a * 3), 3.45 + Math.sin(a) * r * .75); m.rotation.y = -a - Math.PI / 2 + .12 * Math.sin(l * TAU * 12 + i); }); } }

  root.userData = { tick, sea, boat };
  return root;
}

export function createStation(canvas, { alpha = true, pixelRatio = 1, shadow = 2048 } = {}) {
  const gl = new THREE.WebGLRenderer({ canvas, alpha, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(pixelRatio); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.localClippingEnabled = true; gl.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(17, 1, 10, 260), root = buildStation(); scene.add(root);
  const sun = new THREE.DirectionalLight('#fff', 3); sun.position.set(-7, 13, 9.5); sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); Object.assign(sun.shadow.camera, { left: -8.5, right: 8.5, top: 8.5, bottom: -8.5, near: 2, far: 34 }); sun.shadow.radius = 2.6; sun.shadow.normalBias = .035; sun.shadow.bias = -.0004;
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1), fill = new THREE.DirectionalLight('#fff', .5); fill.position.set(9, 5, 4); scene.add(sun, sun.target, hemi, fill); sun.target.position.set(0, .5, 0);
  const c = (h) => new THREE.Color(h), mix = (o, a, b, k) => o.copy(a).lerp(b, k), P = { sun: [c('#ffe3b8'), c('#7fa4e6')], sky: [c('#dcebfa'), c('#4a6aa8')], gnd: [c('#a78f70'), c('#1c2a4c')], fill: [c('#ffd9b0'), c('#4c6fb0')] }, lerp = (a, b, k) => a + (b - a) * k;
  const rip = root.userData.sea.material.uniforms.rip.value;
  const api = {
    gl, scene, camera, root, night: 0, clicks: [],
    size(w, h) { gl.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    orbit(az, el, d = 56, y = 1.2) { camera.position.set(Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); camera.lookAt(0, y, 0); },
    draw(loop) {
      const n = api.night; U.uLoop.value = loop; U.uNight.value = n;
      mix(sun.color, ...P.sun, n); sun.intensity = lerp(3.5, 1.9, n); mix(hemi.color, ...P.sky, n); mix(hemi.groundColor, ...P.gnd, n); hemi.intensity = lerp(1.3, 1.7, n); mix(fill.color, ...P.fill, n); fill.intensity = lerp(1.25, .95, n); gl.toneMappingExposure = lerp(1.04, 1.12, n);
      const b = buildStation.bob; for (let i = 0; i < 3; i++) rip[i].set(b.x, b.y, (loop * 2 + i / 3) % 1, .8);
      for (let i = 0; i < 3; i++) { const k = api.clicks[i]; rip[3 + i].set(k ? k.x : 0, k ? k.z : 0, k && k.age < 1 ? k.age : -1, 1.6); }
      for (const f of root.userData.tick) f(loop, n); gl.render(scene, camera);
    },
  };
  return api;
}

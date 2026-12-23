// The live version: drag to look around, tap the water, flip day and night.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createStation } from './station.js';

const canvas = document.querySelector('canvas'), button = document.querySelector('button'), note = document.querySelector('.note');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, SECONDS = 9;
let station;
try { station = createStation(canvas, { shadow: innerWidth < 700 ? 1024 : 2048 }); } catch (e) { document.body.classList.add('nogl'); throw e; }

let night = matchMedia('(prefers-color-scheme: dark)').matches ? 1 : 0, ratio = Math.min(devicePixelRatio, 2), touched = false;
station.night = night;
const label = () => { button.textContent = night ? 'Switch to day' : 'Switch to night'; document.body.classList.toggle('night', !!night); };
label(); button.onclick = () => { night = 1 - night; label(); };

station.orbit(Math.PI / 4, .54, 56);
const orbit = new OrbitControls(station.camera, canvas);
Object.assign(orbit, { enablePan: false, enableDamping: true, dampingFactor: .06, rotateSpeed: .55, minAzimuthAngle: .06, maxAzimuthAngle: Math.PI / 2 - .06, minPolarAngle: .55, maxPolarAngle: 1.42 });
orbit.target.set(0, 1.2, 0); orbit.addEventListener('start', () => { touched = true; note.classList.add('gone'); });

const fit = () => { const w = innerWidth, h = innerHeight; station.gl.setPixelRatio(ratio); station.size(w, h); const d = Math.max(63, 53 * h / w); orbit.minDistance = d * .45; orbit.maxDistance = d * 1.15; station.camera.position.sub(orbit.target).setLength(d).add(orbit.target); };
addEventListener('resize', fit); fit();

const ray = new THREE.Raycaster(), sea = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(); let down;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), station.camera);
  if (ray.ray.intersectPlane(sea, hit) && Math.abs(hit.x) < 5 && Math.abs(hit.z) < 5) { station.clicks.unshift({ x: hit.x, z: hit.z, age: 0 }); station.clicks.length = Math.min(3, station.clicks.length); }
});

let last = performance.now(), loop = .3, slow = 0;
station.gl.setAnimationLoop(now => {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!calm) loop = (loop + dt / SECONDS) % 1;
  station.night += (night - station.night) * (1 - Math.exp(-dt * 4)); for (const c of station.clicks) c.age += dt / 2.2;
  if (!touched && !calm) { const a = Math.PI / 4 + .16 * Math.sin(now / 3200), r = station.camera.position.distanceTo(orbit.target); station.orbit(a, .54, r); }
  orbit.update(); station.draw(loop);
  // drop resolution on slow machines instead of dropping frames
  slow = slow * .95 + (dt > .034 ? .05 : 0); if (slow > .6 && ratio > .75) { ratio = Math.max(.75, ratio * .8); slow = 0; station.gl.setPixelRatio(ratio); station.size(innerWidth, innerHeight); }
});

import * as THREE from '../../libs/three.module.min.js';
import { makeCanvas, canvasTex } from './util.js';

/* =========================================================================
   Cockpit — dashboard, live instruments and a steering wheel that turns.

   Everything is modelled in "camera space" for a 60° vertical FOV and then
   scaled by the live FOV, so it sits correctly in portrait and landscape.
   ========================================================================= */

function gaugeFace({ label = 'km/h', max = 300, step = 50, red = 0.8, accent = '#67e8ff', name = 'TURBO' } = {}) {
  const S = 256;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.47;
  const g = ctx.createRadialGradient(cx, cy * 0.75, S * 0.04, cx, cy, R);
  g.addColorStop(0, '#12161f');
  g.addColorStop(0.7, '#080b11');
  g.addColorStop(1, '#010203');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, 6.3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,212,240,0.6)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, R - 2, 0, 6.3);
  ctx.stroke();

  // canvas coords (y down): start lower-left, sweep over the top to lower-right
  const a0 = (135 * Math.PI) / 180;
  const a1 = (405 * Math.PI) / 180;
  const n = Math.round(max / step);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = a0 + (a1 - a0) * u;
    const r0 = R * 0.76;
    const r1 = R * 0.92;
    ctx.strokeStyle = u >= red ? '#ff4d63' : 'rgba(226,238,252,0.9)';
    ctx.lineWidth = i % 2 === 0 ? 3.6 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.fillStyle = u >= red ? 'rgba(255,130,145,0.95)' : 'rgba(214,230,250,0.85)';
      ctx.font = `700 ${Math.round(S * 0.08)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.round(i * step)), cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6);
    }
  }
  ctx.strokeStyle = 'rgba(255,60,84,0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.95, a0 + (a1 - a0) * red, a1);
  ctx.stroke();

  ctx.fillStyle = 'rgba(150,190,230,0.8)';
  ctx.font = `700 ${Math.round(S * 0.062)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + R * 0.5);
  ctx.fillStyle = accent;
  ctx.font = `900 ${Math.round(S * 0.085)}px system-ui, sans-serif`;
  ctx.fillText(name, cx, cy - R * 0.42);
  return canvasTex(c, 1, 1);
}

function screenTexture() {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 128);
  g.addColorStop(0, '#04121e');
  g.addColorStop(1, '#081d2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(80,220,255,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = 'rgba(130,235,255,0.92)';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NITRO', 128, 44);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i < 6 ? 'rgba(90,215,255,0.9)' : 'rgba(90,215,255,0.22)';
    ctx.fillRect(24 + i * 24, 62, 16, 26);
  }
  ctx.fillStyle = 'rgba(120,235,255,0.75)';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('MOAON RACING', 128, 108);
  return canvasTex(c, 1, 1);
}

export function buildCockpit(paintColor = 0xd21f2c) {
  const group = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.82, metalness: 0.12, emissive: 0x0b0e13, emissiveIntensity: 0.5 });
  const soft = new THREE.MeshStandardMaterial({ color: 0x232935, roughness: 0.94, metalness: 0.04, emissive: 0x0c1016, emissiveIntensity: 0.5 });
  const carbon = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.4, metalness: 0.6 });
  const paint = new THREE.MeshStandardMaterial({ color: paintColor, roughness: 0.22, metalness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc8d2de, roughness: 0.3, metalness: 0.95 });

  /* dash shell ------------------------------------------------------ */
  const dash = new THREE.Group();
  // top surface running away from the driver
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.36), leather);
  top.position.set(0, -0.3, -0.84);
  top.rotation.x = -0.16;
  dash.add(top);
  // face below it (between the driver and the dash top)
  const face = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 0.08), soft);
  face.position.set(0, -0.44, -0.62);
  face.rotation.x = 0.18;
  dash.add(face);
  // carbon trim along the leading edge
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.018, 0.04), carbon);
  trim.position.set(0, -0.296, -0.66);
  dash.add(trim);

  /* binnacle + gauges ---------------------------------------------- */
  const bin = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.18), leather);
  bin.position.set(0, -0.228, -0.69);
  bin.rotation.x = -0.22;
  dash.add(bin);

  const faceT = gaugeFace({ label: 'RPM ×1000', max: 8, step: 1, red: 0.79, name: 'TURBO' });
  const faceS = gaugeFace({ label: 'km/h', max: 300, step: 50, red: 0.8, name: 'MOAON' });
  const dialR = 0.075;
  const dialGeo = new THREE.CircleGeometry(dialR, 32);
  const dialT = new THREE.Mesh(dialGeo, new THREE.MeshBasicMaterial({ map: faceT }));
  dialT.position.set(-0.092, -0.208, -0.575);
  dialT.rotation.x = -0.3;
  const dialS = new THREE.Mesh(dialGeo, new THREE.MeshBasicMaterial({ map: faceS }));
  dialS.position.set(0.092, -0.208, -0.575);
  dialS.rotation.x = -0.3;
  dash.add(dialT, dialS);

  const needleGeo = new THREE.PlaneGeometry(0.005, dialR * 1.55);
  needleGeo.translate(0, dialR * 0.72, 0);
  const needleT = new THREE.Mesh(needleGeo, new THREE.MeshBasicMaterial({ color: 0xff5566 }));
  needleT.position.set(-0.092, -0.203, -0.5715);
  needleT.rotation.x = -0.3;
  const needleS = new THREE.Mesh(needleGeo, new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  needleS.position.set(0.092, -0.203, -0.5715);
  needleS.rotation.x = -0.3;
  dash.add(needleT, needleS);

  // centre screen
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.12),
    new THREE.MeshBasicMaterial({ map: screenTexture() })
  );
  screen.position.set(0.34, -0.28, -0.66);
  screen.rotation.y = -0.3;
  screen.rotation.x = -0.05;
  dash.add(screen);

  // vents
  for (const x of [-0.32, 0.44]) {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 14), carbon);
    vent.rotation.x = Math.PI / 2;
    vent.position.set(x, -0.31, -0.64);
    dash.add(vent);
  }

  /* hood visible ahead --------------------------------------------- */
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.03, 1.6), paint);
  hood.position.set(0, -0.52, -1.9);
  hood.rotation.x = 0.05;
  dash.add(hood);
  const hoodLip = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.02, 0.08), carbon);
  hoodLip.position.set(0, -0.58, -2.66);
  dash.add(hoodLip);

  /* pillars / roof / mirror ---------------------------------------- */
  for (const sd of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.07), soft);
    pillar.position.set(sd * 0.58, 0.02, -0.95);
    pillar.rotation.z = sd * 0.17;
    group.add(pillar);
  }
  const roofEdge = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.1), soft);
  roofEdge.position.set(0, 0.42, -0.98);
  group.add(roofEdge);
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.02), carbon);
  mirror.position.set(0, 0.33, -0.94);
  group.add(mirror);
  const mirrorFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.175, 0.042),
    new THREE.MeshBasicMaterial({ color: 0x22303f })
  );
  mirrorFace.position.set(0, 0.33, -0.928);
  group.add(mirrorFace);

  /* steering wheel -------------------------------------------------- */
  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.019, 12, 36), leather);
  wheel.add(rim);
  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.021, 10, 36, 0.7), carbon);
  rimTop.rotation.z = Math.PI * 0.62;
  wheel.add(rimTop);
  for (const a of [0, Math.PI * 0.68, -Math.PI * 0.68]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.016), carbon);
    spoke.position.set(Math.cos(a - Math.PI / 2) * 0.06, Math.sin(a - Math.PI / 2) * 0.06, 0);
    spoke.rotation.z = a;
    wheel.add(spoke);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.024, 18), carbon);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.022, 18), new THREE.MeshBasicMaterial({ color: 0x63e3ff }));
  badge.position.z = 0.014;
  wheel.add(badge);
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 6, 24), chrome);
  wheel.add(hubRing);
  wheel.position.set(0, -0.29, -0.55);
  wheel.rotation.x = -0.38;
  group.add(wheel);

  // gear lever hint, right of the wheel
  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.12, 8), chrome);
  lever.position.set(0.24, -0.42, -0.6);
  lever.rotation.z = -0.2;
  group.add(lever);

  group.add(dash);
  group.name = 'cockpit';
  group.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
    if (o.isMesh) o.frustumCulled = false;
  });

  const state = { t: 0 };
  const BASE_TAN = Math.tan((30 * Math.PI) / 180);
  return {
    group,
    wheel,
    setPaint(color) {
      paint.color.setHex(color);
    },
    /**
     * Apparent size control. The group sits at the camera origin, so a uniform
     * scale would change nothing; we scale only x/y (depth stays) to make the
     * dashboard smaller on narrow / wide-FOV screens.
     */
    setFov(fov, aspect = 1.6) {
      const k = (BASE_TAN / Math.tan(((fov / 2) * Math.PI) / 180)) * Math.min(1, Math.max(0.8, aspect / 1.6));
      group.scale.set(k, k, 1);
    },
    update(dt, { speed = 0, rpm = 0, steer = 0, nitro = 0, boosting = false }) {
      state.t += dt;
      const tSv = Math.min(1, speed / 300);
      const tRv = Math.min(1, rpm);
      needleS.rotation.z = ((135 + tSv * 270) * Math.PI) / 180;
      needleT.rotation.z = ((135 + tRv * 270) * Math.PI) / 180;
      const vib = Math.sin(state.t * 33) * 0.0022 * Math.min(1, speed / 60);
      wheel.rotation.y = -steer * 0.42 - vib;
      wheel.rotation.z = vib * 0.5;
      group.position.y = vib * 0.6;
      badge.material.color.setHex(boosting ? 0xffd166 : 0x63e3ff);
    },
  };
}

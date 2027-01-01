// The folder, its concertina folds, and the crew pass. +Z faces the viewer.
import * as T from './assets/sway/live/vendor/three/three.module.min.js';

const tau = Math.PI * 2;
const paint = (color, roughness = 0.55, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const chrome = paint(0xd5e5ed, 0.2, 0.94),
  steel = paint(0x52657a, 0.32, 0.82);
const ivory = paint(0xdce8ec, 0.49, 0.09),
  navy = paint(0x102839, 0.56, 0.1);
const bright = paint(0xffba17, 0.32, 0.19),
  black = paint(0x081724);
function at(parent, child, x = 0, y = 0, z = 0) {
  parent.add(child);
  child.position.set(x, y, z);
  return child;
}
function solid(parent, geo, material, ...xyz) {
  return at(parent, new T.Mesh(geo, material), ...xyz);
}
function plate(parent, w, h, d, r, mat, x, y, z) {
  const X = w / 2,
    Y = h / 2,
    a = new T.Shape();
  a.moveTo(-X + r, Y);
  a.lineTo(X - r, Y);
  a.quadraticCurveTo(X, Y, X, Y - r);
  a.lineTo(X, -Y + r);
  a.quadraticCurveTo(X, -Y, X - r, -Y);
  a.lineTo(-X + r, -Y);
  a.quadraticCurveTo(-X, -Y, -X, -Y + r);
  a.lineTo(-X, Y - r);
  a.quadraticCurveTo(-X, Y, -X + r, Y);
  const b = Math.min(d * 0.26, 0.031, r / 2);
  const geo = new T.ExtrudeGeometry(a, {
    depth: d - 2 * b,
    bevelSegments: 3,
    bevelSize: b,
    bevelThickness: b,
    curveSegments: 8,
  });
  geo.translate(0, 0, b - d / 2);
  return solid(parent, geo, mat, x, y, z);
}
function disk(parent, r, d, mat, x, y, z) {
  const mesh = solid(parent, new T.CylinderGeometry(r, r, d, 64), mat, x, y, z);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}
function hoop(parent, r, d, mat, x, y, z) {
  return solid(parent, new T.TorusGeometry(r, d, 10, 64), mat, x, y, z);
}
function surface(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function decal(parent, map, w, h, x, y, z, cut = false) {
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: 0.76,
    alphaTest: cut ? 0.38 : 0,
    transparent: !cut,
    depthWrite: cut,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  return solid(parent, new T.PlaneGeometry(w, h), mat, x, y, z);
}
function write(c, word, x, y, size, weight = 600, font = 'Figtree, sans-serif', spacing = 0) {
  c.font = weight + ' ' + size + 'px ' + font;
  c.letterSpacing = spacing + 'px';
  c.fillText(word, x, y);
}
function line(c, x1, y1, x2, y2, weight = 2) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.lineWidth = weight;
  c.stroke();
}
function barcode(c, x, y, size, h) {
  for (let i = 0; i < size; i += 4) {
    const n = 2 + Math.round(7 * Math.abs(Math.sin(i * 13)));
    c.fillRect(x + i, y, n, h);
    i += n + (i % 4);
  }
}
const ink = '#102e45',
  mono = 'Menlo, monospace';
function seal(parent) {
  disk(parent, 0.51, 0.035, steel, 0, 0, 0.016);
  hoop(parent, 0.485, 0.042, chrome, 0, 0, 0.047);
  disk(parent, 0.439, 0.084, navy, 0, 0, 0.083);
  hoop(parent, 0.41, 0.014, bright, 0, 0, 0.126);
  const stamp = surface(296, 296, (c) => {
    c.translate(148, 148);
    c.lineCap = 'round';
    c.strokeStyle = '#ffca32';
    for (let i = 0; i < 18; i++) {
      line(c, 0, 84, 0, 127, 16);
      c.rotate(tau / 18);
    }
    c.fillStyle = '#ffcf30';
    c.beginPath();
    c.arc(0, 0, 64, 0, tau);
    c.fill();
  });
  decal(parent, stamp, 0.765, 0.765, 0, 0, 0.129, true);
  const bead = solid(parent, new T.SphereGeometry(0.158, 36, 20), bright, 0, 0, 0.133);
  bead.scale.z = 0.45;
}
function makeTether(root) {
  // Gate, swivel, stitched webbing and a little enamel ringed planet.
  plate(root, 0.45, 0.44, 0.12, 0.06, navy, -3.28, 1.14, -0.23);
  hoop(root, 0.125, 0.044, chrome, -3.42, 1.14, -0.148);
  const hanger = at(root, new T.Group(), -3.45, 1.12, -0.15);
  const path = new T.CatmullRomCurve3(
    [
      [-0.03, 0.07, 0],
      [-0.16, 0.14, 0],
      [-0.3, 0.055, 0.02],
      [-0.35, -0.42, 0.12],
      [-0.24, -0.53, 0.14],
      [-0.07, -0.47, 0.13],
      [0.02, -0.1, 0.04],
      [-0.03, 0.07, 0],
    ].map((a) => new T.Vector3(...a))
  );
  solid(hanger, new T.TubeGeometry(path, 50, 0.045, 10, false), chrome, 0, 0, 0);
  const sleeve = solid(hanger, new T.CylinderGeometry(0.064, 0.064, 0.22, 20), steel, -0.318, -0.19, 0.067);
  sleeve.rotation.set(-0.21, 0, -0.12);
  hoop(hanger, 0.164, 0.027, chrome, -0.23, -0.645, 0.16).rotation.y = 0.63;
  const tag = at(hanger, new T.Group(), -0.225, -0.72, 0.18);
  plate(tag, 0.404, 1.965, 0.05, 0.075, paint(0xef591c, 0.74), 0, -0.93, 0);
  const fabric = surface(164, 812, (c, w, h) => {
    c.fillStyle = '#fc571d';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < h; i += 3) {
      c.fillStyle = i % 2 ? '#15040032' : '#fed29937';
      c.fillRect(0, i, w, 1);
    }
    c.strokeStyle = '#ffd6a1';
    c.setLineDash([8, 5]);
    line(c, 9, 20, 9, 787);
    line(c, w - 9, 20, w - 9, 787);
    c.translate(82, 110);
    c.rotate(Math.PI / 2);
    c.fillStyle = '#fff7e3';
    write(c, 'LIFT  OFF', 22, 22, 73, 780, 'Figtree, sans-serif', 2);
    c.strokeStyle = c.fillStyle;
    c.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const x = 475 + 53 * i;
      line(c, x, -40, x + 26, 0, 16);
      line(c, x, 40, x + 26, 0, 16);
    }
  });
  decal(tag, fabric, 0.395, 1.887, 0, -0.94, 0.028);
  hoop(tag, 0.066, 0.026, chrome, 0, -0.053, 0.035);
  disk(tag, 0.046, 0.02, black, 0, -0.053, 0.039);
  tag.rotation.z = -0.12;
  const chain = at(hanger, new T.Group(), -0.24, -0.654, 0.27);
  for (let i = 0; i < 6; i++)
    hoop(chain, 0.055, 0.016, chrome, 0, -0.08 * i, 0.035).rotation.y = i % 2 ? 1.12 : 0;
  solid(chain, new T.SphereGeometry(0.212, 40, 30), paint(0x4acbd1, 0.21, 0.36), 0, -0.66, 0.048);
  hoop(chain, 0.312, 0.039, chrome, 0, -0.66, 0.048).rotation.set(1.29, 0, 0);
  chain.rotation.z = -0.72;
  return { hanger, chain, tag };
}

export function dossier(patch) {
  const model = new T.Group(),
    tabs = [];
  const inside = paint(0x4e7588, 0.58, 0.19);
  const shell = paint(0xbdd7df, 0.56, 0.12);
  plate(model, 6.6, 4.42, 0.126, 0.21, shell, 0, 0, -0.54);
  plate(model, 6.43, 4.2, 0.056, 0.15, inside, 0, 0, -0.447);
  const swatches = [0x87c6bf, 0xeeb83e, 0x6988bd, 0xe18152, 0x385764];
  for (let i = 0; i < 5; i++) {
    const divider = at(model, new T.Group(), 0, -2.09, -0.36 + i * 0.165);
    const tint = paint(swatches[i], 0.68, 0.07);
    plate(divider, 6.27, 4.14, 0.045, 0.12, i % 2 ? ivory : shell, 0, 2, 0);
    plate(divider, 1.2, 0.52, 0.049, 0.09, tint, 1.96 - i * 1.09, 4.12, 0);
    tabs.push(divider);
  }
  const pocket = at(model, new T.Group(), 0, -2.11, 0.43);
  plate(pocket, 6.6, 3.96, 0.139, 0.185, ivory, 0, 1.91, 0);
  const basePrint = surface(1540, 910, (c, w) => {
    const g = c.createLinearGradient(0, 260, 0, 796);
    g.addColorStop(0, '#0c2b4463');
    g.addColorStop(0.46, '#092c4950');
    g.addColorStop(0.57, '#0a2e4926');
    g.addColorStop(0.78, '#2f5a7800');
    c.fillStyle = g;
    c.fillRect(0, 0, w, 815);
    c.lineWidth = 2;
    c.strokeStyle = '#16456833';
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.ellipse(859, 654, 342 + i * 38, 73 + i * 17, -0.29, 0, tau);
      c.stroke();
    }
    c.fillStyle = ink;
    barcode(c, 698, 808, 191, 36);
    write(c, 'A S    /    F I E L D   F I L E', 700, 866, 11, 500, mono);
  });
  decal(pocket, basePrint, 6.51, 3.84, 0, 1.91, 0.073);
  const patchBacking = at(pocket, new T.Group(), 1.965, 1.081, 0.105);
  disk(patchBacking, 0.897, 0.045, navy, 0, 0, 0);
  const tab = decal(patchBacking, patch, 2.02, 2.02, 0, 0, 0.031, true);
  tab.rotation.z = -0.09;
  const label = at(pocket, new T.Group(), -1.84, 0.963, 0.09);
  label.rotation.z = -0.045;
  plate(label, 2.07, 1.03, 0.021, 0.027, paint(0xfff7d9), 0, 0, 0);
  decal(
    label,
    surface(780, 370, (c, w) => {
      c.fillStyle = ink;
      c.strokeStyle = '#698090';
      write(c, 'FROM', 31, 56, 27, 530, mono, 3);
      write(c, 'SAVANNAH, GA', 246, 56, 29, 620, mono, 3);
      line(c, 30, 77, w - 30, 77);
      c.fillStyle = '#465f70';
      write(c, 'PERSONAL EFFECTS', 34, 127, 23, 600, mono, 3);
      c.fillStyle = '#17364f';
      write(c, 'Aurora Sun', 44, 273, 105, 500, '"Bradley Hand","Segoe Print",cursive');
      line(c, 33, 308, 734, 308);
    }),
    1.99,
    0.946,
    0,
    0,
    0.013
  );
  const tape = plate(label, 0.62, 0.139, 0.009, 0.004, paint(0xe9bf4b, 0.79), -0.6, 0.49, 0.019);
  tape.rotation.z = 0.095;
  const lid = at(model, new T.Group(), 0, 2.16, 0.632);
  plate(lid, 6.66, 2.476, 0.17, 0.185, paint(0xeaf1ef, 0.55, 0.044), 0, -1.193, 0);
  const flap = surface(1660, 586, (c, w, h) => {
    c.strokeStyle = '#375e7dbb';
    c.fillStyle = ink;
    write(c, 'Personal Archive', 72, 254, 154, 680, 'Figtree, sans-serif', -7);
    write(c, 'PRODUCT DESIGN  /  INTERACTION DESIGN', 82, 343, 32, 550, mono, 2.5);
    line(c, 81, 404, 1575, 404, 1.6);
    const X = 1410,
      Y = 216;
    c.translate(X, Y);
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.ellipse(0, 0, 166, 52 + i * 10, (Math.PI * i) / 3 + 0.16, 0, tau);
      c.lineWidth = 5;
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 0, 38, 0, tau);
    c.fill();
    c.beginPath();
    c.arc(144, 56, 13, 0, tau);
    c.fill();
    c.translate(-X, -Y);
    write(c, 'A  /  S', 83, 507, 31, 600, mono, 8);
    for (let i = 0; i < 10; i++) {
      c.fillRect(1358 + i * 22, 466, i % 3 === 0 ? 6 : 2, i % 3 === 0 ? 39 : 22);
    }
  });
  decal(lid, flap, 6.49, 2.284, 0, -1.19, 0.09);
  const chart = surface(1024, 332, (c, w, h) => {
    c.fillStyle = ink;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#91e0da47';
    c.lineWidth = 1;
    for (let i = 0; i < w; i += 32) line(c, i, 0, i, h);
    for (let j = 0; j < h; j += 32) line(c, 0, j, w, j);
    const points = [
      [119, 262],
      [279, 105],
      [512, 60],
      [745, 105],
      [905, 262],
    ];
    c.strokeStyle = '#a8f1db';
    c.lineWidth = 4;
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.stroke();
    for (const [x, y] of points) {
      c.fillStyle = '#ffce58';
      c.beginPath();
      c.arc(x, y, 10, 0, tau);
      c.fill();
      c.strokeStyle = '#ffce5866';
      c.beginPath();
      c.arc(x, y, 20, 0, tau);
      c.stroke();
    }
    c.textAlign = 'center';
    c.fillStyle = '#eff6eb';
    write(c, 'Aurora Sun', 512, 245, 104, 550, '"Bradley Hand","Segoe Print",cursive');
  });
  decal(lid, chart, 6.28, 2.09, 0, -1.2, -0.087, true).rotation.x = Math.PI;
  const lock = at(lid, new T.Group(), 0, -2.38, 0.103);
  seal(lock);
  const { hanger, tag, chain } = makeTether(model);
  for (const k of [-1, 1]) {
    const gusset = at(model, new T.Group(), 3.16 * k, -2.11, -0.11);
    for (let i = 0; i < 10; i++) {
      const fold = plate(gusset, 0.212, 3.76, 0.035, 0.012, i % 2 ? inside : shell, 0, 1.91, -0.37 + i * 0.087);
      fold.rotation.y = i % 2 ? 0.47 : -0.47;
    }
    tabs.push(gusset);
  }
  const base = plate(model, 6.53, 0.145, 1.1, 0.063, inside, 0, -2.148, 0);
  for (const x of [-2.4, -0.85, 0.85, 2.4]) {
    const hinge = solid(model, new T.CylinderGeometry(0.09, 0.09, 0.74, 20), chrome, x, -2.136, 0.515);
    hinge.rotation.z = Math.PI / 2;
  }
  return {
    model,
    animate(unlock, open, t, tilt) {
      lock.rotation.z = unlock * Math.PI * 1.7;
      lock.position.z = 0.105 + 0.16 * Math.sin(Math.PI * unlock);
      lid.rotation.x = -unlock * 3.84;
      lid.position.z = 0.632 - 0.96 * unlock;
      lid.position.y = 2.16 + 0.17 * Math.sin(Math.PI * unlock);
      pocket.rotation.x = open * 0.52;
      base.scale.z = 1 + 0.15 * open;
      tabs.forEach((part, i) => {
        if (i < 5) part.rotation.x = (i - 1.9) * open * 0.196;
        else {
          part.scale.z = 1 + open * 2.12;
          part.scale.y = 1 - 0.12 * open;
          part.rotation.x = 0.205 * open;
        }
      });
      hanger.rotation.z = -0.11 + 0.063 * Math.sin(t * 1.82) + tilt * 0.19;
      chain.rotation.z = -0.67 + 0.16 * Math.sin(t * 1.82 - 0.7) + tilt * 0.23;
      tag.rotation.z = -0.12 + 0.12 * Math.sin(t * 1.82 - 0.24) + tilt * 0.2;
    },
  };
}

export function crewPass(photo, patch) {
  const card = new T.Group();
  plate(card, 1.48, 2.08, 0.075, 0.109, chrome, 0, 0, 0);
  plate(card, 1.43, 2.03, 0.048, 0.098, ivory, 0, 0, 0.042);
  const face = surface(680, 970, (c, w, h) => {
    c.fillStyle = '#e9eeeb';
    c.fillRect(0, 0, w, h);
    c.fillStyle = ink;
    write(c, 'DESIGN', 34, 77, 32, 650, mono, 2);
    c.fillStyle = '#235a74';
    write(c, 'SCAD', w - 133, 77, 31, 650, mono, 2);
    const ih = 563,
      iw = 599,
      scale = Math.max(iw / photo.width, ih / photo.height);
    c.save();
    c.beginPath();
    c.roundRect(40, 119, iw, ih, 15);
    c.clip();
    c.drawImage(photo, 40 + (iw - photo.width * scale) / 2, 119, photo.width * scale, photo.height * scale);
    c.restore();
    c.fillStyle = ink;
    write(c, 'Aurora Sun', 34, 770, 78, 700, 'Figtree, sans-serif', -3);
    write(c, 'Product designer', 40, 823, 36, 540);
    barcode(c, 39, 880, 411, 54);
    c.fillStyle = '#046966';
    c.fillRect(0, 845, w, 6);
  });
  decal(card, face, 1.36, 1.94, 0, 0, 0.068, true);
  decal(card, patch, 0.42, 0.42, 0.49, -0.723, 0.074, true);
  plate(card, 0.35, 0.071, 0.023, 0.027, navy, 0, 0.874, 0.072);
  plate(card, 0.198, 0.33, 0.076, 0.04, steel, 0, 1.022, 0.109);
  plate(card, 0.22, 0.108, 0.085, 0.023, chrome, 0, 1.095, 0.115);
  hoop(card, 0.146, 0.029, chrome, 0, 1.3, 0).rotation.y = 0.34;
  const reverse = at(card, new T.Group(), 0, 0, -0.042);
  reverse.rotation.y = Math.PI;
  plate(reverse, 1.425, 2.017, 0.009, 0.098, navy, 0, 0, 0.003);
  decal(reverse, patch, 1.03, 1.03, 0, 0.211, 0.016, true);
  const signature = surface(624, 252, (c, w) => {
    c.textAlign = 'center';
    c.fillStyle = '#ffce58';
    write(c, 'Aurora Sun', w / 2, 103, 95, 530, '"Bradley Hand","Segoe Print",cursive');
    c.fillStyle = '#e0f2f1';
    write(c, 'qiuqisun@gmail.com', w / 2, 187, 49, 500);
  });
  decal(reverse, signature, 1.23, 0.5, 0, -0.61, 0.017);
  return card;
}

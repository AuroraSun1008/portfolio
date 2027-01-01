import * as T from './assets/sway/live/vendor/three/three.module.min.js';

const turn = Math.PI * 2;
const finish = (color, metalness = 0.08, roughness = 0.38, map = null) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, map, envMapIntensity: 0.72 });

function painted(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function place(parent, geometry, material, x, y, z) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// Sweep a rounded rectangle through two rolled edges. For the keycaps the
// upper rim narrows, then curves back down into a shallow finger well.
function shell(w, h, d, radius, bevel, taper = 0, dish = 0) {
  const points = [],
    normals = [],
    uvs = [],
    indices = [];
  const steps = 5,
    count = (steps + 1) * 4;
  const slope = Math.atan2(taper, d - 2 * bevel);
  function ring(inset, z, angle, scale = 1) {
    const start = points.length / 3;
    const r = Math.max(0.001, radius - inset);
    const cx = w / 2 - inset - r,
      cy = h / 2 - inset - r;
    for (let q = 0; q < 4; q++) {
      for (let j = 0; j <= steps; j++) {
        const a = ((q + j / steps) * turn) / 4;
        const nx = Math.cos(a),
          ny = Math.sin(a);
        const x = ((q === 0 || q === 3 ? cx : -cx) + nx * r) * scale;
        const y = ((q < 2 ? cy : -cy) + ny * r) * scale;
        points.push(x, y, z);
        if (scale < 1) {
          const n = new T.Vector3((-8 * dish * x) / (w * w), (-8 * dish * y) / (h * h), 1).normalize();
          normals.push(n.x, n.y, n.z);
        } else {
          normals.push(nx * Math.cos(angle), ny * Math.cos(angle), Math.sin(angle));
        }
        uvs.push(x / w + 0.5, y / h + 0.5);
      }
    }
    if (start) {
      for (let j = 0; j < count; j++) {
        const a = start + j,
          b = start + ((j + 1) % count);
        indices.push(a - count, b - count, a, b - count, b, a);
      }
    }
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j <= 3; j++) {
      const a = ((j / 3 + (side < 0 ? -1 : 0)) * turn) / 4;
      ring(
        bevel * (1 - Math.cos(a)) + (side > 0 ? taper : 0),
        side * (d / 2 - bevel) + bevel * Math.sin(a),
        a + slope * Math.cos(a)
      );
    }
  }
  if (dish) {
    for (const s of [0.83, 0.6, 0.3]) ring(taper + bevel, d / 2 - dish * (1 - s * s), 0, s);
  }
  const c = points.length / 3;
  points.push(0, 0, -d / 2, 0, 0, d / 2 - dish);
  normals.push(0, 0, -1, 0, 0, 1);
  uvs.push(0.5, 0.5, 0.5, 0.5);
  for (let j = 0; j < count; j++) {
    const k = (j + 1) % count;
    indices.push(c, k, j, c + 1, c - count + j, c - count + k);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function panel(group, mat, x, y, z, w, h, d, r, b) {
  return place(group, shell(w, h, d, r, b), mat, x, y, z);
}

// Machined cylinders and rings. Profile coordinates are radius and axial depth.
function barrel(group, mat, x, y, z, r, depth, bore = 0, up = false) {
  const lo = -depth / 2,
    hi = depth / 2,
    b = Math.min(0.009, depth / 4, (r - bore) / 4);
  const profile = [
    [bore, lo],
    [r - b, lo],
    [r, lo + b],
    [r, hi - b],
    [r - b, hi],
    [bore ? bore + b : 0, hi],
  ];
  if (bore) profile.push([bore, hi - b], [bore, lo]);
  const geo = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    r > 0.18 ? 72 : 32
  );
  if (!up) geo.rotateX(turn / 4);
  return place(group, geo, mat, x, y, z);
}

function knurl(group, mat, x, y, z, radius, width, teeth, up = false) {
  const rib = new T.BoxGeometry((radius * Math.PI) / teeth, width, 0.014);
  const grip = new T.InstancedMesh(rib, mat, teeth);
  const matrix = new T.Matrix4();
  for (let i = 0; i < teeth; i++) {
    const a = (turn * i) / teeth;
    matrix.makeRotationY(a).setPosition(radius * Math.sin(a), 0, radius * Math.cos(a));
    grip.setMatrixAt(i, matrix);
  }
  grip.position.set(x, y, z);
  if (!up) grip.rotation.x = turn / 4;
  group.add(grip);
}

function leather() {
  return painted(512, 256, (ctx) => {
    const grain = ctx.createImageData(512, 256);
    let seed = 478;
    for (let i = 0; i < grain.data.length; i += 4) {
      seed = (1664525 * seed + 1013904223) >>> 0;
      const v = 17 + (seed >>> 27);
      grain.data.set([v, v + 1, v + 4, 255], i);
    }
    ctx.putImageData(grain, 0, 0);
  });
}

function flashGlass() {
  return painted(512, 128, (ctx) => {
    const light = ctx.createLinearGradient(0, 0, 0, 128);
    for (const [t, c] of [
      [0, '#797f88'],
      [0.13, '#fffce9'],
      [0.3, '#c6ccce'],
      [0.46, '#fffffb'],
      [0.67, '#fff9df'],
      [1, '#747c80'],
    ]) {
      light.addColorStop(t, c);
    }
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 512, 128);
    for (let x = 2; x < 512; x += 17) {
      ctx.fillStyle = '#4b4c4a85';
      ctx.fillRect(x, 0, 4, 128);
      ctx.fillStyle = '#ffffffae';
      ctx.fillRect(x + 4, 0, 4, 128);
    }
    ctx.fillStyle = '#ffffffdf';
    ctx.fillRect(0, 59, 512, 11);
  });
}

function opticalGlass() {
  return painted(512, 512, (ctx) => {
    ctx.translate(256, 256);
    const radial = ctx.createRadialGradient(0, 0, 10, 0, 0, 256);
    for (const [stop, color] of [
      [0, '#030716'],
      [0.27, '#080d21'],
      [0.33, '#143044'],
      [0.45, '#102a3a'],
      [0.63, '#040d20'],
      [0.75, '#152847'],
      [0.86, '#084354'],
      [0.98, '#020711'],
    ])
      radial.addColorStop(stop, color);
    ctx.fillStyle = radial;
    ctx.fillRect(-256, -256, 512, 512);
    ctx.lineCap = 'round';
    for (const [r, from, to, color, width] of [
      [213, 3.44, 5.1, '#50d7d8a0', 5],
      [196, 3.74, 4.51, '#aeffff85', 3],
      [180, 0.27, 1.44, '#319db588', 12],
      [160, 0.58, 1.85, '#b39fff55', 5],
      [115, 2.04, 4.21, '#32679eaa', 3],
      [79, 0, turn, '#39667c99', 2],
    ]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, from, to);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.rotate(-0.51);
    const glint = ctx.createLinearGradient(0, -220, 0, -30);
    glint.addColorStop(0, '#5cffffec');
    glint.addColorStop(1, '#1782d000');
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.ellipse(-38, -142, 137, 57, -0.08, 0, turn);
    ctx.fill();
    for (const [x, y, r, color] of [
      [-83, -159, 23, '#d7ffff'],
      [-21, -144, 10, '#aafffc'],
      [53, 111, 35, '#2bcadf63'],
      [123, 74, 10, '#8dd9ff'],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, turn);
      ctx.fillStyle = color;
      ctx.fill();
    }
  });
}

function lensScale() {
  return painted(512, 512, (ctx) => {
    ctx.translate(256, 256);
    ctx.fillStyle = '#1e2024';
    ctx.fillRect(-256, -256, 512, 512);
    ctx.fillStyle = '#f1f3ef';
    ctx.font = '600 24px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    function engrave(text, bottom) {
      [...text].forEach((letter, i) => {
        ctx.save();
        ctx.rotate((i - (text.length - 1) / 2) * (bottom ? -0.088 : 0.088));
        ctx.fillText(letter, 0, bottom ? 222 : -222);
        ctx.restore();
      });
    }
    engrave('1 : 2.8    35 mm', false);
    engrave('SUN  OPTICS', true);
    for (let i = 0; i < 64; i++) {
      if (Math.abs(Math.sin((i * turn) / 64)) < 0.79) continue;
      ctx.rotate((i * turn) / 64);
      ctx.fillStyle = i === 16 ? '#ffb82a' : '#c1c8cb';
      ctx.fillRect(-2, -231, 4, i % 4 === 0 ? 20 : 9);
      ctx.rotate((-i * turn) / 64);
    }
  });
}

export function cameraKit() {
  const body = new T.Group();
  body.name = 'Pocket camera';
  const silver = finish(0xd9dcda, 0.68, 0.31);
  const edge = finish(0xfbffff, 0.86, 0.2);
  const steel = finish(0x727982, 0.8, 0.32);
  const black = finish(0x17191e, 0.23, 0.34);
  const barrelBlack = finish(0x35393d, 0.64, 0.26);
  const rubber = finish(0xffffff, 0.04, 0.62, leather());
  const honey = finish(0xffbc17, 0.24, 0.25);
  const glass = finish(0x143746, 0.2, 0.12);

  panel(body, silver, 0, -0.055, -0.17, 2.39, 1.44, 0.65, 0.144, 0.066);
  panel(body, rubber, 0, -0.136, -0.17, 2.4, 0.99, 0.668, 0.046, 0.036);
  panel(body, black, -0.988, -0.133, 0.123, 0.414, 0.988, 0.267, 0.117, 0.092);
  for (let i = 0; i < 6; i++) {
    panel(body, barrelBlack, -1.125 + 0.054 * i, -0.136, 0.255, 0.017, 0.818, 0.019, 0.008, 0.006);
  }
  for (const y of [0.367, -0.641]) {
    panel(body, steel, 0, y, 0.155, 2.24, 0.012, 0.007, 0.005, 0.002);
  }

  // Flash, rangefinder windows and the shutter release.
  panel(body, black, -0.761, 0.503, 0.168, 0.701, 0.235, 0.056, 0.047, 0.017);
  panel(body, steel, -0.761, 0.503, 0.199, 0.656, 0.19, 0.024, 0.033, 0.009);
  const flash = finish(0xffffff, 0.05, 0.21, flashGlass());
  panel(body, flash, -0.761, 0.503, 0.212, 0.603, 0.149, 0.016, 0.019, 0.005);
  panel(body, black, 0.866, 0.505, 0.17, 0.466, 0.235, 0.062, 0.054, 0.02);
  panel(body, glass, 0.866, 0.505, 0.203, 0.353, 0.164, 0.023, 0.035, 0.009);
  panel(body, finish(0xa5f5ff, 0.18, 0.23), 0.81, 0.535, 0.217, 0.141, 0.023, 0.008, 0.01, 0.003);
  barrel(body, steel, -0.232, 0.507, 0.17, 0.089, 0.063);
  barrel(body, glass, -0.232, 0.507, 0.205, 0.067, 0.024);
  barrel(body, finish(0xe45436), -0.026, 0.507, 0.163, 0.031, 0.023);
  for (let i = 0; i < 4; i++) {
    panel(body, black, 0.24 + 0.052 * i, 0.507, 0.155, 0.019, 0.097, 0.009, 0.009, 0.003);
  }
  barrel(body, steel, -0.794, 0.676, -0.12, 0.168, 0.051, 0, true);
  const release = barrel(body, honey, -0.794, 0.729, -0.12, 0.132, 0.092, 0, true);
  barrel(body, steel, 0.801, 0.7, -0.14, 0.202, 0.081, 0, true);
  knurl(body, edge, 0.801, 0.696, -0.14, 0.205, 0.069, 56, true);
  barrel(body, silver, 0.801, 0.748, -0.14, 0.191, 0.032, 0, true);
  barrel(body, barrelBlack, 0.801, 0.765, -0.14, 0.039, 0.007, 0, true);
  panel(body, steel, 0.045, 0.673, -0.248, 0.419, 0.034, 0.307, 0.016, 0.01);
  panel(body, black, 0.045, 0.691, -0.248, 0.305, 0.017, 0.255, 0.008, 0.005);

  // A stepped focusing barrel with a convex, multi-coated front element.
  const lens = new T.Group();
  lens.position.set(0.219, -0.17, 0);
  body.add(lens);
  const ring = (mat, r, start, end, bore = 0) => barrel(lens, mat, 0, 0, (start + end) / 2, r, end - start, bore);
  ring(black, 0.567, 0.13, 0.19);
  ring(silver, 0.554, 0.174, 0.228);
  ring(steel, 0.518, 0.225, 0.268);
  ring(edge, 0.525, 0.247, 0.262);
  ring(black, 0.501, 0.258, 0.392);
  knurl(lens, barrelBlack, 0, 0, 0.328, 0.503, 0.107, 96);
  ring(silver, 0.493, 0.389, 0.419, 0.436);
  ring(barrelBlack, 0.466, 0.4, 0.488, 0.337);
  ring(steel, 0.456, 0.475, 0.492, 0.434);
  ring(black, 0.372, 0.402, 0.486, 0.313);
  ring(edge, 0.34, 0.467, 0.481, 0.328);
  place(lens, new T.RingGeometry(0.356, 0.438, 80), finish(0xffffff, 0.2, 0.43, lensScale()), 0, 0, 0.49);
  const dome = new T.SphereGeometry(0.326, 64, 20, 0, turn, 0, Math.PI / 2);
  dome.rotateX(Math.PI / 2).scale(1, 1, 0.29);
  const { position, uv } = dome.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + position.getX(i) / 0.652, 0.5 + position.getY(i) / 0.652);
  const optic = finish(0xffffff, 0.12, 0.15, opticalGlass());
  optic.envMapIntensity = 0.21;
  place(lens, dome, optic, 0, 0, 0.433);

  // The screen on the back follows the active photograph in the album.
  const display = painted(512, 336, () => {});
  const screen = new T.MeshBasicMaterial({ map: display });
  panel(body, black, 0.19, -0.123, -0.503, 1.435, 0.967, 0.05, 0.06, 0.019);
  const preview = place(body, new T.PlaneGeometry(1.316, 0.856), screen, 0.19, -0.123, -0.532);
  preview.rotation.y = Math.PI;
  barrel(body, steel, -0.808, -0.192, -0.506, 0.211, 0.048);
  barrel(body, black, -0.808, -0.192, -0.534, 0.16, 0.017);
  barrel(body, silver, -0.808, -0.192, -0.546, 0.1, 0.016);
  barrel(body, honey, -0.934, 0.178, -0.51, 0.054, 0.048);
  barrel(body, steel, -0.704, 0.178, -0.51, 0.054, 0.048);
  panel(body, black, 0.866, 0.5, -0.504, 0.39, 0.189, 0.062, 0.045, 0.02);
  panel(body, glass, 0.866, 0.5, -0.537, 0.298, 0.12, 0.019, 0.031, 0.007);
  body.userData.preview = (img) => {
    const ctx = display.image.getContext('2d');
    const scale = Math.max(512 / img.naturalWidth, 336 / img.naturalHeight);
    const w = img.naturalWidth * scale,
      h = img.naturalHeight * scale;
    ctx.drawImage(img, (512 - w) / 2, (336 - h) * 0.38, w, h);
    display.needsUpdate = true;
  };
  body.userData.shutter = (power) => {
    release.position.y = 0.729 - 0.04 * power;
    lens.position.z = 0.047 * power;
    flash.emissive.setRGB(power, power, 0.84 * power);
  };
  barrel(body, steel, -0.552, 0.14, 0.177, 0.099, 0.054);
  barrel(body, honey, -0.552, 0.14, 0.208, 0.073, 0.04);
  return body;
}

function toolLegends() {
  return painted(1024, 768, (ctx) => {
    const colors = [
      '#292b32',
      '#102f52',
      '#4a2919',
      '#36326b',
      '#f6f1e7',
      '#ffc535',
      '#f0ebdf',
      '#a8d6cf',
      '#d3d3cb',
      '#f8f4ea',
      '#f7f1e5',
      '#ff724e',
    ];
    const stroke = (path, fill = false) => {
      const shape = new Path2D(path);
      if (fill) ctx.fill(shape);
      else ctx.stroke(shape);
    };
    function dot(x, y, r) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, turn);
      ctx.fill();
    }
    function figma() {
      for (const [left, y, color] of [
        [true, 78, '#ff5033'],
        [false, 78, '#ff887d'],
        [true, 128, '#ac64ff'],
      ]) {
        ctx.beginPath();
        ctx.moveTo(128, y - 25);
        ctx.arc(left ? 103 : 153, y, 25, -Math.PI / 2, Math.PI / 2, left);
        ctx.lineTo(128, y + 25);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
      ctx.fillStyle = '#0dc6ff';
      dot(153, 128, 25);
      ctx.beginPath();
      ctx.arc(103, 178, 25, 0, 1.5 * Math.PI);
      ctx.lineTo(128, 153);
      ctx.closePath();
      ctx.fillStyle = '#0ad28c';
      ctx.fill();
    }
    colors.forEach((color, i) => {
      ctx.save();
      ctx.translate((i % 4) * 256, Math.floor(i / 4) * 256);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = ctx.strokeStyle = '#2b2928';
      ctx.lineWidth = 12;
      ctx.lineCap = ctx.lineJoin = 'round';
      switch (i) {
        case 0:
          figma();
          break;
        case 1:
        case 2:
        case 3:
          ctx.fillStyle = ['', '#55c6ff', '#ffa62b', '#c2baff'][i];
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 108px Helvetica, Arial, sans-serif';
          ctx.fillText(['', 'Ps', 'Ai', 'Ae'][i], 128, 136);
          break;
        case 4:
          stroke('M81 64 L179 147 L130 144 L105 191 Z', true);
          break;
        case 5:
          stroke(
            'M73 67 L157 92 L171 136 L141 166 L96 154 Z M75 69 L119 113 M136 174 L179 131 L195 147 L152 190 Z'
          );
          dot(124, 118, 14);
          break;
        case 6:
          stroke('M68 164 Q128 36 188 164 M70 99 H186');
          dot(68, 164, 13);
          dot(188, 164, 13);
          ctx.fillRect(110, 80, 36, 36);
          break;
        case 7:
          stroke('M91 92 L55 128 L91 164 M165 92 L201 128 L165 164 M145 70 L111 186');
          break;
        case 8:
          stroke(
            'M101 101 H78 A23 23 0 1 1 101 78 V178 A23 23 0 1 1 78 155 H178 A23 23 0 1 1 155 178 V78 A23 23 0 1 1 178 101 Z'
          );
          break;
        case 9:
          stroke('M70 108 H143 Q182 108 182 148 Q182 184 143 184 H113 M105 72 L69 108 L105 145');
          break;
        case 10:
          stroke('M56 128 Q128 34 200 128 Q128 222 56 128 Z');
          dot(128, 128, 22);
          break;
        case 11:
          stroke('M91 63 L191 128 L91 193 Z', true);
          break;
      }
      ctx.restore();
    });
  });
}

export function keyPad() {
  const pad = new T.Group();
  pad.name = 'Design keypad';
  const nickel = finish(0xd5d5cd, 0.67, 0.27);
  const porcelain = finish(0xede8db, 0.13, 0.31);
  const seam = finish(0x454440, 0.46, 0.42);
  panel(pad, nickel, 0, 0, -0.174, 2.375, 1.698, 0.2, 0.163, 0.06);
  panel(pad, seam, 0, 0, -0.084, 2.382, 1.705, 0.053, 0.148, 0.022);
  panel(pad, porcelain, 0, 0, 0.002, 2.4, 1.72, 0.142, 0.15, 0.042);
  panel(pad, nickel, 0, 0, 0.073, 2.232, 1.57, 0.041, 0.081, 0.014);
  panel(pad, seam, 0, 0, 0.093, 2.203, 1.542, 0.034, 0.071, 0.012);

  // The caps share one atlas. Keep a small gutter around each tile so that
  // the contrasting legends stay clean when viewed obliquely or far away.
  const caps = finish(0xffffff, 0.04, 0.37, toolLegends());
  for (let i = 0; i < 12; i++) {
    const col = i % 4,
      row = Math.floor(i / 4);
    const key = shell(0.514, 0.478, 0.185, 0.101, 0.032, 0.034, 0.011);
    const uv = key.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, (col + 0.025 + uv.getX(j) * 0.95) / 4, (2 - row + 0.025 + uv.getY(j) * 0.95) / 3);
    }
    place(pad, key, caps, (col - 1.5) * 0.54, (1 - row) * 0.5, 0.1825);
  }

  // Rubber feet and screw heads are visible when the pad turns over.
  const rubber = finish(0x555454, 0.02, 0.7);
  for (const x of [-1, 1])
    for (const y of [-0.68, 0.68]) {
      barrel(pad, rubber, x, y, -0.268, 0.08, 0.014);
      barrel(pad, nickel, x, y, -0.271, 0.023, 0.008);
    }
  return pad;
}

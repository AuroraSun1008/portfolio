import * as T from './assets/sway/live/vendor/three/three.module.min.js';

const tau = Math.PI * 2;
const v = (x, y, z) => new T.Vector3(x, y, z);
const standard = (color, metalness, roughness, extra) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function canvas(w, h) {
  const sheet = document.createElement('canvas');
  sheet.width = w;
  sheet.height = h;
  return sheet.getContext('2d');
}
function texture(context, color = true) {
  const map = new T.CanvasTexture(context.canvas);
  if (color) map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
// Repeatable tooling marks, independent of the scene's animation clock.
function grain(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// A rounded outline with a second, smaller bevel on its front and back edges.
// Planar UVs let artwork wrap naturally to the rolled edge of a cover.
function plate(w, h, d, radius, bevel) {
  const x = w / 2 - bevel,
    y = h / 2 - bevel,
    r = radius - bevel;
  const s = new T.Shape();
  s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  s.absarc(x - r, -y + r, r, Math.PI * 1.5, tau);
  s.closePath();
  const g = new T.ExtrudeGeometry(s, {
    depth: d - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 5,
  });
  g.translate(0, 0, bevel - d / 2);
  const { position, uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + position.getX(i) / w, 0.5 + position.getY(i) / h);
  return g;
}

function centerModel(model, w, h, d) {
  const bounds = new T.Box3().setFromObject(model, true);
  model.position.sub(bounds.getCenter(new T.Vector3()));
  const size = bounds.getSize(new T.Vector3());
  const root = new T.Group();
  root.add(model);
  root.scale.set(w / size.x, h / size.y, Math.min(1, d / size.z));
  // Keep a unit-scale handle for the scene's entrance and selection animations.
  return new T.Group().add(root);
}

function solarArray() {
  const c = canvas(640, 480);
  c.fillStyle = '#7696af';
  c.fillRect(0, 0, 640, 480);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 5; j++) {
      const x = 80 * i,
        y = 96 * j;
      const sheen = c.createLinearGradient(x, y, x + 70, y + 75);
      sheen.addColorStop(0, (i + j) % 3 ? '#184d9a' : '#2667bf');
      sheen.addColorStop(0.6, '#102d68');
      sheen.addColorStop(1, '#071743');
      c.fillStyle = sheen;
      c.beginPath();
      c.roundRect(x + 1.5, y + 1.5, 77, 93, 8);
      c.fill();
      c.fillStyle = '#8cbcec88';
      c.fillRect(x + 39, y + 1, 2, 94);
      for (let k = 0; k < 10; k++) c.fillRect(x + 4, y + 8 + k * 9, 72, 0.9);
    }
  c.fillStyle = '#b3c8cf';
  c.fillRect(316, 0, 8, 480);
  for (const x of [4, 320, 636])
    for (const y of [3, 477]) {
      c.fillStyle = '#efb34f';
      c.fillRect(x - 9, y - 8, 18, 16);
    }
  return standard(0xffffff, 0.38, 0.32, { map: texture(c) });
}

function insulation() {
  const c = canvas(320, 320),
    rand = grain(27);
  c.fillStyle = '#aba39d';
  c.fillRect(0, 0, 320, 320);
  // Triangular folds of metallized thermal blanket, used only as a bump map.
  for (let i = 0; i < 1450; i++) {
    const x = rand() * 320,
      y = rand() * 320,
      r = 3 + rand() * 31;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rand() * r, y - r);
    c.lineTo(x - r, y + rand() * r);
    c.fillStyle = rand() < 0.5 ? '#ffffff47' : '#17171742';
    c.fill();
  }
  const bumpMap = texture(c, false);
  return standard(0xffb63c, 0.58, 0.34, { map: bumpMap, bumpMap, bumpScale: 0.22 });
}

export function probe() {
  const model = new T.Group();
  const alloy = standard(0xe3e9ef, 0.72, 0.27);
  const nickel = standard(0x8293a8, 0.75, 0.34);
  const black = standard(0x172336, 0.55, 0.34);
  const brass = standard(0xffb13f, 0.58, 0.28);
  const orange = standard(0xff5714, 0.18, 0.29, { emissive: 0xff3b00, emissiveIntensity: 0.68 });
  const cyan = standard(0x82ffff, 0.22, 0.23, { emissive: 0x1edefc, emissiveIntensity: 0.85 });
  const cells = solarArray();
  const pin = new T.SphereGeometry(1, 20, 12);
  const orb = (parent, mat, x, y, z, r) => {
    const ball = add(parent, pin, mat, x, y, z);
    ball.scale.setScalar(r);
    return ball;
  };
  function strut(parent, mat, r, a, b) {
    const dir = b.clone().sub(a);
    const tube = add(parent, new T.CylinderGeometry(r, r, dir.length(), 16), mat);
    tube.position.lerpVectors(a, b, 0.5);
    tube.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize());
    return tube;
  }

  // The insulated bus and two titanium end caps.
  const wrap = plate(0.84, 0.82, 0.72, 0.17, 0.065);
  const { normal, position, uv } = wrap.attributes;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(normal.getX(i)) > 0.7) uv.setX(i, 0.5 + position.getZ(i) / 0.72);
    if (Math.abs(normal.getY(i)) > 0.7) uv.setY(i, 0.5 + position.getZ(i) / 0.72);
  }
  add(model, wrap, insulation());
  const cap = plate(0.8, 0.69, 0.072, 0.135, 0.025);
  add(model, cap, alloy, 0, 0, 0.356);
  add(model, cap, nickel, 0, 0, -0.356);
  add(model, plate(0.674, 0.584, 0.064, 0.119, 0.023), black, 0, 0, 0.388);
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    wing.position.set(side * 1.047, 0, 0);
    wing.rotation.x = -0.18 + side * 0.095;
    model.add(wing);
    add(wing, plate(0.878, 0.691, 0.055, 0.041, 0.017), alloy);
    add(wing, plate(0.829, 0.638, 0.018, 0.021, 0.006), cells, 0, 0, 0.031);
    add(wing, plate(0.824, 0.637, 0.018, 0.019, 0.006), cells, 0, 0, -0.031);
    strut(model, nickel, 0.065, v(side * 0.408, 0, 0), v(side * 0.646, 0, 0));
    strut(model, brass, 0.091, v(side * 0.493, 0, 0), v(side * 0.545, 0, 0));
    for (const end of [-1, 1]) {
      strut(model, alloy, 0.024, v(side * 0.54, 0, 0), v(side * 0.62, end * 0.223, 0));
      orb(model, nickel, side * 0.345, end * 0.245, 0.394, 0.024);
    }
  }

  // Recessed camera, internal iris, convex front glass and reflected highlights.
  function lens(radius, z, depth, mat) {
    add(model, new T.CylinderGeometry(radius, radius, depth, 48), mat, -0.038, 0.016, z).rotation.x = Math.PI / 2;
  }
  lens(0.255, 0.434, 0.048, nickel);
  lens(0.231, 0.469, 0.056, alloy);
  lens(0.203, 0.49, 0.059, black);
  const glass = standard(0x063661, 0.45, 0.105, { emissive: 0x001026 });
  orb(model, glass, -0.038, 0.016, 0.512, 0.166).scale.z = 0.064;
  add(model, new T.TorusGeometry(0.172, 0.012, 10, 48), brass, -0.038, 0.016, 0.524);
  add(model, new T.TorusGeometry(0.111, 0.006, 8, 40), cyan, -0.038, 0.016, 0.562);
  orb(model, black, -0.038, 0.016, 0.573, 0.088).scale.z = 0.016;
  orb(model, cyan, -0.107, 0.089, 0.578, 0.025);
  orb(model, alloy, -0.06, 0.121, 0.572, 0.011);
  for (let i = 0; i < 2; i++) {
    orb(model, nickel, 0.265, 0.105 - i * 0.125, 0.419, 0.049);
    orb(model, i ? orange : cyan, 0.265, 0.105 - i * 0.125, 0.447, 0.034);
  }

  // The feed horn sits above a true parabolic reflector on three stays.
  const dish = new T.Group();
  dish.position.set(0.086, 0.502, 0.004);
  dish.quaternion.setFromUnitVectors(v(0, 1, 0), v(0.4, 0.65, 0.8).normalize());
  model.add(dish);
  strut(model, nickel, 0.084, v(0.086, 0.365, 0), dish.position);
  orb(model, brass, 0.086, 0.485, 0.004, 0.106);
  const profile = [];
  for (let i = 0; i <= 16; i++) profile.push(new T.Vector2(i * 0.019, 0.113 * (i / 16) ** 2));
  const porcelain = standard(0xfff7e6, 0.27, 0.36, { side: T.DoubleSide });
  add(dish, new T.LatheGeometry(profile, 56), porcelain);
  add(dish, new T.TorusGeometry(0.304, 0.015, 9, 56), alloy, 0, 0.113).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3;
    strut(dish, nickel, 0.008, v(0.273 * Math.sin(a), 0.09, 0.273 * Math.cos(a)), v(0, 0.279, 0));
  }
  strut(dish, brass, 0.047, v(0, 0.234, 0), v(0, 0.31, 0));
  orb(dish, orange, 0, 0.313, 0, 0.036);
  strut(model, nickel, 0.018, v(-0.27, 0.341, 0.01), v(-0.41, 0.763, 0.01));
  strut(model, alloy, 0.041, v(-0.27, 0.341, 0.01), v(-0.32, 0.51, 0.01));
  orb(model, orange, -0.41, 0.763, 0.01, 0.049);

  // Underbody propulsion collar, micro-thrusters and telemetry aerial.
  for (const side of [-1, 1]) {
    add(model, new T.CylinderGeometry(0.09, 0.133, 0.145, 24), nickel, side * 0.193, -0.453);
    add(model, new T.CylinderGeometry(0.139, 0.139, 0.032, 24), alloy, side * 0.193, -0.522);
    add(model, new T.CylinderGeometry(0.104, 0.104, 0.018, 24), black, side * 0.193, -0.537);
  }
  strut(model, alloy, 0.013, v(0, -0.4, 0.1), v(0, -0.773, 0.1));
  strut(model, brass, 0.043, v(0, -0.428, 0.1), v(0, -0.55, 0.1));
  orb(model, cyan, 0, -0.773, 0.1, 0.033);
  model.rotation.set(0.081, -0.155, 0.079);
  return centerModel(model, 2.95, 1.7, 1.23);
}

// Draw the die once. The same mark controls foil colour, reflection and relief.
function academicSeal() {
  const c = canvas(704, 968);
  c.fillStyle = c.strokeStyle = '#fff';
  c.lineJoin = c.lineCap = 'round';
  function oval(x, y, rx, ry, weight, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, tau);
    if (weight) {
      c.lineWidth = weight;
      c.stroke();
    } else c.fill();
  }
  function line(points, weight) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    if (weight) {
      c.lineWidth = weight;
      c.stroke();
    } else c.fill();
  }
  function star(x, y, r) {
    line([
      [x, y - r],
      [x + r * 0.21, y - r * 0.22],
      [x + r * 0.87, y],
      [x + r * 0.21, y + r * 0.22],
      [x, y + r],
      [x - r * 0.21, y + r * 0.22],
      [x - r * 0.87, y],
      [x - r * 0.21, y - r * 0.22],
    ]);
  }
  const cx = 357,
    cy = 488;
  function title(text, size, width, y) {
    c.font = 'bold ' + size + 'px Georgia, "Times New Roman", serif';
    const letters = Array.from(text);
    const widths = letters.map((ch) => c.measureText(ch).width);
    const tracking = (width - widths.reduce((a, b) => a + b, 0)) / (letters.length - 1);
    let x = cx - width / 2;
    letters.forEach((letter, i) => {
      c.fillText(letter, x, y);
      x += tracking + widths[i];
    });
  }
  for (const inset of [42, 51]) {
    c.beginPath();
    c.roundRect(inset + 10, inset, 694 - 2 * inset, 968 - 2 * inset, 37);
    c.lineWidth = inset === 42 ? 3.5 : 1.5;
    c.stroke();
  }
  title('EDUCATION', 81, 533, 206);
  title('SCAD  /  TROY', 49, 440, 802);
  for (const y of [112, 869]) {
    line(
      [
        [cx - 86, y],
        [cx - 26, y],
      ],
      2
    );
    line(
      [
        [cx + 26, y],
        [cx + 86, y],
      ],
      2
    );
    star(cx, y, 16);
  }
  c.save();
  c.translate(cx, cy);
  oval(0, 0, 177, 177, 5);
  oval(0, 0, 192, 192, 2);
  for (let i = 0; i < 60; i++) {
    const a = (i * tau) / 60;
    line(
      [
        [Math.cos(a) * 181, Math.sin(a) * 181],
        [Math.cos(a) * 188, Math.sin(a) * 188],
      ],
      i % 5 ? 1.6 : 4
    );
  }
  // An oblique ellipse passes behind the mortarboard.
  oval(0, 0, 262, 102, 5, -0.42);
  for (const a of [0.04, Math.PI + 0.18]) {
    c.save();
    c.rotate(-0.42);
    oval(262 * Math.cos(a), 102 * Math.sin(a), 11, 11);
    c.restore();
  }
  for (const [x, y, r] of [
    [-166, -122, 18],
    [195, 99, 24],
    [-81, -116, 12],
    [87, 117, 12],
    [29, -128, 17],
    [-40, 131, 13],
  ])
    star(x, y, r);
  c.globalCompositeOperation = 'destination-out';
  oval(0, 0, 147, 109);
  c.globalCompositeOperation = 'source-over';
  line([
    [-133, -25],
    [0, -84],
    [133, -25],
    [0, 29],
  ]);
  c.beginPath();
  c.moveTo(-85, -1);
  c.lineTo(0, 40);
  c.lineTo(85, -1);
  c.lineTo(85, 47);
  c.quadraticCurveTo(0, 107, -85, 47);
  c.closePath();
  c.fill();
  line(
    [
      [117, -18],
      [117, 44],
    ],
    7
  );
  oval(117, 46, 9, 9);
  line([
    [117, 50],
    [104, 79],
    [130, 79],
  ]);
  c.restore();
  return c;
}

function leather(seal) {
  const { width, height } = seal.canvas;
  const cover = canvas(width, height);
  const emboss = canvas(width, height);
  const finish = canvas(width, height);
  const rand = grain(731);
  const die = seal.getImageData(0, 0, width, height).data;
  const ink = cover.createImageData(width, height);
  const relief = emboss.createImageData(width, height);
  const metal = finish.createImageData(width, height);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const foil = die[i + 3] / 255;
      const tooth = rand() + rand() - 1;
      const edge = Math.min(1, x / 20, y / 18, (width - x) / 20, (height - y) / 18);
      const crease = Math.abs(x - 30);
      const shade = (0.58 + 0.42 * edge) * (crease < 3 ? 0.46 : crease < 6 ? 1.18 : 1);
      const hide = (1 - foil) * (shade + 0.16 * tooth);
      const gold = foil * (1 + 0.06 * tooth + 0.095 * Math.cos((x + y * 0.57) / 58));
      ink.data[i] = 15 * hide + 250 * gold;
      ink.data[i + 1] = 43 * hide + 201 * gold;
      ink.data[i + 2] = 76 * hide + 104 * gold;
      ink.data[i + 3] = 255;
      metal.data[i + 1] = 172 - 94 * foil;
      metal.data[i + 2] = 5 + 111 * foil;
      metal.data[i + 3] = 255;
      relief.data[i] = foil ? 165 + 75 * foil : 118 + tooth * 40;
      relief.data[i + 3] = 255;
    }
  }
  cover.putImageData(ink, 0, 0);
  emboss.putImageData(relief, 0, 0);
  finish.putImageData(metal, 0, 0);
  const orm = texture(finish, false);
  return standard(0xffffff, 1, 1, {
    map: texture(cover),
    bumpMap: texture(emboss, false),
    bumpScale: 0.038,
    roughnessMap: orm,
    metalnessMap: orm,
  });
}

export function passport() {
  const model = new T.Group();
  const blue = standard(0x0e2645, 0.07, 0.61);
  const cover = plate(1.408, 1.936, 0.042, 0.078, 0.014);
  add(model, cover, leather(academicSeal()), 0.036, 0.057, 0.099);
  add(model, cover, blue, 0.036, 0.057, -0.099);

  // A continuous, curved bookcloth spine and a recessed, stepped page block.
  const spine = plate(0.223, 0.24, 1.93, 0.105, 0.014);
  add(model, spine, blue, -0.6285, 0.057, 0).rotation.x = Math.PI / 2;
  const paper = standard(0xfff2ce, 0.02, 0.77);
  const shadow = standard(0xbda881, 0.04, 0.7);
  const pages = plate(1.29, 1.868, 0.019, 0.057, 0.003);
  add(model, plate(1.28, 1.859, 0.16, 0.053, 0.006), shadow, 0.056, 0.057);
  for (let i = 0; i < 7; i++) add(model, pages, paper, 0.056 + (i % 2) * 0.003, 0.057, (i - 3) * 0.022);

  const ribbon = new T.Shape();
  ribbon.moveTo(-0.071, 0.185);
  ribbon.lineTo(-0.071, 0);
  ribbon.lineTo(0, 0.046);
  ribbon.lineTo(0.071, 0);
  ribbon.lineTo(0.071, 0.185);
  ribbon.closePath();
  const silk = standard(0xca421d, 0.1, 0.49);
  const tab = new T.ExtrudeGeometry(ribbon, {
    depth: 0.009,
    bevelSize: 0.002,
    bevelThickness: 0.002,
    bevelSegments: 2,
  });
  add(model, tab, silk, 0.438, -1.023, 0.013);
  const thread = standard(0xffb246, 0.3, 0.47);
  for (const side of [-1, 1])
    add(model, new T.BoxGeometry(0.006, 0.116, 0.015), thread, 0.438 + 0.055 * side, -0.949, 0.017);
  return centerModel(model, 1.48, 2.05, 0.24);
}

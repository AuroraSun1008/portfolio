// HTML keeps the same hit targets and deep links with or without WebGL.
const stage = document.querySelector('.mission');
const canvas = stage.querySelector('canvas');
const folder = stage.querySelector('.case-file');
const openLabel = folder.getAttribute('aria-label');
const back = stage.querySelector('.return-link');
const collection = stage.querySelector('.collection');
const reading = stage.querySelector('.reading');
const turn = stage.querySelector('.turn-object');
const turnHint = turn.querySelector('span');
const flipLabel = turnHint.textContent;
const map = stage.querySelector('.flight-path');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width:1024px) and (max-aspect-ratio:9/10), (max-width:550px)');
const buttons = [...collection.querySelectorAll('button')];
const byKey = Object.fromEntries(buttons.map((el) => [el.dataset.item, el]));
const keys = Object.keys(byKey);
const clamp = (n) => Math.min(1, Math.max(n, 0));
const mix = (a, b, p) => a + (b - a) * p;
const smooth = (p) => p * p * (3 - 2 * p);
const ramps = (p, start, end) => smooth(clamp((p - start) / (end - start)));
const toPx = (n) => n.toFixed(2) + 'px';
let view, scene, width, height, closed, opened, layout;
let spread = 0,
  select = 0,
  active = null,
  hover = null,
  drag = null,
  angle = 0,
  targetAngle = 0;
let dragged = false,
  shot = -1;
let tx = 0,
  ty = 0,
  tilt = 0,
  pitch = 0,
  elapsed = 0,
  frame = 0,
  last = 0,
  dirty = true;

// Projected centers and scale are shared by the models, labels, and still renderings.
const specs = {
  // center x and y, original tilt, bounding box, width of the square still
  profile: [0.5, 0.212, 0.02, -0.22, -0.09, 1.86, 2.48, 3.2],
  focus: [0.276, 0.32, -0.18, 0.3, 0.26, 3.13, 2.03, 3.6],
  education: [0.135, 0.65, -0.165, 0.345, -0.16, 1.96, 2.32, 2.88],
  tools: [0.724, 0.32, -0.43, -0.22, -0.2, 2.83, 2.24, 3.36],
  life: [0.865, 0.65, -0.17, -0.315, 0.12, 2.76, 2.06, 3.4],
};
function box(el, x, y, w, h, sprite) {
  for (const [key, n] of Object.entries({ x, y, w, h, sprite })) el.style.setProperty('--' + key, toPx(n));
}

function layoutArchive() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  if (!width || !height) return;
  const phone = narrow.matches;
  const tall = height > width * 1.02;
  const area = Math.min(width, 1.94 * height, 1680);
  const unit = Math.min(area * 0.083, height * 0.112);
  const compactUnit = Math.min(0.125 * width, 0.079 * height);
  const fileUnit = Math.min(width * (phone ? 0.108 : 0.074), height * 0.111);
  const fileX = width * 0.518,
    fileY = height * (phone ? 0.437 : 0.47);
  closed = { x: fileX, y: fileY, s: fileUnit };
  const fs = tall ? compactUnit * 0.407 : Math.min(area * 0.038, height * 0.053);
  opened = { x: tall ? width * 0.747 : width * 0.514, y: height * (tall ? 0.776 : 0.733), s: fs };
  if (view === 'cover') box(folder, fileX, fileY, fileUnit * 7.36, fileUnit * 4.96, fileUnit * 9.4);
  else box(folder, opened.x, opened.y, fs * 7.7, fs * 5.9, fs * 10);
  const indexPoints = [];
  const oldLayout = layout;
  layout = {};
  for (const [i, key] of keys.entries()) {
    const button = byKey[key];
    const [ux, uy, rx, ry, rz, w, h, sprite] = specs[key];
    const x = tall ? width * (i % 2 ? 0.743 : 0.257) : width * 0.5 + area * (ux - 0.5);
    const y = height * (tall ? 0.185 + Math.floor(i / 2) * 0.289 : uy);
    const size = (tall ? compactUnit : unit) * (key === 'profile' ? 1.01 : key === 'education' ? 0.95 : 1);
    const wBox = Math.max(size * w, Math.min(108, width * 0.2));
    box(button, x, y + 14, wBox, size * h + 40, size * sprite);
    indexPoints[i] = [x, y];
    const big = phone
      ? Math.min(width * 0.215, 135, Math.max(59, height * 0.142))
      : Math.min(width * 0.144, height * 0.24, 260);
    const detailScale = big * (key === 'focus' ? 0.89 : 1);
    const dx = phone ? width * 0.5 : width * 0.264;
    const dy = phone ? Math.max(55, height * 0.088) + h * detailScale * 0.5 : height * 0.467;
    layout[key] = { x, y, size, rx, ry, rz, dx, dy, detailScale, over: oldLayout?.[key]?.over || 0 };
    if (key === view) {
      box(turn, dx, dy, w * detailScale, h * detailScale, detailScale * sprite);
      stage.style.setProperty('--reading-top', toPx(dy + h * detailScale * 0.5 + 52));
    }
  }
  const points = (tall ? [0, 1, 3, 2, 4] : [2, 1, 0, 3, 4]).map((i) => indexPoints[i]);
  map.querySelector('path').setAttribute('d', 'M' + points.join('L'));
  const sparks = [];
  for (let i = 1; i < points.length; i++) {
    const along = height < 460 && !tall ? (i === 1 ? 0.32 : i === 4 ? 0.68 : 0.5) : 0.51;
    const x = mix(points[i - 1][0], points[i][0], along);
    const y = mix(points[i - 1][1], points[i][1], along);
    const spark = document.createElementNS(map.namespaceURI, 'path');
    spark.setAttribute('d', 'M' + x + ' ' + y + 'm0 -7q0 7 6 7q-6 0 -6 7q0 -7 -6 -7q6 0 6 -7Z');
    sparks.push(spark);
  }
  map.querySelector('g').replaceChildren(...sparks);
  scene?.resize(width, height);
  invalidate();
}
function readHash() {
  const key = location.hash.slice(1);
  return key === 'archive' || keys.includes(key) ? key : 'cover';
}
function renderPage() {
  const previous = view;
  view = readHash();
  if (previous === view) return;
  const detail = keys.includes(view);
  stage.dataset.view = view;
  stage.toggleAttribute('data-detail', detail);
  if (detail) active = view;
  hover = null;
  drag = null;
  if (detail) angle = targetAngle = 0;
  turnHint.textContent = flipLabel;
  dragged = false;
  if (!previous || reduced.matches) {
    spread = Number(view !== 'cover');
    select = Number(detail);
  }
  folder.hidden = detail;
  folder.setAttribute('aria-label', view === 'cover' ? openLabel : folder.dataset.close);
  folder.setAttribute('aria-expanded', String(view !== 'cover'));
  collection.hidden = view !== 'archive';
  back.hidden = reading.hidden = turn.hidden = !detail;
  for (const page of reading.children) page.hidden = page.dataset.page !== view;
  if (view === 'life') prepareNeighbors();
  turn.querySelector('img')?.remove();
  turn.disabled = !scene;
  if (detail && !scene) turn.append(byKey[view].querySelector('img').cloneNode());
  if (view === 'archive') {
    for (const button of buttons)
      button.querySelector('span').style.opacity =
        scene && (spread < 1 || select > 0) && !reduced.matches ? '0' : '1';
  }
  layoutArchive();
  if (previous) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    reading.scrollTop = 0;
    const target = detail
      ? reading.querySelector('article:not([hidden]) h2')
      : view === 'archive'
        ? byKey[previous] || buttons[0]
        : folder;
    if (detail || keyboard) target.focus({ preventScroll: true });
  }
}
function go(key) {
  if (key !== 'cover') location.hash = key;
  else {
    history.pushState(null, '', location.pathname + location.search);
    renderPage();
  }
}
folder.addEventListener('click', () => go(view === 'cover' ? 'archive' : 'cover'));
back.addEventListener('click', () => go('archive'));
for (const button of buttons) {
  const key = button.dataset.item;
  button.addEventListener('click', () => go(key));
  button.addEventListener('pointerenter', () => (hover = key));
  button.addEventListener('pointerleave', () => (hover = null));
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) hover = key;
  });
  button.addEventListener('blur', () => (hover = null));
}
let keyboard = false;
window.addEventListener('pointerdown', () => (keyboard = false), { passive: true });
window.addEventListener('hashchange', renderPage);
window.addEventListener('keydown', (event) => {
  keyboard = true;
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'Escape' && view !== 'cover') go(view === 'archive' ? 'cover' : 'archive');
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const dir = event.key === 'ArrowRight' ? 1 : -1;
  if (view === 'life') showPhoto(dir);
  if (view === 'archive') {
    const order = height > width * 1.02 ? [0, 1, 2, 3, 4] : [2, 1, 0, 3, 4];
    const idx = order.indexOf(buttons.indexOf(document.activeElement));
    buttons[order[(idx + dir + keys.length) % keys.length]].focus();
  }
});

const album = stage.querySelector('.album');
const slides = [...album.children];
const controls = stage.querySelector('.film-controls');
let slide = 0,
  startTouch = null;
function updateScreen() {
  const img = slides[slide].querySelector('img');
  if (!scene || !img.naturalWidth) return;
  scene.showPhoto(img);
  invalidate();
}
album.addEventListener(
  'load',
  (e) => {
    if (slides[slide].contains(e.target)) updateScreen();
  },
  true
);
function prepareNeighbors() {
  for (const offset of [-1, 1]) {
    slides[(slide + offset + slides.length) % slides.length].querySelector('img').loading = 'eager';
  }
}
function showPhoto(delta) {
  shot = elapsed;
  // Keep the previous print in front of the new one until the browser can paint it.
  const previous = album.querySelector('.previous-print') || slides[slide].querySelector('img');
  const outgoing = previous.cloneNode();
  if (previous.classList.contains('previous-print')) previous.remove();
  outgoing.className = 'previous-print';
  outgoing.alt = '';
  outgoing.style.objectPosition = getComputedStyle(previous).objectPosition || '50% 40%';
  slide = (slide + slides.length + delta) % slides.length;
  const current = slides[slide].querySelector('img');
  current.loading = 'eager';
  prepareNeighbors();
  slides.forEach((el, i) => (el.hidden = i !== slide));
  album.append(outgoing);
  current
    .decode()
    .catch(() => {})
    .then(() => {
      if (!outgoing.isConnected) return;
      updateScreen();
      if (reduced.matches) return outgoing.remove();
      outgoing.animate(
        [
          { opacity: 1 },
          { opacity: 0, transform: 'translateX(' + -12 * delta + 'px) rotate(' + -2 * delta + 'deg)' },
        ],
        { duration: 230, easing: 'ease-out', fill: 'forwards' }
      ).onfinish = () => outgoing.remove();
    });
  controls.querySelector('span').textContent = String(slide + 1).padStart(2, '0') + ' / ' + slides.length;
}
controls.firstElementChild.onclick = () => showPhoto(-1);
controls.lastElementChild.onclick = () => showPhoto(1);
album.addEventListener('pointerdown', (e) => {
  album.setPointerCapture(e.pointerId);
  startTouch = e.clientX;
});
album.addEventListener('pointerup', (e) => {
  if (startTouch !== null && Math.abs(startTouch - e.clientX) > 32) showPhoto(Math.sign(startTouch - e.clientX));
  startTouch = null;
});
album.addEventListener('pointercancel', () => (startTouch = null));
turn.addEventListener('click', (e) => {
  if (dragged && e.detail) return;
  targetAngle = targetAngle === 0 ? Math.PI : 0;
  turnHint.textContent = targetAngle ? turn.dataset.reset : flipLabel;
  invalidate();
});
turn.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  turn.setPointerCapture(e.pointerId);
  dragged = false;
  drag = { x: e.clientX, from: targetAngle };
});
turn.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!dragged && Math.abs(e.clientX - drag.x) < 5) return;
  dragged = true;
  turnHint.textContent = turn.dataset.reset;
  targetAngle = drag.from + ((e.clientX - drag.x) * 5.3) / turn.clientWidth;
  invalidate();
});
turn.addEventListener('lostpointercapture', () => {
  drag = null;
  if (dragged) {
    const cycles = Math.trunc(targetAngle / (2 * Math.PI)) * 2 * Math.PI;
    targetAngle -= cycles;
    angle -= cycles;
  }
  invalidate();
});
window.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'touch') return;
    tx = (2 * e.clientX) / width - 1;
    ty = (2 * e.clientY) / window.innerHeight - 1;
  },
  { passive: true }
);
document.addEventListener('pointerleave', () => {
  tx = ty = 0;
});

// When idle cap rendering at 30 fps. Pointer input and transitions use the display refresh rate.
function invalidate() {
  dirty = true;
  if (scene && !frame && !document.hidden) frame = requestAnimationFrame(draw);
}
function draw(now) {
  frame = 0;
  if (!scene || document.hidden || !width || !height) return;
  const still = reduced.matches;
  const targetSpread = Number(view !== 'cover');
  const targetSelect = Number(keys.includes(view));
  const busy =
    elapsed - shot < 0.3 ||
    spread !== targetSpread ||
    select !== targetSelect ||
    Math.abs(angle - targetAngle) > 0.002 ||
    Math.abs(tilt - tx) + Math.abs(pitch - ty) > 0.02 ||
    keys.some((k) => Math.abs(layout[k].over - Number(hover === k)) > 0.02);
  if (!dirty && !busy && now - last < 31) {
    frame = requestAnimationFrame(draw);
    return;
  }
  const dt = Math.min(0.065, Math.max(0, (now - last) * 0.001));
  last = now;
  dirty = false;
  elapsed += still ? 0 : dt;
  const time = still ? 0 : elapsed;
  const follow = still ? 1 : 1 - Math.exp(-dt * 10);
  const approach = (n, target, rate) =>
    still ? target : n + Math.sign(target - n) * Math.min(dt * rate, Math.abs(target - n));
  const dirtyLabels = spread !== targetSpread || select !== targetSelect;
  spread = approach(spread, targetSpread, view === 'cover' ? 1.22 : 0.92);
  select = approach(select, targetSelect, 1.85);
  const chosen = smooth(select);
  tilt = mix(tilt, still ? 0 : tx, follow);
  pitch = mix(pitch, still ? 0 : ty, follow);
  angle = mix(angle, targetAngle, follow);
  // The clasp moves first, then the dividers spread and release each object.
  const fold = ramps(spread, 0.06, 0.77);
  const unlock = ramps(spread, 0.015, 0.61);
  const unfold = ramps(spread, 0.29, 0.82);
  const fx = mix(closed.x, opened.x, fold);
  const fy = mix(closed.y, opened.y, fold);
  const sin = (rate) => Math.sin(time * rate);
  const poses = {
    cover: {
      x: fx,
      y: fy + sin(1.35) * (1 - fold * 0.5) * 6 + chosen * height * 0.58,
      z: 0,
      scale: mix(closed.s, opened.s, fold) * (1 - chosen),
      rx: mix(-0.22, 0.49, fold) + pitch * 0.115 + sin(0.81) * 0.026,
      ry: mix(0.34, -0.24, fold) + tilt * 0.23 + sin(0.76) * 0.046,
      rz: mix(0.072, -0.09, fold) - tilt * 0.043 + sin(0.84) * 0.021,
    },
  };
  keys.forEach((key, i) => {
    const p = layout[key],
      selected = key === active;
    const zoom = selected ? chosen : 0;
    p.over = mix(p.over, Number(!still && key === hover), follow);
    const flight = ramps(spread, 0.36 + 0.038 * i, 0.81 + 0.045 * i);
    if (view === 'archive' && (spread < 1 || dirtyLabels || chosen > 0)) {
      byKey[key].querySelector('span').style.opacity = ramps(flight * (1 - chosen), 0.86, 1);
    }
    if (!flight) return;
    const arc = Math.sin(Math.PI * flight);
    const lift = still ? 0 : Math.sin(time * 1.43 + i * 2.1);
    const unit = mix(p.size, p.detailScale, zoom);
    const pull = selected ? 1 : 1 - chosen;
    // Send the other props back into the archive while the active one comes forward.
    poses[key] = {
      x: mix(mix(fx + (i - 2) * opened.s * 0.36, p.x, flight), selected ? p.dx : fx, chosen),
      y:
        mix(mix(fy - opened.s * 1.48, p.y, flight) - arc * height * 0.145, selected ? p.dy : fy, chosen) +
        lift * 4 -
        p.over * 6,
      z: opened.s * 2.8 + zoom * 380,
      scale: unit * flight * pull * (1 + 0.105 * p.over),
      rx: p.rx * (1 - zoom * 0.42) + 0.23 * arc + pitch * (0.13 + zoom * 0.16) + lift * 0.044,
      ry:
        p.ry * (1 - zoom * 0.54) +
        tilt * (0.26 + zoom * 0.14) +
        (i % 2 ? 1 : -1) * (0.92 * arc + 0.47 * p.over) +
        zoom * angle,
      rz: p.rz * (1 - 0.71 * zoom) + (2 - i) * 0.26 * arc + sin(0.92 + i * 0.15) * 0.038,
    };
  });
  const shutter = still ? 0 : 1 - ramps(elapsed - shot, 0, 0.26);
  scene.draw(poses, unlock, unfold, time, tilt, shutter);
  if (!still) frame = requestAnimationFrame(draw);
}

renderPage();
new ResizeObserver(layoutArchive).observe(canvas);
narrow.addEventListener('change', layoutArchive);
reduced.addEventListener('change', invalidate);
document.addEventListener('visibilitychange', invalidate);
canvas.addEventListener('webglcontextlost', () => {
  scene = null;
  turn.disabled = true;
  for (const button of buttons) button.querySelector('span').style.opacity = 1;
  stage.classList.remove('live-scene');
  if (keys.includes(view)) turn.append(byKey[view].querySelector('img').cloneNode());
});
if (canvas.getContext('webgl2', { alpha: true, antialias: true })) {
  import('./orbit-scene.js')
    .then(async ({ createArchive }) => {
      scene = await createArchive(canvas);
      layoutArchive();
      cancelAnimationFrame(frame);
      draw(performance.now());
      stage.classList.add('live-scene');
      turn.disabled = false;
      if (view === 'life') updateScreen();
      turn.querySelector('img')?.remove();
    })
    .catch((error) => console.warn('Using the still archive.', error));
}

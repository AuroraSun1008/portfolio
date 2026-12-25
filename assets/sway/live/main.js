import { makeChoreography } from './choreography.js';
import { musicMotion } from './rhythm.js';
import { drawFallbackForm, drawFallbackFold } from './fallback-forms.js';
import { canvasFingerLights } from './finger-lights.js';
import { deckTheme } from './paper.js';
import { crate } from './crate.js';
import { playOrder, trackKey } from './playlists.js';
import { papers } from './music/prints/papers.js';
import { night } from './music/night/tracks.js';
import { day } from './music/day/tracks.js';
import { printURL } from './covers.js';
import { readArtwork } from './artwork.js';
import { catalog } from './catalog.js';
import { gestureStudio } from './gesture-studio.js';
import { makeGestureMatcher } from './custom-gestures.js';
import { actions } from './gesture-library.js';
import { makeScratchDeck } from './dj-deck.js';
import { bindScratchKeys } from './scratch-keys.js';
import { bindCues } from './hot-cues.js';
import { makeFreeMotion } from './free-motion.js';
import { makeMotionMix } from './motion-mix.js';
import { mixPads, motionLabel } from './mix-pads.js';
import { makeGestureDebug } from './gesture-debug.js';
import { makeSweep } from './sweep.js';
import { fingers, tips } from './performance.js';
import { Deck } from './audio.js';
import { sleeve } from './sleeve.js';
import { trackScore } from './score.js';
import { makeStage } from './visual.js';
import { updateWavePush } from './concert.js';
import { makeLayers, advanceLayers } from './layers.js';
import { columns, makeResonance } from './resonance.js';
import { Hands } from './hands.js';
import { colorDesk } from './colors.js';
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const limit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const clock = (n) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
const num = (i) => String(i).padStart(2, '0');
const library = [
  {
    title: 'Prism Rush',
    url: 'prism.m4a',
    bpm: 128,
    ink: '#d7fc42',
    paper: '#003bff',
  },
  {
    title: 'Undertow',
    url: 'undertow.m4a',
    bpm: 88,
    ink: '#ff9163',
    paper: '#e4ff00',
  },
  {
    title: 'After Hours',
    url: 'after.m4a',
    bpm: 140,
    ink: '#f9b4ff',
    paper: '#ff5a00',
  },
  ...crate,
  ...[...night, ...day].map(track => ({
    ...track,
    cover: './music/prints/' + track.url.split('/').pop().replace('.m4a', '.webp'),
    ink: deckTheme(papers[track.url]).flare,
    paper: papers[track.url],
  })),
];
const order = playOrder(library);
let libraryPaper = library[0].paper, libraryInk = deckTheme(libraryPaper).ink;
const runningTimes = [38, 44, 34, 159, 274, 156, 148, 96, 150];
library.forEach((track, i) => {
  track.cover ||= printURL(track);
  track.artist ||= 'SWAY';
  track.duration ??= runningTimes[i];
  track.visual = trackScore(track);
});
let theme = deckTheme(library[0].paper);
// Choose the phone layout once, so rotating mid-performance never changes the instrument.
const phone = matchMedia('(pointer: coarse), (max-width: 759px)').matches;
const readMix = makeMotionMix();
const beforeMotion = makeFreeMotion({ fine: true, simple: true });
let debug;
const sweep = makeSweep();
let recentHit;
const platter = makeScratchDeck(), matchCustom = makeGestureMatcher();
let studio, resetKeys, cues;
const available = () => live && !drawer.open && !studio?.open && !browsing;
const scratchEnabled = () => available() && !incoming && studio.mode === 'scratch';
let browsing = false, browserView;
const deck = new Deck(),
  drawer = $('#drawer'),
  alertBox = $('#toast');
let active = 0,
  wanted = 0,
  ticket = 0,
  pending = null,
  live = false,
  toastTimer,
  tipTimer,
  stage,
  art,
  colorSet,
  volume = 0.72;
let incoming = false,
  playingWanted = false;
let transitionTimer;
function discTransition() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !art) return;
  clearTimeout(transitionTimer);
  const cover = $('#cover');
  cover.classList.add('changing');
  cover.hidden = false;
  cover.getAnimations().forEach((a) => a.cancel());
  cover.animate(
    [
      { opacity: 0, transform: 'scale(.8)' },
      { opacity: 1, offset: 0.24 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0, transform: 'scale(1.25)' },
    ],
    { duration: 1160, easing: 'ease-in-out' }
  );
  transitionTimer = setTimeout(() => {
    cover.classList.remove('changing');
    cover.hidden = live;
  }, 1150);
}
const fx = { open: 1, turn: 0.5, volume, scratch: 0, drums: [null, null] };
let anchors = [],
  scratchTimer,
  hover = null,
  handLevel = 1,
  cameraState = 'off';
function notify(msg) {
  alertBox.textContent = msg;
  alertBox.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (alertBox.hidden = true), 3900);
}
function tip(msg) {
  $('#tip').textContent = msg;
  $('#tip').classList.remove('hide');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => $('#tip').classList.add('hide'), 5100);
}
function setIcon(button, name, label) {
  button.querySelector('use').setAttribute('href', '#' + name);
  button.setAttribute('aria-label', label);
  button.title = label;
}
function sync() {
  setIcon($('#playToggle'), deck.playing ? 'pause' : 'play', deck.playing ? 'Pause' : 'Play');
  $('#playToggle').classList.toggle('working', incoming);
  if (!deck.playing || incoming) {
    resetPlatter();
    controller.clear();
    releaseCameraFX();
  }
  browserView?.sync();
  window.swayDesk?.report();
}
let handTones = [];
let nextColor = colorDesk((set) => {
  handTones = set.slice(2, 4).map((hex, i) => {
    const rgb = hex
      .slice(1)
      .match(/../g)
      .map((x) => Math.round(120 + parseInt(x, 16) * 0.53));
    const color = 'rgb(' + rgb.join(',') + ')';
    document.documentElement.style.setProperty(i ? '--right-hand' : '--left-hand', color);
    return color;
  });
  colorSet = set;
  stage?.colors(set);
});
try {
  art = sleeve($('#sleeve'), library[0], applyPaper);
} catch {
  $('#backup').hidden = false;
  $('#sleeve').hidden = true;
}
function updateBrowserColor() {
  $('meta[name=theme-color]').content = browsing ? libraryPaper : live ? '#040307' : library[active].paper;
}
function applyPaper(track) {
  if (library[active] !== track) return;
  theme = deckTheme(track.paper);
  const style = document.documentElement.style;
  style.setProperty('--paper', track.paper);
  style.setProperty('--ink', theme.ink);
  style.setProperty('--action', theme.action);
  style.setProperty('--label', theme.label);
  style.setProperty('--acid', track.ink);
  updateBrowserColor();
}
function refreshCover(track) {
  if (track === library[active]) {
    art?.refresh(track);
    $('#backup i').style.background = track.cover ? 'center/cover url("' + track.cover + '")' : track.ink;
  }
}
function updatePosition() {
  const track = library[active], queue = order.current(track);
  $('#meta').textContent =
    (track.bpm ? track.bpm + ' BPM  ·  ' : '') + num(queue.indexOf(track) + 1) + ' / ' + num(queue.length);
}
function repaint() {
  const track = library[active];
  $('#trackname').textContent = track.title;
  $('#info').title = track.title;
  updatePosition();
  $('#duration').textContent = clock(Math.round(deck.duration));
  $('#num').textContent = library.length;
  applyPaper(track);
  refreshCover(track);
  $('#elapsed').textContent = '0:00';
  $('#seek').value = 0;
  nextColor(track.visual.color);
  sync();
}
async function unlock() {
  try {
    await deck.unlock();
    return true;
  } catch {
    notify('Audio is blocked. Allow playback in your browser.');
    return false;
  }
}
async function loadSong(index, play, direction = 1) {
  const myTicket = ++ticket;
  const track = library[index];
  wanted = index;
  incoming = true;
  playingWanted = play;
  sync();
  const ready = play ? unlock() : null;
  try {
    let data;
    if (track.file) data = await track.file.arrayBuffer();
    else {
      const res = await fetch('./music/' + track.url);
      if (!res.ok) throw new Error('Track unavailable');
      data = await res.arrayBuffer();
    }
    if (myTicket !== ticket) return;
    const meta = await deck.load(data, track.file ? null : track.bpm);
    if (myTicket !== ticket) return;
    releaseCameraFX();
    Object.assign(track, meta, { bpm: track.bpm || meta.bpm });
    track.visual = trackScore(track);
    if (index !== active) {
      art?.change(track, direction);
      if (live && !browsing) discTransition();
    }
    active = index;
    cues.track(track);
    fx.drums.fill(null);
    clearTimeout(scratchTimer);
    fx.scratch = 0;
    const mayPlay = !ready || (await ready);
    if (myTicket !== ticket) return;
    if (playingWanted && mayPlay) deck.play();
    incoming = false;
    repaint();
    return true;
  } catch (error) {
    if (myTicket !== ticket) return;
    incoming = false;
    wanted = active;
    playingWanted = deck.playing;
    sync();
    notify(
      error.message === 'This audio is silent.'
        ? error.message
        : 'Could not read this track. Try another MP3, WAV or M4A.'
    );
    if (track.file && !track.duration) {
      library.splice(index, 1);
      if (index < active) {
        active--;
        wanted = active;
      }
      $('#num').textContent = library.length;
    }
    browserView?.refresh();
    if (deck.duration) repaint();
    return false;
  }
}
function pickSong(index, play = true, direction = 1) {
  pending = loadSong(index, play, direction);
  return pending;
}
function skip(d) {
  const next = order.step(wanted, d);
  browserView?.select(next);
  pickSong(next, playingWanted || deck.playing, d);
}
async function toggle() {
  if (deck.playing && !incoming) {
    deck.pause();
    playingWanted = false;
    sync();
    return;
  }
  const allowed = unlock();
  if (incoming) {
    playingWanted = !playingWanted;
    await pending;
  } else if (!deck.duration) {
    return pickSong(active, true);
  } else playingWanted = true;
  if ((await allowed) && playingWanted && !incoming) deck.play();
  sync();
}
all('.next').forEach((b) => (b.onclick = () => skip(1)));
all('.prev').forEach((b) => (b.onclick = () => skip(-1)));
$('#playToggle').onclick = toggle;
deck.onended = () => {
  if (incoming) return;
  const next = order.step(active, 1);
  browserView?.select(next, active);
  pickSong(next, true);
};
function fill(slider) {
  slider.style.setProperty('--pct', (100 * (slider.value - slider.min)) / (slider.max - slider.min) + '%');
}
function setVolume(v) {
  fx.volume = v;
  if (v > 0) volume = v;
  else controller.clear();
  deck.setFX({ volume: v * handLevel });
  $('#volume').value = Math.round(v * 100);
  fill($('#volume'));
  setIcon($('#muteToggle'), v === 0 ? 'mute' : 'vol', v === 0 ? 'Unmute' : 'Mute');
}
setVolume(volume);
$('#volume').oninput = (e) => setVolume(+e.target.value / 100);
$('#muteToggle').onclick = () => setVolume(fx.volume ? 0 : volume);
$('#seek').oninput = (e) => {
  if (!incoming) {
    controller.clear();
    releaseCameraFX();
    deck.seek((+e.target.value * deck.duration) / 1000);
  }
};
const wave = $('#signal'),
  pen = wave.getContext('2d');
function timeline() {
  if (!deck.duration) return;
  const track = library[active],
    pos = deck.time(),
    progress = pos / deck.duration;
  const w = wave.clientWidth,
    h = wave.clientHeight,
    r = Math.min(2, devicePixelRatio || 1);
  if (!w || !h) return;
  if (wave.width !== Math.round(w * r) || wave.height !== Math.round(h * r)) {
    wave.width = Math.round(w * r);
    wave.height = Math.round(h * r);
    pen.setTransform(r, 0, 0, r, 0, 0);
  }
  pen.clearRect(0, 0, w, h);
  const peak = track.waveform || [];
  const count = Math.min(120, Math.floor(w / 3));
  const dx = w / count;
  const ink = browsing ? libraryInk : live ? '#fff' : theme.ink;
  pen.fillStyle = ink;
  for (let j = 0; j < count; j++) {
    const mag = Math.max(...peak.slice(Math.floor((j * 120) / count), Math.floor(((j + 1) * 120) / count)));
    const bh = Math.max(2, Math.round(h * 0.87 * mag));
    pen.globalAlpha = j / count <= progress ? 1 : live && !browsing ? 0.45 : 0.54;
    pen.fillRect(Math.round(dx * j), 0.5 * (h - bh), Math.max(1, Math.round(dx * 0.55)), bh);
  }
  pen.globalAlpha = 1;
  pen.fillStyle = browsing ? ink : live ? colorSet[2] : theme.action;
  pen.fillRect(progress * (w - 3), 0, 3, h);
  $('#elapsed').textContent = clock(pos);
  $('#seek').value = Math.round(progress * 1000);
  $('#seek').setAttribute('aria-valuetext', clock(pos) + ' of ' + clock(Math.round(deck.duration)));
}
function modal(id, title) {
  if (live) {
    resetPlatter();
    releaseCameraFX();
  }
  for (const section of all('#drawer section')) section.hidden = section.id !== id;
  drawer.classList.toggle('colorPicker', id === 'swatches');
  drawer.classList.toggle('playGuide', id === 'help');
  $('#title').textContent = title;
  drawer.showModal();
  drawer.scrollTop = 0;
}
$('#colors').onclick = () => modal('swatches', 'Colors');
$('#closeDialog').onclick = $('#gotIt').onclick = () => drawer.close();
drawer.addEventListener('click', (e) => {
  if (e.target === drawer) {
    const r = drawer.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) drawer.close();
  }
});
// Thin strands trace the arc of the hand, even with reduced motion enabled.
function illustrateMoves() {
  for (const group of all('#help [data-lines]')) {
    if (group.childElementCount) continue;
    const move = group.dataset.lines;
    for (let i = 0; i < 13; i++) {
      const n = i - 6;
      const line = document.createElementNS('http://www.w3.org/2000/svg', move === 'push' ? 'circle' : 'path');
      if (move === 'push') {
        line.setAttribute('cx', 110);
        line.setAttribute('cy', 75);
        line.setAttribute('r', 31 + i * 3.45);
      } else {
        const d = move === 'lift'
          ? 'M6 86 Q40 ' + (14+n*6) + ' 80 80 T156 65'
          : 'M23 ' + (75+n*4) + ' C65 ' + (8+n*3) + ' 129 ' + (149+n*4) + ' 197 ' + (75+n*4);
        line.setAttribute('d', d);
      }
      line.setAttribute('opacity', .84 - .10 * Math.abs(n));
      group.append(line);
    }
  }
}
$('#guide').onclick = () => {
  illustrateMoves();
  modal('help', 'How to Play');
};
function addFiles(files) {
  const added = [...files].filter(
    (f) => f.type.startsWith('audio/') || /\.(mp3|wav|m4a|mp4|aac|ogg|flac|webm)$/i.test(f.name)
  );
  if (!added.length) {
    notify('Choose a music file such as MP3, WAV or M4A.');
    return;
  }
  const known = new Map(library.map((track, i) => [trackKey(track), i]));
  for (const file of added) {
    const key = trackKey({ file });
    if (known.has(key)) continue;
    known.set(key, library.length);
    const { ink, paper } = library[library.length % 3];
    const track = {
      file,
      title: file.name.replace(/\.[^.]+$/, '') || file.name,
      artist: 'Local file',
      ink,
      paper,
    };
    library.push(track);
    readArtwork(file)
      .then(({ title, artist, cover }) => {
        if (!library.includes(track)) return;
        if (title) track.title = title;
        if (artist) track.artist = artist;
        if (cover && !track.cover) track.cover = URL.createObjectURL(cover);
        if (library[active] === track) {
          $('#trackname').textContent = $('#info').title = track.title;
          refreshCover(track);
        }
        browserView.refresh();
      })
      .catch(() => {}); // A malformed tag never blocks playback.
  }
  $('#num').textContent = library.length;
  const start = known.get(trackKey({ file: added[0] }));
  browserView.refresh(start);
  pickSong(start, true);
}
all('.import').forEach(
  (btn) =>
    (btn.onclick = () => {
      drawer.close();
      $('#pick').click();
    })
);
$('#pick').onchange = (e) => {
  if (e.target.files.length) addFiles(e.target.files);
  e.target.value = '';
};
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  if (e.dataTransfer.types.includes('Files')) {
    dragDepth++;
    $('#drop').hidden = false;
  }
});
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) $('#drop').hidden = true;
});
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  $('#drop').hidden = true;
  drawer.close();
  addFiles(e.dataTransfer.files);
});
const record = $('#record');
let dragFrom;
record.onpointerdown = (e) => {
  dragFrom = e.clientX;
  record.setPointerCapture(e.pointerId);
};
record.onpointermove = (e) => {
  if (dragFrom !== undefined) art?.drag(limit((e.clientX - dragFrom) / record.clientWidth, -0.7, 0.7));
  else art?.move(e.clientX / innerWidth - 0.72, e.clientY / innerHeight - 0.42);
};
record.onpointerleave = () => art?.move(0, 0);
record.onpointerup = (e) => {
  const dist = e.clientX - dragFrom;
  dragFrom = undefined;
  art?.drag(0);
  if (Math.abs(dist) > Math.min(45, record.clientWidth * 0.12)) skip(dist < 0 ? 1 : -1);
  else if (Math.abs(dist) < 6) toggle();
};
record.onpointercancel = () => {
  dragFrom = undefined;
  art?.drag(0);
};

function applyFX(open, turn) {
  fx.open = limit(open);
  fx.turn = limit(turn);
  deck.setFX({ ...fx, volume: fx.volume * handLevel });
  const a = $('#open'),
    b = $('#turn');
  a.value = Math.round(fx.open * 100);
  b.value = Math.round(fx.turn * 200 - 100);
  fill(a);
  fill(b);
  $('output[for=open]').value = a.value;
  $('output[for=turn]').value = Math.abs(+b.value);
}
function stopScratch() {
  clearTimeout(scratchTimer);
  fx.scratch = 0;
  deck.release();
  if (motion && deck.playing) deck.flow(motion);
}
function scratch(speed) {
  if (incoming || !deck.playing) return;
  fx.scratch = limit(speed, -3, 3);
  deck.scratch(fx.scratch);
  clearTimeout(scratchTimer);
  scratchTimer = setTimeout(stopScratch, 120);
}
let sensorTimer, sensed = false;
let motion = null, savedFX = [];
// Keep the visual envelope linked to the actual amount sent to the mixer.
// The legacy names here select particle layers and never trigger audio.
function motionArt() {
  const { filter = 0, pitch = 0, echo = 0, reverb = 0 } = motion || {};
  const layers = [[], []];
  for (const effect of savedFX) layers[effect.bank].push(effect.pose);
  if (Math.abs(filter) > .08) layers[filter > 0 ? 1 : 0].push('thumb');
  if (Math.abs(pitch) > .08) layers[pitch < 0 ? 1 : 0].push('middle');
  if (echo > .08) layers[0].push('index');
  if (reverb > .08) layers[1].push('ring');
  const pair = layers.map(notes => ({
    notes, active: notes.length > 0, pose: notes.at(-1) || 'none', depth: .5,
  }));
  fx.live = { pair, fusion: reverb, left: layers[0], right: layers[1] };
  const amount = Math.max(Math.abs(filter), Math.abs(pitch), echo, reverb);
  fx.wave = amount ? { amount, bend: pitch || filter * .68 || echo - reverb, rate: .7 + amount * 1.6 } : null;
}
function customFX(pads) {
  if (!savedFX.length && !pads.length) return;
  savedFX = pads;
  const bank = i => pads.filter(p => p.bank === i).map(p => p.pose);
  deck.perform({left: bank(0), right: bank(1)});
  controller.caption(pads.map(p => p.name).join(' + '));
  motionArt();
}
motionArt();
const controller = mixPads(
  $('#performance'),
  () => {
    if (!available() || debug?.active) return false;
    if (!deck.playing || incoming || !fx.volume) {
      tip(!fx.volume ? 'Unmute to use the pads' : 'Press Play to use the pads');
      return false;
    }
    return true;
  },
  state => {
    motion = state;
    fx.stageMotion = state;
    deck.flow(state);
    motionArt();
  },
  (side, strength) => {
    if (incoming) return false;
    if (!deck.strike(side, strength)) {
      if (!deck.playing) notify('Press Play to add drums.');
      return false;
    }
    recentHit = { side, name: side === 'left' ? 'Kick' : 'Snare', until: performance.now() + 240 };
    fx.drums[side === 'left' ? 0 : 1] = { at: performance.now(), strength };
    return true;
  }
);
function resetFlow() {
  fx.handFlow = false;
  readMix.reset();
  beforeMotion.reset();
  controller.motion(null);
  customFX([]);
  matchCustom.reset();
  platter.reset();
  recentHit = null;
  sweep.reset();
  deck.sweep(null);
  deck.shade(0);
  deck.wave(null);
  motionArt();
}
function resetFX() {
  resetPlatter();
  resetFlow();
  clearTimeout(sensorTimer);
  sensed = false;
  fx.drums.fill(null);
  controller.clear();
  handLevel = 1;
  stopScratch();
  applyFX(1, 0.5);
  anchors = [];
}
$('#open').oninput = (e) => applyFX(+e.target.value / 100, fx.turn);
$('#turn').oninput = (e) => applyFX(fx.open, (100 + +e.target.value) / 200);
$('#reset').onclick = resetFX;
window.addEventListener('blur', () => {
  if (live) resetFX();
});

const pad = $('#stage');
function coords(e) {
  return {
    x: limit(e.clientX / pad.clientWidth),
    y: limit(e.clientY / pad.clientHeight),
    t: performance.now(),
  };
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  resetPlatter();
  releaseCameraFX();
  hover = { ...coords(e), mode: null };
  hover.start = { ...hover };
  $('#tip').classList.add('hide');
};
pad.onpointermove = (e) => {
  if (!hover) return;
  const p = coords(e),
    origin = hover.start,
    dx = p.x - origin.x,
    dy = p.y - origin.y;
  const step = Math.max(6, p.t - hover.t);
  let mode = hover.mode;
  if (!mode && Math.abs(dx) + Math.abs(dy) > 0.013) mode = Math.abs(dx) > Math.abs(dy) ? 'scratch' : 'filter';
  if (mode === 'scratch') {
    anchors = [{ palmX: p.x }];
    scratch(((p.x - hover.x) * 1650) / step);
  }
  if (mode === 'filter') {
    applyFX(1 - (p.y - 0.17) / 0.65, fx.turn);
    anchors = [{ filterY: p.y }];
  }
  hover = { ...p, start: origin, mode };
};
pad.onpointerup =
  pad.onpointercancel =
  pad.onlostpointercapture =
    () => {
      hover = null;
      stopScratch();
      anchors = [];
    };
const cameraBox = $('#cameraPreview'),
  feed = $('#feed'),
  bones = $('#bones'),
  trace = bones.getContext('2d');
// A fixed five-tick scale and a neutral line stay in camera coordinates,
// so a player can repeat a sound even if they cross to the other side.
function drawTone(w, h, hand, db) {
  const readout = $('#toneReadout');
  readout.hidden = !hand;
  if (!hand) return;
  const label = Math.abs(db) < 0.1 ? 'Neutral' : (db > 0 ? 'Bright +' : 'Warm ') + db.toFixed(1) + ' dB';
  if (readout.textContent !== label) readout.textContent = label;
  trace.save();
  trace.lineCap = 'round';
  trace.strokeStyle = '#ffffff85';
  trace.lineWidth = w * 0.003;
  trace.setLineDash([w * 0.011, w * 0.013]);
  trace.beginPath();
  trace.moveTo(0,h/2);
  trace.lineTo(w * 0.90,h/2);
  trace.stroke();
  trace.setLineDash([]);
  trace.shadowColor = '#08070b';
  trace.shadowBlur = w * 0.008;
  trace.strokeStyle = '#fff';
  trace.lineWidth = w * 0.005;
  trace.beginPath();
  for (let i = -2; i <= 2; i++) {
    const y = h * (0.5 + i * 0.152);
    trace.moveTo(w * (i ? 0.935 : 0.91),y);
    trace.lineTo(w * 0.98,y);
  }
  trace.stroke();
  trace.beginPath();
  trace.fillStyle = handTones[hand.side === 'left' ? 0 : 1];
  trace.arc(w * 0.945, h * limit(hand.palmY, 0.04, 0.96), w * 0.022, 0, Math.PI * 2);
  trace.fill();
  trace.restore();
}
function preview(hands, state, feedback) {
  const w = feed.videoWidth,
    h = feed.videoHeight;
  if (!w || !h) return;
  if (bones.width !== w || bones.height !== h) {
    cameraBox.style.setProperty('--feed-aspect', w / h);
    bones.width = w;
    bones.height = h;
  }
  trace.clearRect(0, 0, w, h);
  drawTone(w, h, hands.find((hand) => hand.side === state?.lead), state?.shade);
  if (state?.tones) {
    const lines = [];
    for (const side of ['left', 'right']) {
      const value = state.tones[side];
      const prefix = side === 'left' ? 'L ' : 'R ';
      if (recentHit?.side === side && recentHit.until > state.time) lines.push(prefix + recentHit.name);
      else if (value) {
        const st = value.semitones;
        const label = Math.abs(st) < 0.05 ? 'Spread ↔' :
          (value.bass ? 'Bass ' : '') + (st > 0 ? '+' : '') + st.toFixed(1) + ' st';
        lines.push(prefix + label);
      }
    }
    if (lines.length) {
      const readout = $('#toneReadout');
      readout.textContent = lines.join('\n');
      readout.hidden = false;
    }
  }
  for (const hand of hands) {
    const points = hand.points;
    if (!state?.free && hand.pose === 'pitch') {
      trace.beginPath();
      trace.strokeStyle = handTones[hand.side === 'left' ? 0 : 1];
      trace.lineWidth = w * 0.012;
      trace.moveTo(w * points[4].x, h * points[4].y);
      trace.lineTo(w * points[8].x, h * points[8].y);
      trace.stroke();
    }
    trace.strokeStyle = trace.fillStyle = handTones[hand.side === 'left' ? 0 : 1];
    trace.lineCap = 'round';
    trace.lineWidth = w * 0.0038;
    trace.beginPath();
    for (const chain of [
      [0, 1, 2, 3, 4],
      [0, 5, 6, 7, 8],
      [5, 9, 10, 11, 12],
      [9, 13, 14, 15, 16],
      [13, 17, 18, 19, 20],
      [17, 0],
    ]) {
      for (const [i, k] of chain.entries()) {
        const p = points[k];
        if (i === 0) trace.moveTo(w * p.x, h * p.y);
        else trace.lineTo(w * p.x, h * p.y);
      }
    }
    trace.stroke();
    for (const [j, num] of tips.entries()) {
      const p = points[num];
      const active = (state?.duet && j < 2) || (!state?.free && (
        hand.fingers?.includes(fingers[j]) || hand.pose === fingers[j] ||
        (['pinch', 'pitch'].includes(hand.pose) && j < 2)
      ));
      trace.beginPath();
      trace.arc(w * p.x, h * p.y, w * (active ? 0.02 : 0.008), 0, Math.PI * 2);
      trace.fill();
    }
  }
  const label = feedback || (hands.length
    ? hands
        .map((h) => {
          const pose = h.pose === 'chord' ? h.fingers.length + ' notes' : h.pose;
          return h.side[0].toUpperCase() + ' ' + pose;
        })
        .join(' · ')
    : 'Show your hands');
  const caption = $('#cameraPreview span');
  if (caption.textContent !== label) caption.textContent = label;
}
// Platter and fader are independent. The camera watchdog must not release a
// held key, nor should a key-up release a palm that is still on the deck.
let keyDeck = { speed: null, cut: false }, airDeck = { speed: null, level: 1 };
function applyPlatter() {
  const speed = keyDeck.speed ?? airDeck.speed;
  handLevel = keyDeck.cut ? 0 : airDeck.level;
  deck.setFX({ volume: fx.volume * handLevel });
  if (speed == null || !deck.playing || incoming) stopScratch();
  else {
    scratch(speed);
    clearTimeout(scratchTimer);
  }
}
function resetPlatter() {
  resetKeys?.();
  keyDeck = { speed: null, cut: false };
  airDeck = { speed: null, level: 1 };
  if (studio?.mode === 'scratch' && !hover) applyPlatter();
}
function playCustom({pads, drums, cue}) {
  if (incoming || !deck.playing) return;
  customFX(pads);
  if (cue != null) cues.fire(cue);
  for (const i of drums) controller.strike(i);
  // Stop momentary effects even if a frame never arrives after a match.
  clearTimeout(sensorTimer);
  sensorTimer = setTimeout(releaseCameraFX, 340);
  sensed = true;
}
function releaseCameraFX() {
  clearTimeout(sensorTimer);
  resetFlow();
  if (!sensed) return;
  sensed = false;
  if (studio.mode === 'scratch' && !hover) {
    airDeck = { speed: null, level: 1 };
    anchors = [];
    applyPlatter();
    return;
  }
  handLevel = 1;
  if (!hover) {
    stopScratch();
    anchors = [];
  }
}
function lightTouch(hands, aspect, now, occupied, held) {
  const motion = sweep(hands, aspect, now, occupied);
  if (held && motion) motion.amount *= 0.65;
  deck.sweep(motion);
  fx.wave = motion && { amount: motion.amount * 0.45, bend: (motion.color - 0.5) * 1.4, rate: 1.2 };
  if (motion?.amount > 0.14) return 'Sweep · ' + (motion.color < 0.5 ? 'Warm' : 'Bright');
}
// Read every frame, even a brief miss. A hand entering the frame establishes
// a position, never a pose command. Only the debug comparison runs the old mix.
function playFlow(hands, aspect, now) {
  const before = debug?.before;
  fx.handFlow = !before;
  const out = (before ? beforeMotion : readMix)(hands, aspect, now);
  anchors = hands;
  if (before) {
    deck.phoneMotion(out);
    fx.wave = out.wave;
  } else controller.motion(out);
  for (const [i, strength] of out.hits.entries()) {
    if (strength > 0) controller.strike(i, Math.max(.78, strength));
  }
  clearTimeout(sensorTimer);
  if (hands.length) {
    sensed = true;
    sensorTimer = setTimeout(releaseCameraFX, 300);
  } else sensed = false;
  if (debug?.active) {
    const result = before ? {
      filter: (out.sweep?.amount || 0) * (out.sweep?.color < .5 ? -1 : 1),
      pitch: out.wave?.bend || 0, echo: 0, reverb: 0, hits: out.hits,
    } : out;
    debug.frame(hands.length ? result : null);
  }
  const hit = recentHit?.until > performance.now() ? recentHit.name : '';
  const text = before ? 'Before' : motionLabel(out).split(' · ')[0];
  preview(hands, {free:true}, hit || text || (hands.length ? 'Ready' : 'Show a hand'));
}
function onHands(hands, now = performance.now()) {
  if (!live || cameraState !== 'on') return;
  const aspect = feed.videoWidth / feed.videoHeight;
  if (drawer.open) return;
  if (studio.open) {
    preview(hands, {free: true}, hands.length ? "Tracking" : "Show your hand");
    studio.frame(hands, aspect, now);
    return;
  }
  const listening = !hover && available() && !incoming && deck.playing && !!fx.volume;
  if (studio.mode === 'flow') {
    if (listening) playFlow(hands, aspect, now);
    else {
      if (sensed) releaseCameraFX();
      debug?.frame(null);
      preview(hands, { free: true }, !deck.playing ? 'Press Play' : !fx.volume ? 'Unmute' : 'Ready');
    }
    return;
  }
  if (listening && studio.mode === 'custom') {
    const matches = matchCustom(hands, aspect, now, studio.rows);
    const output = actions(matches, studio.rows);
    const reserved = matches.some((match) => match.trigger ||
      studio.rows.find((row) => row.id === match.id)?.template.kind === 'motion');
    const touch = lightTouch(hands, aspect, now, reserved, matches.length > 0);
    preview(hands, null, output.label || touch || (hands.length ? 'Tracking · Custom' : 'Show your hand'));
    anchors = hands;
    playCustom(output);
    return;
  }
  if (listening && studio.mode === 'scratch') {
    airDeck = platter(hands, aspect, now);
    preview(hands, null, airDeck.label === 'Hold' ? 'Hold · Move ↕' : airDeck.label);
    anchors = hands;
    applyPlatter();
    clearTimeout(sensorTimer);
    sensorTimer = setTimeout(releaseCameraFX, 290);
    sensed = true;
    return;
  }
  if (sensed) releaseCameraFX();
  preview(hands, null, !deck.playing ? 'Press Play' : !fx.volume ? 'Unmute' : 'Ready');
}
function updateCamera(status) {
  cameraState = status;
  window.swayDesk?.report();
  studio.cameraStatus(status);
  $('#cam').setAttribute('aria-pressed', String(status !== 'off'));
  const msg = status === 'on' ? 'Camera on' : status === 'wait' ? 'Cancel' : 'Enable camera';
  $('#cam span').textContent = msg;
  $('#cam').setAttribute('aria-label', status === 'on' ? 'Turn off camera' : msg);
  cameraBox.hidden = status === 'off';
}
function stopCamera() {
  tracker.stop();
  updateCamera('off');

  resetFX();
}
const tracker = new Hands(feed, onHands, (error) => {
  stopCamera();
  studio.cameraStatus('off', error.message);
  notify(error.message || 'Camera stopped. Use mouse controls.');
});
$('#cam').onclick = async () => {
  if (cameraState !== 'off') {
    stopCamera();
    return;
  }
  updateCamera('wait');
  $('#cameraPreview span').textContent = 'Starting…';
  try {
    await tracker.start();
    if (!live || cameraState !== 'wait') return;
    updateCamera('on');
    if (studio.mode !== 'flow') {
      if (studio.mode === 'custom') tip('Custom · Perform your saved gestures');
      return;
    }
    tip('Sweep to filter · Lift or lower to bend pitch');
  } catch (e) {
    if (e.name !== 'AbortError' && cameraState !== 'off') {
      stopCamera();
      studio.cameraStatus('off', e.message);
      notify(e.message);
    }
  }
};
studio = gestureStudio({
  feed, bones, phone,
  camera: () => $('#cam').click(),
  clear: releaseCameraFX,
  play: playCustom,
  modeChanged(mode) {
    debug?.close();
    resetFX();
    $('#scratchPanel').hidden = mode !== 'scratch';
  },
});
resetKeys = bindScratchKeys($('#scratchKeys'), () => scratchEnabled() && deck.playing, (input) => {
  keyDeck = input;
  applyPlatter();
});
cues = bindCues($('#hotCues'), () => available() && !incoming && studio.mode !== 'flow', deck, notify);
$('#gestures').addEventListener('click', () => {
  debug?.close();
  resetPlatter();
});
$('#launchDebug').onclick = () => {
  $('#studio').close();
  debug ??= makeGestureDebug({
    onChange: releaseCameraFX,
    status() {
      if (!available() || incoming || hover || studio.mode !== 'flow') return 'Return to the Flow stage';
      if (!deck.playing) return 'Press Play to test';
      if (!fx.volume) return 'Unmute to test';
      if (cameraState !== 'on') return cameraState === 'wait' ? 'Starting camera…' : 'Enable the camera to test';
      return '';
    },
  });
  resetFX();
  debug.open();
};
resetFX();
// Saved gestures remain available under Custom, without taking over the first mix.
if (phone) {
  if (!$('#banks').hidden) $('#pads').click();
} else studio.restore();
function setMode(on) {
  if (!on) debug?.close();
  live = on;
  clearTimeout(transitionTimer);
  $('#cover')
    .getAnimations()
    .forEach((a) => a.cancel());
  $('#cover').classList.remove('changing');
  document.body.classList.toggle('live', on);
  $('#cover').hidden = on;
  $('.brand').hidden = on;
  for (const s of ['#performance', '#back', '#gestures', '#cam', '#colors', '#pads']) $(s).hidden = !on;
  updateBrowserColor();
  if (on) {
    if (!stage) {
      try {
        stage = makeStage(pad);
      } catch {
        stage = fallback(pad);
        notify('Using lightweight graphics on this device.');
      }
    }
    stage.colors(colorSet);
    tip(
      studio.mode === 'custom' ? 'Custom · Enable camera for your saved gestures' :
      studio.mode === 'scratch' ? 'Hold Z or X to scratch' :
      phone && $('#banks').hidden ? 'Enable camera or open Pads' : 'Enable camera or tap a pad to try it'
    );
  } else {
    stopCamera();
    hover = null;
    art?.drag(0);
  }
}
$('#start').onclick = async () => {
  const ready = unlock();
  setMode(true);
  playingWanted = true;
  if (incoming) await pending;
  if (!deck.duration) return pickSong(wanted, true);
  if ((await ready) && playingWanted) {
    deck.play();
    sync();
  }
};
$('#back').onclick = () => setMode(false);
window.addEventListener('pagehide', () => {
  stopCamera();
  deck.pause();
  playingWanted = false;
  sync();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && cameraState !== 'off') stopCamera();
});
$('#full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
    else document.documentElement.webkitRequestFullscreen();
  } catch {
    notify('Fullscreen is unavailable in this browser.');
  }
};
if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen)
  $('#full').hidden = true;
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || studio.open || browsing || drawer.open || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === 'Escape' && live) {
    if (debug?.active) return debug.close();
    setMode(false);
    return;
  }
  if (e.target.closest('input,textarea')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    skip(e.key === 'ArrowLeft' ? -1 : 1);
  }
  if (
    e.code === 'Space' &&
    !e.repeat &&
    !(e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible'))
  ) {
    e.preventDefault();
    toggle();
  }
});
function fallback(el) {
  const direct = makeChoreography(matchMedia('(prefers-reduced-motion: reduce)').matches);
  let currentTrack, rhythm;
  const layer = {};
  const fingerLights = canvasFingerLights();
  const push = { x: 0, y: 0 };
  const stacks = [makeLayers(), makeLayers()];
  const spring = makeResonance();
  const signal = new Float32Array(128);
  const trace = new Float32Array(columns);
  let bend = 0,
    split = 0,
    blend = 0;
  let last = 0;
  let c = el.getContext('2d'),
    tones;
  return {
    colors(s) {
      tones = s;
    },
    draw(t, f, l, anchors, wave, beat, track, dry) {
      if (!c) return;
      const dt = Math.min(0.05, (t - last) / 1000);
      updateWavePush(push, anchors, dt);
      last = t;
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#040308';
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter';
      const { pair } = f.live;
      blend += (f.live.fusion - blend) * (1 - Math.exp(-dt * 13));
      const fusion = blend;
      const levels = stacks.map((stack, i) => advanceLayers(stack, pair[i], dt));
      const intensity = Math.max(...levels);
      const target = f.wave ? f.wave.bend * f.wave.amount : 0;
      bend += (target - bend) * (1 - Math.exp(-dt * 18));
      if (track !== currentTrack) {
        currentTrack = track;
        rhythm = musicMotion();
      }
      const music = rhythm(t,dt,dry,beat,f.drums);
      const view = direct(dt,music,beat,track,f,anchors);
      const original = (view.from === 0 ? 1-view.progress : 0)+(view.kind === 0 ? view.progress : 0);
      for (let i = 0; original > .004 && i < 130; i++) {
        if (i >= 10 && intensity > 0.998) break;
        c.globalAlpha = original*(i < 10 ? 1 : 1 - intensity);
        const v = i * 0.04;
        c.strokeStyle = tones[2 + (i % 3)] + '5C';
        c.lineWidth = 0.65;
        c.beginPath();
        for (let j = 0; j <= 200; j++) {
          const u = j / 200,
            r = Math.sin(Math.PI * u);
          const y =
            0.5 +
            r *
              (-0.25 * bend * Math.cos((u - 0.5) * 8) + 0.24 * Math.sin(8 * u + t * 0.001 + v * 0.3) +
                (0.06 + l.low * 0.09) * Math.cos(u * 13 + v + t * 0.0015 + f.turn * 4));
          c.lineTo(w * (0.06 + 0.88 * u), h * y);
        }
        c.stroke();
      }
      Object.assign(layer,view);
      if (view.from !== view.kind) {
        layer.kind = view.from;
        layer.blend = 1-view.progress;
        drawFallbackForm(c,w,h,t,tones,layer);
      }
      layer.kind = view.kind;
      layer.blend = view.progress;
      drawFallbackForm(c,w,h,t,tones,layer);
      // Keep all gestures and the actual waveform legible without a GPU.
      split += (0.17 * Math.min(...levels) * (1 - fusion) - split) * (1 - Math.exp(-dt * 13));
      // Pairwise envelopes carry the motion through finger changes and releases.
      const waveLink = Math.max(...stacks[0][1].links) * (1 - fusion);
      const duet = stacks[0][1].links[1] * (1 - fusion);
      const response = 1 - Math.exp(-dt * 35);
      for (let j = 0; j < signal.length; j++) signal[j] += (wave[j] - signal[j]) * response;
      // The center line, flattened thumb and ring edges sample the same moving trace.
      spring.advance(dt, t * 0.001, push, signal, l.low, l.mid);
      for (let j = 0; j < trace.length; j++) {
        const u = (2 * j) / (columns - 1) - 1,
          d = Math.abs(u),
          amount = u < 0 ? push.x : push.y;
        const phase = u / (1 + 1.68 * amount);
        const index = (0.5 + 0.5 * phase) * (signal.length - 1);
        const a = Math.floor(index),
          b = Math.min(a + 1, signal.length - 1);
        const sample = signal[a] + (signal[b] - signal[a]) * (index - a);
        const crest = Math.sin(20.5 * Math.abs(phase) - 0.0037 * t);
        const envelope = Math.min(1, d * 7, (1 - d) * 2.4);
        const solo =
          envelope * (0.15 * sample * (1 + 1.15 * amount) + amount * (0.085 + 0.085 * l.low) * crest);
        trace[j] = -h * (solo * (1 - waveLink) + waveLink * 0.5 * spring.height[j]);
      }
      const traceAt = (px) => {
        const u = (columns - 1) * limit(0.5 + (px / w - 0.5) / 0.93);
        const a = Math.floor(u);
        return trace[a] + (trace[Math.min(columns - 1, a + 1)] - trace[a]) * (u - a);
      };
      pair.forEach(({ depth }, i) => {
        for (const { mode, gain, name, links } of stacks[i]) {
          if (gain < 0.006) continue;
          c.globalAlpha = gain;
          const x = w * (0.5 + (i ? split : -split));
          const y = h * 0.5;
          const coupling = Math.max(...links) * (1 - fusion);
          const flatten = i === 0 && name === 'thumb' ? waveLink : 0;
          const orbit = i === 0 && name === 'index' ? duet : 0;
          const size = Math.min(w, h) * (0.13 + 0.16 * depth + 0.1 * fusion) * (name === 'fist' ? 0.47 : 1);
          c.strokeStyle = tones[i + 2] + '87';
          for (let j = 1; j <= 19; j++) {
            c.beginPath();
            for (let k = 0; k <= 180; k++) {
              const a = (k * Math.PI) / 90;
              const dx = Math.cos(a),
                dy = Math.sin(a);
              const ripple = signal[Math.floor(127 * Math.abs(k / 90 - 1))];
              const ring =
                0.69 + (0.32 - 0.26 * orbit) * Math.sin((mode + 2) * a + 0.24 * j + t * (i ? -0.002 : 0.002));
              const radius =
                size * (ring * (1 - fusion) + fusion) * (0.5 + 0.04 * j + 0.14 * l.low + 0.33 * ripple);
              const widen = 1 + 0.32 * (dx < 0 ? push.x : push.y) * dx ** 2;
              const px = x + dx * (radius * widen * (1 - flatten) + flatten * w * (0.455 - split));
              const lift = (0.4 * coupling + 0.6 * orbit) * dx ** 2;
              const band = 0.012 * (j - 10) * size * dy * Math.min(1, 5 * Math.abs(dx));
              const offset = lift || flatten ? traceAt(px) : 0;
              const py = (radius * dy + lift * offset) * (1 - flatten) + (band + offset) * flatten;
              c.lineTo(px, y + py);
            }
            c.stroke();
          }
        }
      });
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = tones[2];
      c.fillRect(w * f.open, 0, w, h);
      c.beginPath();
      c.strokeStyle = '#ffffffac';
      c.lineWidth = 1.3;
      for (let i = 0; i < columns; i++) {
        c.lineTo(w * (0.035 + (0.93 * i) / (columns - 1)), h * 0.5 + trace[i]);
      }
      c.stroke();
      if (f.duet) {
        const { angle, air } = f.duet;
        c.save();
        c.translate(w/2, h/2);
        c.rotate(-angle);
        c.strokeStyle = tones[3];
        for (let i = 0; i < 12; i++) {
          const r = ((i + t / 420) % 12) / 12;
          c.beginPath();
          for (let j = 0; j <= 160; j++) {
            const a = j * Math.PI / 80;
            const d = Math.min(w,h)*r*(.68-.39*air+.10*air*Math.cos(4*a+t*.002)+.05*l.low);
            c.lineTo(d*Math.cos(a), d*Math.sin(a));
          }
          c.globalAlpha = .62*(1-r);
          c.lineWidth = 1.5 + 15 * (1-air);
          c.stroke();
        }
        c.restore();
        c.save();
        c.globalAlpha = .70 * (1-air) * Math.abs(Math.sin(angle));
        c.fillStyle = tones[3];
        c.fillRect(w*air,0,w,h);
        c.restore();
      }
      fingerLights(c, t, f.traces, w, h, l, tones);
      drawFallbackFold(c,w,h,t,tones,view);
    },
  };
}
let prev = 0,
  prevBar = -100;
function frame(t) {
  requestAnimationFrame(frame);
  if (document.hidden || window.swayDesk?.suspended || (drawer.open && drawer.classList.contains('playGuide')) || (!browsing && !live && t - prev < (deck.playing ? 14 : 29))) return;
  prev = t;
  const levels = browsing ? null : deck.levels();
  if (browsing) browserView.draw(t);
  else if (live && !studio.open)
    stage.draw(
      t, fx, levels, anchors, deck.waveform(),
      (deck.time() * (library[active].bpm || 120)) / 60,
      library[active].visual, deck.musicLevels()
    );
  if (!browsing && (!live || !$('#cover').hidden)) art?.draw(t, deck.playing, levels, live);
  if (t - prevBar > 41) {
    timeline();
    prevBar = t;
  }
}
browserView = catalog({
  library, order, levels: () => deck.levels(), updatePosition,
  onTheme(paper, look) {
    libraryPaper = paper;
    libraryInk = look.ink;
    updateBrowserColor();
  },
  getState: () => ({ active, playing: deck.playing, incoming, wanted }),
  play: (index) =>
    index === active && !incoming ? toggle() : pickSong(index, true, index < active ? -1 : 1),
  mix: async (index) => {
    if (index !== active || incoming || !deck.duration) {
      if (!(await pickSong(index, true, index < active ? -1 : 1))) return;
    } else if (!deck.playing) await toggle();
    if (!browsing || active !== index) return;
    browserView.unveil();
    browserView.close();
    if (!live) setMode(true);
  },
  onPage(open) {
    browsing = open;
    if (open && live) {
      debug?.close();
      resetPlatter();
      releaseCameraFX();
    }
    updateBrowserColor();
    if (open && live) stopCamera();
    for (const el of all('#deck > header, #cover, #performance')) el.inert = open;
    document.body.classList.toggle('browsing', open);
    document.title = open ? 'Library — SWAY' : 'SWAY — Gesture DJ';
    $('#tracks').setAttribute('aria-expanded', String(open));
  },
  refreshCover,
  notify,
});
$('#num').textContent = library.length;
$('#tracks').onclick = $('#info').onclick = () => (browsing ? browserView.close() : browserView.open());
pickSong(0, false);
requestAnimationFrame(frame);

// This copy of the studio lives in the SWAY case study. Keep ownership of
// playback, decoding and camera access in the app, including the selected disc.
const host = window.frameElement;
if (host?.id === 'sway-live') {
  const zh = host.ownerDocument.documentElement.lang.startsWith('zh');
  let editing = false, editor;
  function report() {
    host.dispatchEvent(new CustomEvent('swaystate', {
      detail: { camera: cameraState, playing: deck.playing, editing },
    }));
  }
  function pause() {
    playingWanted = false;
    if (deck.playing) {
      deck.pause();
      sync();
    }
    editor?.stopPreview();
  }
  function suspend() {
    pause();
    if (cameraState !== 'off') stopCamera();
  }
  function selected() {
    const i = browsing ? browserView.audition(index => index) : wanted;
    if (i == null) notify(zh ? '请先选择一首歌。' : 'Select a track first.');
    return i;
  }
  function camera() {
    if (cameraState !== 'off') return stopCamera();
    if (editing) return;
    const i = selected();
    if (i == null) return;
    if (browsing) browserView.close();
    if (!live) setMode(true);
    if (i !== active || incoming || !deck.duration) pickSong(i, true);
    else if (!deck.playing) toggle();
    $('#cam').click();
  }
  async function edit() {
    if (editing) return;
    const i = selected();
    if (i == null) return;
    suspend();
    editing = true;
    report();
    const finish = () => {
      editor = null;
      editing = false;
      report();
    };
    try {
      const ready = unlock();
      const source = incoming && wanted === i ? pending :
        (active === i && deck.duration && !incoming ? true : pickSong(i, false));
      const [allowed, loaded, { editClip }] = await Promise.all([ready, source, import('./clip.js')]);
      if (!allowed || !loaded || active !== i || !deck.clipSource.buffer) {
        finish();
        return;
      }
      pause();
      editor = editClip({
        ...deck.clipSource, title: library[i].title, zh,
        onApply: file => addFiles([file]), onClose: finish,
      });
    } catch {
      finish();
      notify(zh ? '无法打开剪辑器，请再试一次。' : 'Could not open the editor. Try again.');
    }
  }
  window.swayDesk = { camera, edit, pause, suspend, report, suspended: false };
  window.addEventListener('pagehide', suspend);
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented && !editing && !drawer.open) {
      host.dispatchEvent(new Event('swaycollapse'));
    }
  });
  report();
}

import { gestures, createTrial, describeMotion } from './mix-trials.js';

const durationMs = 2500;
const target = 20;
const storageKey = 'sway.motionTrials.v2';
const versions = ['before', 'after'];

function score(rows) {
  const attempts = rows.length;
  const successes = rows.filter((row) => row.success).length;
  return { attempts, successes, percent: attempts ? Math.round((1000 * successes) / attempts) / 10 : null };
}

export function makeGestureDebug({ onChange, status }) {
  const panel = document.createElement('section');
  panel.id = 'gestureDebug';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Gesture debug');
  panel.innerHTML = `
    <div class="debugHead">
      <strong>Debug</strong>
      <select id="debugGesture" aria-label="Test gesture"></select>
      <button id="debugClose" aria-label="Close debug">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>
    <div class="debugVersions" role="group" aria-label="Choose the motion version to test">
      <button data-version="before">Before <b></b><small></small></button>
      <button data-version="after">After <b></b><small></small></button>
    </div>
    <div id="debugSignal"></div>
    <p id="debugMessage" role="status"></p>
    <div class="debugActions">
      <button id="debugStart" aria-describedby="debugMessage"></button>
      <button id="debugRedo" aria-label="Redo last trial">Redo</button>
      <button id="debugExport">Export</button>
      <button id="debugReset" aria-label="Clear selected trial set">Clear</button>
    </div>
    <p id="debugPrivacy"></p>`;
  document.body.append(panel);
  const $ = (selector) => panel.querySelector(selector);
  const gesture = $('#debugGesture');
  const start = $('#debugStart');
  const redo = $('#debugRedo');
  const download = $('#debugExport');
  const reset = $('#debugReset');
  const signal = $('#debugSignal');
  const message = $('#debugMessage');
  const privacy = $('#debugPrivacy');
  const tabs = panel.querySelectorAll('[data-version]');
  for (const { id, label } of gestures) gesture.add(new Option(label, id));

  let version = 'after';
  let run = null;
  let tickTimer;
  let lastSignal = '';
  let lastFrame = -Infinity;
  let feedback = '';
  let saved = true;
  let data = {};
  try {
    data = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    saved = false;
  }
  const results = {};
  for (const { id } of gestures) {
    results[id] = {};
    for (const v of versions) {
      const rows = data[id]?.[v];
      results[id][v] = Array.isArray(rows)
        ? rows.filter((r) => typeof r?.success === 'boolean').slice(0, target)
        : [];
    }
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(results));
      saved = true;
    } catch {
      saved = false;
    }
  }

  function refresh() {
    gesture.disabled = !!run;
    for (const tab of tabs) {
      const v = tab.dataset.version;
      const { attempts, successes, percent } = score(results[gesture.value][v]);
      tab.setAttribute('aria-pressed', String(v === version));
      tab.disabled = !!run;
      tab.querySelector('b').textContent = percent === null ? '—' : percent + '%';
      tab.querySelector('small').textContent = successes + '/' + attempts + ' hits';
    }
    privacy.textContent = saved ? 'Saved on this device · No images or video' : 'This tab only · Export before leaving';
    panel.classList.toggle('timing', !!run);
    tick();
  }

  function finish() {
    const { trial, index } = run;
    const { success, latencyMs, reason } = trial.result();
    results[gesture.value][version][index] = {
      at: new Date().toISOString(),
      success,
      latencyMs,
      reason,
    };
    feedback = (success ? 'Hit' : 'Miss') + (success && latencyMs != null
      ? ' · ' + Math.round(latencyMs) + ' ms from tap'
      : reason ? ' · ' + reason : '');
    run = null;
    save();
    refresh();
  }

  function cancel() {
    if (!run) return;
    run = null;
    feedback = 'Trial canceled · Score unchanged';
    refresh();
  }

  function tick() {
    const now = performance.now();
    const hint = status();
    const n = results[gesture.value][version].length;
    if (run && (document.hidden || hint)) return cancel();
    const elapsed = run ? now - run.start : 0;
    if (elapsed >= durationMs) return finish();
    const live = now - lastFrame < 400 ? lastSignal : describeMotion(null);
    if (signal.textContent !== live) signal.textContent = live;
    const paired = gesture.value === 'apart' || gesture.value === 'close';
    const instruction = paired && version === 'before' ? 'Before had no two-hand effect'
      : paired ? 'Move both hands ' + (gesture.value === 'apart' ? 'apart' : 'together') : '';
    const note = hint || (run ? instruction || 'Do the gesture now' : feedback || instruction || 'Make one gesture per trial · 2.5 seconds');
    if (message.textContent !== note) message.textContent = note;
    const action = run
      ? 'Cancel · ' + ((durationMs - elapsed) / 1000).toFixed(1) + 's'
      : n === target ? '20 / 20 done' : 'Start ' + (n + 1) + ' / ' + target;
    if (start.textContent !== action) start.textContent = action;
    if (run) start.style.setProperty('--elapsed', elapsed / durationMs);
    start.disabled = !run && (!!hint || n === target);
    redo.disabled = !!run || !!hint || !n;
    download.disabled = !!run;
    reset.disabled = !!run || !n;
  }

  function begin(repeat) {
    if (run || panel.hidden || document.hidden || status()) return;
    const n = results[gesture.value][version].length;
    if (repeat ? !n : n >= target) return;
    // Keep the old score intact until the replacement trial actually finishes.
    const startAt = performance.now();
    onChange();
    lastFrame = -Infinity;
    run = { index: repeat ? n - 1 : n, start: startAt, trial: createTrial(gesture.value) };
    refresh();
  }

  function select(v) {
    version = v;
    feedback = '';
    lastFrame = -Infinity;
    onChange();
    refresh();
  }

  function close() {
    if (panel.hidden) return;
    run = null;
    panel.hidden = true;
    clearInterval(tickTimer);
    onChange();
  }

  start.onclick = () => run ? cancel() : begin(false);
  redo.onclick = () => begin(true);
  reset.onclick = () => {
    const rows = results[gesture.value][version];
    const label = gesture.selectedOptions[0].textContent + ' · ' + (version === 'before' ? 'Before' : 'After');
    const count = rows.length === 1 ? '1 trial' : rows.length + ' trials';
    if (!window.confirm(`Clear ${count} for ${label}? Export first to keep a copy.`)) return;
    rows.length = 0;
    feedback = 'Set cleared · Ready for trial 1';
    save();
    refresh();
  };
  gesture.onchange = () => select(version);
  for (const tab of tabs) tab.onclick = () => select(tab.dataset.version);
  $('#debugClose').onclick = close;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
  });
  window.addEventListener('pagehide', cancel);
  panel.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') close();
  });
  download.onclick = () => {
    const summary = gestures.map(({ id, label }) => ({
      id, label, before: score(results[id].before), after: score(results[id].after),
    }));
    const latencyReference = 'Milliseconds from tapping Start or Redo to the first matching response';
    const report = { exportedAt: new Date().toISOString(), durationMs, target, latencyReference, summary, results };
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sway-gesture-trials-' + Date.now() + '.json';
    panel.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  return {
    open() {
      if (!panel.hidden) return;
      panel.hidden = false;
      select(version);
      tickTimer = setInterval(tick, 80);
    },
    close,
    get active() {
      return !panel.hidden;
    },
    get before() {
      return !panel.hidden && version === 'before';
    },
    frame(output) {
      if (panel.hidden) return;
      const now = performance.now();
      lastFrame = now;
      lastSignal = describeMotion(output);
      if (!run) return;
      if (document.hidden || status()) return cancel();
      const elapsed = now - run.start;
      if (elapsed >= durationMs) return finish();
      run.trial.sample(output, elapsed);
    },
  };
}

// The camera, touch pads and keyboard all drive the same four continuous
// parameters. The two percussion hits are one-shots, never toggles.
export const moves = [
  { id: 'left',  key: 'Q', label: 'Low-pass',  tip: 'Sweep left',  axis: 'filter', sign: -1, path: 'M21 12H3m7-7-7 7 7 7' },
  { id: 'right', key: 'Y', label: 'High-pass', tip: 'Sweep right', axis: 'filter', sign:  1, path: 'M3 12h18m-7-7 7 7-7 7' },
  { id: 'lift',  key: 'W', label: 'Pitch up',  tip: 'Lift',        axis: 'pitch',  sign:  1, path: 'M12 21V3m-7 7 7-7 7 7' },
  { id: 'dip',   key: 'U', label: 'Pitch down',tip: 'Lower',       axis: 'pitch',  sign: -1, path: 'M12 3v18m-7-7 7 7 7-7' },
  { id: 'kick',  key: 'S', label: 'Kick',  tip: 'Push on the left',  drum: 0, path: 'M2 15h4Q9 -3 12 15t6 0h4M4 21h16' },
  { id: 'snare', key: 'K', label: 'Snare', tip: 'Push on the right', drum: 1, path: 'M2 13h3l2-5 2 12 3-17 3 17 2-12 2 5h3' },
  { id: 'apart', key: 'E', label: 'Echo',   tip: 'Move hands apart',    axis: 'echo',   sign: 1, path: 'M10 12H2m5-5-5 5 5 5M14 12h8m-5-5 5 5-5 5' },
  { id: 'close', key: 'I', label: 'Reverb', tip: 'Move hands together', axis: 'reverb', sign: 1, path: 'M1 12h9M5 7l5 5-5 5M23 12h-9m5-5-5 5 5 5' },
];

export function motionLabel(s) {
  if (s?.hits?.[0] || s?.hits?.[1]) return s.hits.every(Boolean) ? 'Kick + Snare' : s.hits[0] ? 'Kick' : 'Snare';
  if (!s) return '';
  return moves.filter(m => m.axis && s[m.axis]*m.sign > .08)
    .map(m => m.label + ' ' + Math.round(Math.abs(s[m.axis])*100) + '%').join(' · ');
}

export function mixPads(root, active, onMix, onStrike) {
  const panel = root.querySelector('#banks'), toggle = document.querySelector('#pads');
  const summary = root.querySelector('#nowFX');
  const sides = ['left', 'right'].map(side => {
    const bank = document.createElement('section');
    bank.className = 'bank ' + side;
    bank.innerHTML = '<div class="notes"></div>';
    panel.append(bank);
    return bank.firstElementChild;
  });
  const buttons = new Map(), held = new Map(), latched = new Set();
  let hand = null, custom = '', lastSignature = '', previous = null;
  function render() {
    const s = {filter: hand?.filter || 0, pitch: hand?.pitch || 0, echo: hand?.echo || 0, reverb: hand?.reverb || 0};
    for (const m of latched) s[m.axis] = m.sign;
    for (const {m} of held.values()) s[m.axis] = m.sign;
    // An ordinary release lets the echo ring out. Only a hard reset
    // should disconnect the tail.
    const live = hand || held.size || latched.size || previous ? s : null;
    if (previous !== live && (!live || !previous || Object.keys(s).some(k => previous[k] !== s[k]))) {
      previous = live;
      onMix(live);
    }
    const caption = [custom, motionLabel(live)].filter(Boolean).join(' · ');
    if (caption !== lastSignature) summary.textContent = lastSignature = caption;
    for (const [m, el] of buttons) {
      if (!m.axis) continue;
      const level = Math.round(Math.max(0, s[m.axis]*m.sign) * 100);
      if (el.level === level) continue;
      el.level = level;
      el.setAttribute('aria-pressed', String(level > 0));
      el.style.setProperty('--strength', level + '%');
    }
  }
  function strike(side, strength = .94) {
    if (!onStrike(side === 0 ? 'left' : 'right', strength)) return;
    const pad = buttons.get(moves.find(m => m.drum === side));
    pad.getAnimations().forEach(a => a.cancel());
    if (!panel.hidden) pad.animate([{backgroundColor: 'var(--glow)',color:'#090811'},{}],{duration:230});
  }
  function latch(m) {
    if (latched.has(m)) latched.delete(m);
    else {
      for (const old of latched) if (old.axis === m.axis) latched.delete(old);
      latched.add(m);
    }
  }
  for (const [i,m] of moves.entries()) {
    const el = document.createElement('button');
    el.dataset.move = m.id;
    el.title = m.tip + ' · ' + m.label + ' (' + m.key + ')';
    el.setAttribute('aria-label', m.label + ' · ' + m.tip);
    el.setAttribute('aria-keyshortcuts', m.key);
    el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + m.path + '"/></svg><span>' + m.label + '</span><kbd>' + m.key + '</kbd>';
    if (!m.axis) el.className = 'drum';
    el.onpointerdown = e => {
      if (e.button !== 0 || !active()) return;
      e.preventDefault();
      if (!m.axis) return strike(m.drum);
      el.setPointerCapture(e.pointerId);
      held.set(e.pointerId, {m, at:performance.now()});
      render();
    };
    el.onpointerup = el.onlostpointercapture = el.onpointercancel = e => {
      const item = held.get(e.pointerId);
      if (item?.m !== m) return;
      held.delete(e.pointerId);
      if (e.type === 'pointerup' && performance.now() - item.at < 245) latch(m);
      render();
    };
    el.oncontextmenu = e => e.preventDefault();
    el.onclick = e => {
      if (e.detail || e.pointerType || !active()) return;
      if (!m.axis) return strike(m.drum);
      latch(m);
      render();
    };
    buttons.set(m, el);
    sides[i % 2].append(el);
  }
  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-pressed', String(!panel.hidden));
    root.classList.toggle('clean', panel.hidden);
  };
  window.addEventListener('keydown', e => {
    const m = moves.find(m => e.code === 'Key' + m.key);
    if ((!m && e.code !== 'KeyB') || e.metaKey || e.altKey || e.ctrlKey ||
        e.target.closest?.('input:not([type=range]),select,textarea,[contenteditable=true]') || !active()) return;
    e.preventDefault();
    if (e.repeat) return;
    if (!m) return toggle.click();
    if (!m.axis) return strike(m.drum);
    held.set(e.code, {m});
    render();
  });
  window.addEventListener('keyup', e => {
    if (held.delete(e.code)) render();
  });
  render();
  return {
    strike,
    motion(state) {
      hand = state;
      if (!state && !held.size && !latched.size) {
        previous = null;
        onMix(null);
      }
      render();
    },
    caption(label) { custom = label; render(); },
    clear() {
      latched.clear();
      held.clear();
      custom = '';
      hand = previous = null;
      onMix(null);
      render();
    },
  };
}

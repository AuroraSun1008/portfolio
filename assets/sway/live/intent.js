import { palmSample, readWave } from './wave.js';

// A finger can straighten while the palm travels. Keep the tighter motion
// budget for passive poses and the same depth veto for incoming drum hits.
function moving(history, point, extending = false) {
  for (let i = history.length - 2; i >= 0; i--) {
    const from = history[i];
    const dt = point.t - from.t;
    const travel = extending ? 0.006 + 0.00028 * dt : 0.0025 + 0.000063 * dt;
    if (Math.hypot(point.x - from.x, point.values[0] - from.values[0]) > travel) return true;
    if (Math.abs(point.depth - from.depth) > 0.075) return true;
    // A forward push changes both palm axes before the filtered depth reacts.
    if (point.axes && from.axes) {
      const a = Math.log(point.axes[0] / from.axes[0]);
      const b = Math.log(point.axes[1] / from.axes[1]);
      if (a * b > 0 && Math.abs(a + b) > 0.042 + 0.00021 * dt) return true;
    }
    const turn = extending ? 0.09 + 0.00065 * dt : 0.06 + 0.0003 * dt;
    for (let k = 1; k < Math.min(7, point.values.length); k++)
      if (Math.abs(point.values[k] - from.values[k]) > turn) return true;
    if (dt >= 190 && i <= history.length - 3) break;
  }
  return false;
}

// PoseTracker has already debounced the shape. Look back across that delay
// for a new reach in palm lengths, including a re-extension of a blocked key.
const digit = { index: 0, middle: 1, ring: 2, pinky: 3 };
function thumbReach(points) {
  if (!points?.[9] || !points[4] || !points[0]) return;
  const wrist = points[0];
  const length = ({ x, y, z }) => Math.hypot(x - wrist.x, y - wrist.y, z - wrist.z);
  return length(points[4]) / Math.max(0.015, length(points[9]));
}

function extended(track, point, finger) {
  const reach = (p) => (finger === 'thumb' ? p.thumb : p.reaches?.[digit[finger]]);
  const end = reach(point);
  if (!Number.isFinite(end)) return false;
  for (let i = track.history.length - 2; i >= 0; i--) {
    const from = track.history[i];
    if (point.t - from.t > 250 || from.t < track.lastSweep) break;
    if (end - reach(from) >= 0.18) return true;
  }
  return false;
}

function quiet(hand, pose = 'neutral') {
  return { ...hand, x: hand.palmX, y: hand.palmY, pose, open: 1, turn: 0.5, fingers: [] };
}

function decide(track, hand, point, wave, fingerPads) {
  const raw = hand.pose === 'fist' ? ['fist'] : (hand.fingers ?? []);
  const key = raw.length ? raw.join('+') : hand.pose;
  const settled = hand.poseSettled ?? (track.key === key && track.history.length >= 3);
  track.key = key;
  const held = track.notes.filter((note) => raw.includes(note));
  // Let a small, single bend coexist with a deliberate pad. Fast sweeps
  // and repeating waves still take the hand until a fresh extension.
  const reaching =
    fingerPads && settled && raw.some((note) => !held.includes(note) && extended(track, point, note));
  const fast = (wave || reaching) && moving(track.history, point, true);
  const sweep = wave && (!wave.single || Math.abs(wave.bend) >= 0.8 || fast);
  if (sweep) track.lastSweep = point.t;
  const playReach = reaching && !fast;
  const sustaining = held.length && key !== 'fist';
  if (wave && (sweep || (!playReach && !sustaining))) {
    track.blocked = key;
    track.notes = [];
    return { ...quiet(hand, wave.kind), depth: 0.5 };
  }
  if (!fingerPads && raw.length) {
    track.notes = [];
    return quiet(hand);
  }
  if (track.blocked === key && (raw.length || key === 'pinch') && !playReach) return quiet(hand);
  track.blocked = null;
  // Keep a latched note when a second finger starts to extend. Dropping
  // fingers, opening a palm and letting go of a pinch are always immediate.
  track.notes = held;
  if (!raw.length && key !== 'pinch') return hand;
  if (raw.length && raw.length === track.notes.length) return hand;
  if (settled && (key === 'pinch' || playReach || (!wave && !moving(track.history, point)))) {
    track.notes = raw;
    return hand;
  }
  const notes = track.notes;
  const pose = notes.length > 1 ? 'chord' : notes[0] || 'neutral';
  return { ...quiet(hand, pose), fingers: notes };
}

// The two hands have independent histories. Keep a lead hand while it is
// performing so out-of-phase rolls never cancel out or flip the bend.
export function makeIntent() {
  const tracks = new Map();
  let lead;
  function reset() {
    tracks.clear();
    lead = undefined;
  }
  function read(hands, aspect, now, following = true, fingerPads = true) {
    if (!following || !hands.length || !(aspect > 0 && aspect < 10) || !Number.isFinite(now)) {
      reset();
      return { hands: following ? [] : hands, wave: null };
    }
    const seen = new Set(),
      filtered = [];
    let wave = null,
      winner;
    for (const hand of hands) {
      const id = hand.id ?? hand.side;
      const point = palmSample(hand, aspect, now);
      if (!point || seen.has(id)) continue;
      point.thumb = thumbReach(hand.metricPoints);
      seen.add(id);
      let track = tracks.get(id);
      const last = track?.history.at(-1);
      if (
        !last ||
        now <= last.t ||
        now - last.t > 225 ||
        last.values.length !== point.values.length ||
        track.side !== hand.side
      ) {
        track = { history: [], notes: [], side: hand.side, lastSweep: -Infinity };
        tracks.set(id, track);
      }
      const signal = readWave(track, hand, point, last ? now - last.t : 0);
      filtered.push(decide(track, hand, point, signal, fingerPads));
      if (signal && (!wave || id === lead || (winner !== lead && signal.amount > wave.amount))) {
        wave = signal;
        winner = id;
      }
    }
    for (const id of tracks.keys()) if (!seen.has(id)) tracks.delete(id);
    lead = winner;
    return { hands: filtered, wave };
  }
  read.reset = reset;
  return read;
}

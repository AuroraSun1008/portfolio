import { makeStrokes } from './strokes.js';

const silent = () => ({ filter: 0, pitch: 0, echo: 0, reverb: 0, hits: [0, 0] });
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));

function palm(hand) {
  const { palmX, palmY, size, side } = hand;
  const id = hand.id ?? side;
  if (id == null || !Number.isFinite(palmX + palmY + size) || size <= 0) return null;
  const axes = hand.palmAxes ?? [size, size];
  const a = axes[0], b = axes[1];
  if (!(a > 0 && b > 0 && Number.isFinite(a * b))) return null;
  // Give short pushes 25% more travel in the stroke detector's log scale.
  // Both axes get the same gain so the palm aspect/turn rejection still works.
  const gain = (Math.sqrt(a * b) / .1) ** .25;
  return { ...hand, id, palmAxes: [a * gain, b * gain] };
}

function position(hands, aspect, now) {
  const [a, b = a] = hands;
  // Measure in video heights so rotating the phone doesn't stretch a diagonal.
  const u = (b.palmX - a.palmX) * aspect, v = a.palmY - b.palmY;
  return {
    x: (a.palmX + b.palmX) * aspect / 2,
    y: 1 - (a.palmY + b.palmY) / 2,
    gap: Math.hypot(u, v) / 2, u, v, now, hands,
  };
}

// A short window responds on the very first displacement. A second, longer
// window catches small sustained movements that look like jitter frame to frame.
function motion(start, end) {
  const dt = end.now - start.now;
  const x = end.x - start.x, y = end.y - start.y;
  let spread = end.gap - start.gap;
  if (spread) {
    // The palms must actually move apart/together. A lone moving hand next
    // to a resting one should still be able to sweep the track.
    const axial = (x * end.u + y * end.v) / Math.max(.02, 2 * end.gap);
    spread = Math.sign(spread) * Math.max(0, Math.abs(spread) - Math.abs(axial));
  }
  const peak = Math.max(Math.abs(x), Math.abs(y), Math.abs(spread));
  const noise = .004 + .000016 * dt;
  // Tolerate slight drift but keep both components of a drawn arc or diagonal.
  const response = (d) => {
    const travel = Math.abs(d) - Math.max(noise, peak * .17);
    if (travel <= 0) return 0;
    return Math.sign(d) * Math.tanh(travel * (4.2 + 3900 / Math.max(28, dt)));
  };
  return [response(x), response(y), response(spread)];
}

function smooth(previous, quick, slow, dt) {
  const target = quick * slow < 0 || Math.abs(quick) > Math.abs(slow) ? quick : slow;
  const tau = target === 0 ? 53 : target * previous < 0 ? 14 : 22;
  const value = target + (previous - target) * Math.exp(-dt / tau);
  return Math.abs(value) < .022 ? 0 : value;
}

// Default Flow has no pose vocabulary. Translate the palm (or the midpoint of
// two palms), vary their separation, or strike towards the camera on either side.
export function makeMotionMix() {
  let prior = [], last, ratio, strikes = makeStrokes({ lightPush: true, recoverPush: true });
  let filter = 0, pitch = 0, space = 0;
  const path = [];
  function rest() {
    prior = [];
    path.length = 0;
    filter = pitch = space = 0;
  }
  function reset() {
    rest();
    last = ratio = undefined;
    strikes = makeStrokes({ lightPush: true, recoverPush: true });
  }

  function read(hands, aspect, now) {
    if (!Array.isArray(hands) || !(aspect > 0) || !Number.isFinite(aspect + now)) {
      reset();
      return silent();
    }
    if (ratio !== aspect || now <= last || now - last > 220) reset();
    const dt = last === undefined ? 0 : now - last;
    last = now;
    ratio = aspect;

    const palms = hands.slice(0, 2).filter(Boolean).map(palm).filter(Boolean);
    // Order must not depend on detector output or the hands crossing.
    if (palms.length === 2 && palms[0].id > palms[1].id) palms.reverse();
    if (palms.length !== prior.length || palms.some((p, i) => p.id !== prior[i].id)) rest();
    if (palms.some((p, i) => prior[i] &&
      Math.hypot((p.palmX - prior[i].palmX) * aspect, p.palmY - prior[i].palmY) > .26)) {
      reset();
      return silent();
    }
    prior = palms;

    // Keep the stroke tracker attached to each identity, even when the hand
    // crosses centre. Route a confirmed hit to the side where it was played.
    const raw = strikes(palms, aspect, now);
    if (!palms.length) return silent();
    const point = position(palms, aspect, now);
    path.push(point);
    while (path.length > 2 && now - path[0].now > 170) path.shift();

    const hits = [0, 0];
    for (const [i, p] of palms.entries()) {
      const strength = raw[p.side === 'left' ? 0 : 1];
      if (!strength) continue;
      // A sideways sweep can enlarge the palm as it passes across the lens.
      const from = path[0].hands[i];
      const drift = Math.hypot((p.palmX - from.palmX) * aspect, p.palmY - from.palmY);
      if (drift > .105) continue;
      const index = p.palmX < .5 ? 0 : 1;
      hits[index] = Math.max(hits[index], clamp(.56 + .47 * strength, 0, 1));
    }

    const start = path.find(p => p !== point && now - p.now <= 83) ?? path[0];
    const quick = motion(start, point);
    const slow = start === path[0] ? quick : motion(path[0], point);
    filter = smooth(filter, quick[0], slow[0], dt);
    pitch = smooth(pitch, quick[1], slow[1], dt);
    space = smooth(space, quick[2], slow[2], dt);
    return { filter, pitch, echo: Math.max(0, space), reverb: Math.max(0, -space), hits };
  }
  read.reset = reset;
  return read;
}

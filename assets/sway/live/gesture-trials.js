// Both the camera lab and the automated replay score the *same* mixer commands.
// The scoring thresholds are independent of the selected engine. No pose labels.
export const gestures = [
  ['open', 'Spread fingers'], ['close', 'Gather fingers'], ['ripple', 'Wiggle one finger'],
  ['extend', 'Extend one finger'], ['lift', 'Lift hand'], ['dip', 'Lower hand'], ['left', 'Sweep left'], ['right', 'Sweep right'],
  ['turn', 'Two hands · Turn left'], ['pinch', 'Two hands · Pinch right'],
  ['kick', 'Push on left'], ['snare', 'Push on right'], ['still', 'Hold still'],
].map(([id, label]) => ({ id, label }));

function response({ shade, wave, sweep, hits }) {
  const bend = wave?.bend || 0, gain = sweep?.amount || 0, color = sweep?.color ?? 0.5;
  if (hits[0]) return 'kick';
  if (hits[1]) return 'snare';
  if (bend > 0.32) return 'lift';
  if (bend < -0.32) return 'dip';
  if (gain >= 0.24 && shade >= 0.8 && color >= 0.67) return 'open';
  if (gain >= 0.24 && shade <= -1.25 && color <= 0.30) return 'close';
  if (gain >= 0.17 && gain <= 0.56 && Math.abs(shade) < 0.65) return 'ripple';
  if (gain > 0.56) return color < 0.5 ? 'left' : 'right';
  return null;
}

export function describeMotion(output) {
  if (!output) return 'Show your hand';
  const { hits, wave, sweep, detail } = output;
  if (output.duet) {
    const { angle, gain, air } = output.duet;
    const degrees = Math.atan2(Math.sin(2*angle), Math.cos(2*angle)) * 90 / Math.PI;
    return Math.round(degrees) + '° · Air ' + Math.round(100 * air) + '% · Vol ' + Math.round(100 * gain) + '%';
  }
  const pct = (x) => Math.round(Math.abs(x) * 100) + '%';
  if (hits[0] || hits[1]) return hits[0] ? 'Kick' : 'Snare';
  const palm = wave ? (wave.bend > 0 ? 'Lift' : 'Dip') : sweep ? (sweep.color < 0.5 ? 'Left' : 'Right') : '';
  const withPalm = palm ? ' + ' + palm : '';
  if (detail?.spread) return (detail.spread > 0 ? 'Open · ' : 'Close · ') + pct(detail.spread) + withPalm;
  if (detail?.ripple) return 'Ripple · ' + pct(detail.ripple) + withPalm;
  if (wave) return (wave.bend > 0 ? 'Lift · ' : 'Dip · ') + pct(wave.bend);
  if (sweep) return (sweep.color < 0.5 ? 'Warm · ' : 'Bright · ') + pct(sweep.amount);
  return 'Tracking · Dry';
}

export function createTrial(id) {
  if (!gestures.some((g) => g.id === id)) throw new RangeError('Unknown trial');
  const drum = id === 'kick' || id === 'snare';
  const finger = ['open', 'close', 'ripple', 'extend'].includes(id);
  let frames = 0, first = null, last = null, count = 0, target = null;
  let startAngle, maxAir = 0;
  let strokes = 0, active = false, low = 1, high = 0;
  return {
    sample(output, elapsedMs) {
      if (!output) return;
      if (!frames++) first = elapsedMs;
      last = elapsedMs;
      strokes += output.hits.filter(Boolean).length;
      // Score both channels independently. A passing palm motion cannot
      // earn a finger hit, or hide one when the hand is travelling.
      const fingers = output.detail && { ...output.detail, hits: [0, 0] };
      if (id === 'turn' || id === 'pinch') {
        if (!output.duet) return;
        const { angle, air, gain } = output.duet;
        startAngle ??= angle;
        maxAir = Math.max(maxAir, air);
        // Require movement during the attempt, not just a held starting pose.
        const arc = angle - startAngle;
        const hit = id === 'turn'
          ? Math.abs(Math.atan2(Math.sin(2*arc), Math.cos(2*arc))) > .72
          : maxAir > .75 && air < .35 && gain < .92;
        if (hit) {
          target ??= elapsedMs;
          count++;
        }
        return;
      }
      const key = finger ? fingers && response(fingers) : response(output);
      if (key || (fingers && response(fingers))) active = true;
      if (key !== (id === 'extend' ? 'ripple' : id)) return;
      if (target === null) target = elapsedMs;
      count++;
      if (id === 'ripple') {
        low = Math.min(low, fingers.sweep.color);
        high = Math.max(high, fingers.sweep.color);
      }
    },
    result() {
      // A missed hand is never a pass, even for the negative control.
      let reason = '';
      if (!frames) reason = 'No hand detected';
      else if (id === 'still') {
        if (frames < 8 || last - first < 1500) reason = 'Too little tracking';
        else if (active) reason = 'Unwanted effect';
      } else if (strokes > (drum ? 1 : 0)) reason = 'Extra beat';
      else if (count < (drum ? 1 : 2)) reason = 'No clear match';
      else if (id === 'ripple' && high - low < 0.20) reason = 'No tone reversal';
      return { success: !reason, latencyMs: reason ? null : target, reason };
    },
  };
}

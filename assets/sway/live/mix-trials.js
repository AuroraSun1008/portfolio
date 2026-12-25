import { moves, motionLabel } from './mix-pads.js';

// The lab scores the mixer signal before rendering. The old palm-only version
// has no two-hand sends. An absent send must never count as an effect.
export const gestures = moves.map(({id, label, tip}) => ({id, label: tip + ' · ' + label}));
export function describeMotion(output) {
  return !output ? 'Show a hand' : motionLabel(output) || 'Ready';
}
export function createTrial(id) {
  const m = moves.find(move => move.id === id);
  if (!m) throw new RangeError('Unknown motion');
  let count = 0, first = null, frames = 0, strokes = 0;
  return {
    sample(output, ms) {
      if (!output) return;
      frames++;
      strokes += output.hits.filter(Boolean).length;
      if (m.axis ? output[m.axis] * m.sign >= .18 : output.hits[m.drum] > 0) {
        first ??= ms;
        count++;
      }
    },
    result() {
      let reason = '';
      if (!frames) reason = 'No hand detected';
      else if (strokes > (m.axis ? 0 : 1)) reason = 'Extra beat';
      else if (count < (m.axis ? 2 : 1)) reason = 'No clear match';
      return {success: !reason, latencyMs: reason ? null : first, reason};
    },
  };
}

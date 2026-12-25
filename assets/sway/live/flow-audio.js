// Stereo insert for continuous movement. Drums remain on the existing pad bus.
import { createHandAudio } from './hand-audio.js';

const clamp = (v, min = 0) => Number.isFinite(v) ? Math.max(min, Math.min(1, v)) : 0;
const rooms = new WeakMap();

// A short, decorrelated stereo impulse. Normalise its energy once per audio
// context so a 96 kHz device gets the same wet level as a phone at 44.1 kHz.
function room(ctx) {
  if (rooms.has(ctx)) return rooms.get(ctx);
  const sr = ctx.sampleRate;
  const ir = ctx.createBuffer(2, Math.round(sr * 1.24), sr);
  const decay = Math.exp(-4.3 / sr);
  let seed = 98321;
  for (let i = 0; i < 2; i++) {
    const samples = ir.getChannelData(i);
    let envelope = 1, energy = 0;
    for (let j = Math.round(.022 * sr); j < samples.length; j++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[j] = (seed / 2147483648 - 1) * envelope;
      envelope *= decay;
      energy += samples[j] * samples[j];
    }
    const scale = .91 / Math.sqrt(energy);
    for (let j = 0; j < samples.length; j++) samples[j] *= scale;
    samples[Math.round((.011 + .004 * i) * sr)] = .35;
    samples[Math.round((.019 - .002 * i) * sr)] = -.2;
  }
  rooms.set(ctx, ir);
  return ir;
}

export function createFlowAudio(ctx, bpm) {
  const halfBeat = Number.isFinite(bpm) && bpm > 0 ? Math.max(.05, Math.min(2, 30 / bpm)) : .25;
  const targets = new WeakMap();
  function gain(value = 1) {
    const node = ctx.createGain();
    node.gain.value = value;
    return node;
  }
  function filter(type, hz) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.Q.value = -2;
    node.frequency.value = Math.min(ctx.sampleRate * .465, hz);
    return node;
  }
  function target(param, value, tau = .01) {
    if (targets.get(param) === value) return;
    targets.set(param, value);
    param.setTargetAtTime(value, ctx.currentTime, tau);
  }

  // No filters, oscillators, convolvers or delay lines run on initial playback.
  // Output 0 of a gain is the whole stereo bus. Both channels share one set
  // of moving pitch heads, keeping their phase and the song clock intact.
  const input = gain(), direct = gain(), pitchIn = gain(), post = gain();
  const dry = gain(), output = gain();
  input.connect(direct).connect(pitchIn);
  const pitch = createHandAudio(ctx, pitchIn, 0, post);
  post.connect(dry).connect(output);
  const paths = {};
  let disposed = false;

  // Crossfade through dry at centre. Outside the transition, take the entire
  // filtered signal so the original cannot mask the cut on a phone speaker.
  function sweep(type, amount) {
    let path = paths[type];
    if (!amount && !path) return;
    const start = type === 'lowpass' ? 12000 : 70;
    const end = type === 'lowpass' ? 200 : 2400;
    const hz = Math.min(ctx.sampleRate * .465, start * (end / start) ** (amount ** .65));
    if (!path) {
      path = paths[type] = { send: gain(0), eq: filter(type, hz) };
      input.connect(path.send).connect(path.eq).connect(pitchIn);
    }
    target(path.send.gain, Math.min(1, amount * 5));
    target(path.eq.frequency, hz, .012);
  }

  function space(type, amount, trim) {
    let path = paths[type];
    if (!amount && !path) return;
    if (!path) {
      const send = gain(0), wet = gain();
      path = paths[type] = { send, wet };
      post.connect(send);
      if (type === 'echo') {
        const line = ctx.createDelay(2);
        line.delayTime.value = halfBeat;
        const tone = filter('lowpass', 4400);
        send.connect(line).connect(filter('highpass', 145)).connect(tone);
        path.feedback = gain(.44);
        tone.connect(path.feedback).connect(line);
        tone.connect(wet);
      } else {
        const reverb = ctx.createConvolver();
        reverb.normalize = false;
        reverb.buffer = room(ctx);
        send.connect(filter('highpass', 180)).connect(reverb)
          .connect(filter('lowpass', 7600)).connect(wet);
      }
      wet.connect(output);
    }
    // Releasing a move stops sending new audio; previously sent audio decays.
    target(path.send.gain, (type === 'echo' ? .66 : .78) * Math.sqrt(amount) * trim, .009);
  }

  // A true reset (seek, lost control, mode switch) gets fresh delay memory.
  // Break feedback now; the detached return fades out on the audio clock,
  // with no input or cycle keeping its nodes alive past their finite tails.
  function clearTails() {
    for (const key of ['echo', 'reverb']) {
      const path = paths[key];
      if (!path) continue;
      post.disconnect(path.send);
      path.feedback?.disconnect();
      target(path.wet.gain, 0, .004);
      path.wet.gain.setValueAtTime(0, ctx.currentTime + .03);
      delete paths[key];
    }
  }

  function update(state) {
    if (disposed) return;
    const f = clamp(state?.filter, -1);
    const echo = clamp(state?.echo), reverb = clamp(state?.reverb);
    target(direct.gain, 1 - Math.min(1, Math.abs(f) * 5));
    sweep('lowpass', Math.max(0, -f));
    sweep('highpass', Math.max(0, f));
    pitch.update({ semitones: 4 * clamp(state?.pitch, -1) });
    target(dry.gain, Math.max(.38, 1 - .44 * echo - .47 * reverb));
    if (!state) return clearTails();
    const trim = 1 / Math.sqrt(Math.max(1, echo + reverb));
    space('echo', echo, trim);
    space('reverb', reverb, trim);
  }

  function dispose() {
    if (disposed) return;
    update(null);
    disposed = true;
    // The pitch heads own their delay inputs until their onended callback.
    input.disconnect();
    post.disconnect();
    output.disconnect();
  }
  return { input, output, update, dispose };
}

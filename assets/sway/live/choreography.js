// The song's original sculpture occupies slot 0. A phrase changes the shape
// of that same material, while individual accents move the camera and light.
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const ease = (x) => x*x*(3-2*x);
const damp = (a,b,dt,tau) => b + (a-b) * Math.exp(-dt/tau);

export function makeChoreography(reduced = false) {
  const view = {
    from: 0, kind: 0, progress: 1, phase: 0, impact: 0, air: 0, level: 0,
    front: 1, push: 0, fold: 0, release: 0, tilt: 0, spread: 0, rise: 0, surge: 0, weight: 0
  };
  const ages = new Float32Array(5);
  let song, lastCue, lastBeat, time = 0, interval = .78, turn = 0;
  let slowBass = 0, lastAttack = 0, lastKick = 0, counter = 0;
  let identity, armed = false, closed = false, lost = 0, grip = 0;

  function choose(m, bass, body, treble, drop) {
    // Avoid visually close pairs: e.g. a track with a flower for its
    // signature should not transition directly to another radial bloom.
    const similar = [2,4,4,1,3,1,1,2,2][song.shape] || 0;
    let best = -Infinity, kind = 0;
    const ranks = [
      .52,
      .42 + .46*body + .46*(m.current === 1),
      .21 + .58*bass + .39*(m.current === 0) + .88*drop,
      .34 + .44*treble + .46*(m.current === 2),
      .47 + .34*(1-bass) + .47*(m.current === 3),
    ];
    for (let i = 0; i < 5; i++) {
      if (i === view.kind) continue;
      const repeat = Math.max(0, 4.5-(counter-ages[i]))*.54;
      const alike = (i === similar && !view.kind) || (!i && view.kind === similar);
      const jitter = .19*Math.sin(song.seed*44 + i*17 + counter*13);
      const score = ranks[i] + jitter - repeat - (alike ? .8 : 0);
      if (score > best) { best = score; kind = i; }
    }
    view.from = view.kind;
    view.kind = kind;
    ages[kind] = ++counter;
    interval = reduced ? 1.4 : drop ? .52 : .93-.26*song.drive;
    turn = time = 0;
  }

  function hands(anchors, fx, dt) {
    // Read aperture continuously, after an intentional closing motion.
    // A hand entering closed, a finger flex or a missing frame is not a cut.
    let hand;
    if (fx.handFlow) {
      for (const h of anchors || []) {
        if (!Number.isFinite(h.tipGap) || !Number.isFinite(h.palmX)) continue;
        // Bias towards the current hand near a crossing, but allow a
        // second hand to take the right side of the mirrored preview.
        const priority = h.palmX + (h.id === identity ? .13 : 0);
        if (!hand || priority > hand.palmX + (hand.id === identity ? .13 : 0)) hand = h;
      }
    }
    const visible = hand && hand.id != null;
    lost = visible ? 0 : lost + dt;
    if (lost > .125 || (visible && hand.id !== identity)) {
      identity = visible ? hand.id : undefined;
      armed = closed = false;
      grip = 0;
    }
    if (visible) {
      const span = hand.tipGap;
      if (span > .95) armed = true;
      if (armed) {
        if (span < .39) closed = true;
        if (closed && span > .78) {
          view.release = 1;
          closed = false;
        }
        grip = ease(clamp((.87-span)/.57));
      }
    }
    const state = fx.stageMotion;
    const sweep = state?.filter || 0;
    const crush = Math.max(grip, .54*clamp(-sweep), clamp(1-(fx.open ?? 1)));
    view.fold = damp(view.fold,crush,dt,crush > view.fold ? .086 : .072);
    view.tilt = damp(view.tilt,clamp(.84*(state?.pitch || 0)+.42*sweep,-1,1),dt,.086);
    view.spread = damp(view.spread,Math.max(clamp(sweep),state?.echo || 0,state?.reverb || 0),dt,.12);
  }

  return function step(dt, m, beat, track, fx, anchors) {
    const reset = song !== track || beat < lastBeat-.5 || beat-lastBeat > 3;
    const bass = (m.bands[0]+m.bands[1]+m.bands[2])/3;
    const body = (m.bands[4]+m.bands[6]+m.bands[8])/3;
    const treble = (m.bands[10]+m.bands[12]+m.bands[14])/3;
    if (reset) {
      // Return to the new track's signature from the visible form,
      // including when a seek interrupts a change in progress.
      view.from = !song || reduced ? 0 : view.progress < .5 ? view.from : view.kind;
      view.kind = 0;
      song = track;
      lastCue = m.current;
      ages.fill(-10);
      ages[0] = counter = 0;
      time = 0;
      interval = .72;
      turn = view.from ? 0 : 1;
      view.release = view.surge = 0;
      slowBass = bass;
      lastKick = 0;
      identity = undefined;
      grip = 0;
      closed = armed = false;
    }
    lastBeat = beat;
    time += dt;
    const hit = Math.max(m.impact,m.left,m.right);
    const rise = Math.max(0,bass-slowBass);
    const drop = rise > .38 && hit > .74 && time > 2.15 && hit-lastAttack > .24;
    if (m.current !== lastCue || drop) {
      if (m.mix > .24 && time > (reduced ? 5 : 1.56) && turn >= 1)
        choose(m, bass, body, treble, drop);
      lastCue = m.current;
    }
    turn = clamp(turn + dt / interval);
    view.progress = ease(turn);
    if (turn === 1) view.from = view.kind;
    slowBass = damp(slowBass,bass,dt,.9);
    const kick = Math.max(m.left,m.right);
    view.release *= Math.exp(-dt*3.5);
    if (kick > lastKick+.35) view.release = Math.max(view.release,kick*.83);
    const prev = lastAttack;
    lastAttack = hit;
    lastKick = kick;
    hands(anchors,fx,dt);
    const strength = reduced ? .24 : 1;
    // One front per distinct attack. Radius keeps travelling as the attack
    // decays, so a loud sustained section cannot stick at full expansion.
    view.front = clamp(view.front + dt*(1.45+.84*track.drive));
    if (reset) { view.front = 1; view.push = 0; }
    else if (view.front > .58 && ((hit > .53 && hit-prev > .21) || drop)) {
      view.front = 0;
      view.push = strength * (drop ? 1 : clamp(.14+.53*hit+.42*rise));
    }
    view.level = m.level;
    view.weight = damp(view.weight,bass,dt,.09);
    view.impact = damp(view.impact,hit*strength,dt,.04);
    view.air = damp(view.air,m.air,dt,.048);
    view.rise = damp(view.rise,(treble-bass)*strength,dt,.12);
    view.surge = Math.max(view.surge*Math.exp(-dt*3),rise*strength,drop ? strength : 0);
    view.phase += dt*strength*(.32 + .54*m.mix + .52*m.level + .8*track.drive +
      1.46*view.impact + 2*view.surge + .7*view.air + 1.2*view.spread);
    return view;
  };
}

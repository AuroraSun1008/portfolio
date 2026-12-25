(() => {
  const project = document.querySelector('#sway');
  if (!project) return;
  const disc = project.querySelector('.record');
  const platter = disc.querySelector('.platter');
  const print = disc.querySelector('.print');
  const audio = project.querySelector('audio');
  const sound = project.querySelector('.sound');
  const canvas = project.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const zh = document.documentElement.lang.startsWith('zh');
  const turn = Math.PI * 2;
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  let w, h, diameter, spin = 0, velocity = 0, phase = 1.7, tiltX = 0, tiltY = 0;
  let aimX = 0, aimY = 0, drag, dragged = false, playing = false;
  let previous = 0, request = 0, visible = true;
  const motes = Array.from({length: 235}, (_, i) => ({
    x: (i * .61803399) % 1, drift: Math.sin(i * 97) * Math.cos(i * 3.4),
    size: .6 + (i % 7) * .224
  }));
  function wake() {
    if (!request && visible && !document.hidden) request = requestAnimationFrame(frame);
  }
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    diameter = platter.clientWidth;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wake();
  }
  // A ribbon of ink off each edge of the record. Its folds travel with the spin.
  function wave(energy, beat) {
    ctx.clearRect(0, 0, w, h);
    const small = w < 670;
    const amp = Math.min(h * .25, diameter * .39) * (1 + .42 * energy + .12 * beat);
    const travel = .18 * Math.sin(phase * .9) + tiltX * .16;
    const folds = small ? 24 : 38;
    const k = small ? 5.7 : 9.6;
    function y(u, v) {
      const d = (u-.5) * 2;
      const roll = Math.sin(k * u + v * 1.62 + phase * .62 + travel);
      const sway = Math.sin(k * 1.57 * u - v * 1.21 - phase * .49);
      const slant = small ? -d * Math.min(h * .24,diameter * .54) : 0;
      return h/2 + slant + amp * (small ? .71 : 1) * (.54 * roll + .5 * sway + v * (.24 + .26 * Math.sin(k*u*1.6 + phase)) + d * tiltY * .47);
    }
    ctx.strokeStyle = '#1443ff';
    const steps = Math.min(300, Math.ceil(w / 5));
    for (let j = 0; j <= folds; j++) {
      const v = (j / folds - .5) * 2;
      ctx.globalAlpha = (.32 + .48 * Math.cos(v * 1.42)) * (.9 + energy * .1);
      ctx.beginPath();
      ctx.lineWidth = (small ? .78 : .92) + energy * .43;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        ctx.lineTo(u * w, y(u, v));
      }
      ctx.stroke();
    }
    for (let i = 0; i < motes.length; i++) {
      const dot = motes[i], u = ((dot.x + phase * .023) % 1 + 1) % 1;
      const spread = .54 + energy * .56 + beat * .1;
      const v = Math.sin(i * 1.3 + phase * .43);
      const py = y(u, v) + amp * dot.drift * spread;
      ctx.globalAlpha = .5 + .45 * Math.sin(i * 27 + phase);
      ctx.fillStyle = i % 7 === 0 ? '#ff4e00' : '#1443ff';
      ctx.beginPath();
      ctx.arc(u * w, py, dot.size * (small ? .66 : 1) * (1 + energy), 0, turn);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function frame(t) {
    request = 0;
    const dt = Math.min(.05,(t - previous) * .001);
    previous = t;
    const speed = playing ? 1.65 : 0;
    if (!drag) {
      if (calm.matches) velocity = 0;
      else {
        velocity += (speed - velocity) * (1 - Math.exp(-dt * 2.8));
        spin += dt * velocity;
        // The wordmark comes back to level once the record stops.
        if (!playing && Math.abs(velocity) < 1.05) spin -= Math.atan2(Math.sin(spin),Math.cos(spin)) * (1 - Math.exp(-dt * 4));
      }
    } else if (t - drag.t > 85) velocity *= Math.exp(-dt * 11);
    const energy = calm.matches && !drag ? 0 : Math.min(1, Math.abs(velocity - speed) / 10);
    if (playing) {
      const targetRate = calm.matches && !drag ? 1 : clamp(1 + (velocity-speed) * .072, .52, 1.75);
      if (Math.abs(audio.playbackRate - targetRate) > .01) audio.playbackRate = targetRate;
    }
    const beat = playing && !calm.matches ? Math.pow(1-((audio.currentTime * 128/60) % 1),3) : 0;
    if (!calm.matches || drag) phase += dt * (.56 + velocity * .68);
    tiltX += (aimX - tiltX) * Math.min(1, dt * 7.5);
    tiltY += (aimY - tiltY) * Math.min(1, dt * 7.5);
    const float = calm.matches ? 0 : Math.sin(phase * .94) * 3;
    print.style.transform = 'rotate(' + spin + 'rad)';
    platter.style.transform = 'translateY(' + float + 'px) rotateX(' + (-tiltY*7) + 'deg) rotateY(' + tiltX*8 + 'deg) scale(' + (1 + .028 * energy + beat * .02) + ')';
    wave(energy, beat);
    if (!calm.matches || drag) wake();
  }

  project.addEventListener('pointermove', e => {
    if (calm.matches || (e.pointerType !== 'mouse' && !drag)) return;
    const r = disc.getBoundingClientRect();
    aimX = clamp((e.clientX-r.left)/r.width-.5, -1, 1);
    aimY = clamp((e.clientY-r.top)/r.height-.5, -1, 1);
  });
  project.addEventListener('pointerleave', () => { aimX = aimY = 0; });
  disc.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    const r = disc.getBoundingClientRect();
    dragged = false;
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, cx:r.left+r.width/2, cy:r.top+r.height/2, t:performance.now()};
    disc.setPointerCapture(e.pointerId);
    wake();
  });
  disc.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!dragged && Math.hypot(dx,dy) < (e.pointerType === 'touch' ? 9 : 5)) return;
    dragged = true;
    const x = drag.x-drag.cx, y = drag.y-drag.cy;
    const t = performance.now();
    // A swipe through the spindle has no meaningful angle. Use horizontal travel there.
    const angle = Math.hypot(x,y) < diameter*.19 ? (dx-dy)*5/diameter :
      Math.atan2(x*dy-y*dx, x*(x+dx)+y*(y+dy));
    spin += angle;
    velocity = clamp(.55*velocity + .45*angle*1000/Math.max(8,t-drag.t), -19, 19);
    Object.assign(drag,{x:e.clientX,y:e.clientY,t});
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    if (e.type === 'pointercancel') dragged = true;
    drag = null;
    aimX = aimY = 0;
    wake();
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) disc.addEventListener(type,release);
  disc.addEventListener('click', e => {
    if (dragged && e.detail !== 0) e.preventDefault();
    dragged = false;
  });
  disc.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight',' '].includes(e.key)) return;
    e.preventDefault();
    const direction = e.key === 'ArrowLeft' ? -1 : 1;
    if (calm.matches) spin += direction * turn / 12;
    else velocity = direction * 14;
    wake();
  });

  audio.preservesPitch = false;
  audio.webkitPreservesPitch = false;
  function syncSound(error = false) {
    playing = !audio.paused && !error;
    sound.setAttribute('aria-pressed', String(playing));
    sound.querySelector('span').textContent = error ? (zh ? '重试播放' : 'Retry sound') :
      playing ? (zh ? '声音已开' : 'Sound on') : (zh ? '声音已关' : 'Sound off');
    wake();
  }
  sound.addEventListener('click', () => {
    if (audio.paused) audio.play().catch(err => { if (err.name !== 'AbortError') syncSound(true); });
    else audio.pause();
  });
  audio.addEventListener('play', () => syncSound());
  audio.addEventListener('pause', () => syncSound());
  window.addEventListener('pagehide', () => audio.pause());
  window.addEventListener('pageshow', wake);
  document.addEventListener('visibilitychange', () => document.hidden ? audio.pause() : wake());
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (!visible) audio.pause();
    else wake();
  }).observe(project);
  calm.addEventListener('change', wake);
  resize();
})();

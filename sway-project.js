(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const zh = document.documentElement.lang === 'zh-CN';

  const film = document.querySelector('.sw-film video');
  if (!film) return;
  document.querySelectorAll('[data-case-link]').forEach(link => {
    link.addEventListener('click', () => {
      history.replaceState(history.state, '', link.hash);
      const other = document.querySelector('.portfolio-language a:not([aria-current])');
      if (other) other.hash = link.hash;
    });
  });
  const player = document.querySelector('.sw-sampler audio');
  const message = document.querySelector('.sw-feedback');
  let selected, animation;
  function stop() {
    cancelAnimationFrame(animation);
    player.pause();
    if (selected) {
      selected.setAttribute('aria-pressed', 'false');
      selected.style.removeProperty('--played-bars');
      delete selected.dataset.phase;
      selected = undefined;
    }
  }
  // All four samples use the same dry bar followed by two processed bars at 128 BPM.
  function follow() {
    if (!selected || player.paused) return;
    const bars = player.currentTime / (240 / 128);
    const phase = String(Math.min(2, Math.floor(bars)));
    if (selected.dataset.phase !== phase) selected.dataset.phase = phase;
    selected.style.setProperty('--played-bars', Math.min(1, bars / 3).toFixed(3));
    animation = requestAnimationFrame(follow);
  }
  document.querySelectorAll('[data-sample]').forEach(btn => {
    // A silent rehearsal. The clip takes over both hands and labels on play.
    const demo = btn.querySelector('.sw-demo');
    const vertical = btn.dataset.sample === 'pitch';
    let extent;
    function rest() {
      extent = 0;
      delete btn.dataset.preview;
      demo.style.removeProperty('--gesture');
      demo.style.removeProperty('--reach');
    }
    function rehearse(e) {
      if (calm.matches || selected === btn || !e.isPrimary) return;
      if (!extent) extent = vertical ? demo.clientHeight : demo.clientWidth;
      const ratio = (vertical ? e.offsetY : e.offsetX) / extent;
      const axis = Math.max(-1, Math.min(1, ratio * 2 - 1));
      // The two mirrored hands meet in the middle and separate at either edge.
      const gesture = btn.dataset.sample === 'space' ? 1 - 2 * Math.abs(axis) : axis;
      const preview = Math.abs(gesture) < .12 ? '0' : gesture < 0 ? '1' : '2';
      if (btn.dataset.preview !== preview) btn.dataset.preview = preview;
      demo.style.setProperty('--gesture', gesture.toFixed(2));
      if (btn.dataset.sample === 'drums') demo.style.setProperty('--reach', Math.abs(axis).toFixed(2));
    }
    demo.addEventListener('pointerenter', rehearse);
    demo.addEventListener('pointermove', rehearse);
    demo.addEventListener('pointerleave', rest);
    demo.addEventListener('pointercancel', rest);
    calm.addEventListener('change', rest);
    btn.addEventListener('click', () => {
      rest();
      const previous = selected;
      stop();
      message.textContent = '';
      if (previous === btn) return;
      film.muted = true;
      selected = btn;
      btn.setAttribute('aria-pressed', 'true');
      player.src = './assets/sway/' + btn.dataset.sample + '.mp3';
      player.play().catch(error => {
        if (selected !== btn || error.name === 'AbortError') return;
        stop();
        message.textContent = zh ? '音频暂时无法播放，请重试。' : 'Audio could not load. Please try again.';
      });
    });
  });
  player.addEventListener('playing', () => { cancelAnimationFrame(animation); follow(); });
  player.addEventListener('ended', stop);
  player.addEventListener('pause', () => { if (player.paused && selected) stop(); });
  const takeAudio = () => { if (!film.muted && !film.paused) stop(); };
  film.addEventListener('play', takeAudio);
  film.addEventListener('volumechange', takeAudio);
  // Keep a single media element for the cover, seeking and the full-size film.
  const cover = film.closest('.sw-film');
  const play = cover.querySelector('.sw-play');
  const sound = cover.querySelector('.sw-mute');
  const expand = cover.querySelector('.sw-expand');
  const scrub = cover.querySelector('.sw-scrub');
  const timeline = scrub.querySelector('input');
  const clock = cover.querySelector('.sw-clock');
  const info = cover.querySelector('details');
  const overview = document.getElementById('overview');
  const label = (en, cn) => zh ? cn : en;
  const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let resume = false, loop;
  function stopLoop() {
    if (!loop) return;
    loop.remove();
    loop = null;
    film.style.visibility = '';
    updateState();
  }
  film.addEventListener('play', stopLoop);
  timeline.addEventListener('input', stopLoop);
  // If autoplay is unavailable, a silent excerpt keeps the same motion.
  // Play, scrubbing or sound hands playback back to the original film.
  function silentLoop() {
    if (calm.matches || navigator.connection?.saveData || !film.paused || loop) return;
    loop = new Image();
    loop.alt = '';
    loop.className = 'sw-loop';
    loop.onload = () => {
      if (!loop) return;
      film.style.visibility = 'hidden';
      updateState();
    };
    loop.onerror = stopLoop;
    loop.src = './assets/sway/prism-loop.webp';
    film.after(loop);
  }
  const playPreview = () => film.play().catch(() => updateState());
  function updateState() {
    const audible = !film.muted && film.volume > 0;
    const running = !film.paused || !!loop;
    cover.classList.toggle('playing', running);
    cover.classList.toggle('audible', audible);
    play.setAttribute('aria-label', running ? label('Pause preview','暂停预览') : label('Play preview','播放预览'));
    sound.setAttribute('aria-label', audible ? label('Mute preview','静音') : label('Unmute preview','开启预览声音'));
  }
  // A basic static server can send the whole MP4 with no byte ranges.
  // Only in that case, give the player a seekable local copy on first scrub.
  let localCopy, pendingSeek = null;
  function showTime(t) {
    const duration = film.duration || 30;
    timeline.max = duration;
    timeline.value = t;
    timeline.setAttribute('aria-valuetext', time(t) + ' / ' + time(duration));
    clock.firstElementChild.textContent = time(t);
    scrub.style.setProperty('--played', (t / duration * 100) + '%');
  }
  function updateTime() { showTime(pendingSeek ?? film.currentTime); }
  for (const event of ['play','pause','volumechange']) film.addEventListener(event,updateState);
  for (const event of ['loadedmetadata','timeupdate','seeked']) film.addEventListener(event,updateTime);
  play.addEventListener('click', () => {
    resume = false;
    if (loop) stopLoop();
    else if (film.paused) playPreview();
    else film.pause();
  });
  sound.addEventListener('click', () => {
    if (!film.volume) film.volume = 1;
    film.muted = !film.muted;
    if (!film.muted && film.paused) playPreview();
  });
  timeline.addEventListener('input', async () => {
    const t = timeline.valueAsNumber;
    if ((film.seekable.length && film.seekable.end(0) > 0) || film.src.startsWith('blob:')) {
      film.currentTime = t;
      showTime(t);
      return;
    }
    pendingSeek = t;
    showTime(t);
    if (localCopy) return;
    try {
      localCopy = fetch(film.src, { cache: 'no-store' });
      const response = await localCopy;
      if (!response.ok) throw new Error('No preview');
      const file = await response.blob();
      const playing = !film.paused;
      film.preload = 'auto';
      film.src = URL.createObjectURL(file);
      film.load();
      film.currentTime = pendingSeek;
      if (playing) playPreview();
    } catch {
      localCopy = null;
      film.currentTime = pendingSeek;
    } finally {
      pendingSeek = null;
    }
  });
  document.addEventListener('click', e => {
    if (info.open && !info.contains(e.target)) info.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && info.open) { info.open = false; info.querySelector('summary').focus(); }
  });

  const fullScreen = () => document.fullscreenElement === cover || document.webkitFullscreenElement === cover;
  function updateSize() {
    const wide = fullScreen();
    cover.classList.toggle('wide', wide);
    expand.setAttribute('aria-label', wide ? label('Exit full screen','退出全屏') : label('Full screen','全屏播放'));
  }
  async function toggleSize() {
    if (loop) playPreview();
    try {
      if (document.fullscreenEnabled) {
        if (fullScreen()) await document.exitFullscreen();
        else await cover.requestFullscreen();
      } else if (document.webkitFullscreenEnabled) {
        if (fullScreen()) document.webkitExitFullscreen();
        else cover.webkitRequestFullscreen();
      } else film.webkitEnterFullscreen?.();
    } catch { film.webkitEnterFullscreen?.(); }
  }
  if (document.fullscreenEnabled || document.webkitFullscreenEnabled || film.webkitEnterFullscreen) {
    expand.hidden = false;
    expand.addEventListener('click',toggleSize);
    cover.querySelector('.sw-screen').addEventListener('click',toggleSize);
    document.addEventListener('fullscreenchange',updateSize);
    document.addEventListener('webkitfullscreenchange',updateSize);
  }
  for (const el of [play, sound, clock, scrub]) el.hidden = false;
  film.controls = false;
  cover.classList.add('enhanced');
  updateTime();
  updateState();

  overview.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm.matches || fullScreen()) return;
    const rect = overview.getBoundingClientRect();
    film.style.setProperty('--dx', (e.clientX / rect.width - .5) * 35 + 'px');
    film.style.setProperty('--dy', ((e.clientY - rect.top) / cover.offsetHeight - .5) * 26 + 'px');
  });
  overview.addEventListener('pointerleave', () => {
    film.style.removeProperty('--dx');
    film.style.removeProperty('--dy');
  });

  // The same film keeps running behind all six scenes, including deep links.
  // Honour a manual pause. Never restart audio when the tab becomes visible.
  function startBackground() {
    if (calm.matches || navigator.connection?.saveData) return;
    if (document.hidden) {
      resume = true;
      return;
    }
    film.play().catch(silentLoop);
  }
  function suspend() {
    stop();
    if (!film.paused) {
      resume = true;
      film.muted = true;
      film.pause();
    }
  }
  function restore() {
    if (!resume || document.hidden) return;
    resume = false;
    startBackground();
  }
  calm.addEventListener('change', () => { if (calm.matches) { stopLoop(); film.pause(); } });
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : restore());
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', restore);
  // Start after the inline player has its metadata.
  if (film.readyState >= HTMLMediaElement.HAVE_METADATA) startBackground();
  else film.addEventListener('loadedmetadata', startBackground, {once:true});

  // Test order is identical in both plots. Each bit is one paired replay.
  document.querySelectorAll('[data-scores]').forEach(plot => {
    const dots = document.createDocumentFragment();
    for (const score of plot.dataset.scores) {
      const dot = document.createElement('i');
      if (score === '0') dot.className = 'miss';
      dots.append(dot);
    }
    plot.append(dots);
  });

  const stills = document.querySelectorAll('.sw-compare img');
  const times = document.querySelectorAll('[data-take]');
  // Reuse the two original frames and keep the split when changing timestamps.
  const comparison = document.querySelector('.sw-compare');
  if (comparison && stills.length === 2) {
    const frames = comparison.querySelector('.sw-pair');
    const range = document.createElement('input');
    range.type = 'range';
    range.className = 'sw-reveal';
    range.value = '50';
    range.setAttribute('aria-label', label('Drag to compare before and after', '拖动分界线对比改版前后'));
    function reveal() {
      const before = range.valueAsNumber;
      frames.style.setProperty('--split', before + '%');
      range.setAttribute('aria-valuetext', label(
        'Before ' + before + '%, after ' + (100 - before) + '%',
        '改版前 ' + before + '%，改版后 ' + (100 - before) + '%'
      ));
    }
    const seam = document.createElement('span');
    seam.className = 'sw-seam';
    seam.setAttribute('aria-hidden', 'true');
    frames.append(range, seam);
    range.addEventListener('input', reveal);
    // A vertical page swipe can move the native thumb before the browser takes over.
    let initial;
    range.addEventListener('pointerdown', () => { initial = range.value; });
    range.addEventListener('pointercancel', () => {
      range.value = initial;
      reveal();
    });
    reveal();

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'sw-view';
    function setComparison(split) {
      comparison.classList.toggle('is-split', split);
      range.hidden = seam.hidden = !split;
      toggle.textContent = split ? label('Show both frames', '查看两张完整画面') : label('Drag to compare', '拖动对比');
    }
    comparison.querySelector('figcaption').append(toggle);
    toggle.addEventListener('click', () => setComparison(range.hidden));
    setComparison(true);
  }
  let request = 0;
  times.forEach(btn => btn.addEventListener('click', async () => {
    const version = ++request;
    const pair = ['baseline', 'final'].map(stage => {
      const img = new Image();
      img.src = './assets/sway/' + stage + '-' + btn.dataset.take + '.webp';
      return img;
    });
    try {
      await Promise.all(pair.map(img => img.decode()));
      if (version !== request) return;
      stills.forEach((img, i) => { img.src = pair[i].src; });

    } catch {
      if (version !== request || pair.some(img => !img.naturalWidth)) return;
      stills.forEach((img, i) => { img.src = pair[i].src; });
    }
    times.forEach(t => t.setAttribute('aria-pressed', String(t === btn)));
  }));
})();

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
      selected.style.removeProperty('--position');
      delete selected.dataset.phase;
      selected = undefined;
    }
  }
  // All four samples use the same dry bar followed by two processed bars at 128 BPM.
  function follow() {
    if (!selected || player.paused) return;
    const bars = player.currentTime / (240 / 128);
    selected.dataset.phase = String(Math.min(2, Math.floor(bars)));
    selected.style.setProperty('--position', Math.min(100, bars * 100 / 3) + '%');
    animation = requestAnimationFrame(follow);
  }
  document.querySelectorAll('[data-sample]').forEach(btn => {
    btn.addEventListener('click', () => {
      const previous = selected;
      stop();
      message.textContent = '';
      if (previous === btn) return;
      film.pause();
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
  film.addEventListener('play', stop);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) film.pause();
  });
  observer.observe(film);
  if (!calm.matches && !navigator.connection?.saveData && !location.hash && !document.hidden) {
    film.muted = true;
    film.play().catch(() => {});
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stop(); film.pause(); }
  });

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

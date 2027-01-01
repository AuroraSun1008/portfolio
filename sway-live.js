(() => {
  const root = document.documentElement;
  const zh = root.lang.startsWith('zh');
  const box = document.querySelector('.sw-live-box');
  const frame = box.querySelector('iframe');
  const camera = box.querySelector('[data-live="camera"]');
  const edit = box.querySelector('[data-live="edit"]');
  const expand = box.querySelector('[data-live="expand"]');
  const status = box.querySelector('[role="status"]');
  const normal = status.textContent;
  const media = document.querySelectorAll('.sw-film video, .sw-sampler audio');
  let desk, visible = true;
  function checkVisibility() {
    if (!desk) return;
    desk.suspended = document.hidden || !visible;
    if (desk.suspended) desk.suspend();
  }
  function setExpanded(on) {
    if (on === root.classList.contains('sw-expanded')) return;
    root.classList.toggle('sw-expanded', on);
    expand.setAttribute('aria-pressed', String(on));
    expand.setAttribute('aria-label', on ? (zh ? '缩小混音台' : 'Collapse studio') : (zh ? '放大混音台' : 'Expand studio'));
    const others = [];
    for (let node = box; node !== document.body; node = node.parentElement) {
      for (const el of node.parentElement.children) {
        if (el !== node && (on ? !el.inert : el.hasAttribute('data-studio-inert'))) others.push(el);
      }
    }
    for (const el of others) {
      el.toggleAttribute('data-studio-inert', on);
      el.inert = on;
    }
    if (!on) {
      expand.focus({ preventScroll: true });
      box.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }
  expand.onclick = () => setExpanded(!root.classList.contains('sw-expanded'));
  frame.addEventListener('swaycollapse', () => setExpanded(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setExpanded(false); });

  frame.addEventListener('swaystate', ({ detail }) => {
    desk = frame.contentWindow.swayDesk;
    if (detail.playing || detail.editing) {
      // The visualizer is also the page background. Only yield its audio.
      for (const item of media) {
        if (item.tagName === 'VIDEO') item.muted = true;
        else item.pause();
      }
    }
    const state = detail.camera;
    camera.disabled = edit.disabled = detail.editing;
    camera.setAttribute('aria-pressed', String(state !== 'off'));
    camera.querySelector('span').textContent = state === 'off' ? (zh ? '开启摄像头' : 'Enable camera') :
      state === 'wait' ? (zh ? '取消开启' : 'Cancel') : (zh ? '关闭摄像头' : 'Turn off camera');
    status.textContent = normal;
  });
  for (const item of media) {
    const takeAudio = () => { if (!item.muted && !item.paused) desk?.pause(); };
    item.addEventListener('play', takeAudio);
    item.addEventListener('volumechange', takeAudio);
  }
  function activate(action) {
    if (!desk) return;
    if (!root.classList.contains('sw-expanded') && !(action === 'camera' && camera.getAttribute('aria-pressed') === 'true')) {
      box.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
    frame.contentWindow.focus();
    desk[action]();
  }
  camera.onclick = () => activate('camera');
  edit.onclick = () => activate('edit');
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    checkVisibility();
  }).observe(frame);
  document.addEventListener('visibilitychange', checkVisibility);
  window.addEventListener('pagehide', () => desk?.suspend());
  function connect() {
    desk = frame.contentWindow.swayDesk;
    if (desk) {
      desk.report();
      checkVisibility();
    } else if (frame.contentWindow.location.href !== 'about:blank') {
      status.textContent = zh ? '混音台加载失败，请重试或打开独立版。' : 'Studio unavailable. Reload or open SWAY.';
    }
  }
  frame.addEventListener('load', connect);
  if (frame.contentWindow.swayDesk) connect();
})();

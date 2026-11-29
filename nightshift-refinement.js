(() => {
  const root = document.querySelector('.nightshift-case');
  if (!root) return;
  const zh = document.documentElement.lang === 'zh-CN';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const iconButton = (name, label) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'night-icon-button';
    button.setAttribute('aria-label', label);
    button.title = label;
    const icon = document.createElement('img');
    icon.src = `./assets/nightshift-icons/${name}.svg`;
    icon.alt = '';
    icon.width = 17;
    icon.height = 17;
    button.append(icon);
    return button;
  };

  const track = root.querySelector('.night-overview-track');
  if (track) {
    track.id = 'night-core-screens';
    const toolbar = document.createElement('div');
    toolbar.className = 'night-gallery-tools';
    const count = document.createElement('output');
    count.setAttribute('aria-label', zh ? '当前界面' : 'Current screen');
    const previous = iconButton('arrow-left', zh ? '上一组界面' : 'Previous screens');
    const next = iconButton('arrow-right', zh ? '下一组界面' : 'Next screens');
    previous.setAttribute('aria-controls', track.id);
    next.setAttribute('aria-controls', track.id);
    toolbar.append(count, previous, next);
    track.after(toolbar);
    const update = () => {
      const phones = [...track.querySelectorAll('.night-core-phone')];
      const bounds = track.getBoundingClientRect();
      const first = phones.findIndex(phone => phone.getBoundingClientRect().left >= bounds.left - 8);
      count.textContent = `${String(Math.max(0, first) + 1).padStart(2, '0')} / ${String(phones.length).padStart(2, '0')}`;
      previous.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 4;
    };
    [previous, next].forEach((button, index) => button.addEventListener('click', () => {
      const phone = track.querySelector('.night-core-phone');
      const gap = parseFloat(getComputedStyle(track).columnGap) || 28;
      track.scrollBy({ left: (phone.offsetWidth + gap) * (index ? 1 : -1), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }));
    track.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(track);
    update();
  }

  // Use a native dialog so artifact previews support focus trapping and Escape.
  const dialog = document.createElement('dialog');
  dialog.className = 'night-artifact-dialog';
  dialog.setAttribute('aria-label', zh ? 'NightShift 设计资料' : 'NightShift design artifact');
  const close = iconButton('x', zh ? '关闭图片' : 'Close image');
  const figure = document.createElement('figure');
  const image = document.createElement('img');
  const caption = document.createElement('figcaption');
  figure.append(image, caption);
  dialog.append(close, figure);
  root.append(dialog);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  const artifacts = root.querySelectorAll('.night-evidence-grid img, .night-midfi-gallery img, .night-interview-evidence img, .night-before-after img, .night-testing-gallery img');
  artifacts.forEach(artifact => {
    artifact.classList.add('night-zoom-image');
    artifact.tabIndex = 0;
    artifact.setAttribute('role', 'button');
    artifact.setAttribute('aria-haspopup', 'dialog');
    artifact.setAttribute('aria-label', `${zh ? '放大：' : 'Enlarge: '}${artifact.alt}`);
    const open = () => {
      image.src = artifact.currentSrc || artifact.src;
      image.alt = artifact.alt;
      caption.textContent = artifact.alt;
      dialog.showModal();
    };
    artifact.addEventListener('click', open);
    artifact.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      open();
    });
  });

  // Existing screen previews keep their phone frame and gain keyboard focus handling.
  const screenModal = root.querySelector('.night-screen-modal');
  const screenClose = screenModal?.querySelector('button');
  let screenTrigger;
  root.querySelectorAll('[data-night-modal]').forEach(trigger => trigger.addEventListener('click', () => {
    screenTrigger = trigger;
    screenClose?.focus({ preventScroll: true });
  }));
  if (screenModal) {
    new MutationObserver(() => {
      if (!screenModal.classList.contains('is-open') && screenTrigger) {
        screenTrigger.focus({ preventScroll: true });
        screenTrigger = null;
      }
    }).observe(screenModal, { attributes: true, attributeFilter: ['class'] });
    screenModal.addEventListener('keydown', event => {
      if (event.key === 'Tab') { event.preventDefault(); screenClose.focus(); }
    });
  }

  const metricObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('metric-visible');
      metricObserver.unobserve(entry.target);
    }
  }), { threshold: .2 });
  root.querySelectorAll('.night-feature-results article').forEach(article => {
    article.querySelectorAll('dl > div').forEach(metric => {
      const value = metric.querySelector('dd').textContent.trim();
      const number = parseFloat(value);
      const percent = value.includes('/5') ? number / 5 * 100 : number;
      const bar = document.createElement('span');
      bar.className = 'night-metric-track';
      bar.setAttribute('aria-hidden', 'true');
      bar.style.setProperty('--metric', `${Math.max(0, Math.min(100, percent))}%`);
      bar.append(document.createElement('i'));
      metric.append(bar);
    });
    metricObserver.observe(article);
  });

  // Animate reading units, never the ancestor of a sticky/fixed feature stage.
  const entranceSelectors = [
    '.plantpal-overview-copy > .kicker', '.overview-text-grid > article', '.nightshift-core-showcase',
    '.case-section-title', '.night-story-heading', '.night-story-grid > figure',
    '.night-journey > div:first-child', '.night-journey-track > article', '.night-emotion-map',
    '.research-editorial-wrap > .kicker', '.research-editorial-wrap > h2', '.research-intro',
    '.night-research-chart-panel', '.night-method-grid > article', '.night-objective-grid > div',
    '.night-interview-guide > div', '.night-interview-guide > ul', '.night-synthesis-copy',
    '.night-raw-notes', '.night-derived-points > article', '.night-interview-evidence',
    '.night-notes-heading', '.night-note-themes > article', '.night-source-notes',
    '.night-smw-table > article', '.night-persona-editorial > *', '.night-pain-list > article',
    '.night-insight-card', '.night-fragment-illustration', '.night-summary-copy',
    '.night-principles', '.night-goal-metrics > article', '.night-strategy-split > div',
    '.night-mobile-rationale > div', '.night-puzzle-piece', '.night-puzzle-caption',
    '.night-launch-ecosystem > .kicker', '.night-launch-ecosystem > div > article',
    '.night-flow-entry', '.night-flow-columns > article', '.night-evidence-grid > article',
    '.night-midfi-gallery > figure', '.night-test-goals > article', '.night-test-quotes > blockquote',
    '.night-before-after > article', '.night-feature-results > article', '.impact-result-strip > article',
    '.impact-field > article', '.night-testing-gallery > figure', '.night-reflection-grid > article',
    '.night-references > div', '.project-related'
  ];
  const entranceItems = [...root.querySelectorAll(entranceSelectors.join(','))];
  entranceItems.forEach(item => item.classList.add('night-motion-item'));
  const readingUnits = entranceItems.filter(item => !item.parentElement.closest('.night-motion-item'));
  entranceItems.filter(item => !readingUnits.includes(item)).forEach(item => item.classList.remove('night-motion-item'));
  const reveal = item => item.classList.add('night-motion-visible');
  const entranceObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      entranceObserver.unobserve(entry.target);
    });
  }, { threshold: .06, rootMargin: '0px 0px -32px 0px' });
  readingUnits.forEach(item => {
    const siblings = [...item.parentElement.children].filter(child => child.classList.contains('night-motion-item'));
    item.style.setProperty('--night-enter-delay', `${Math.min(siblings.indexOf(item) * 65, 195)}ms`);
    const rect = item.getBoundingClientRect();
    if (reducedMotion.matches || (rect.top < innerHeight && rect.bottom > 0)) reveal(item);
    else entranceObserver.observe(item);
  });
  root.classList.add('night-motion-ready');
  root.addEventListener('focusin', event => {
    const item = event.target.closest('.night-motion-item');
    if (item) { reveal(item); entranceObserver.unobserve(item); }
  });
  const settleMotion = () => {
    if (!reducedMotion.matches) return;
    readingUnits.forEach(reveal);
    root.querySelectorAll('.reveal').forEach(item => item.classList.add('in-view'));
    entranceObserver.disconnect();
  };
  reducedMotion.addEventListener('change', settleMotion);
  settleMotion();

  const pie = root.querySelector('.night-pie-wrap');
  if (pie) {
    const pieces = [...pie.querySelectorAll('.night-pie-piece')];
    const legendItems = [...pie.querySelectorAll('.night-pie-legend li')];
    const buttons = legendItems.map((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'night-chart-key';
      button.append(...item.childNodes);
      const value = pieces[index]?.querySelector('text')?.textContent.trim() || '';
      button.setAttribute('aria-label', `${button.textContent.trim()}: ${value}`);
      item.append(button);
      return button;
    });
    const caption = document.createElement('p');
    caption.className = 'night-chart-caption';
    caption.setAttribute('aria-live', 'polite');
    caption.setAttribute('aria-atomic', 'true');
    pie.append(caption);
    let hovered = -1;
    let focused = -1;
    const highlight = () => {
      const index = hovered >= 0 ? hovered : focused;
      pieces.forEach((piece, i) => {
        piece.classList.toggle('night-chart-active', i === index);
        piece.classList.toggle('night-chart-muted', index >= 0 && i !== index);
        buttons[i]?.classList.toggle('night-chart-active', i === index);
      });
      const selected = index >= 0 ? index : 0;
      caption.textContent = `${buttons[selected]?.textContent.trim()} / ${pieces[selected]?.querySelector('text')?.textContent.trim()}`;
    };
    pieces.forEach((piece, index) => {
      piece.addEventListener('pointerenter', () => { hovered = index; highlight(); });
      piece.addEventListener('pointerleave', () => { hovered = -1; highlight(); });
      piece.addEventListener('click', () => buttons[index]?.focus({ preventScroll: true }));
    });
    buttons.forEach((button, index) => {
      button.addEventListener('pointerenter', () => { hovered = index; highlight(); });
      button.addEventListener('pointerleave', () => { hovered = -1; highlight(); });
      button.addEventListener('focus', () => { focused = index; highlight(); });
      button.addEventListener('blur', () => { focused = -1; highlight(); });
    });
    highlight();
  }

  // Informational charts remain readable by keyboard without pretending to be buttons.
  root.querySelectorAll('.night-donut-chart, .night-split-bar').forEach(chart => {
    chart.tabIndex = 0;
    chart.setAttribute('role', 'img');
    if (!chart.hasAttribute('aria-label')) chart.setAttribute('aria-label', chart.textContent.trim().replace(/\s+/g, ' '));
  });
})();

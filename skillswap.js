(() => {
  'use strict';

  const initialize = () => {
    const body = document.body;
    if (!body || !body.classList.contains('skillswap-case')) return;
    const motionPreference = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const reducedMotion = () => Boolean(motionPreference && motionPreference.matches);

    const setPressed = (buttons, attribute, value) => {
      buttons.forEach(button => {
        const selected = button.getAttribute(attribute) === value;
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('is-active', selected);
      });
    };
    const selectPanels = (panels, value) => {
      panels.forEach(panel => { panel.hidden = panel.dataset.state !== value; });
    };

    body.querySelectorAll('[data-ss-evolution]').forEach(root => {
      const buttons = Array.from(root.querySelectorAll('button[data-evolution]'));
      const images = root.querySelectorAll('[data-evolution-image]');
      const copies = root.querySelectorAll('[data-evolution-copy]');
      const captions = root.querySelectorAll('[data-evolution-caption]');
      const validStates = new Set(['early', 'compact', 'community']);
      const select = value => {
        if (!validStates.has(value)) return;
        setPressed(buttons, 'data-evolution', value);
        selectPanels(images, value);
        selectPanels(copies, value);
        selectPanels(captions, value);
        root.dataset.evolution = value;
      };
      const initial = buttons.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.evolution
        || Array.from(images).find(image => !image.hidden)?.dataset.state
        || buttons[0]?.dataset.evolution;
      if (initial) select(initial);
      buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.evolution)));
    });

    body.querySelectorAll('[data-ss-features]').forEach(root => {
      const entries = Array.from(root.querySelectorAll('[data-feature-entry]'));
      const buttons = Array.from(root.querySelectorAll('[data-feature-select]'));
      const images = Array.from(root.querySelectorAll('[data-feature-image]'));
      const label = root.querySelector('[data-feature-label]');
      const valid = new Set(entries.map(entry => entry.dataset.featureEntry));
      const desktop = window.matchMedia('(min-width: 901px)');
      root.classList.add('has-feature-switcher');
      const select = value => {
        if (!valid.has(value)) return;
        root.dataset.activeFeature = value;
        entries.forEach(entry => entry.classList.toggle('is-current', entry.dataset.featureEntry === value));
        buttons.forEach(button => {
          const active = button.dataset.featureSelect === value;
          button.setAttribute('aria-pressed', String(active));
          if (active) button.setAttribute('aria-current', 'true');
          else button.removeAttribute('aria-current');
        });
        images.forEach(image => {
          const active = image.dataset.state === value;
          if (active) image.loading = 'eager';
          image.hidden = !active;
        });
        const entry = entries.find(item => item.dataset.featureEntry === value);
        if (label && entry) label.textContent = `${entry.querySelector('.ss-feature-number')?.textContent} / ${entry.querySelector('h4')?.textContent}`;
      };
      select(entries[0]?.dataset.featureEntry);
      buttons.forEach(button => button.addEventListener('click', () => {
        const value = button.dataset.featureSelect;
        select(value);
        const entry = entries.find(item => item.dataset.featureEntry === value);
        entry?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
      }));
      if (typeof window.IntersectionObserver !== 'function') return;
      const visible = new Set();
      const observer = new window.IntersectionObserver(changes => {
        changes.forEach(change => {
          if (change.isIntersecting) visible.add(change.target);
          else visible.delete(change.target);
        });
        if (!desktop.matches || !visible.size) return;
        const middle = window.innerHeight * .48;
        const nearest = Array.from(visible).sort((a, b) => {
          const aa = a.getBoundingClientRect();
          const bb = b.getBoundingClientRect();
          return Math.abs(aa.top + aa.height / 2 - middle) - Math.abs(bb.top + bb.height / 2 - middle);
        })[0];
        if (nearest) select(nearest.dataset.featureEntry);
      }, { rootMargin: '-23% 0px -27% 0px', threshold: [0, .2, .5] });
      entries.forEach(entry => observer.observe(entry));
    });

    body.querySelectorAll('[data-ss-booking]').forEach(root => {
      const buttons = Array.from(root.querySelectorAll('button[data-book-action]'));
      const status = root.querySelector('[data-book-state]');
      const description = root.querySelector('[data-book-description]');
      const steps = root.querySelectorAll('[data-book-step]');
      let state = 'idle';
      const content = {
        idle: {
          status: 'Ready to request',
          description: 'Conceptual demo only: send a request, then switch to the helper’s acceptance step. This creates no real booking.',
        },
        pending: {
          status: 'Pending · Not confirmed',
          description: 'The request is waiting for the helper. Pending requests do not reserve a session. This is a conceptual demo.',
        },
        confirmed: {
          status: 'Confirmed',
          description: 'The helper has accepted in this demo. A real acceptance checks both people’s existing sessions before reserving the time.',
        },
        cancelled: {
          status: 'Cancelled',
          description: 'The demo request is cancelled. Cancelling a confirmed session releases its time while retaining its history. No real booking was changed.',
        },
      };
      const chinese = {
        idle: { status: '可以发送请求', description: '这是概念演示。先发送请求，再以对方身份接受。演示不会创建真实预约。' },
        pending: { status: '等待回复 · 尚未确认', description: '正在等待对方回复。尚未确认的请求不会占用时段。这是概念演示。' },
        confirmed: { status: '已确认', description: '演示中对方已接受。实际预约会先检查双方已有的安排，再保留时段。' },
        cancelled: { status: '已取消', description: '演示请求已取消。取消已确认的预约会释放时段并保留历史记录。演示没有改动任何真实预约。' },
      };
      const messages = document.documentElement.lang === 'zh-CN' ? chinese : content;
      const render = () => {
        root.dataset.state = state;
        if (status) status.textContent = messages[state].status;
        if (description) {
          description.setAttribute('aria-live', 'polite');
          description.setAttribute('aria-atomic', 'true');
          description.textContent = messages[state].description;
        }
        const activeIndex = { idle: 0, pending: 1, confirmed: 2, cancelled: -1 }[state];
        const order = ['request', 'pending', 'confirmed'];
        steps.forEach(step => {
          const index = order.indexOf(step.dataset.step);
          const active = index >= 0 && index === activeIndex;
          step.classList.toggle('is-active', active);
          step.classList.toggle('is-complete', index >= 0 && index < activeIndex);
          if (active) step.setAttribute('aria-current', 'step');
          else step.removeAttribute('aria-current');
        });
        buttons.forEach(button => {
          const action = button.dataset.bookAction;
          const allowed = action === 'request' ? state === 'idle'
            : action === 'accept' ? state === 'pending'
              : action === 'cancel' ? state === 'confirmed'
                : action === 'reset' ? state !== 'idle' : false;
          button.disabled = !allowed;
        });
      };
      buttons.forEach(button => button.addEventListener('click', () => {
        const action = button.dataset.bookAction;
        if (action === 'request' && state === 'idle') state = 'pending';
        else if (action === 'accept' && state === 'pending') state = 'confirmed';
        else if (action === 'cancel' && state === 'confirmed') state = 'cancelled';
        else if (action === 'reset') state = 'idle';
        else return;
        render();
      }));
      render();
    });

    body.querySelectorAll('[data-ss-system]').forEach(root => {
      const buttons = Array.from(root.querySelectorAll('button[data-system]'));
      const panels = root.querySelectorAll('[data-system-panel]');
      const select = value => {
        if (!['client', 'api', 'database'].includes(value)) return;
        root.dataset.active = value;
        setPressed(buttons, 'data-system', value);
        selectPanels(panels, value);
      };
      const initial = buttons.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.system
        || root.dataset.active || buttons[0]?.dataset.system;
      if (initial) select(initial);
      buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.system)));
    });

    body.querySelectorAll('[data-ss-research]').forEach(root => {
      const buttons = Array.from(root.querySelectorAll('button[data-study]'));
      const panels = root.querySelectorAll('[data-study-panel]');
      buttons.forEach(button => button.addEventListener('click', () => {
        const value = button.dataset.study;
        setPressed(buttons, 'data-study', value);
        selectPanels(panels, value);
      }));
    });

    body.querySelectorAll('[data-ss-quality]').forEach(root => {
      const buttons = Array.from(root.querySelectorAll('button[data-build]'));
      const sourceCount = root.querySelector('[data-source-count]');
      const apiCount = root.querySelector('[data-api-count]');
      const label = root.querySelector('[data-build-label]');
      const sourceBar = root.querySelector('[data-source-bar]');
      const apiBar = root.querySelector('[data-api-bar]');
      const zh = document.documentElement.lang === 'zh-CN';
      const builds = {
        oct18: { source: 121, api: 14, label: zh ? '2026 年 10 月 18 日' : 'October 18, 2026' },
        nov01: { source: 148, api: 27, label: zh ? '2026 年 11 月 1 日' : 'November 1, 2026' },
        nov15: { source: 158, api: 37, label: zh ? '2026 年 11 月 15 日 · 最终 MVP' : 'November 15, 2026 · Final MVP' },
      };
      let animation = null;
      const readCount = element => {
        const value = Number.parseInt(element?.textContent || '0', 10);
        return Number.isFinite(value) ? value : 0;
      };
      const setBar = (element, count, maximum) => {
        if (!element) return;
        element.style.width = `${count / maximum * 100}%`;
        // Axis ceilings scale the count chart; they are not planned-test totals.
        element.setAttribute('aria-hidden', 'true');
        ['role', 'aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext']
          .forEach(attribute => element.removeAttribute(attribute));
      };
      const select = (value, animate) => {
        if (!Object.prototype.hasOwnProperty.call(builds, value)) return;
        const build = builds[value];
        root.dataset.build = value;
        setPressed(buttons, 'data-build', value);
        if (label) label.textContent = build.label;
        setBar(sourceBar, build.source, 160);
        setBar(apiBar, build.api, 40);
        if (animation !== null) window.cancelAnimationFrame(animation);
        animation = null;
        const finish = () => {
          if (sourceCount) sourceCount.textContent = String(build.source);
          if (apiCount) apiCount.textContent = String(build.api);
        };
        if (!animate || reducedMotion() || typeof window.requestAnimationFrame !== 'function') {
          finish();
          return;
        }
        const fromSource = readCount(sourceCount);
        const fromApi = readCount(apiCount);
        let started = null;
        const tick = now => {
          if (started === null) started = now;
          const progress = Math.min((now - started) / 400, 1);
          const eased = 1 - (1 - progress) ** 3;
          if (sourceCount) sourceCount.textContent = String(Math.round(fromSource + (build.source - fromSource) * eased));
          if (apiCount) apiCount.textContent = String(Math.round(fromApi + (build.api - fromApi) * eased));
          if (progress < 1 && !reducedMotion()) animation = window.requestAnimationFrame(tick);
          else { animation = null; finish(); }
        };
        animation = window.requestAnimationFrame(tick);
      };
      const initial = buttons.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.build
        || root.dataset.build || buttons[0]?.dataset.build;
      if (initial) select(initial, false);
      buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.build, true)));
    });

    const film = document.getElementById('skillswap-vision-video');
    if (film && window.fetch && window.URL?.createObjectURL) {
      // Some static hosts stream a 200 response for every Range request. Keep the
      // native player and give it a seekable copy once playback has begun.
      film.addEventListener('playing', async () => {
        const canSeekToEnd = () => film.seekable.length > 0
          && film.seekable.end(film.seekable.length - 1) >= film.duration - 0.1;
        if (canSeekToEnd()) return;
        const source = film.currentSrc;
        try {
          const response = await fetch(source);
          if (!response.ok) return;
          const file = await response.blob();
          if (!file.size || canSeekToEnd() || film.ended || film.currentSrc !== source) return;
          const time = film.currentTime;
          const resume = !film.paused;
          const cached = URL.createObjectURL(file);
          const restore = () => {
            film.removeEventListener('error', fallback);
            film.currentTime = time;
            if (resume) film.play().catch(() => {});
          };
          const fallback = () => {
            film.removeEventListener('loadedmetadata', restore);
            film.src = source;
            URL.revokeObjectURL(cached);
            if (resume) film.play().catch(() => {});
          };
          film.addEventListener('loadedmetadata', restore, { once: true });
          film.addEventListener('error', fallback, { once: true });
          film.src = cached;
          film.load();
        } catch {
          // The original MP4 keeps playing if caching is unavailable.
        }
      }, { once: true });
    }

    const releaseScreens = document.getElementById('ss-release-screens');
    const releaseControls = body.querySelector('[data-release-controls]');
    if (releaseScreens && releaseControls) {
      const previous = releaseControls.querySelector('[data-release-prev]');
      const next = releaseControls.querySelector('[data-release-next]');
      const updateControls = () => {
        const maxScroll = releaseScreens.scrollWidth - releaseScreens.clientWidth;
        releaseControls.hidden = maxScroll < 2;
        // Scroll snapping can leave the inline padding visible at either end.
        const edge = Math.ceil(parseFloat(getComputedStyle(releaseScreens).paddingInlineStart)) + 1;
        previous.disabled = releaseScreens.scrollLeft <= edge;
        next.disabled = releaseScreens.scrollLeft >= maxScroll - edge;
      };
      const scrollOne = direction => {
        const [first, second] = releaseScreens.children;
        const step = second.offsetLeft - first.offsetLeft;
        releaseScreens.scrollBy({ left: direction * step, behavior: reducedMotion() ? 'auto' : 'smooth' });
      };
      previous.addEventListener('click', () => scrollOne(-1));
      next.addEventListener('click', () => scrollOne(1));
      releaseScreens.addEventListener('scroll', updateControls, { passive: true });
      window.addEventListener('resize', updateControls);
      updateControls();
    }

    const revealTargets = Array.from(body.querySelectorAll('[data-ss-reveal]'));
    if (reducedMotion() || typeof window.IntersectionObserver !== 'function') {
      revealTargets.forEach(element => element.classList.add('is-visible'));
    } else if (revealTargets.length) {
      body.classList.add('ss-js');
      const observer = new window.IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
      revealTargets.forEach(element => observer.observe(element));
      motionPreference?.addEventListener?.('change', event => {
        if (!event.matches) return;
        revealTargets.forEach(element => element.classList.add('is-visible'));
        observer.disconnect();
      });
    }

    const dialog = document.getElementById('ss-artifact-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const lightboxImage = dialog.querySelector('[data-lightbox-image]');
    const lightboxCaption = dialog.querySelector('[data-lightbox-caption]');
    const lightboxOriginal = dialog.querySelector('[data-lightbox-original]');
    if (!lightboxImage) return;
    let returnFocus = null;
    const closeLightbox = () => { if (dialog.open) dialog.close(); };
    const openLightbox = trigger => {
      const image = trigger.matches('img') ? trigger : trigger.querySelector('img');
      const src = trigger.dataset.fullSrc || image?.dataset.fullSrc || image?.currentSrc || image?.src;
      if (!src) return;
      const caption = trigger.dataset.caption || trigger.dataset.lightboxCaption
        || image?.dataset.caption || image?.alt || '';
      lightboxImage.src = src;
      lightboxImage.alt = image?.alt || caption;
      if (lightboxOriginal) lightboxOriginal.href = src;
      if (lightboxCaption) lightboxCaption.textContent = caption;
      returnFocus = trigger;
      if (!dialog.open) dialog.showModal();
    };
    body.querySelectorAll('[data-ss-lightbox]').forEach(trigger => {
      trigger.addEventListener('click', event => {
        event.preventDefault();
        openLightbox(trigger);
      });
      if (!trigger.matches('button, a[href], input, select, textarea')) {
        if (!trigger.hasAttribute('tabindex')) trigger.tabIndex = 0;
        if (!trigger.hasAttribute('role')) trigger.setAttribute('role', 'button');
        if (!trigger.hasAttribute('aria-label')) trigger.setAttribute('aria-label', `Enlarge ${trigger.getAttribute('alt') || 'artifact'}`);
        trigger.addEventListener('keydown', event => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          openLightbox(trigger);
        });
      }
    });
    dialog.querySelectorAll('[data-close-lightbox]').forEach(button => button.addEventListener('click', closeLightbox));
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeLightbox(); });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right
        || event.clientY < bounds.top || event.clientY > bounds.bottom) closeLightbox();
    });
    dialog.addEventListener('close', () => {
      if (returnFocus?.isConnected && typeof returnFocus.focus === 'function') returnFocus.focus({ preventScroll: true });
      returnFocus = null;
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();

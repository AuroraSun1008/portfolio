/* Reading aids only. Every chapter and rule remains available without JavaScript. */
(() => {
  const sections = [...document.querySelectorAll('.note-chapter[id]')];
  const links = [...document.querySelectorAll('.note-index nav a')];
  const progress = document.querySelector('[data-note-progress]');
  if (!sections.length) return;
  let scheduled = false;
  const update = () => {
    const cutoff = Math.min(window.innerHeight * .35, 240);
    let current = sections[0].id;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= cutoff) current = section.id;
    }
    links.forEach(link => {
      if (link.getAttribute('href') === `#${current}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (progress) {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = `${total > 0 ? Math.min(100, Math.max(0, window.scrollY / total * 100)) : 100}%`;
    }
    scheduled = false;
  };
  const schedule = () => {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  document.querySelectorAll('details').forEach(detail => detail.addEventListener('toggle', schedule));
  update();
})();

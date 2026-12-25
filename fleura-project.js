(() => {
  const story = document.querySelector('.fleura-story');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const video = story.querySelector('video');
  if (calm.matches) {
    video.autoplay = false;
    video.pause();
  }
  calm.addEventListener('change', e => { if (e.matches) video.pause(); });

  const choices = [...story.querySelectorAll('[data-stop]')];
  const views = story.querySelectorAll('[data-view]');
  function visit(step) {
    for (const choice of choices) choice.setAttribute('aria-pressed', String(step === choice));
    for (const view of views) view.hidden = step.dataset.stop !== view.dataset.view;
  }
  choices.forEach((choice, i) => {
    choice.addEventListener('click', () => visit(choice));
    choice.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const target = choices[(i + (event.key === 'ArrowLeft' ? -1 : 1) + choices.length) % choices.length];
      visit(target);
      target.focus();
    });
  });
  const slider = story.querySelector('.fl-reveal input');
  const reveal = () => slider.parentElement.style.setProperty('--seam', slider.value + '%');
  slider.addEventListener('input', reveal);
  reveal();

  // Retain the selected chapter when switching the portfolio language.
  document.querySelectorAll('[data-case-link]').forEach(link => {
    link.addEventListener('click', () => {
      history.replaceState(history.state, '', link.hash);
      const other = document.querySelector('.portfolio-language a:not([aria-current])');
      if (other) other.hash = link.hash;
    });
  });
})();

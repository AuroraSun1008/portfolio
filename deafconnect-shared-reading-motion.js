(() => {
  const image = document.querySelector('#one-phone-two-readers [data-shared-reading-motion]');
  if (!image) return;

  const still = image.getAttribute('src');
  const animated = image.dataset.sharedReadingMotion;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let started = false;

  function update() {
    if (preference.matches) {
      image.setAttribute('src', still);
      image.dataset.motionState = 'reduced';
    } else if (visible) {
      // The SVG places the phone once; only its reading cues keep looping.
      if (image.getAttribute('src') !== animated) image.setAttribute('src', animated);
      image.dataset.motionState = 'playing';
      started = true;
    } else if (!started) {
      image.dataset.motionState = 'waiting';
    }
  }

  update();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.5;
      update();
    }, { threshold: [0, 0.5, 1] });
    observer.observe(image);
  }
  preference.addEventListener('change', update);
})();

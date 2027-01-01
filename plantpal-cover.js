(() => {
  const stage = document.querySelector('.pp-stage');
  const scan = stage.querySelector('.pp-scan');
  const results = stage.querySelector('#pp-results');
  const image = results.querySelector('img');
  const steps = [...results.querySelectorAll('[data-screen]')];
  const identification = image.alt;

  function show(step) {
    image.src = './assets/plantpal-current/' + step.dataset.screen + '.png';
    image.alt = step === steps[0] ? identification : 'PlantPal · ' + step.textContent;
    steps.forEach(button => button.setAttribute('aria-pressed', String(button === step)));
  }
  function toggle(open) {
    scan.hidden = open;
    results.hidden = !open;
    scan.setAttribute('aria-expanded', String(open));
    if (open) show(steps[0]);
    (open ? steps[0] : scan).focus({preventScroll: true});
  }
  steps.forEach(button => button.addEventListener('click', () => show(button)));
  scan.addEventListener('click', () => toggle(true));
  results.querySelector('.pp-reset').addEventListener('click', () => toggle(false));
  results.addEventListener('keydown', event => {
    if (event.key === 'Escape') toggle(false);
  });

  const choices = document.querySelectorAll('.pp-choices button');
  choices.forEach(choice => {
    choice.addEventListener('click', () => {
      choices.forEach(button => {
        const selected = button === choice;
        button.setAttribute('aria-expanded', String(selected));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
      });
      const flow = choice.closest('.pp-flow');
      if (matchMedia('(max-width:760px)').matches && flow.getBoundingClientRect().top < 0) {
        flow.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'
        });
      }
    });
  });
})();

(() => {
  const root = document.documentElement;
  const link = document.querySelector('.pp-orbit');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const {sky, workSource} = history.state || {};
  // A native in-page anchor creates a fresh history entry. Retain the sky on reload.
  addEventListener('hashchange', () => {
    if (sky) history.replaceState({...history.state, sky, workSource:'anchor'},'');
  });
  let timer;
  function reset(){
    clearTimeout(timer);
    delete root.dataset.passage;
  }
  addEventListener('pagehide', reset);
  document.addEventListener('click', event => {
    if (!event.target.closest('.pp-orbit,.site-header .sun-mark') ||
        event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (root.dataset.passage === 'lift') return;

    function leave(){
      if (sky && workSource === 'planet' && !location.hash && history.length > 1) {
        history.back();
      } else {
        try {
          if (sky) sessionStorage.setItem('pal-return', JSON.stringify({orbit:sky,at:Date.now()}));
        } catch {}
        location.assign(link.href);
      }
    }
    if (reduced.matches) return leave();
    root.dataset.passage = 'lift';
    timer = setTimeout(leave,660);
  });
})();

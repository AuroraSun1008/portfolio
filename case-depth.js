// The case is already open. Let the user read and handle the actual work
// without advancing a second scroll-controlled camera.
(() => {
  const film = document.querySelector('#overview .sw-screen')?.closest('.sw-film');
  if (film) {
    const header = document.querySelector('.site-header');
    const hero = document.getElementById('overview');
    let span, end, frame = 0, previous;
    function paint() {
      frame = 0;
      const distance = Math.max(0,Math.min(1,(scrollY-end)/span));
      if (previous === distance) return;
      previous = distance;
      const ambient = distance > .36;
      film.classList.toggle('ambient',ambient);
      film.style.setProperty('--light',(1-.76*distance).toFixed(3));
      film.style.setProperty('--controls',Math.min(1,Math.abs(distance-.36)*3.4).toFixed(3));
    }
    function measure() {
      span = Math.max(1, (innerHeight-header.offsetHeight)*.62);
      end = Math.max(0,hero.getBoundingClientRect().bottom+scrollY-innerHeight);
      paint();
    }
    new ResizeObserver(measure).observe(hero);
    addEventListener('resize',measure);
    addEventListener('pageshow',measure);
    addEventListener('scroll',() => {
      if (!frame && !(previous===1 && scrollY>=end+span)) frame=requestAnimationFrame(paint);
    },{passive:true});
    measure();
    return;
  }

  // Keep the markup order for the shared transition. The second photo is
  // initially on top, while the first phone is in front.
  const deck = document.querySelector('#overview > .project-art:is(.phones,.photo)');
  if (!deck) return;
  const images = [...deck.querySelectorAll('img')];
  if (images.length < 2) return;
  if (deck.classList.contains('photo')) images.reverse();
  const zh = document.documentElement.lang.startsWith('zh');
  let front = 0;
  const step = document.createElement('button');
  step.type = 'button';
  step.className = 'deck-next';
  step.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg>';
  function label() {
    const title = zh ? '切换图片，当前为' : 'Next image, currently';
    step.setAttribute('aria-label', title + ' ' + (front + 1) + ' / ' + images.length);
  }
  function choose(index) {
    front = (index + images.length) % images.length;
    deck.classList.add('leafed');
    images.forEach((img, i) => {
      const slot = (i - front + images.length) % images.length;
      img.dataset.slot = slot === 0 ? 'front' : slot === 1 ? 'left' : 'right';
    });
    label();
  }
  deck.removeAttribute('aria-hidden');
  deck.classList.add('case-deck');
  label();
  deck.appendChild(step);
  step.addEventListener('click', () => choose(front + 1));
  images.forEach((image, index) => {
    image.addEventListener('click', () => choose(index === front ? front + 1 : index));
  });
  step.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      choose(front + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
})();

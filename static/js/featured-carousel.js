(() => {
  const carousel = document.querySelector('[data-featured-carousel]');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.featured-slide')];
  if (slides.length < 2) return;

  const track = carousel.querySelector('.featured-track');
  const controls = carousel.querySelector('.featured-controls');
  const position = carousel.querySelector('[data-position]');
  const rotation = carousel.querySelector('[data-rotation]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let paused = reducedMotion.matches;
  let hovering = false;
  let timer;

  function schedule() {
    window.clearTimeout(timer);
    if (!paused && !hovering && !document.hidden) {
      timer = window.setTimeout(() => show(index + 1, false), 6000);
    }
  }

  function show(next, announce = true) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, number) => {
      slide.inert = number !== index;
      slide.setAttribute('aria-hidden', String(number !== index));
    });
    track.style.transform = `translateX(-${index * 100}%)`;
    position.setAttribute('aria-live', announce ? 'polite' : 'off');
    position.textContent = `${index + 1} / ${slides.length}`;
    schedule();
  }

  function setPaused(value) {
    paused = value;
    rotation.textContent = paused ? 'Resume rotation' : 'Pause rotation';
    schedule();
  }

  carousel.querySelector('[data-previous]').addEventListener('click', () => {
    setPaused(true);
    show(index - 1);
  });
  carousel.querySelector('[data-next]').addEventListener('click', () => {
    setPaused(true);
    show(index + 1);
  });
  // Preserve the intended action when pointer focus itself pauses rotation.
  let pausedBeforePointer;
  rotation.addEventListener('pointerdown', () => { pausedBeforePointer = paused; });
  rotation.addEventListener('pointercancel', () => { pausedBeforePointer = undefined; });
  rotation.addEventListener('click', (event) => {
    const wasPaused = event.detail > 0 && pausedBeforePointer !== undefined
      ? pausedBeforePointer : paused;
    pausedBeforePointer = undefined;
    setPaused(!wasPaused);
  });
  // Keyboard interaction stops rotation until the visitor explicitly resumes it.
  carousel.addEventListener('focusin', () => setPaused(true));
  carousel.addEventListener('mouseenter', () => {
    hovering = true;
    schedule();
  });
  carousel.addEventListener('mouseleave', () => {
    hovering = false;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) setPaused(true);
  });

  carousel.classList.add('carousel-ready');
  carousel.setAttribute('aria-roledescription', 'carousel');
  controls.hidden = false;
  setPaused(paused);
  show(0, false);
})();

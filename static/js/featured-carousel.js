(() => {
  const carousel = document.querySelector('[data-featured-carousel]');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.featured-slide')];
  if (slides.length < 2) return;

  const controls = carousel.querySelector('.featured-controls');
  const position = carousel.querySelector('[data-position]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let animating = false;

  function update() {
    slides.forEach((slide, number) => {
      slide.inert = number !== index;
      slide.setAttribute('aria-hidden', String(number !== index));
      slide.classList.toggle('is-current', number === index);
    });
    position.textContent = `${index + 1} / ${slides.length}`;
  }

  async function move(direction) {
    if (animating) return;
    const outgoing = slides[index];
    index = (index + direction + slides.length) % slides.length;
    const incoming = slides[index];
    update();
    if (reducedMotion.matches || !incoming.animate) return;

    // Animate just the neighbouring pair, including when wrapping at either end.
    animating = true;
    outgoing.classList.add('is-leaving');
    const options = { duration: 240, easing: 'cubic-bezier(.22, .61, .36, 1)' };
    const animations = [
      outgoing.animate([
        { transform: 'translateX(0)' },
        { transform: `translateX(${-direction * 100}%)` },
      ], options),
      incoming.animate([
        { transform: `translateX(${direction * 100}%)` },
        { transform: 'translateX(0)' },
      ], options),
    ];
    try {
      await Promise.all(animations.map(animation => animation.finished));
    } catch {
      // A cancelled animation still leaves the selected slide usable.
    } finally {
      outgoing.classList.remove('is-leaving');
      animating = false;
    }
  }

  carousel.querySelector('[data-previous]').addEventListener('click', () => move(-1));
  carousel.querySelector('[data-next]').addEventListener('click', () => move(1));
  carousel.classList.add('carousel-ready');
  carousel.setAttribute('aria-roledescription', 'carousel');
  controls.hidden = false;
  update();
})();

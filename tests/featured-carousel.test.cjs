const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const source = readFileSync(resolve(__dirname, '../static/js/featured-carousel.js'), 'utf8');

function setup(count = 3, reducedMotion = false) {
  function element() {
    const classes = new Set();
    return {
      classes, attributes: {}, events: {}, animations: [],
      classList: {
        add: name => classes.add(name),
        remove: name => classes.delete(name),
        toggle: (name, value) => value ? classes.add(name) : classes.delete(name),
      },
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener(name, callback) { this.events[name] = callback; },
      animate(frames, options) {
        let finish;
        const finished = new Promise(resolve => { finish = resolve; });
        this.animations.push({ frames, options, finish });
        return { finished };
      },
    };
  }
  const slides = Array.from({ length: count }, element);
  const controls = element();
  controls.hidden = true;
  const position = element();
  const previous = element();
  const next = element();
  const carousel = element();
  carousel.querySelectorAll = () => slides;
  carousel.querySelector = selector => ({
    '.featured-controls': controls,
    '[data-position]': position,
    '[data-previous]': previous,
    '[data-next]': next,
  })[selector];
  runInNewContext(source, {
    document: { querySelector: () => carousel },
    window: { matchMedia: () => ({ matches: reducedMotion }) },
    // Deliberately no timer API: manual navigation must not schedule rotation.
  });
  return { slides, controls, position, previous, next };
}

async function finish(slides) {
  slides.forEach(slide => slide.animations.forEach(animation => animation.finish()));
  await new Promise(resolve => setImmediate(resolve));
}

test('next slides left and previous slides right, including wraparound', async () => {
  const { slides, next, previous, position } = setup();
  assert.equal(position.textContent, '1 / 3');
  next.events.click();
  assert.equal(position.textContent, '2 / 3');
  assert.equal(slides[0].animations[0].frames[1].transform, 'translateX(-100%)');
  assert.equal(slides[1].animations[0].frames[0].transform, 'translateX(100%)');
  assert.equal(slides[0].inert, true);
  assert.equal(slides[1].inert, false);
  assert.equal(slides[0].attributes['aria-hidden'], 'true');
  next.events.click();
  assert.equal(position.textContent, '2 / 3', 'ignore extra clicks during animation');
  await finish(slides);
  assert.equal(slides[0].classes.has('is-leaving'), false);
  previous.events.click();
  await finish(slides);
  previous.events.click();
  assert.equal(position.textContent, '3 / 3');
  assert.equal(slides[2].animations.at(-1).frames[0].transform, 'translateX(-100%)');
  assert.equal(slides[0].animations.at(-1).frames[1].transform, 'translateX(100%)');
  await finish(slides);
  next.events.click();
  assert.equal(position.textContent, '1 / 3');
  assert.equal(slides[0].animations.at(-1).frames[0].transform, 'translateX(100%)');
  await finish(slides);
});

test('reduced motion switches immediately without animation', () => {
  const { slides, next, position } = setup(2, true);
  next.events.click();
  assert.equal(position.textContent, '2 / 2');
  assert.ok(slides.every(slide => slide.animations.length === 0));
});

test('single composition has no enhancement or visible controls', () => {
  const { controls, next } = setup(1);
  assert.equal(controls.hidden, true);
  assert.equal(next.events.click, undefined);
});

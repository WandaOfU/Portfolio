(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spring = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim();
  const canMove = () => !reduced.matches && !!Element.prototype.animate;

  function mark(group, index) {
    [...group.children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }

  // A finite illustration of the specification. All five sentences are
  // present from the start, even without JavaScript or during printing.
  const recap = document.querySelector('.recap');
  const controls = document.querySelector('#blog .switch');
  const fold = recap.querySelector('.recap-toggle');
  const body = recap.querySelector('#recap-body');
  const lines = [...body.querySelectorAll('p span')];
  const rating = body.querySelector('.recap-rating');
  const loader = body.querySelector('.recap-loader');
  const steps = controls.children[1];

  function summary(index) {
    recap.classList.remove('playing');
    body.getAnimations?.({subtree: true}).forEach(animation => animation.cancel());
    if (!canMove() && index === 1) index = 2;
    mark(controls, index);
    fold.setAttribute('aria-expanded', String(index !== 0));
    body.hidden = index === 0;
    if (index !== 1) return;

    // Reading the final size also resets the shimmer on immediate replay.
    const height = body.offsetHeight;
    recap.classList.add('playing');
    const loading = loader.offsetTop + loader.offsetHeight;
    const ease = 'cubic-bezier(.4, 0, .2, 1)';
    body.animate([
      {height: '0px', easing: ease},
      {height: loading + 'px', offset: 400 / 2400},
      {height: loading + 'px', offset: 2000 / 2400, easing: ease},
      {height: height + 'px'}
    ], 2400);
    const fade = [{opacity: 0}, {opacity: 1}];
    lines.forEach((line, i) => line.animate(fade, {
      duration: 400, delay: 2100 + i * 700, fill: 'backwards'
    }));
    const end = rating.animate(fade, {
      duration: 250, delay: 2100 + (lines.length - 1) * 700 + 400, fill: 'backwards'
    });
    end.onfinish = () => {
      recap.classList.remove('playing');
      mark(controls, 2);
    };
  }
  const jump = document.querySelector('.opener a[href="#blog"]');
  const readLabel = jump.firstChild.textContent;
  function configure() {
    jump.firstChild.textContent = canMove() ? jump.dataset.play : readLabel;
    steps.hidden = !canMove();
    summary(2);
  }
  configure();
  controls.hidden = false;
  fold.disabled = false;
  reduced.addEventListener('change', configure);
  [...controls.children].forEach((button, index) => {
    button.addEventListener('click', () => summary(index));
  });
  fold.addEventListener('click', () => summary(body.hidden ? 1 : 0));
  // Leave ordinary scrolling and incoming links alone. Only the explicit
  // invitation on the cover should play the full sequence.
  jump.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    requestAnimationFrame(() => summary(1));
  });

  // The coordinates are original image pixels. Track the relevant rectangle,
  // leaving the real screenshot and zoom target intact at all widths.
  function region(view, container) {
    if (!view.dataset.region) return null;
    const img = view.querySelector('img');
    const bounds = img.getBoundingClientRect();
    const origin = container.getBoundingClientRect();
    const scale = bounds.width / Number(img.getAttribute('width'));
    const [x, y, w, h] = view.dataset.region.split(' ').map(value => value * scale);
    return {
      left: bounds.left - origin.left + x + 'px',
      top: bounds.top - origin.top + y + 'px',
      width: w + 'px', height: h + 'px'
    };
  }

  document.querySelectorAll('.cloud-views').forEach(container => {
    const group = container.closest('section').querySelector('.switch');
    const buttons = [...group.children];
    const views = [...container.children];
    let current = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    let running = [];
    function stop() {
      running.forEach(animation => animation.cancel());
      running = [];
      container.querySelector('.region')?.remove();
    }
    function play(node, frames, duration, delay = 0) {
      const animation = node.animate(frames, {duration, delay, easing: spring, fill: 'backwards'});
      running.push(animation);
      return animation;
    }
    function select(index, animated) {
      stop();
      if (buttons[index].hasAttribute('data-pair') || container.classList.contains('together')) animated = false;
      const last = current;
      const before = animated && region(views[last], container);
      const oldHeight = container.offsetHeight;
      const paired = buttons[index].hasAttribute('data-pair');
      container.classList.toggle('together', paired);
      current = index;
      mark(group, index);
      views.forEach((view, i) => {
        view.inert = paired ? i !== 0 && i !== views.length - 1 : i !== index;
        view.setAttribute('aria-hidden', String(view.inert));
      });
      if (!animated) return;
      const view = views[index];
      const zoom = view.querySelector('.zoom') || view.querySelector('img');
      play(container, [{height: oldHeight + 'px'}, {height: container.offsetHeight + 'px'}], 450);
      if (before) {
        const after = region(view, container);
        const ring = document.createElement('span');
        ring.className = 'region';
        ring.setAttribute('aria-hidden', 'true');
        container.append(ring);
        play(zoom, [{opacity: .3}, {opacity: 1}], 250);
        play(ring, [
          {...before, opacity: 1},
          {...after, opacity: 1, offset: .7},
          {...after, opacity: 0}
        ], 650).onfinish = () => ring.remove();
      } else if (last === 2 && index === 3) {
        // The eighth article stays fixed as the ninth and the newsletter enter.
        play(zoom, [
          {clipPath: 'inset(0 50% 41% 0)'},
          {clipPath: 'inset(0 0 41% 0)', offset: .48},
          {clipPath: 'inset(0 0 0 0)'}
        ], 500);
      } else {
        play(zoom, [{opacity: .35, transform: 'translateY(8px)'}, {opacity: 1, transform: 'none'}], 300);
      }
    }
    buttons.forEach((button, i) => button.addEventListener('click', event => {
      if (current !== i) select(i, event.detail > 0 && canMove());
    }));
    reduced.addEventListener('change', stop);
    window.addEventListener('resize', stop);
    container.addEventListener('click', stop, true);
    select(current, false);
    container.classList.add('ready');
    group.hidden = false;
  });
})();

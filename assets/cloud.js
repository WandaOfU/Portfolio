(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spring = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim();
  const canMove = () => !reduced.matches && !!Element.prototype.animate;

  function mark(group, index) {
    [...group.children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }

  // Only the early concept has a complete page in Figma.
  const reader = document.querySelector('.home-reader');
  const toolbar = reader.querySelector('.home-toolbar');
  const expand = toolbar.querySelector('button');
  const rest = reader.querySelector('#home-rest');
  const versions = document.querySelector('#homepage .switch');
  const early = versions.children[1];
  function showPage(open) {
    if (open) early.click();
    rest.hidden = !open;
    expand.setAttribute('aria-expanded', String(open));
    expand.textContent = open ? expand.dataset.less : expand.dataset.more;
  }
  showPage(false);
  toolbar.hidden = false;
  expand.addEventListener('click', () => showPage(rest.hidden));
  versions.addEventListener('click', () => {
    if (early.getAttribute('aria-pressed') !== 'true') showPage(false);
  });

  const slider = reader.querySelector('input[type="range"]');
  slider.addEventListener('input', () => {
    slider.parentElement.style.setProperty('--divide', slider.value + '%');
  });

  // Preserve the zoom button around the mockup. Sign-up is a separate control.
  const webinar = document.querySelector('#webinar');
  const states = webinar.querySelector('.switch');
  const signup = webinar.querySelector('.webinar-action');
  const reset = webinar.querySelector('.webinar-reset');
  const confirmation = webinar.querySelectorAll('figure')[1];
  let reveal;
  // Fetch the second frame only when the reader approaches the demo.
  if ('IntersectionObserver' in window) {
    const nearWebinar = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      confirmation.querySelector('img').loading = 'eager';
      nearWebinar.disconnect();
    }, {rootMargin: '320px'});
    nearWebinar.observe(webinar);
  }
  function showConfirmation() {
    if (!canMove()) return;
    const inset = matchMedia('(max-width: 700px)').matches ? '69% 0 0' : '67% 49% 9% 0';
    // Animate only the area that changes, leaving the speaker and artwork fixed.
    const frame = confirmation.querySelector('.zoom');
    if (!frame) return;
    const previous = signup.parentElement.querySelector('picture').cloneNode(true);
    previous.setAttribute('aria-hidden', 'true');
    previous.className = 'webinar-previous';
    frame.append(previous);
    reveal = previous.animate([{clipPath: 'inset(' + inset + ')'}, {clipPath: 'inset(100% 0 0)', opacity: 0}],
      {duration: 420, easing: spring});
    reveal.onfinish = reveal.oncancel = () => previous.remove();
  }
  states.addEventListener('click', event => {
    reveal?.cancel();
    if (event.target === states.children[1]) showConfirmation();
  });
  reduced.addEventListener('change', () => reveal?.cancel());
  signup.addEventListener('click', () => {
    states.children[1].click();
    reset.focus({preventScroll: true});
  });
  reset.addEventListener('click', () => {
    states.children[0].click();
    signup.focus({preventScroll: true});
  });
  signup.hidden = reset.hidden = webinar.querySelector('.webinar-hint').hidden = false;

  // Search and navigation share the same local destinations.
  const demo = document.querySelector('.nav-example');
  const triggers = [...demo.querySelectorAll('button[aria-controls]')];
  const search = demo.querySelector('#demo-search');
  const input = search.querySelector('input');
  const list = search.querySelector('.demo-results');
  const count = search.querySelector('[role="status"]');
  const entries = [...demo.querySelectorAll('.demo-menu a')];
  const ru = document.documentElement.lang === 'ru';
  const normalise = text => text.toLowerCase().replace(/ё/g, 'е').trim();
  const suggestions = search.querySelector('.demo-suggestions');
  const defaults = [...suggestions.children];
  for (const trigger of triggers.slice(0, -1)) {
    const title = document.createElement('p');
    title.className = 'demo-title';
    title.textContent = trigger.textContent;
    document.getElementById(trigger.getAttribute('aria-controls')).prepend(title);
  }
  const pages = entries.map(link => ({
    link,
    title: link.querySelector('span').textContent,
    terms: normalise(link.querySelector('span').textContent + ' ' + link.querySelector('small').textContent)
  }));
  let active;
  function filter() {
    const query = normalise(input.value);
    const words = query.split(/\s+/);
    const hits = pages.filter(page => words.every(word => page.terms.includes(word)))
      .sort((a, b) => Number(normalise(b.title).startsWith(query)) - Number(normalise(a.title).startsWith(query)));
    const choices = query ? hits.filter(hit => normalise(hit.title) !== query).slice(0, 3).map(hit => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = hit.title;
      return button;
    }) : defaults;
    for (const choice of choices) {
      if (!choice.querySelector('svg')) choice.prepend(search.querySelector('.demo-query svg').cloneNode(true));
    }
    suggestions.replaceChildren(...choices);
    suggestions.hidden = choices.length === 0;
    list.replaceChildren(...(query ? hits : hits.slice(0, 3)).map(hit => hit.link.cloneNode(true)));
    count.textContent = !query ? (ru ? 'Разделы кейса' : 'Case sections')
      : !hits.length ? (ru ? 'Ничего не найдено. Попробуй «Блог» или «Вебинар».' : 'No matches. Try “Blog” or “Webinar”.')
      : (ru ? 'Результаты поиска · ' : 'Search results · ') + hits.length;
  }
  function display(trigger) {
    active = trigger;
    for (const button of triggers) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      const open = button === active;
      button.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      if (open && canMove()) panel.animate(
        [{clipPath: 'inset(0 0 100%)'}, {clipPath: 'inset(0)'}],
        {duration: 260, easing: spring});
    }
    if (!search.hidden) {
      input.value = '';
      filter();
      input.focus({preventScroll: true});
    }
  }
  function closeDemo() {
    const last = active;
    display(null);
    last?.focus({preventScroll: true});
  }
  triggers.forEach(button => button.addEventListener('click', () => {
    display(active === button ? null : button);
  }));
  search.querySelector('.demo-query button').addEventListener('click', closeDemo);
  suggestions.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    input.value = button.textContent;
    filter();
    input.focus({preventScroll: true});
  });
  input.addEventListener('input', filter);
  demo.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) {
      event.preventDefault();
      closeDemo();
    } else if (event.target.closest('.demo-results') && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const link = event.target.closest('a');
      const next = event.key === 'ArrowDown' ? link.nextElementSibling : link.previousElementSibling || input;
      next?.focus();
    } else if (event.target === input && !event.isComposing) {
      if (event.key === 'Enter') list.querySelector('a')?.click();
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        list.querySelector('a')?.focus();
      }
    }
  });
  demo.addEventListener('click', event => {
    if (event.target.closest('a')) display(null);
  });
  document.addEventListener('pointerdown', event => {
    if (active && !demo.contains(event.target)) display(null);
  });
  demo.addEventListener('focusout', event => {
    if (event.relatedTarget && !demo.contains(event.relatedTarget)) display(null);
  });
  demo.hidden = false;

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

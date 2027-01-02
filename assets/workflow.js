(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spring = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim();
  const canMove = () => !reduced.matches && !!Element.prototype.animate;

  // HumanAlert asks to add a step to a draft. No deployment or remote call.
  const message = document.querySelector('#confirmation .approval-message');
  if (message) {
    const status = message.querySelector('[role="status"] span');
    const pending = status.textContent;
    const actions = message.querySelector('.approval-actions');
    const choices = [...actions.querySelectorAll('[data-status]')];
    const reset = actions.querySelector('[data-choice="pending"]');
    let transition;
    for (const button of [...choices, reset]) {
      button.addEventListener('click', event => {
        const restart = button === reset;
        if (restart) delete message.dataset.result;
        else message.dataset.result = button.dataset.choice;
        status.textContent = restart ? pending : button.dataset.status;
        for (const choice of choices) choice.hidden = !restart;
        reset.hidden = restart;
        const next = restart ? choices[0] : reset;
        next.focus({preventScroll: true});
        transition?.cancel();
        if (event.detail && canMove()) {
          transition = status.parentElement.animate(
            [{opacity: 0, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}],
            {duration: 250, easing: spring}
          );
        }
      });
    }
    reduced.addEventListener('change', () => transition?.cancel());
    actions.hidden = false;
  }

  const directory = document.querySelector('.workflow #scenarios');
  if (directory) {
    const group = directory.querySelector('.switch');
    const options = [...group.querySelectorAll('button')];
    const notes = directory.querySelectorAll('figcaption span');
    options.forEach((button, index) => button.addEventListener('click', () => {
      directory.dataset.column = index;
      options.forEach((option, i) => option.setAttribute('aria-pressed', String(i === index)));
      notes.forEach((note, i) => note.hidden = i !== index);
    }));
    group.hidden = false;
  }

  // Paths follow the 1440 × 800 Figma canvases. The three outgoing paths
  // share a start time, so their order never implies another dependency.
  const paths = [
    [542, 702, 862, 1022, 1182].map(x => 'M' + x + ' 394h80'),
    ['M719 376H829', 'M909 376H1019',
      'M909 376H948Q964 376 964 360V222Q964 206 980 206H1019',
      'M909 376H948Q964 376 964 392V530Q964 546 980 546H1019']
  ];
  function connections(button, index) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.classList.add('connections');
    svg.setAttribute('viewBox', '0 0 1440 800');
    svg.setAttribute('aria-hidden', 'true');
    paths[index].forEach(d => {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      path.setAttribute('pathLength', '1');
      svg.append(path);
      const end = path.getPointAtLength(path.getTotalLength());
      const port = document.createElementNS(ns, 'circle');
      port.setAttribute('cx', end.x);
      port.setAttribute('cy', end.y);
      port.setAttribute('r', 6);
      svg.append(port);
    });
    button.append(svg);
  }

  document.querySelectorAll('.workflow [data-study]').forEach(section => {
    const group = section.querySelector('.switch');
    const buttons = [...group.querySelectorAll('button')];
    const views = [...section.querySelectorAll('.study-frames > figure')];
    const zooms = views.map(view => view.querySelector('.zoom'));
    if (zooms.some(zoom => !zoom)) return;
    const drawer = section.id === 'catalog';
    const trace = section.querySelector('.trace');
    let current = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    const scale = section.querySelector('.scale-view');
    const effects = new Set();
    if (section.id === 'agent') {
      // The image and its reveal mask move in the same coordinate system.
      zooms.forEach(button => {
        const layer = document.createElement('span');
        layer.className = 'canvas';
        layer.append(button.querySelector('img'));
        button.append(layer);
      });
    }
    function enlarge(on) {
      section.classList.toggle('enlarged', on);
      scale.querySelectorAll('span').forEach((label, i) => label.hidden = i !== Number(on));
    }
    if (section.id === 'agent') {
      const phone = matchMedia('(max-width: 700px)');
      const initialScale = () => enlarge(phone.matches);
      initialScale();
      phone.addEventListener('change', initialScale);
    }
    scale?.addEventListener('click', () => {
      stop();
      enlarge(!section.classList.contains('enlarged'));
    });
    function stop() {
      effects.forEach(effect => effect.cancel());
      section.querySelector('.reveal')?.remove();
      effects.clear();
    }
    function play(node, frames, duration, delay = 0, easing = spring) {
      const effect = node.animate(frames, { duration, delay, easing });
      effects.add(effect);
      effect.onfinish = effect.oncancel = () => {
        effects.delete(effect);
        if (node.classList.contains('reveal')) node.remove();
      };
    }
    function draw() {
      views.forEach((view, index) => {
        if (view.inert) return;
        view.querySelectorAll('.connections path').forEach((path, i) => {
          const step = index === 0 ? i : Math.min(i, 1);
          const duration = index === 1 && i > 0 ? 700 : 450;
          play(path, [
            {strokeDashoffset: 1, opacity: 1},
            {strokeDashoffset: 0, opacity: 1, offset: .7},
            {strokeDashoffset: 0, opacity: 0}
          ], duration, step * 250, 'linear');
          play(path.nextElementSibling, [
            { opacity: 0, transform: 'scale(.6)' },
            { opacity: 1, transform: 'scale(1.35)', offset: .35 },
            { opacity: 0, transform: 'scale(1)' }
          ], 320, step * 250 + duration * .7 - 40);
        });
      });
    }
    function select(index, animated) {
      stop();
      const last = current;
      current = index;
      const paired = buttons[index].hasAttribute('data-pair');
      section.classList.toggle('paired', paired);
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      views.forEach((view, i) => {
        view.inert = !paired && i !== index;
        view.setAttribute('aria-hidden', String(view.inert));
      });
      if (scale) {
        scale.hidden = drawer && !index;
        if (scale.hidden) enlarge(false);
      }
      if (!animated || !canMove()) return;
      if (drawer) {
        if (index === 0) {
          play(zooms[last], [
            {visibility: 'visible', translate: '0'},
            {visibility: 'visible', translate: '100%'}
          ], 250);
        } else {
          play(zooms[index], [
            { translate: last ? '12px' : '100%', opacity: last ? .4 : 1 },
            { translate: '0', opacity: 1 }
          ], last ? 250 : 450);
        }
      } else if (trace) {
        draw();
      } else if (section.id === 'environment' && index < 2 && last < 2) {
        // Both views use the same frame. Interpolate the crop itself.
        const img = i => views[i].querySelector('img');
        play(img(index), [
          { transform: getComputedStyle(img(last)).transform },
          { transform: getComputedStyle(img(index)).transform }
        ], 450);
      } else if ((section.id === 'entry' && index) || (section.id === 'environment' && index === 2)) {
        play(zooms[index].querySelector('picture'), [
          { transform: 'translateY(12px) scale(.96)', opacity: .4 },
          { transform: 'none', opacity: 1 }
        ], 250);
      } else if (section.id === 'agent' && index === 1) {
        const mask = document.createElement('span');
        mask.className = 'reveal';
        mask.setAttribute('aria-hidden', 'true');
        zooms[index].querySelector('.canvas').append(mask);
        play(mask, [{clipPath: 'inset(0 0 0 0)'}, {clipPath: 'inset(0 0 0 100%)'}], 900, 0, 'linear');
      } else {
        play(zooms[index], [{opacity: .6}, {opacity: 1}], 250);
      }
    }
    if (trace) {
      zooms.forEach(connections);
      trace.hidden = !canMove();
      trace.addEventListener('click', () => { if (canMove()) { stop(); draw(); } });
    }
    buttons.forEach((button, i) => button.addEventListener('click', event => {
      if (current !== i) select(i, event.detail > 0);
    }));
    reduced.addEventListener('change', () => {
      stop();
      if (trace) trace.hidden = !canMove();
    });
    select(current, false);
    section.classList.add('ready');
    group.hidden = false;
  });
})();

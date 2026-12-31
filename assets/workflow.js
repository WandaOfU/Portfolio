(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spring = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim();
  const canMove = () => !reduced.matches && !!Element.prototype.animate;

  // Paths follow the 1440 × 800 Figma canvases. The three outgoing paths
  // share a start time, so their order never implies another dependency.
  const paths = [
    [550, 710, 870, 1030, 1190].map(x => 'M' + x + ' 394h64'),
    ['M727 376H821', 'M917 376H1011',
      'M917 376H948Q964 376 964 360V222Q964 206 980 206H1011',
      'M917 376H948Q964 376 964 392V530Q964 546 980 546H1011']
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
    const effects = new Set();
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
          play(path, [
            {strokeDashoffset: 1, opacity: 1},
            {strokeDashoffset: 0, opacity: 1, offset: .7},
            {strokeDashoffset: 0, opacity: 0}
          ], index === 1 && i > 0 ? 700 : 450, step * 250, 'linear');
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
      if (!animated || !canMove()) return;
      if (drawer) {
        if (index === 0) {
          play(zooms[last], [
            {visibility: 'visible', transform: 'translateX(0)'},
            {visibility: 'visible', transform: 'translateX(100%)'}
          ], 250);
        } else {
          play(zooms[index], [
            { transform: last ? 'translateX(12px)' : 'translateX(100%)', opacity: last ? .4 : 1 },
            { transform: 'none', opacity: 1 }
          ], last ? 250 : 450);
        }
      } else if (trace) {
        draw();
      } else if (index === 1) {
        const mask = document.createElement('span');
        mask.className = 'reveal';
        mask.setAttribute('aria-hidden', 'true');
        zooms[index].append(mask);
        play(mask, [{clipPath: 'inset(0 0 0 0)'}, {clipPath: 'inset(0 0 0 100%)'}], 900, 0, 'linear');
      } else {
        play(zooms[index], [{opacity: .6}, {opacity: 1}], 250);
      }
    }
    if (trace) {
      zooms.forEach(connections);
      trace.hidden = !canMove();
      trace.addEventListener('click', () => { stop(); draw(); });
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

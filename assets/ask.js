(() => {
  const phone = matchMedia('(max-width: 700px)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim();
  document.querySelectorAll(':is(.ask, .award) [data-compare]').forEach(section => {
    const group = section.querySelector('.switch');
    const buttons = [...group.querySelectorAll('button')];
    const views = [...section.querySelectorAll('.version')];
    const order = section.querySelector('.answer-order');
    const answer = order?.querySelector('.solution');
    const experts = section.querySelector('[data-experts]');
    const active = new Set();

    // Measure placement inside the thread, independent of the current zoom.
    function rowPositions(rows) {
      if (!order) return [];
      const rect = order.getBoundingClientRect();
      const scale = rect.width / order.offsetWidth || 1;
      return rows.map(row => (row.getBoundingClientRect().top - rect.top) / scale);
    }

    function move(node, frames, duration) {
      const effect = node.animate(frames, { duration, easing: ease || 'ease-out' });
      active.add(effect);
      effect.oncancel = effect.onfinish = () => active.delete(effect);
    }

    const stop = () => active.forEach(effect => effect.cancel());
    const select = (index, animate) => {
      const rows = order ? [...order.children] : [];
      const previous = rowPositions(rows);
      stop();
      const paired = buttons[index].hasAttribute('data-pair');
      const detail = buttons[index].hasAttribute('data-detail');
      const selected = experts && detail ? 1 : index;
      const opening = experts && selected && views[1].inert;
      section.classList.toggle('paired', paired);
      section.classList.toggle('in-detail', detail);
      if (experts) {
        experts.hidden = !detail;
        experts.previousElementSibling.hidden = detail;
      }
      section.classList.toggle('show-next', index === 1);
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      views.forEach((view, i) => {
        view.inert = !paired && i !== selected;
        view.setAttribute('aria-hidden', String(view.inert));
      });
      if (order) {
        order.previousElementSibling.inert = detail;
        order.querySelector('.discussion').inert = detail;
        if (index) order.prepend(answer);
        else order.append(answer);
      }
      if (paired || !views.length || !animate || motion.matches || !Element.prototype.animate) return;
      const current = rowPositions(rows);
      rows.forEach((row, i) => {
        const y = previous[i] - current[i];
        if (Math.abs(y) < 1) return;
        move(row, [{ transform: 'translateY(' + y + 'px)' }, { transform: 'none' }], 450);
      });
      if (experts) {
        if (opening) {
          // The modal and directory are separate exports. Reveal the card
          // first, then its actual background, without fabricating a click.
          move(views[0].querySelector('picture'), [
            { visibility: 'visible', opacity: 1 }, { visibility: 'visible', opacity: 0 }
          ], 250);
          move(views[1].querySelector('picture'), [
            { clipPath: 'inset(7% 15%)', transform: 'translateY(12px) scale(.95)', opacity: 0 },
            { clipPath: 'inset(0%)', transform: 'none', opacity: 1 }
          ], 250);
        }
        return;
      }
      if (section.querySelector('.details')) {
        move(views[index], [{ opacity: .4 }, { opacity: 1 }], 250);
        return;
      }
      const dx = index ? 12 : -12;
      move(views[index], [
        { opacity: .4, transform: 'translateX(' + dx + 'px)' },
        { opacity: 1, transform: 'none' }
      ], 250);
    };
    buttons.forEach((button, i) => button.addEventListener('click', event => {
      if (button.getAttribute('aria-pressed') !== 'true') select(i, event.detail > 0);
    }));
    motion.addEventListener('change', stop);
    section.classList.add('is-ready');
    const initial = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    if (section.classList.contains('creation')) {
      const defaultVersion = () => select(phone.matches ? 1 : initial, false);
      defaultVersion();
      phone.addEventListener('change', defaultVersion);
    } else select(initial, false);
    group.hidden = false;
  });

  // [left, top, width] in each original design. Both versions use the
  // same viewing window, even where fields have traded places.
  const comparisons = {
    card: {
      ratios: [null, [510, 93], [560, 56], [370, 64]],
      screens: [
        [877, 209, [0, 0, 877], [0, 101, 510], [0, 88, 560], [507, 129, 370]],
        [841, 200, [0, 0, 841], [0, 0, 510], [0, 130, 560], [471, 130, 370]]
      ]
    },
    creation: {
      ratios: [null, [416, 79], [435, 119], [435, 119]],
      screens: [
        [913, 576, [0, 0, 913], [497, 132, 416], [0, 392, 435], [0, 320, 435]],
        [892, 620, [0, 0, 892], [476, 61, 416], [0, 289, 435], [0, 407, 435]]
      ]
    }
  };
  Object.entries(comparisons).forEach(([key, {ratios, screens}]) => {
    const section = document.querySelector('.ask #' + key);
    if (!section) return;
    const group = section.querySelector('.details');
    const buttons = [...group.querySelectorAll('button')];
    const views = [...section.querySelectorAll('.version')];
    if (!views.every(view => view.querySelector('.zoom'))) return;

    function frame(index) {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      section.classList.toggle('cropped', index > 0);
      views.forEach((view, i) => {
        const [width, height, ...frames] = screens[i];
        const [x, y, span] = frames[index];
        const shot = view.querySelector('.zoom');
        shot.style.aspectRatio = (ratios[index] || [width, height]).join(' / ');
        shot.querySelector('img').style.transform = 'scale(' + width / span + ') translate(' +
          -100 * x / width + '%, ' + -100 * y / height + '%)';
        view.querySelectorAll('.change-caption span').forEach((caption, j) => caption.hidden = j !== index);
      });
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => frame(i)));
    section.classList.add('framed');
    const defaultFrame = () => frame(key === 'creation' && phone.matches ? 2 : 0);
    defaultFrame();
    if (key === 'creation') phone.addEventListener('change', defaultFrame);
    group.hidden = false;
  });
})();

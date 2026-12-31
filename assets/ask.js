(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim();
  document.querySelectorAll(':is(.ask, .award) [data-compare]').forEach(section => {
    const group = section.querySelector('.switch');
    const buttons = [...group.querySelectorAll('button')];
    const views = [...section.querySelectorAll('.version')];
    const order = section.querySelector('.answer-order');
    const answer = order?.querySelector('.solution');
    const active = new Set();

    function move(node, frames, duration) {
      const effect = node.animate(frames, { duration, easing: ease || 'ease-out' });
      active.add(effect);
      effect.oncancel = effect.onfinish = () => active.delete(effect);
    }

    const stop = () => active.forEach(effect => effect.cancel());
    const select = (index, animate) => {
      const rows = order ? [...order.children] : [];
      const previous = rows.map(row => row.getBoundingClientRect().top);
      stop();
      const paired = buttons[index].hasAttribute('data-pair');
      section.classList.toggle('paired', paired);
      section.classList.toggle('show-next', index === 1);
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      views.forEach((view, i) => {
        view.inert = !paired && i !== index;
        view.setAttribute('aria-hidden', String(view.inert));
      });
      if (order) {
        if (index) order.prepend(answer);
        else order.append(answer);
      }
      if (paired || !views.length || !animate || motion.matches || !Element.prototype.animate) return;
      rows.forEach((row, i) => {
        const y = previous[i] - row.getBoundingClientRect().top;
        move(row, [{ transform: 'translateY(' + y + 'px)' }, { transform: 'none' }], 450);
      });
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
    select(buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true'), false);
    group.hidden = false;
  });
})();

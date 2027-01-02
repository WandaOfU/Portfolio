// Controls are progressive enhancements. Without JS every plate is available.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spring = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim();
  document.querySelectorAll('[data-study], [data-lens]').forEach(section => {
    const group = section.querySelector('.switch');
    const buttons = [...group.querySelectorAll('button')];
    const panels = [...section.querySelectorAll('[data-panel]')];
    const picture = section.hasAttribute('data-lens') && section.querySelector('picture');
    let active, animation;

    function select(button, animate) {
      if (button === active) return;
      animation?.cancel();
      active = button;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === active)));
      const index = buttons.indexOf(active);
      let target, from;
      if (picture) {
        // Normalised source coordinates. Keep the uncropped image for the viewer.
        const [x, y, width, height] = button.dataset.crop.split(' ').map(Number);
        target = picture.querySelector('img');
        from = {transform: target.style.transform};
        picture.style.aspectRatio = (width * target.getAttribute('width') / (height * target.getAttribute('height'))).toString();
        picture.classList.add('framed');
        target.style.transform = 'scale(' + 1 / width + ') translate(' + -100*x + '%, ' + -100*y + '%)';
      } else {
        panels.forEach((panel, i) => { panel.hidden = i !== index; });
        target = panels[index];
        from = section.id === 'menu' ? {clipPath: index ? 'inset(0 0 0 70%)' : 'inset(0 0 85% 0)'}
          : {transform: 'translateY(8px)', opacity: .35};
      }
      if (animate && !reduced.matches && target.animate) {
        animation = target.animate([from, {}], {duration: picture ? 450 : 300, easing: spring});
      }
    }
    buttons.forEach(button => button.addEventListener('click', event => select(button, event.detail > 0)));
    reduced.addEventListener('change', () => animation?.cancel());
    const mobile = matchMedia('(max-width: 700px)').matches;
    select((mobile && group.querySelector('[data-mobile-default]')) || buttons[0], false);
    group.hidden = false;
  });
})();

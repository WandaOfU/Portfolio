(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 700px)');
  const spring = getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim();

  // Animate crops of the actual exports. The zoom button keeps the complete
  // destination image underneath, including when a transition is interrupted.
  function transition(id, images, index, zoom) {
    const target = images[index];
    const previous = images[1 - index];
    const scale = zoom.clientWidth / target.naturalWidth;
    const layer = document.createElement('span');
    layer.className = 'award-motion';
    layer.setAttribute('aria-hidden', 'true');
    zoom.append(layer);
    const animations = [];
    function play(node, frames, duration, delay = 0) {
      animations.push(node.animate(frames, {duration, delay, easing: spring, fill: 'backwards'}));
    }
    function crop(image, x, y, w, h) {
      const part = document.createElement('span');
      Object.assign(part.style, {
        left: x * scale + 'px', top: y * scale + 'px',
        width: w * scale + 'px', height: h * scale + 'px',
        backgroundImage: 'url("' + image.currentSrc + '")',
        backgroundSize: image.naturalWidth * scale + 'px auto',
        backgroundPosition: -x * scale + 'px ' + -y * scale + 'px'
      });
      layer.append(part);
      return part;
    }
    function leave(node, delay = 0) {
      node.style.opacity = 0;
      play(node, [{opacity: 1}, {opacity: 0}], 160, delay);
    }
    function enter(node, delay = 0) {
      play(node, [{opacity: 0}, {opacity: 1}], 250, delay);
    }
    function move(node, x, y, delay = 0) {
      const origin = 'translate(' + x * scale + 'px,' + y * scale + 'px)';
      play(node, [{transform: origin}, {transform: 'none'}], 450, delay);
    }

    if (id === 'verification') {
      // The issuer is already known. Resolve three values, then the verdict.
      [192, 272, 352, 400].forEach((y, i) => {
        leave(crop(previous, 12, y, 440, i === 3 ? 90 : 34), index ? 120 + i * 300 : 0);
      });
    } else if (id === 'sharing') {
      // Keep the social actions and copy icon stationary.
      const track = crop(target, 32, 262, 190, 2);
      track.style.background = '#fcfcfc';
      const line = crop(target, index ? 109 : 32, 262, index ? 113 : 53, 2);
      const start = 'translateX(' + (index ? -77 : 77) * scale + 'px) scaleX(' + (index ? 53/113 : 113/53) + ')';
      play(line, [{transform: start}, {transform: 'none'}], 300);
      leave(crop(previous, 38, 280, 356, 32));
      const field = crop(target, 38, 280, 356, 32);
      move(field, 0, 6);
      enter(field, 55);
    } else {
      const height = image => image.naturalHeight * scale + 2;
      const profile = id === 'profile';
      const start = index ? 110 : 0;
      const vertical = start + (profile && index ? 120 : 0);
      play(zoom, [{height: height(previous) + 'px'}, {height: height(target) + 'px'}], 450, vertical);
      if (profile) {
        layer.style.background = '#f4f5f7';
        const columns = target.naturalWidth === 508 ? 2 : 4;
        const point = i => [8 + i % columns * 250, 8 + Math.floor(i / columns) * 260];
        const card = (image, i) => crop(image, ...point(i), 242, 252);
        // Figma's guest grid preserves the order of owner slots 2, 6, 7 and 8.
        [0, 2, 3, 4].forEach(i => {
          if (index) leave(card(previous, i));
          else enter(card(target, i), 210);
        });
        [1, 5, 6, 7].forEach((slot, i) => {
          const [x, y] = point(index ? slot : i);
          const dest = index ? i : slot;
          const [u, v] = point(dest);
          // Clear the second slot before the lower row rises into it.
          const delay = i === 0 ? (index ? start : 120) : vertical;
          move(card(target, dest), x - u, y - v, delay);
        });
      } else {
        layer.style.background = '#fcfcfc';
        crop(target, 0, 0, 1056, 112);
        const compact = [[544,142,240,120], [544,270,240,120], [792,142,240,248], [544,398,488,56]];
        const row = compact.map((_, i) => [24 + i * 254, 120, 246, 138]);
        const panels = [[0,268,1056,326], [0,112,534,392]];
        leave(crop(previous, ...panels[1 - index]));
        (index ? compact : row).forEach((rect, i) => {
          const [x, y] = (index ? row : compact)[i];
          move(crop(target, ...rect), x - rect[0], y - rect[1], 40);
        });
        const panel = crop(target, ...panels[index]);
        enter(panel, 140);
        move(panel, 0, 16, 140);
      }
    }
    const stop = () => {
      layer.remove();
      animations.forEach(a => a.cancel());
    };
    Promise.allSettled(animations.map(a => a.finished)).then(() => layer.remove());
    return stop;
  }

  document.querySelectorAll('.award-views').forEach(container => {
    const section = container.closest('section');
    const group = section.querySelector('.switch');
    const buttons = [...group.querySelectorAll('button')];
    const views = [...container.children];
    const images = views.map(view => view.querySelector('img'));
    let current = 0;
    let stop;
    function cancel() {
      stop?.();
      stop = null;
    }
    function select(index, animated) {
      cancel();
      current = index;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      views.forEach((view, i) => {
        view.inert = i !== index;
        view.setAttribute('aria-hidden', String(view.inert));
      });
      const zoom = views[index].querySelector('.zoom');
      if (animated && !reduced.matches && zoom?.animate && images.every(img => img.complete && img.naturalWidth)) {
        stop = transition(section.id, images, index, zoom);
      }
    }
    buttons.forEach((button, i) => button.addEventListener('click', event => {
      if (current !== i || (section.id === 'verification' && i === 1)) select(i, event.detail > 0);
    }));
    reduced.addEventListener('change', cancel);
    mobile.addEventListener('change', cancel);
    views.forEach(view => view.addEventListener('click', cancel, true));
    select(0, false);
    container.classList.add('ready');
    group.hidden = false;
  });
})();

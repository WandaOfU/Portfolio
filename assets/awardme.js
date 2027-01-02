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

  // Coordinates in the original Figma exports, independent of display density.
  // detail = [left, top, width, height], band = vertical extent of the moving row.
  const studies = {
    creation: {
      ratio: .63, overview: .82,
      frames: [
        { detail: [244, 297, 442, 280], band: [511, 576] },
        { detail: [342, 277, 532, 250], band: [289, 413] }
      ]
    },
    badge: {
      ratio: .72,
      frames: [
        { detail: [532, 391, 690, 460], band: [711, 842] },
        { detail: [490, 114, 744, 552], band: [391, 491] }
      ]
    },
    organisation: {
      ratio: .36,
      frames: [
        { detail: [0, 340, 1021, 379], band: [352, 427] },
        { detail: [178, 272, 1084, 394], band: [284, 386] }
      ]
    }
  };

  document.querySelectorAll('.award [data-compare].is-ready').forEach(section => {
    const study = studies[section.id];
    const scale = section.querySelector('.study-scale');
    const strip = section.querySelector('.versions');
    const images = [...strip.querySelectorAll('img')];
    const buttons = [...section.querySelectorAll('.switch button')];
    const selected = () => buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    let current = selected();
    let detail = true;
    let layer;

    function clear() {
      layer?.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
      layer?.remove();
      layer = null;
    }

    function frame() {
      clear();
      const ratio = detail ? study.ratio : (study.overview ?? .765);
      section.classList.toggle('detail', detail);
      section.style.setProperty('--frame-height', ratio * 100 + '%');
      scale.querySelector('span').textContent = detail ? scale.dataset.overview : scale.dataset.detail;
      images.forEach((img, i) => {
        const w = Number(img.getAttribute('width'));
        const h = Number(img.getAttribute('height'));
        const [x, y, width, height] = detail ? study.frames[i].detail : [0, 0, w, h];
        // Keep the viewport centred on the component. Taller originals continue
        // below the fold and can be opened in full with the normal zoom button.
        const factor = w / width;
        const offset = y + (detail ? (height - width * ratio) / 2 : 0);
        const tx = -100 * x / width;
        const ty = -100 * offset * factor / h;
        img.style.setProperty('--camera', `translate(${tx}%, ${ty}%) scale(${factor})`);
        img.style.setProperty('--mask', `inset(${100*y/h}% 0 ${100*(h-y-height)/h}% 0)`);
      });
    }

    // Follow the control, tags or catalogue toolbar across the two layouts.
    // The shared comparison script handles selection, focus and the base dissolve.
    function moveRow(from, to) {
      const row = i => {
        const img = images[i];
        const rect = img.getBoundingClientRect();
        const picture = img.closest('picture');
        const bounds = picture.getBoundingClientRect();
        const top = rect.top - bounds.top;
        const px = rect.width / Number(img.getAttribute('width'));
        const [a, b] = study.frames[i].band;
        return { img, picture, width: rect.width, x: rect.left - bounds.left, y: top + a*px, height: (b-a)*px, source: a*px };
      };
      const a = row(from);
      const b = row(to);
      const dy = a.y + a.height/2 - b.y - b.height/2;
      layer = document.createElement('span');
      layer.className = 'award-motion';
      layer.setAttribute('aria-hidden', 'true');
      b.picture.append(layer);
      const cover = document.createElement('span');
      Object.assign(cover.style, {
        left: 0, right: 0, top: b.y + 'px', height: b.height + 'px',
        background: section.id === 'organisation' ? '#edf0f4' : '#fcfcfc'
      });
      layer.append(cover);
      const parts = [a, b].flatMap((r, i) => {
        const part = document.createElement('span');
        Object.assign(part.style, {
          left: 0, right: 0, top: r.y + 'px', height: r.height + 'px',
          backgroundImage: 'url("' + r.img.currentSrc + '")',
          backgroundSize: r.width + 'px auto',
          backgroundPosition: `${r.x}px -${r.source}px`
        });
        layer.append(part);
        // Finish fading the old label before the new one appears, while the
        // motion continues along the same path in both directions.
        return [
          part.animate([
            { transform: 'translateY(' + (i ? dy : 0) + 'px)' },
            { transform: 'translateY(' + (i ? 0 : -dy) + 'px)' }
          ], { duration: 450, easing: spring, fill: 'both' }),
          part.animate([{ opacity: 1-i }, { opacity: i }], {
            duration: i ? 110 : 65, delay: i ? 65 : 0, fill: 'both'
          })
        ];
      });
      const overlay = layer;
      Promise.allSettled(parts.map(part => part.finished)).then(() => {
        if (layer === overlay) clear();
      });
    }

    buttons.forEach(button => button.addEventListener('click', event => {
      const from = current;
      current = selected();
      clear();
      if (from === current || !images[from] || !images[current] || !event.detail || reduced.matches ||
          !strip.animate || !strip.getAnimations || !images.every(img => img.complete && img.naturalWidth && !img.getAnimations().length)) return;
      moveRow(from, current);
    }));
    scale.addEventListener('click', event => {
      // Animating the first measurement displaces deep links further down the page.
      section.classList.toggle('rescaling', event.detail > 0);
      detail = !detail;
      frame();
    });
    reduced.addEventListener('change', clear);
    mobile.addEventListener('change', clear);
    strip.addEventListener('click', clear, true);
    frame();
    section.classList.add('framed');
    scale.hidden = false;
  });

  document.querySelectorAll('.award-views').forEach(container => {
    const section = container.closest('section');
    const group = section.querySelector('.switch');
    const buttons = [...group.querySelectorAll('button')];
    const views = [...container.children];
    const images = views.map(view => view.querySelector('img'));
    const replay = section.querySelector('.verification-replay');
    let current = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    let stop;
    function cancel() {
      stop?.();
      stop = null;
    }
    function select(index, animated) {
      cancel();
      const paired = buttons[index].hasAttribute('data-pair');
      container.classList.toggle('together', paired);
      current = index;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      views.forEach((view, i) => {
        view.inert = paired ? i !== 0 && i !== views.length - 1 : i !== index;
        view.setAttribute('aria-hidden', String(view.inert));
      });
      if (paired) return;
      const zoom = views[index].querySelector('.zoom');
      if (animated && !reduced.matches && zoom?.animate && images.every(img => img.complete && img.naturalWidth)) {
        stop = transition(section.id, images, index, zoom);
      }
    }
    buttons.forEach((button, i) => button.addEventListener('click', event => {
      if (current !== i) select(i, event.detail > 0);
    }));
    if (replay) {
      const configure = () => { replay.hidden = reduced.matches || !Element.prototype.animate; };
      configure();
      reduced.addEventListener('change', configure);
      replay.addEventListener('click', () => select(1, true));
    }
    reduced.addEventListener('change', cancel);
    mobile.addEventListener('change', cancel);
    views.forEach(view => view.addEventListener('click', cancel, true));
    select(current, false);
    container.classList.add('ready');
    group.hidden = false;
  });
})();

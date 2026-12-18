// Keep row geometry independent of the current animation. Children slide
// underneath the header while the space reserved for the group changes.
export function createCarousel(list, stack, motionEnabled) {
  let cards = [], active, selected, pitch, stride, frame, following;
  let lastTime, scroll, target, padding;

  function position() {
    const height = list.clientHeight;
    if (!height || !cards.length) return;
    const center = list.scrollTop + height / 2;
    const arc = y => Math.min(12, 36 * ((y - center) / height) ** 2);
    let top = padding;
    for (const card of cards) {
      const { row, children, progress } = card;
      card.top = top;
      const curve = arc(top + pitch / 2);
      row.style.setProperty("--curve", curve + "%");
      if (progress > 0) {
        children.forEach((child, index) => {
          const y = top + (pitch + index * stride) * progress + stride / 2;
          child.style.setProperty("--bend", Math.max(0, arc(y) - curve) + "%");
        });
      }
      top += pitch + children.length * progress * stride;
    }
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    following = false;
  }

  function tick(now, instant = false) {
    // Halve the remaining distance every 55ms regardless of display refresh rate.
    const weight = !instant && motionEnabled() ? 2 ** (-Math.max(0, now - lastTime) / 55) : 0;
    lastTime = now;
    let moving = false;
    function approach(value, goal, tolerance = 0.001) {
      const gap = (value - goal) * weight;
      if (Math.abs(gap) < tolerance) return goal;
      moving = true;
      return goal + gap;
    }
    for (const card of cards) {
      const open = card.row === active;
      card.progress = approach(card.progress, Number(open));
      card.row.style.setProperty("--open", card.progress);
      card.children.forEach((child, i) => {
        card.picks[i] = approach(card.picks[i], Number(open && i === selected));
        child.style.setProperty("--picked", card.picks[i]);
      });
    }
    if (following) {
      scroll = approach(scroll, target, 0.5);
      list.scrollTop = scroll;
    }
    position();
    frame = moving ? requestAnimationFrame(tick) : 0;
  }

  function measure(animate = false) {
    stop();
    if (!list.clientHeight || !cards.length) return;
    pitch = parseFloat(getComputedStyle(active.firstElementChild).height);
    const group = cards.find(card => card.row === active);
    stride = parseFloat(getComputedStyle(group.children[0]).height) + 4;
    padding = Math.max(0, (list.clientHeight - pitch) / 2);
    stack.style.paddingBlock = padding + "px";
    target = padding + (cards.indexOf(group) + 1) * pitch +
      (selected + 0.5) * stride - list.clientHeight / 2;
    following = true;
    scroll = list.scrollTop;
    lastTime = performance.now();
    tick(lastTime, !animate);
  }

  function update(rows, current, index, animate) {
    const changed = rows.length !== cards.length || rows.some((r, i) => r !== cards[i].row);
    if (changed) {
      cards = rows.map(row => {
        const group = row.lastElementChild;
        const children = group.matches("button") ? [group] : [...group.children];
        row.style.setProperty("--count", children.length);
        children.forEach((el, i) => el.style.setProperty("--slot", i));
        return { row, children, progress: 0, picks: children.map(() => 0) };
      });
      stack.replaceChildren(...rows);
    }
    active = current;
    selected = index;
    measure(animate && !changed);
  }

  list.addEventListener("scroll", position);
  for (const event of ["wheel", "pointerdown"])
    list.addEventListener(event, () => { following = false; }, { passive: true });
  new ResizeObserver(() => measure()).observe(list);
  return { update, stop, get cards() { return cards; } };
}

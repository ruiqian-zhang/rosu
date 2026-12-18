// Keep row geometry independent of the current animation. Children slide
// underneath the header while the space reserved for the group changes.
export function createCarousel(list, stack, motionEnabled) {
  let cards = [], active, selected, pitch, stride, frame, following;
  let lastTime, scroll, target, padding;
  // Room kept clear at the list's ends (its scroll-padding), for layouts
  // whose controls float over the list. Zero unless the CSS sets it.
  let edgeTop = 0, edgeBottom = 0;

  // Upright phones list rows straight (mobile.css), so skip the curve there.
  const straight = matchMedia("(orientation: portrait) and (max-width: 760px)");

  function position() {
    const height = list.clientHeight;
    if (!height || !cards.length) return;
    const curved = !straight.matches;
    const center = list.scrollTop + edgeTop + (height - edgeTop - edgeBottom) / 2;
    const arc = y => Math.min(12, 36 * ((y - center) / height) ** 2);
    let top = padding;
    for (const card of cards) {
      const { row, children, progress } = card;
      card.top = top;
      // Round, and skip unchanged values: every write repaints the row, and
      // phones can blank a row's image while repainting it.
      const curve = Math.round(arc(top + pitch / 2) * 10) / 10;
      if (curved) setVar(row, "--curve", curve + "%");
      if (curved && progress > 0) {
        children.forEach((child, index) => {
          const y = top + (pitch + index * stride) * progress + stride / 2;
          setVar(child, "--bend", Math.round(Math.max(0, arc(y) - curve) * 10) / 10 + "%");
        });
      }
      top += pitch + children.length * progress * stride;
    }
  }

  function setVar(el, name, value) {
    if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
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
    const style = getComputedStyle(list);
    edgeTop = parseFloat(style.scrollPaddingTop) || 0;
    edgeBottom = parseFloat(style.scrollPaddingBottom) || 0;
    const view = list.clientHeight - edgeTop - edgeBottom;
    const room = Math.max(0, (view - pitch) / 2);
    stack.style.paddingBlock = `${edgeTop + room}px ${edgeBottom + room}px`;
    // A layout may override that padding (phones list from the top), so aim
    // with the padding actually applied.
    padding = parseFloat(getComputedStyle(stack).paddingTop) || 0;
    const header = padding + cards.indexOf(group) * pitch;
    const picked = header + pitch + (selected + 0.5) * stride;
    target = picked - edgeTop - view / 2;
    // Under floating controls, keep the group's header in view too, unless
    // that would push the picked row off the bottom.
    if (edgeTop > 0) {
      const margin = pitch / 4;
      target = Math.min(target, Math.max(header - edgeTop - margin,
        picked + stride / 2 - edgeTop - view + margin));
    }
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

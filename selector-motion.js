// Keep row geometry independent of the current animation. Children slide
// underneath the header while the space reserved for the group changes.
export function createCarousel(list, stack, motionEnabled) {
  let cards = [], active, selected, pitch, stride, frame, following;
  let lastTime, scroll, target, padding, height, width, scrollFrame, lastPosition;
  // Room kept clear at the list's ends (its scroll-padding), for layouts
  // whose controls float over the list. Zero unless the CSS sets it.
  let edgeTop = 0, edgeBottom = 0;

  // Upright phones list rows straight (mobile.css), so skip the curve there.
  const straight = matchMedia("(orientation: portrait) and (max-width: 760px)");

  function position(offset, geometryChanged = false) {
    if (!height || !cards.length) return;
    const curved = !straight.matches;
    if (!geometryChanged && (!curved || offset === lastPosition)) return;
    lastPosition = offset;
    const center = offset + edgeTop + (height - edgeTop - edgeBottom) / 2;
    const arc = y => Math.round(width * Math.min(.12, .36 * ((y - center) / height) ** 2));
    let top = padding;
    for (const card of cards) {
      const { header, children, progress } = card;
      card.top = top;
      // Round, and skip unchanged values: every write repaints the row, and
      // phones can blank a row's image while repainting it.
      shift(header, curved ? arc(top + pitch / 2) : 0);
      if (progress > 0) {
        // Children follow the arc at their own height, so in a long set they
        // can sit further out than a header scrolled away from the centre.
        children.forEach((child, index) => {
          const y = top + (pitch + index * stride) * progress + stride / 2;
          const x = curved ? arc(y) : 0;
          shift(child, x);
          if (card.action) shift(card.action, -x);
        });
      }
      top += pitch + children.length * progress * stride;
    }
  }

  // Move the painted row instead of resizing it and its cover on every scroll.
  function shift(el, x) {
    const value = x + "px";
    if (el.style.translate !== value) el.style.translate = value;
  }

  function stop() {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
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
    let geometryChanged = instant;
    for (const card of cards) {
      const open = card.row === active;
      const progress = approach(card.progress, Number(open));
      if (instant || progress !== card.progress) {
        card.progress = progress;
        card.row.style.setProperty("--open", progress);
        geometryChanged = true;
      }
      card.children.forEach((child, i) => {
        const pick = approach(card.picks[i], Number(open && i === selected));
        if (instant || pick !== card.picks[i]) {
          card.picks[i] = pick;
          child.style.setProperty("--picked", pick);
        }
      });
    }
    if (following) {
      scroll = approach(scroll, target, 0.5);
      list.scrollTop = scroll;
    }
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    renderScroll(geometryChanged);
    frame = moving ? requestAnimationFrame(tick) : 0;
  }

  function measure(animate = false) {
    stop();
    height = list.clientHeight;
    width = list.clientWidth;
    if (!height || !cards.length) return;
    pitch = parseFloat(getComputedStyle(active.firstElementChild).height);
    const group = cards.find(card => card.row === active);
    stride = parseFloat(getComputedStyle(group.children[0]).height) + 4;
    const style = getComputedStyle(list);
    edgeTop = parseFloat(style.scrollPaddingTop) || 0;
    edgeBottom = parseFloat(style.scrollPaddingBottom) || 0;
    const view = height - edgeTop - edgeBottom;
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
        const action = row.querySelector(".project-child > b");
        return { row, header: row.firstElementChild, action, children, progress: 0, picks: children.map(() => 0) };
      });
      stack.replaceChildren(...rows);
    }
    active = current;
    selected = index;
    measure(animate && !changed);
  }

  // Racing: while the list moves faster than anyone can look at a row, the
  // rows' tint and cover images fade out and stop painting (style.css
  // .racing), leaving a translucent panel, so the browser stops repainting
  // artwork that only blurs past. The speed is smoothed, so one quick wheel
  // notch doesn't count; hiding and showing use separate speeds, so it
  // doesn't flicker at the edge; and the images return once the list has
  // eased off for a moment.
  let speed = 0, lastScroll = 0, lastScrollTop = 0, racing = false;
  let settleTimer = 0;
  function race(now, offset) {
    const dt = now - lastScroll;
    const moved = Math.abs(offset - lastScrollTop);
    lastScroll = now;
    lastScrollTop = offset;
    // A pause starts a fresh measurement instead of averaging across it.
    if (dt > 150) { speed = 0; return; }
    const blend = 1 - Math.exp(-dt / 80);
    speed += (moved / Math.max(dt, 8) - speed) * blend;
    const row = pitch || 80;
    // Rows per 100ms: hide above 2.5, keep hidden while still above 1.
    if (!racing && speed * 100 > row * 2.5) {
      racing = true;
      list.classList.add("racing");
    }
    if (racing && speed * 100 > row) {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, 150);
    }
  }
  function settle() {
    racing = false;
    speed = 0;
    list.classList.remove("racing");
  }

  // Scroll events precede the wheel glide's animation frame. Sample the final
  // offset once after the glide, before any curve styles invalidate layout.
  // An expanding group can consume the same pending update in tick().
  function renderScroll(geometryChanged) {
    const offset = list.scrollTop;
    if (scrollFrame) race(performance.now(), offset);
    scrollFrame = 0;
    position(offset, geometryChanged);
  }
  list.addEventListener("scroll", () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(() => renderScroll(false));
  });
  for (const event of ["wheel", "pointerdown"])
    list.addEventListener(event, () => { following = false; }, { passive: true });
  new ResizeObserver(() => measure()).observe(list);
  return { update, stop, get cards() { return cards; } };
}

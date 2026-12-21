import "./preparation.css";
import { channelVolume, setChannel, pinMixer, wheelVolume } from "../audio/mixer.js";
import { gameAudio } from "../audio/gameplay-audio.js";
import { uiCue } from "../audio/sounds.js";

// The header mixer's channels (mixer.js): the same levels and saved
// preferences, so a change on either side shows on the other.
const channels = { master: 0, music: 1, effect: 2, hitsound: 3 };

function slider(key, label, name = label) {
  const range =
    key === "sensitivity"
      ? 'min="0.1" max="6" step="0.1"'
      : 'min="0" max="100"';
  // data-band lets the wheel over a volume slider adjust that channel.
  const band = key in channels ? ` data-band="${channels[key]}"` : "";
  return `<label${band}><span>${label}</span><output></output>
    <input type="range" name="${key}" ${range} aria-label="${name}"></label>`;
}

export function createPreparation(game) {
  const screen = document.createElement("div");
  screen.id = "preparation";
  screen.hidden = true;
  screen.innerHTML = `
    <div class="prep-map">
      <b class="prep-logo">rosu!</b>
      <h2></h2><div class="prep-artist"></div>
      <div class="prep-cover"></div>
      <div class="prep-difficulty"></div><b class="prep-stars"></b>
      <dl><dt>Mapper</dt><dd></dd><dt>Tempo</dt><dd></dd></dl>
      <p class="prep-wait" role="status"><i aria-hidden="true"></i><span>Loading</span></p>
    </div>
    <div class="prep-settings">
      <section><h3>Visual settings</h3>
        ${slider("dim", "Background dim")}${slider("blur", "Background blur")}
      </section>
      <section class="prep-audio"><h3>Audio settings<button type="button"
          class="prep-mixer" aria-label="Show the volume mixer" aria-expanded="false"
          title="Volume mixer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4zm4.5 3.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/></svg></button></h3>
        ${slider("master", "Master", "Master volume")}${slider("music", "Music", "Music volume")}
        ${slider("effect", "Effect", "Effect volume")}${slider("hitsound", "Hitsound", "Hitsound volume")}
      </section>
      <section><h3>Input settings</h3>
        ${slider("sensitivity", "Cursor sensitivity")}
        <label>Disable mouse buttons<input name="disableMouse" type="checkbox"></label>
        <label>Disable taps<input name="disableTouch" type="checkbox"></label>
      </section>
    </div>`;
  const skip = document.createElement("button");
  skip.id = "skip-intro";
  skip.hidden = true;
  skip.title = "Skip intro (Space)";
  skip.setAttribute("aria-keyshortcuts", "Space");
  skip.innerHTML = '<span aria-hidden="true"><i></i><i></i><i></i></span>Skip';
  game.append(screen, skip);

  const find = (selector) => screen.querySelector(selector);
  const controls = find(".prep-settings");
  const bar = document.querySelector("#library .actions");
  const back = bar.querySelector("#back");
  const library = bar.parentElement;
  const backdrop = library.querySelector(".selector-background");
  const next = bar.nextSibling;
  const phone = matchMedia("(orientation: landscape) and (max-height: 560px), (orientation: portrait) and (max-width: 760px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const motion = () => !reduced.matches && !document.body.classList.contains("motion-off");
  const bottomControl = (button) =>
    !button.hidden && (!phone.matches || !button.matches("#mods, #random"));

  function slide(element, out) {
    // Translate independently of the selector's skew. Sliding controls stay
    // visible only for the animation and are inert throughout preparation.
    const visible = { translate: getComputedStyle(element).translate, visibility: "visible" };
    const below = {
      translate: element === bar ? "0 calc(100% + min(10vw, 200px))" : "0 150%",
      visibility: "visible",
    };
    element.animate(out ? [visible, below] : [below, visible], {
      id: "prep-controls",
      duration: out ? 280 : 380,
      easing: out ? "cubic-bezier(.4,0,1,1)" : "cubic-bezier(.2,.8,.25,1)",
    });
  }
  function mountBar(fromSelector = false) {
    // Finish outstanding selector entrances on a quick double-click.
    for (const element of [bar, ...bar.children])
      for (const animation of element.getAnimations()) animation.cancel();
    screen.classList.remove("leaving", "waiting");
    screen.classList.add("loading");
    // Carry the decoded cover and any in-progress selection fade into the
    // modal. Keep it below the rotation prompt and loading controls.
    // Classes on the player, not :has(), keep restyles local during play.
    game.prepend(backdrop);
    game.classList.add("prep-backdrop");
    game.classList.remove("prep-leaving");
    screen.append(bar);
    screen.hidden = false;
    for (const button of bar.children) {
      if (button.id === "back") continue;
      button.inert = true;
      if (fromSelector && motion() && bottomControl(button)) slide(button, true);
    }
  }
  function paint(input) {
    const value = input.value + (input.name === "sensitivity" ? "×" : "%");
    input.previousElementSibling.textContent = value;
    input.setAttribute("aria-valuetext", value);
    input.style.setProperty(
      "--fill",
      (100 * (input.value - input.min)) / (input.max - input.min) + "%",
    );
  }
  // Pointer lock redirects native mouse events to the field. Hit-test the
  // virtual cursor in viewport space, leaving touch and unlocked input native.
  let interact, pressed, grabOffset;
  function controlAt(x, y) {
    if (screen.hidden || screen.classList.contains("leaving")) return null;
    const target = document.elementFromPoint(x, y);
    if (back.contains(target)) return back;
    const dial = target?.closest("#mixer.visible button");
    if (dial) return dial;
    if (!controls.contains(target)) return null;
    if (target.closest(".prep-mixer")) return mixerButton;
    if (target.matches('input[type="range"]')) return target;
    return target.closest("label")?.querySelector('input[type="checkbox"]') ?? null;
  }
  function lockedDown(x, y) {
    pressed = controlAt(x, y);
    // A click away from the pinned dials closes them, as without the lock.
    if (mixerOpen() && !pressed?.closest("#mixer, .prep-mixer")) showMixer(false);
    if (!pressed) return false;
    interact?.(true);
    if (pressed.type === "range") {
      // Match the 2.6em thumb in preparation.css, preserving where it was grabbed.
      const half = 1.3 * parseFloat(getComputedStyle(pressed).fontSize);
      const { left, width } = pressed.getBoundingClientRect();
      const span = width - 2 * half;
      const fraction = (pressed.valueAsNumber - pressed.min) / (pressed.max - pressed.min);
      const offset = x - (left + half + fraction * span);
      grabOffset = { half, offset: Math.abs(offset) <= half ? offset : 0 };
      lockedMove(x, y);
    }
    return true;
  }
  function lockedMove(x) {
    if (pressed?.type !== "range") return false;
    const { left, width } = pressed.getBoundingClientRect();
    const { half, offset } = grabOffset;
    const fraction = (x - left - half - offset) / Math.max(1, width - 2 * half);
    const before = pressed.value;
    // Native range inputs clamp and step the assigned value.
    pressed.valueAsNumber = Number(pressed.min) + fraction * (pressed.max - pressed.min);
    if (pressed.value !== before)
      pressed.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }
  function release() {
    if (!pressed) return;
    pressed = grabOffset = null;
    interact?.(false);
  }
  function lockedUp(x, y) {
    if (!pressed) return false;
    const button = pressed;
    const drag = lockedMove(x);
    release();
    if (!drag && button === controlAt(x, y)) button.click();
    return true;
  }
  function lockedWheel(x, y, event) {
    if (screen.hidden || event.ctrlKey || event.metaKey) return false;
    event.preventDefault();
    event.stopPropagation();
    // As without the lock (mixer.js): a volume slider or dial takes its own
    // channel, the settings column scrolls, anywhere else sets master.
    const target = document.elementFromPoint(x, y);
    if (target?.closest("[data-band]") || !controls.contains(target)) {
      if (!screen.classList.contains("leaving")) wheelVolume(event, target);
      return true;
    }
    if (controls.contains(target)) {
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? controls.clientHeight : 1;
      controls.scrollTop += event.deltaY * unit;
      interact?.();
    }
    return true;
  }
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement) release();
  });
  window.addEventListener("blur", release);
  // Volume changes from anywhere (the dials, the wheel, these sliders) land
  // on the top bar's #volume input (mixer.js); keep the sliders in step and
  // hold preparation open while the visitor adjusts them.
  function syncVolumes() {
    if (screen.hidden) return;
    for (const [key, channel] of Object.entries(channels)) {
      const input = controls.querySelector(`[name="${key}"]`);
      const value = channelVolume(channel);
      if (input.valueAsNumber !== value) {
        input.value = value;
        paint(input);
      }
    }
    interact?.();
  }
  document.querySelector("#volume").addEventListener("input", syncVolumes);
  // Moving the effect or hitsound slider plays a short sample at the new
  // level (master and music tick like the wheel does): at most one every
  // 90 ms, and the last one at the level the slider stopped on.
  let lastSample = -Infinity, pendingSample;
  function preview(key, value) {
    const play = () => {
      lastSample = performance.now();
      pendingSample = null;
      if (key === "hitsound") gameAudio.hit();
      else uiCue("volume", value / 100);
    };
    clearTimeout(pendingSample);
    const wait = lastSample + 90 - performance.now();
    if (wait <= 0) play();
    else pendingSample = setTimeout(play, wait);
  }
  // The top bar's speaker sits under the player, so preparation has its own:
  // it pins the dials the same way, and they unpin on a click elsewhere.
  const mixerButton = find(".prep-mixer");
  function showMixer(open) {
    mixerButton.setAttribute("aria-expanded", String(open));
    pinMixer(open);
  }
  mixerButton.onclick = () => showMixer(!mixerOpen());
  const mixerOpen = () => mixerButton.getAttribute("aria-expanded") === "true";
  game.addEventListener("pointerdown", (event) => {
    // Under pointer lock every press lands on the field: lockedDown decides.
    if (!mixerOpen() || document.pointerLockElement) return;
    if (!event.target.closest("#mixer, .prep-mixer")) showMixer(false);
  });
  function show({ map, choice, rating, settings, onInteract }) {
    interact = onInteract;
    find("h2").textContent = map.title;
    find(".prep-artist").textContent = map.artist;
    find(".prep-difficulty").textContent = map.difficulties[choice][0];
    find(".prep-stars").textContent =
      "★ " + (rating ?? map.stars[choice]).toFixed(2);
    find("dd").textContent = map.creator;
    find("dd:last-child").textContent = map.bpm + " BPM";
    for (const input of controls.querySelectorAll("input")) {
      const channel = channels[input.name];
      if (input.type === "checkbox") input.checked = settings[input.name];
      else {
        input.value = channel == null ? settings[input.name] : channelVolume(channel);
        paint(input);
      }
    }
    controls.oninput = ({ target }) => {
      const key = target.name;
      const toggle = target.type === "checkbox";
      if (!toggle) paint(target);
      if (key in channels) {
        setChannel(channels[key], target.valueAsNumber);
        preview(key, target.valueAsNumber);
      } else {
        settings[key] = toggle ? target.checked : target.valueAsNumber;
        localStorage.setItem("prefs", JSON.stringify(settings));
      }
      onInteract();
    };
    controls.onpointerdown = (event) => {
      event.target.setPointerCapture(event.pointerId);
      onInteract(true);
    };
    controls.onlostpointercapture = controls.onpointercancel = () =>
      onInteract(false);
    controls.onscroll = controls.onkeydown = () => onInteract();
    if (bar.parentElement !== screen) mountBar();
    screen.classList.remove("loading");
    controls.scrollTop = 0;
  }
  function hide() {
    interact = null;
    release();
    if (mixerOpen()) showMixer(false);
    if (backdrop.parentElement === game) library.prepend(backdrop);
    game.classList.remove("prep-backdrop", "prep-leaving");
    screen.classList.remove("waiting");
    if (bar.parentElement === screen) {
      library.insertBefore(bar, next);
      for (const button of bar.children) button.inert = false;
    }
    screen.hidden = true;
    skip.hidden = true;
    // freedom.js hides Skip with an inline style during play.
    skip.style.display = "";
  }
  function returnToSelector() {
    const stayed = bar.parentElement === screen && !screen.classList.contains("leaving");
    hide();
    if (!motion() || library.hidden) return;
    // After a full run the bar was restored behind the opaque dialog. Bring
    // it back on close, not while the player still covers it.
    if (!stayed && !phone.matches) return slide(bar, false);
    for (const button of bar.children) {
      if (!bottomControl(button) || (stayed && button.id === "back")) continue;
      const outgoing = button.getAnimations().find(a => a.id === "prep-controls");
      if (outgoing) outgoing.reverse();
      else slide(button, false);
    }
  }
  let restored = false;
  game.addEventListener("beforetoggle", (event) => {
    restored = event.newState === "closed";
    if (restored) returnToSelector();
  });
  game.addEventListener("close", () => {
    if (!restored && !game.open) returnToSelector();
    restored = false;
  });
  return {
    mountBar, show, hide, skip,
    leave() {
      screen.classList.add("leaving");
      game.classList.add("prep-leaving");
    },
    // Everything the run needs is still loading when it should start.
    waiting: (on) => screen.classList.toggle("waiting", on),
    lockedDown, lockedMove, lockedUp, lockedWheel,
  };
}

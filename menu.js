export function initMenu(settings) {
  const header = document.querySelector("header");
  const nav = document.querySelector("nav");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const panel = document.querySelector("aside");
  const hint = document.querySelector("#hint");
  let opener;

  // Keep the toolbar available when a drawer is open.
  document.addEventListener(
    "click",
    (event) => {
      const trigger = event.target.closest("button[data-page]");
      if (trigger && !panel.contains(trigger)) opener = trigger;
    },
    true,
  );
  new MutationObserver(() => {
    if (panel.hidden && opener && document.activeElement === document.body) {
      opener.focus({ preventScroll: true });
      opener = null;
    }
  }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });

  const descriptions = {
    settings: "Adjust the menu and background",
    about: "View Ruiqian’s profile",
    alerts: "See recent activity",
    player: "Choose a song from the playlist",
    projects: "Explore engineering projects",
    resume: "Education and experience",
    blog: "Read engineering notes",
    contact: "Get in touch",
    previous: "play the previous song",
    next: "play the next song",
    mute: "toggle music sound",
    full: "toggle fullscreen mode",
  };
  let activeHint;
  const hints = new Map();
  function hideHint() {
    activeHint?.classList.remove("hint-active");
    activeHint = null;
    hint.hidden = true;
  }
  function showHint(button) {
    if (!hints.has(button) || header.inert) return hideHint();
    if (button !== activeHint) {
      activeHint?.classList.remove("hint-active");
      activeHint = button;
      button.classList.add("hint-active");
    }
    hints.get(button)();
  }
  for (const button of header.querySelectorAll("button")) {
    const label = button.title || button.textContent.trim();
    if (!button.getAttribute("aria-label"))
      button.setAttribute("aria-label", label);
    const home = button.id === "home";
    const mode = button.parentElement.id === "modes";
    const left = home || mode || button.dataset.page === "settings";
    const description = home
      ? "return to the main menu"
      : mode
        ? "use the " + label.toLowerCase()
        : descriptions[button.dataset.page || button.id];
    if (!description) continue;
    button.removeAttribute("title");
    function reveal() {
      hint.classList.toggle("left-hint", left);
      hint.classList.toggle("right-hint", !left);
      hint.querySelector("b").textContent = (
        button.getAttribute("aria-label") || label
      )
        .toLowerCase()
        .replace(/ visualizer$/, "");
      hint.querySelector("span").textContent = description;
      hint.hidden = false;
      const rect = button.getBoundingClientRect();
      const width = hint.offsetWidth;
      const x = left ? rect.left + 8 : rect.right - width - 8;
      hint.style.left =
        Math.max(12, Math.min(x, innerWidth - width - 12)) + "px";
    }
    hints.set(button, reveal);
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") showHint(button);
    });
    button.addEventListener("pointerleave", (event) => {
      if (activeHint !== button) return;
      // Transfer the open hint directly instead of restarting its fade.
      showHint(event.relatedTarget?.closest?.("button"));
    });
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) showHint(button);
    });
    button.addEventListener("blur", (event) => {
      if (activeHint === button && !button.matches(":hover"))
        showHint(event.relatedTarget);
    });
    button.addEventListener("click", () => {
      if (button.dataset.page || home) hideHint();
      else if (activeHint === button) reveal();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideHint();
  });
  new MutationObserver(() => {
    if (activeHint) showHint(activeHint);
  }).observe(header, {
    attributes: true,
    subtree: true,
    attributeFilter: ["aria-label", "inert"],
  });
  window.addEventListener("resize", () => {
    if (activeHint?.getClientRects().length) showHint(activeHint);
    else hideHint();
  });
  nav.addEventListener("click", (event) => {
    const tile = event.target.closest(".tile");
    if (!tile || !settings.motion || reduce.matches) return;
    tile.animate(
      [{ filter: "brightness(1.8)" }, { filter: "brightness(1.04)" }],
      { duration: 800, easing: "cubic-bezier(.1, .85, .18, 1)" },
    );
  });
  // Match the circular mode symbols while retaining the site's visualizer modes.
  const marks = [
    '<circle cx="14" cy="14" r="9" fill="currentColor"/>',
    '<circle cx="14" cy="14" r="8"/><path d="M14 6v16"/>',
    '<g fill="currentColor" stroke="none"><circle cx="12" cy="8" r="2.3"/><circle cx="18" cy="14" r="2.3"/><circle cx="10" cy="19" r="2.3"/></g>',
    '<path d="M9 10v8m5-13v14m5-9v6"/>',
  ];
  const modes = header.querySelectorAll("#modes button");
  modes.forEach((button, i) => {
    button.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="14" cy="14" r="12.5"/>' +
      marks[i] +
      "</svg>";
    button.setAttribute("aria-pressed", button.classList.contains("active"));
    button.addEventListener("click", () =>
      modes.forEach((b) => b.setAttribute("aria-pressed", b === button)),
    );
  });
}

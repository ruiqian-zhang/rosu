// Master volume and mute in the top bar. Music comes from the beatmap sets
// (see freedom.js); each audio source applies the volume through mixer.js.
const $ = (selector) => document.querySelector(selector);
const volume = $("#volume");
const mute = $("#mute");
const muteToggle = $("#volume-mute");
volume.value = localStorage.getItem("musicVolume") ?? 35;
let lastVolume = Number(volume.value) || 35;

function adjust() {
  const value = Number(volume.value);
  if (value) lastVolume = value;
  localStorage.setItem("musicVolume", value);
  $("#level").textContent = value + "%";
  // The speaker icons show the muted state; the header button opens the
  // slider, and the toggle inside it mutes.
  mute.dataset.muted = muteToggle.dataset.muted = String(!value);
  muteToggle.setAttribute("aria-label", value ? "Mute" : "Unmute");
  muteToggle.setAttribute("aria-pressed", String(!value));
}
volume.addEventListener("input", adjust);
// The speaker button drops a volume slider out of the top bar.
const phone = matchMedia("(max-width: 760px)");
const pop = $("#volume-pop");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let slide;
// Like the other top-bar panels, the slider swipes down out of the top bar.
// It lives inside the bar, so it unrolls from the bar's edge instead of
// sliding beneath it.
function showSlider(open) {
  const wasOpen = pop.classList.contains("open") && slide?.playbackRate !== -1;
  mute.setAttribute("aria-expanded", String(open));
  if (open === wasOpen) return;
  const motion = !still.matches && !document.body.classList.contains("motion-off");
  if (open) pop.classList.add("open");
  if (!motion) {
    slide?.cancel();
    slide = null;
    pop.classList.toggle("open", open);
    return;
  }
  if (slide) {
    slide.reverse();
  } else {
    slide = pop.animate(
      {
        clipPath: ["inset(0 0 100% 0)", "inset(0 0 0 0)"],
        translate: ["0 -14px", "0 0"],
      },
      { duration: 200, easing: "cubic-bezier(.2, .8, .3, 1)" },
    );
    if (!open) slide.reverse();
  }
  slide.onfinish = () => {
    if (slide.playbackRate < 0) pop.classList.remove("open");
    slide = null;
  };
}
mute.setAttribute("aria-label", "Volume");
mute.setAttribute("aria-controls", "volume-pop");
mute.onclick = () => {
  const open = !pop.classList.contains("open") || slide?.playbackRate < 0;
  showSlider(open);
  if (open) volume.focus({ preventScroll: true });
};
muteToggle.onclick = () => {
  volume.value = Number(volume.value) ? 0 : lastVolume;
  volume.dispatchEvent(new Event("input"));
};
document.addEventListener("pointerdown", (event) => {
  if (!event.target.closest("#volume-pop, #mute")) showSlider(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !pop.classList.contains("open")) return;
  if (pop.contains(document.activeElement)) mute.focus({ preventScroll: true });
  showSlider(false);
});
phone.addEventListener("change", () => {
  showSlider(false);
  adjust();
});
adjust();

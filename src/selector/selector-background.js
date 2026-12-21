const backdrop = document.querySelector(".selector-background");
const covers = document.createElement("div");
covers.className = "selector-covers";
backdrop.append(covers);

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let selected = null;

export async function setSelectorBackground(cover) {
  if (cover === selected?.getAttribute("src")) return;
  if (!cover) {
    selected = null;
    covers.classList.remove("visible");
    return;
  }

  // Decode the actual node before showing it. An older selection may finish
  // loading after the user has already moved on to another map or project.
  const image = new Image();
  selected = image;
  image.alt = "";
  image.src = cover;
  try {
    await image.decode();
  } catch {
    if (selected === image) {
      selected = null;
      covers.classList.remove("visible");
    }
    return;
  }
  if (selected !== image) return;

  // The whole stack fades over the project wallpaper. Between beatmaps,
  // fade only the incoming cover so the wallpaper never shows through.
  const animate =
    !reducedMotion.matches &&
    !document.body.classList.contains("motion-off") &&
    !backdrop.parentElement.hidden;
  if (!animate || getComputedStyle(covers).opacity === "0") {
    covers.replaceChildren(image);
  } else if (covers.lastElementChild?.src !== image.src) {
    covers.append(image);
    const fade = image.animate(
      { opacity: [0, 1] },
      { duration: 320, easing: "ease-out" },
    );
    fade.onfinish = () => {
      // A newer selection may already be fading in above this one.
      while (image.previousElementSibling)
        image.previousElementSibling.remove();
    };
  }
  covers.classList.add("visible");
}

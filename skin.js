// Spoo's FREEDOM DiVE REiMAGINED (BTMC), skin version 2.7.
// Keep the original filenames, including the case of the combo digits.
const images = new Map();
const digits = Array.from({ length: 10 }, (_, i) => i);
const artwork = [
  "cursor@2x.png", "cursortrail.png", "cursor-smoke.png",
  ...[
    "hitcircle", "hitcircleoverlay", "approachcircle", "sliderb",
    "reversearrow", "sliderfollowcircle", "sliderscorepoint",
    "spinner-circle", "spinner-clear", "spinner-metre", "spinner-rpm",
    "hit0-0", "hit50-0", "hit100-0", "hit100k-0",
    "section-pass", "section-fail", "scorebar-bg", "scorebar-colour", "play-skip",
    ...Array.from({ length: 17 }, (_, i) => "followpoint-" + (24 + i)),
    ...digits.map(i => "default-" + i),
    ...[...digits, "dot", "percent"].map(i => "Fonts/score/score-" + i),
    ...digits.map(i => "Fonts/combo/Combo-" + i),
    "Fonts/combo/combo-x",
  ].map(name => name + "@2x.png"),
];

export function skinImage(name) {
  if (!images.has(name)) {
    const image = new Image();
    image.src = "/btmc/" + name;
    images.set(name, image);
  }
  return images.get(name);
}

let loading;
export function loadSkin() {
  return loading ??= Promise.all(artwork.map(async name => {
    try {
      await skinImage(name).decode();
    } catch {
      images.delete(name);
      throw new Error("Could not load BTMC artwork " + name);
    }
  })).catch(error => {
    loading = undefined;
    throw error;
  });
}

import "./skin-hud.css";
import { skinImage } from "./skin.js";

const punctuation = { ".": "dot", "%": "percent" };
function glyph(combo, character) {
  const name = combo
    ? character === "×" ? "combo/combo-x" : "combo/Combo-" + character
    : "score/score-" + (punctuation[character] ?? character);
  return skinImage("Fonts/" + name + "@2x.png").src;
}

// Keep the original text available to assistive technology. Only swap the
// individual digits that changed, even when the score updates every frame.
// Never insert or remove nodes once a label is long enough: any DOM insertion
// under <body> invalidates the page's body-level :has() rules and restyles
// hundreds of elements (about 20 ms, several dropped frames per hit). Text
// data, src and inline styles don't, so spare digits are hidden, not removed.
export function updateSkinLabel(node, value) {
  if (!node.firstChild) node.append(document.createElement("span"));
  const label = node.firstChild;
  if (!label.firstChild) label.append("");
  const text = label.firstChild;
  const previous = text.data;
  if (previous === value) return;
  text.data = value;
  const count = Math.max(value.length, node.childElementCount - 1);
  for (let i = 0; i < count; i++) {
    let image = node.children[i + 1];
    if (i >= value.length) {
      if (image.style.display !== "none") image.style.display = "none";
      continue;
    }
    if (!image) {
      image = new Image();
      image.alt = "";
      node.append(image);
    } else if (image.style.display) image.style.display = "";
    // A digit beyond the previous length was hidden and may be stale.
    if (i >= previous.length || previous[i] !== value[i])
      image.src = glyph(node.id === "combo", value[i]);
  }
}

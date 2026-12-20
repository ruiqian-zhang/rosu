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
export function updateSkinLabel(node, value) {
  if (!node.firstChild) node.append(document.createElement("span"));
  const text = node.firstChild;
  const previous = text.textContent;
  if (previous === value) return;
  text.textContent = value;
  while (node.childElementCount > value.length + 1) node.lastChild.remove();
  for (let i = 0; i < value.length; i++) {
    if (previous[i] === value[i]) continue;
    let image = node.children[i + 1];
    if (!image) {
      image = new Image();
      image.alt = "";
      node.append(image);
    }
    image.src = glyph(node.id === "combo", value[i]);
  }
}

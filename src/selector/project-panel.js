import "./project-panel.css";
import {
  Activity,
  Bot,
  Camera,
  CircuitBoard,
  Cpu,
  ExternalLink,
  FolderOpen,
  KeyRound,
  Keyboard,
  Maximize2,
  Minimize2,
  Star,
  Telescope,
  Zap,
  X,
  createElement,
} from "lucide";

function projectIcon(title) {
  if (/camera/i.test(title)) return Camera;
  if (/wireless/i.test(title)) return Zap;
  if (/stargazer/i.test(title)) return Telescope;
  if (/mepad/i.test(title)) return Keyboard;
  if (/biped|robot|toby/i.test(title)) return Bot;
  if (/ecg|heart/i.test(title)) return Activity;
  if (/locker|lock/i.test(title)) return KeyRound;
  if (/board|pcb/i.test(title)) return CircuitBoard;
  return Cpu;
}

export function openProjectPanel({
  title,
  category,
  field,
  tag,
  url,
  summary,
  sections = [],
  tools = [],
  facts = [],
  image,
  favorite,
  onFavorite,
  motion = true,
}) {
  if (document.getElementById("project-panel")) return;
  const panel = document.createElement("dialog");
  panel.id = "project-panel";
  const reduced = () =>
    !motion ||
    document.body.classList.contains("motion-off") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel.classList.toggle("pp-static", reduced());
  panel.setAttribute("aria-labelledby", "project-title");
  const add = (parent, name, className, text) => {
    const el = document.createElement(name);
    if (className) el.className = className;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  };
  function icon(button, glyph, label) {
    button.title = label;
    button.setAttribute("aria-label", label);
    button.replaceChildren(createElement(glyph));
  }

  const top = add(panel, "div", "pp-top", "project info");
  top.prepend(createElement(FolderOpen));
  const close = add(top, "button", "pp-control");
  icon(close, X, "Close project");
  close.autofocus = true;

  const tabs = add(panel, "div", "pp-tabs");
  const info = add(tabs, "button", "pp-tab", "info");
  const details = add(tabs, "button", "pp-tab", "details");
  details.hidden = !sections.length;
  if (onFavorite) {
    const save = add(tabs, "button", "pp-control");
    function refresh(saved) {
      icon(save, Star, saved ? "Remove from favorites" : "Add to favorites");
      save.setAttribute("aria-pressed", String(saved));
    }
    refresh(favorite);
    save.onclick = () => refresh(onFavorite());
  }
  const external = (parent, label) => {
    const link = add(parent, "a", "pp-link", label);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(createElement(ExternalLink));
    return link;
  };
  if (url) external(tabs, "ruiqian.dev");

  const banner = add(panel, "div", "pp-banner");
  banner.append(createElement(projectIcon(title)));
  if (image) {
    const img = add(banner, "img");
    img.alt = title;
    const expand = add(banner, "button", "pp-control");
    icon(expand, Maximize2, "View full image");
    expand.onclick = () => {
      const full = banner.classList.toggle("pp-full");
      icon(
        expand,
        full ? Minimize2 : Maximize2,
        full ? "Crop image" : "View full image",
      );
    };
    img.onload = () => {
      if (
        img.naturalWidth / img.naturalHeight < 1.15 ||
        /wireless|toby|stargazer|biped/i.test(title)
      ) {
        banner.classList.add("pp-fit");
        const backdrop = img.cloneNode();
        backdrop.alt = "";
        backdrop.className = "pp-blur";
        img.before(backdrop);
      }
    };
    img.onerror = () => {
      img.remove();
      expand.remove();
    };
    img.src = image;
  }
  const identity = add(panel, "div", "pp-identity");
  add(identity, "div", "pp-avatar").append(createElement(projectIcon(title)));
  const name = add(identity, "div");
  const heading = add(name, "h2");
  heading.id = "project-title";
  if (url) external(heading, title);
  else heading.textContent = title;
  add(
    name,
    "div",
    "pp-category",
    [field ?? category, tag?.split(" · ")[0]].filter(Boolean).join(" · "),
  );

  const overview = add(panel, "div", "pp-overview");
  const intro = add(overview, "div", "pp-intro");
  add(intro, "p", "", summary);
  if (tools.length) {
    const tags = add(intro, "ul");
    for (const tool of tools) add(tags, "li", "", tool);
  }
  if (facts.length) {
    const specs = add(overview, "dl");
    for (const [label, value] of facts) {
      add(specs, "dt", "", label);
      add(specs, "dd", "", String(value));
    }
  }
  const article = add(panel, "article");
  for (const [label, text] of sections) {
    add(article, "h3", "", label);
    add(article, "p", "", text);
  }
  if (url) external(article, "View on ruiqian.dev");

  const detailsOffset = () => article.offsetTop - top.offsetHeight - tabs.offsetHeight;
  function updateTabs() {
    const atDetails =
      sections.length &&
      panel.scrollTop > 0 &&
      (detailsOffset() - panel.scrollTop <= 4 ||
        panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2);
    info.classList.toggle("selected", !atDetails);
    details.classList.toggle("selected", !!atDetails);
  }
  panel.onscroll = updateTabs;
  const jump = (top) =>
    panel.scrollTo({ top, behavior: reduced() ? "instant" : "smooth" });
  info.onclick = () => jump(0);
  details.onclick = () => jump(detailsOffset());
  function dismiss() {
    if (panel.classList.contains("pp-exit")) return;
    panel.classList.add("pp-exit");
    const slide = panel
      .getAnimations()
      .find((a) => a.animationName === "pp-dismiss");
    if (slide)
      slide.finished.then(
        () => panel.close(),
        () => panel.close(),
      );
    else panel.close();
  }
  close.onclick = dismiss;
  panel.oncancel = (event) => {
    event.preventDefault();
    dismiss();
  };
  panel.onclick = (event) => {
    if (event.target !== panel) return;
    const bounds = panel.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top
    )
      dismiss();
  };
  panel.onkeydown = panel.onwheel = (event) => event.stopPropagation();
  panel.onclose = () => panel.remove();
  document.body.append(panel);
  panel.showModal();
  updateTabs();
}

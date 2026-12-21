_Historical: reference and art notes for the earlier "rui!" site, written 17 December 2026. Links point to the current file locations._

# rui! reference and art notes

## Screenshot index

The owner supplied ten desktop screenshots in chat. The IDs below are the first eight characters after `codex-clipboard-` in the attachment filenames. The originals are temporary attachments. This repository contains the adapted artwork.

| Reference | What to study |
| --- | --- |
| Opening screen · `c16af8af` | At 1920 × 1080 the disc is about 660 px across, centered in the viewport. Its white rim is about 5% of the diameter. Translucent bars radiate outside the rim. A pink gradient and fine outlined triangles sit behind the rounded white lettering. |
| Menu · `41197f4d`, hover · `b2dcad5a` | A 56 px dark toolbar appears. The disc shrinks to about 315 px and moves to 34% of the viewport width. A full-width charcoal strip about 135 px tall passes behind it. The active tile widens and shifts its neighbors. Icons and labels stay upright inside slanted tiles. |
| Seam detail · `c8c32d45` | Gray Settings and violet Play meet under the disc. Check both curved edges for exposed dark slivers during hover and resizing. |
| Play submenu · `70d12e09` | Repeated purple tiles illustrate a deeper navigation level. The snowy shrine is an alternate backdrop. |
| Selection · `ef978767` | Dark translucent detail area on the left, search and stacked choices on the right, selected row extending farther left, Back at bottom left, cropped disc at bottom right. |
| Settings · `83dc040f` | Left drawer below toolbar, narrow category rail, wider searchable controls, dimmed scene behind. |
| Profile · `4ed08035`, music · `0cfe2336`, notifications · `96c7249e` | Upper-right panels anchored below the toolbar. Active toolbar button turns crimson. Profile and transport panels are compact. Notifications extend down the right edge. |

## Owner decisions

- Use **rui!** lettering and omit the Santa hat on the disc. Start with the centered disc alone over the illustration. First click shrinks it and slides it left to reveal the menu.
- Keep Settings on the left. The four colored buttons read **play**, **support**, **browse**, **exit** in that order. Clicking Play or the revealed disc opens project selection directly. Skip the purple submenu.
- Use the song selection layout for **projects**. Back moves the selector right while the colored menu enters from the left. Keep the toolbar and background stationary.
- Music is **on hold**. The most recent request favored top-bar controls, no bottom preview, adjustable volume, and the first ten playlist entries. Revisit playback constraints before any further music work.

## Current project assets and choices

| Source | Use |
| --- | --- |
| [winter.png](../src/assets/winter.png) | Generated adaptation of the opening screenshot. Pink-haired character on the left, open snow at center, illuminated tree and gifts on the right. The avatar and profile banner use crops of this same image. |
| [style.css](../src/styles/style.css), [index.html](../index.html), [main.js](../src/ui/main.js) | CSS disc, inline SVG triangle pattern, canvas bars and snow. Local Comfortaa and Fredoka fonts at weight 600. Lucide icons. Current tile fills are violet `#6846ce`, amber `#f2a800`, lime `#a4c600`, pink `#ed328f`. |
| [pages.js](../src/ui/pages.js) | Portfolio content. Support currently leads to contact, Browse to the directory, Exit to the intro. These destinations are implementation choices. |

All screenshot measurements are approximate desktop proportions. For mobile reviews, prioritize unobstructed controls, readable labels and a clear selected project. Seasonal banners, ranking data, FPS counters and third-party overlays are incidental to the screenshots.

## Live osu! inspection · December 17, 2026

Observed at 1920 × 1080. The opening disc was centered near (960, 540). Immediately after a click its pink face flashed lighter while the white rim remained bright. The disc began shrinking and moving left before the full menu appeared.

In the open menu, the disc measured about 315 px across at (653, 568). A 56 px toolbar left the 134 px ribbon centered in the remaining height. The illustration dimmed. With the pointer over Play, its violet area expanded and the icon appeared higher than the neighboring icons. The labels retained a common baseline. The moving light spots and different background art suggest that the geometry matters more than a particular seasonal scene.

These are observations from individual frames. Timing was not measured. Keep the site's hat-free rui! disc and project-focused navigation.

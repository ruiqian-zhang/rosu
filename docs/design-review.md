_Historical: a review of the earlier "rui!" site, written 17 December 2026. File names and behaviour have changed since._

# Design review · rui!

Reviewed December 17, 2026. This is a source review of `index.html`, `style.css` and `main.js` against the supplied screenshots and later instructions. The checks below still need a fresh browser run.

## What to preserve

The opening screen gives the illustration and centered pink disc the whole viewport. Keep the white rim, radial bars and hat-free lettering. The first click shrinks and moves the disc left. Settings and Play meet underneath it. The next click on the disc and a click on Play lead to the same project selector. Keep the full-width angled strip, the selected project row extending left, and the coordinated return swipe.

## Priorities

1. **High · Clear stale project details when a filter has no matches.** In `main.js`, `updateProject()` retains the last project when the results are empty. A visitor can still open or favorite a project missing from the list. Show one empty state with a clear-filters action. Disable View project, the heart, Random and the corner disc until results return. Test with an unmatched search and by removing the last favorite.
2. **High · Improve menu legibility.** White text against the normal tile fills in `style.css` measures approximately 6.26:1 for Play, 2.02:1 for Support, 1.97:1 for Browse and 3.85:1 for Exit. The hover brightness further lightens the fills. Preserve the four hues. Try dark lettering and icons on amber and lime, and deepen pink behind white lettering. Check 4.5:1 for normal text and 3:1 for icons in normal, hover and focus states.
3. **Medium · Make the project rows communicate selection.** Every row shows the same chevron even though clicking a selected row opens it and clicking another row selects it. Give the active row a distinct Open affordance and show a selection indicator on the others. Keep the separate View project action. Verify mouse, touch and keyboard all reach the same detail.
4. **Medium · Respect the animation switch across screens.** The Back swipe and canvas honor the saved animation setting. The disc, ribbon and panel transitions still rely on CSS. Apply the preference to those transitions and the category scroll too. Preserve immediate state changes when either system or site motion is reduced.

## Acceptance checks

| View | Check |
| --- | --- |
| Desktop · 1920×1080 and 1280×720 | Open on the disc alone. Reveal the strip. Check the angled seam behind the disc, then hover each tile without clipping Exit. Check Play and disc entry separately. |
| Selector · desktop and mobile | Search, sort, favorite and open the longest project title. Close details, then use Back and Escape separately. The selector should travel right as the menu enters from the left in the same 440 ms. Keep the toolbar fixed and restore focus to the disc. |
| Mobile · 390×844 and 320×568 | Keep the disc above the four readable buttons, with Settings reachable from the toolbar. Check that the rightmost toolbar icon, project actions and panel close buttons fit. Test the search keyboard and clear action. |
| Landscape · 844×390 | Check that the compact strip and project controls remain tappable and that project rows scroll without losing Back. |
| Panels and keyboard | Check the settings drawer on the left and profile and notifications on the right. Tab through visible controls, dismiss with Escape, and verify the first Escape closes only the top layer. |

## Evidence and scope

The images in `output/playwright/` predate the latest source edits. `intro.png` and `project-mobile.png` are useful composition references. Earlier menu captures have obsolete controls, and `yt.png` shows an older bottom player. Capture fresh views before treating any of these as a baseline. Music is on hold at the user's request.

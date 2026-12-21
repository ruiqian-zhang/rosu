_Historical: live osu! song-select measurements taken 17 December 2026, used to build the selector._

# Song selection and its project counterpart

Live osu! on Windows, 17 December 2026. Measurements are approximate pixels at 1920 × 1080. The comparison image is the owner's fifth screenshot, attachment prefix `ef978767`.

## The center stays fixed

Two different selections settled with their active difficulty centered at **(left edge 1080, center height 568)**. That height is halfway from the toolbar's bottom to the viewport's bottom. Centering in the gap between the search filters and bottom actions would put the selected row roughly 54 px too low.

| Surface | Live measurements and cues |
| --- | --- |
| Toolbar | Full width, y 0–56. |
| Summary | Left edge flush. Right edge slopes from x 933 at y 56 to x 875 at y 326. Title, artist, compact metrics, highlighted difficulty, then two clusters of short horizontal gauges. Text stays upright. |
| Left detail | Tabs at y 336–375, active label underlined in cyan. The first ranking starts at x 74 and y 386. Each successive row starts about 14 px farther left and 72 px lower. Translucent dark surfaces keep the illustration visible. |
| Search | Upper right, x 1030–1919 and y 63–134. Small yellow result count below the query. The rating strip occupies y 142–181 and sort, group and collection controls y 189–229. The list slides underneath. |
| Song banner | Horizontal image crop with dark shading behind title, artist and compact colored metadata. Approximately 92 px tall. The selected group header reaches x 1062, with a 25 px white tab, chevron and fine cyan outline. |
| Difficulty | Height 60 px with a 4 px gap. Left strip about 18 px wide with a ring marker. Two lines of text, saturated badge, subdued triangular outlines. The active row is lighter with an illuminated edge and keeps the same pitch as its neighbors. |
| Bottom controls | Dark strip from y 1013, overlapping the list. Pink Back button x 22–350, y 998–1063. Tall slanted action buttons begin near x 400. The large pink disc extends beyond the bottom and right edges. |

## Movement and hierarchy

- The right edge of each row runs offscreen. The left edges trace a shallow curve. At distances of one through five difficulty rows from center, observed x positions were 1182, 1186, 1192, 1202 and 1214. A useful approximation at this resolution is `x = 1180 + 0.00033 × (centerY - 568)²`. Subtract 100 px for the selected difficulty. Scale the coordinates for other viewports.
- A one-difficulty song showed its expanded banner immediately above the selection at y 438–534. A second song showed seven child rows. The sixth was active and the group header had gone behind the filter area. The former song collapsed back into a single banner below. The artwork, summary and ranking changed with the song.
- Faint triangle outlines shifted between stills while row text and positions stayed fixed. The pointer over an inactive child did not displace the selected row. The captures did not establish exact transition timing, wheel behavior or keyboard bindings. A test click and Up did not produce a confirmed selection change. No gameplay was started.
- Screenshot 5 has the same active row position and dense stack. Its long group largely conceals the illustrated song banners visible in the live app.

## Website review

The site's `#library` already separates the summary and metrics, query and match count, sort and group controls, project list and bottom actions. Preserve that split. Use the active row's vertical anchor and horizontal extension to communicate selection. Allow extra scroll room before the first and after the last project so a short list can still center both endpoints.

Keep project information on the left. Use the site's project categories, dates, tools and descriptions in place of game scores and difficulty stars. Adapt the banner and child hierarchy only where a project has meaningful subsections. Keep the existing artwork, hat-free rui! disc, direct menu-to-project route and owner-requested Back transition. On narrow screens, prioritize a readable preview and accessible controls over reproducing the desktop arc.

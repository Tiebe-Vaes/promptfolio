# Promptfolio recap visual plan

## Which examples are worth borrowing from?

### Takeaway

Make one recognizable, immediately readable image the payoff. Make customization optional and put delivery actions beside the finished PNG.

### Cited findings

- Claude Code Wrapped is the closest product comparison. Its home page goes straight from promise to install, run, and share. The plugin analyzes local sessions and promotes cards about usage and coding archetypes. Its public page documents the flow and features. [Claude Code Wrapped](https://ccwrapped.com/)
- Another close comparison, Sessions Wrapped, documents direct image save and copy, 1200 × 630 timeline and 1080 × 1920 story images, an itemized receipt treatment, and source attribution in exported pictures. These are documented capabilities. [Sessions Wrapped README](https://github.com/nicknisi/sessions#wrapped)
- GitHub Unwrapped is the strongest developer-specific example with reported results. Designer Isabell Fink reports **over 120,000 video renders** after the December 2023 launch, **over 3,000 developers sharing on LinkedIn and X**, and **25% more rendered videos than the previous year**. Her case study describes difficulty sharing the previous year and the introduction of more accessible links and posting instructions. These are project-reported counts and a year-over-year comparison across the project. [Isabell Fink’s GitHub Unwrapped case study](https://www.isabellfink.com/github) · [Remotion source repository](https://github.com/remotion-dev/github-unwrapped)
- Duolingo describes condensing the key stats into an image people could read without scrolling through the recap. Its 2022 retrospective reports that millions of users share its Year-in-Review cards, without an exact count or campaign denominator. [Duolingo’s original design rationale](https://blog.duolingo.com/duolingo-2020-year-in-review/) · [Duolingo’s 2022 retrospective](https://blog.duolingo.com/year-in-review-behind-the-scenes/)
- Spotify’s 2025 Wrapped put a share action beside the data stories. Its campaign used a reduced palette, assertive imagery, and a distinct annual identity. Its Q4 earnings newsroom reported **more than 300 million engaged users** and **more than 630 million social shares globally in 56 languages** by the end of the campaign. Those are campaign-wide totals, and the shares are events. [Spotify sharing experience](https://newsroom.spotify.com/2025-12-03/2025-wrapped-user-experience/) · [Spotify art direction](https://newsroom.spotify.com/2025-12-03/wrapped-marketing-campaign/) · [Spotify Q4 2025 results](https://newsroom.spotify.com/2026-02-10/spotify-q4-2025-earnings/)
- WakaTime pairs an annual personalized developer report with separate aggregate trends. Its 2025 post reports **more than 500,000 developers** and **61 million programming hours** tracked by plugins in 2025. Those figures describe the underlying activity dataset. [WakaTime 2025 Wrapped](https://wakatime.com/blog/70-wakatime-2025-wrapped)

### Inferences and gaps

- Transfer four patterns: a short default path, one glanceable fact, a visual style that survives export, and a plainly visible file action. The figures above cannot isolate the effect of a layout, palette, or export control. Promptfolio needs its own tests of readability and completion.

## What should change in the PNG?

### Takeaway

Use a data-driven hero and progressively add detail below it. Give each style one signature device, with the same reading order and metric definitions throughout.

### Cited findings from the mockup

- The current SVG repeats a white Arial layout and a large 9.4B hero across all three tiers. Supporting metrics sit in mostly uniform rows, and the chart is sandwiched between the rows. The Delivery preview squeezes the entire Standard card into a thumbnail where the rows are barely visible. [Current flow and card mockups](<C:/Users/tiebe/.codex/visualizations/2026/11/27/01a21d89-a50f-7e41-ac53-e5924d4a4a58/promptfolio-figma-screens.svg>)
- The older Clean card gives the hero strong typography but pushes secondary stats low. Receipt has recognizable paper and serration, with a dense decorative barcode. Terminal has recognizable shell framing, with extensive empty space below short content. Trading leads with pixel art and includes a level and rarity before you reach the measured information. The separate Ocean stats composition demonstrates a strong color block for the token value and a clear chart, with several nested panels and excess space below attribution. [Original style overview](<C:/Users/tiebe/.codex/visualizations/2026/11/27/01a21d89-a50f-7e41-ac53-e5924d4a4a58/style-review/styles-overview.png>) · [Ocean stats composition](<C:/Users/tiebe/.codex/visualizations/2026/11/27/01a21d89-a50f-7e41-ac53-e5924d4a4a58/combined-ocean-stats.png>)

### Proposed layout

Use a single canvas per export, with “Claude Code 2026,” the stat hero, the tier’s supporting metrics, and the footer `github.com/Tiebe-Vaes/promptfolio`. Keep the headline paired with its label, use tabular digits, and give the footer dedicated padding and readable contrast. In the sample, the 9.4B value should be the largest type by a factor of roughly three over supporting values. Ship local typefaces and use fewer borders. Use portrait for the initial composition because that is the existing default.

| Tier | Exact sample metrics | Placement |
|---|---|---|
| Minimal · 5 | Total tokens **9.4B**, Active days **209**, Tokens written **41.2M**, Sessions **524**, Prompts **1,204** | Hero and unit first, four supporting values in a 2×2 grid; footer closes the image. Tighten vertical spacing or enlarge the primary composition for the selected format. |
| Standard · 9 | Minimal plus Favorite model **Opus 5.5 · 84%**, Monthly activity, Longest streak **11 days**, Estimated API cost **$3,912** | Preserve the base grid. Add a single chart across the portrait composition and a strip for model, streak, and cost. Keep “Estimated API cost” beside its value to distinguish the estimate from an invoice. |
| Max · 13 | Standard plus Files edited **1,032**, Top languages **Python · TypeScript · SQL**, Skills / agents / hooks **4 / 2 / 3**, Commits **455** | Preserve the charts and core hierarchy, then add a compact two-column bottom block. Give the language value room to wrap. Keep skills, agents, and hooks as one labeled metric and identify counts that reflect current configuration if appropriate. |

For the chart, preserve chronological order and true zero-based heights, label the quantity measured, and fit month labels to the format. Mark the peak with an accent and a text label when available. Add a compact recorded-window note when coverage is partial. Differentiate a known zero from a period lacking records. If a metric is unavailable, use a truthful short placeholder or the existing documented omission behavior after confirming it; no estimated value should appear as a measured one. The tiers describe the 5/9/13 intended slots and the fixture verifies their exact contents. [Tier baselines and sample values](<C:/Users/tiebe/.codex/visualizations/2026/11/27/01a21d89-a50f-7e41-ac53-e5924d4a4a58/promptfolio-figma-screens.svg>)

| Style | Keep | Change |
|---|---|---|
| Clean | White or lightly tinted surface and confident large type | Make the token hero one accent block or a single accented typographic composition. Use open whitespace for the grid and chart. |
| Receipt | Paper silhouette, monospace figures, and tear edge | Use a flat sheet to protect feed legibility. Put the initial total up top, use dotted rules selectively, and reclaim decorative barcode space for the chart or the footer. |
| Terminal | Shell window, prompt motif, and mono layout | Put the headline in output scale, keep the window chrome compact, and move secondary values into tight columns. Use a single high-contrast accent and reserve enough width for labels and longer values. |
| Trading | Thick collectible frame and one visual inset | Use the hero as the subject of the inset, then put the stats below. Replace decorative level, rarity, and deck numbering with the year or measured token value. Keep any emblem secondary. |

Use bespoke layouts for each aspect ratio. Portrait stacks the hero, supporting grid, chart, and footer. Square uses a shorter hero and tighter support blocks. Wide uses a two-column composition with metrics at left and chart plus extra details at right, collapsing the chart column naturally on Minimal. Keep the footer in a labeled safe area across formats. The existing Portrait / Square / Wide choices map to 1080 × 1920, 1080 × 1080, and 1200 × 675 in the renderer; use those intended export widths when sizing each template. [Current aspect ratio definitions](<C:/Users/tiebe/dev/Claude-wrapped/src/render/shell.ts>)

### Gaps

- The SVG defines the visible choices and sample values. The report does not establish coverage or exact calculation rules for all thirteen metrics. Resolve those from the local stats model before locking copy and fixtures. The proposed layouts remain untested.

## How should people generate and receive it?

### Takeaway

Keep the default route to a single decision. Use an honest preview and make opening the actual file the obvious next action.

### Proposed flow

| Step | Current design | Proposed change |
|---|---|---|
| Start | Two actions under prose describing Portrait, Standard, Clean, and Ocean. | Lead with “Make my recap.” Keep “Customize” secondary, with one compact settings summary. Provide a real-size sample link or thumbnail only if it can be labeled as a sample and produced without slowing the default path. State local processing only if verified. |
| Customize | Four slash-separated lists. | Keep **Minimal / Standard / Max**, **Clean / Receipt / Terminal / Trading**, **Ocean / Ink / Forest / Sunset / Grape**, and **Portrait / Square / Wide**. Show 5, 9, or 13 stats alongside the tier when all are available. In an interactive UI, use labeled radio groups, miniature style examples and labeled swatches, and a single updating preview. Keep selection state when returning from Delivery. In a text-only interface, use numbered choices and show the selected summary without mimicking controls the host cannot render. |
| Delivery | Small image, filename, “Open output folder,” and two separate share text lines. | Show the real PNG with `promptfolio-2026.png`, chosen settings and pixel dimensions. Lead with “Open PNG” when supported and keep “Open output folder” or a directly usable absolute path for local workflows. Keep the optional caption and repo URL together as one copyable block. Offer a retry or clear empty state when the render has failed. Announce completion only after the PNG exists. |

[Current Start, Customize, and Delivery screens](<C:/Users/tiebe/.codex/visualizations/2026/11/27/01a21d89-a50f-7e41-ac53-e5924d4a4a58/promptfolio-figma-screens.svg>)

### Validation and order

1. Prototype Clean / Ocean / Standard / Portrait on the same sample data as the SVG. Compare before and after at native resolution, a 360-pixel feed width, and a roughly 240-pixel thumbnail. At thumbnail size expect the year and hero to be legible. At feed size read labels and attribution without zoom. Ask five Claude Code users to identify what the hero measures, read a supporting value and find the PNG, with a starting target of four successful users per task. Treat the sample as formative.
2. Check Minimal and Max across all three formats before refining Receipt, Terminal, and Trading. Render the **36 style × tier × format** combinations using the default palette. Then check **five palettes across four styles** on the dense Max Wide case for label and footer contrast. Inspect sparse data, partial months, all-zero versus unavailable values, unusually large totals, long model/language labels, mixed-language text, and estimates. Verify no clipping or overlap and one footer on every image. As a working target for labels, start at 36–42 source px per 1080 px wide canvas and adjust with actual feed previews.
3. Verify the original data fixture yields the exact cumulative 5/9/13 slots, PNG pixel dimensions match the chosen format, and the standard flow returns exactly one PNG. Compare preview versus output, verify footer exactness and sharing text, and run the start, customization, retry, and delivery paths through the interface people actually use. Test no-data and failed render behavior. If a visual control surface is implemented, check keyboard order, visible focus, and narrow layouts. Record completions and time-to-file from the test, while keeping any public share behavior a separate, opt-in research question.

### Gaps

- Delivery actions depend on host and operating-system support. Verify those interactions and available fallbacks in the actual plugin entry point. No external benchmark provides a reliable Promptfolio sharing target.


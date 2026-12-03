---
name: promptfolio
description: Build a shareable Claude Code year recap from local activity as one branded PNG.
---

Use the current year unless the user names another. For a direct recap request, use portrait, Ocean, and the default stats. For a bare /promptfolio, offer “Make my recap” (one portrait PNG) or “Customize”. Apply preferences already given.

For customization, collect the remaining choices together in one message. Format is Portrait (story), Square or Wide. Colors are Ocean, Ink, Forest, Sunset and Grape. Stats, up to 13, grouped by section (id in brackets):
- Tokens: tokens recorded (tokens, shown big), written (written), top model (topModel), est. API value (apiValue), est. energy (energy)
- Year in numbers: sessions (sessions), active days (activeDays), prompts (prompts), slash commands (slashCommands), pleases and thanks (politeness), tool calls (toolCalls), commits (commits), files edited (filesEdited), web searches (webSearches), subagent sessions (subagents)
- Toolkit: top tool (topTool), top language (topLanguage), languages (languages), skills (skills), agents (agents), hooks (hooks), plugins (plugins)
- Growth: messages-by-month bars (months), messages (messages), busiest month (busiestMonth), busiest day (busiestDay), longest streak (streak), longest break (gap), late-night sessions (lateNight)

Without a stat choice the default is tokens, written, topModel, sessions, activeDays, skills, agents, hooks, months; then pass --sections instead of --stats to keep only some sections of that default.

Tell the user which stats and format will go in their single promptfolio-<year>.png. Run the bundled command once, replacing <skill> with the absolute directory containing this file. Node 18.3+ and an installed Chromium browser are required.

```
node "<skill>/scripts/recap.mjs" --year <year> --format <story|square|wide> --palette <ocean|ink|forest|sunset|grape> --stats <comma-separated stat ids>
```

On failure, relay the error and its recovery step. On success read the small JSON result. Display the image from imagePath, open and link folderPath (Invoke-Item -LiteralPath on Windows, open on macOS, xdg-open on Linux), and show caption verbatim. If shownStats omits a requested stat, name it and say there was no data for it, in one line. End there.

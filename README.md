# Promptfolio

Turn your local Claude Code activity into one shareable PNG. The Clean layout uses Archivo numerals, ruled stat rows and a GitHub footer.

## Install

```sh
claude plugin marketplace add Tiebe-Vaes/promptfolio
claude plugin install promptfolio@promptfolio
```

Alternatively run `npx skills add Tiebe-Vaes/promptfolio`. Rendering requires Node 18.3+ and a Chromium browser such as Edge, Chrome or Brave.

## Make a recap

Run `/promptfolio` and choose **Make my recap** for an Ocean portrait with the default stats. Choose **Customize** to pick portrait, square or wide, a fixed color (Ocean, Forest, Ink, Grape or Sunset), and up to 13 of about 30 stats, from commits and API value to your longest streak. You can also ask directly, for example “Make a square Forest recap with tokens, commits and my longest streak for 2026.”

The card can include recorded tokens and top model, sessions and active days, counts of configured skills, agents and hooks, and monthly message totals. Sections appear when the local sources contain enough data. Recorded dates reflect the available logs.

The skill shows the image, opens its folder and gives you one caption to copy. Each run writes one `promptfolio-<year>.png` into a dedicated folder in your current directory. Repeat exports use numbered folders.

## Local data

The script reads summaries, history, transcripts and configuration under `~/.claude` (override with `CLAUDE_CONFIG_DIR`). It computes statistics and renders locally. The assistant receives the image location, selected stats and share line. Project names, branches and chat content stay off the card.

## Development

Use Node 22.12+ and run `npm install`, `npm run build`, `npm run typecheck` and `npm test`. The shipped bundles have no package dependencies.

[MIT license](https://github.com/Tiebe-Vaes/promptfolio/blob/main/LICENSE)

// Built from src/cli by esbuild. Do not edit; run `npm run build`.

// src/cli/recap.ts
import fs6 from "node:fs";
import os2 from "node:os";
import path8 from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// src/buildStats.ts
import path4 from "node:path";

// src/jsonl.ts
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
async function* readJsonl(file, counter = { bad: 0 }) {
  let input;
  if (typeof file === "string") {
    if (!fs.existsSync(file)) return;
    input = fs.createReadStream(file, { encoding: "utf8" });
  } else {
    input = file;
  }
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  try {
    for await (const line of rl) {
      if (!line.trim()) continue;
      try {
        yield JSON.parse(line);
      } catch {
        counter.bad++;
      }
    }
  } finally {
    rl.close();
    if ("destroy" in input && typeof input.destroy === "function") input.destroy();
  }
}
async function findTranscripts(projectsDir) {
  const out = [];
  async function walk(dir) {
    let entries2;
    try {
      entries2 = await fs.promises.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries2) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.isFile() && e.name.endsWith(".jsonl")) out.push(p);
    }
  }
  await walk(projectsDir);
  return out;
}

// src/equivalents.ts
var GOOGLE_SOURCE = "https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference";
var GLASS_ML = 250;
var EQUIVALENTS = [
  {
    id: "energy",
    label: "Energy, estimate based on Google's published per-prompt Gemini figure",
    perPrompt: 0.24,
    unit: "Wh",
    provider: "Google",
    sourceUrl: GOOGLE_SOURCE
  },
  {
    id: "water",
    label: "Water, estimate based on Google's published per-prompt Gemini figure",
    perPrompt: 0.26 / GLASS_ML,
    unit: "glasses of water (250 mL)",
    provider: "Google",
    sourceUrl: GOOGLE_SOURCE
  }
];
function computeEquivalents(prompts) {
  return EQUIVALENTS.map((e) => ({ id: e.id, value: prompts * e.perPrompt, unit: e.unit, label: e.label, sourceUrl: e.sourceUrl }));
}

// src/text.ts
var POLITE_WORDS = [
  "please",
  "pls",
  "thanks",
  "thank you",
  "thx",
  "sorry",
  "alsjeblieft",
  "aub",
  "bedankt",
  "dankje",
  "dank je",
  "merci"
];
var CORRECTION_PHRASES = [
  "no wait",
  "wait",
  "actually",
  "that's wrong",
  "undo",
  "revert",
  "not what i",
  "nee",
  "wacht",
  "klopt niet",
  "fout",
  "terugdraaien"
];
var NL = new Set("de het een ik je niet wat maar ook nog dat voor is dit zijn kan moet".split(" "));
var EN = new Set("the and is you not what but this that for are can should with".split(" "));
function classifyLanguage(text) {
  let nl = 0;
  let en = 0;
  for (const w of text.toLowerCase().split(/[^\p{L}']+/u)) {
    if (NL.has(w)) nl++;
    if (EN.has(w)) en++;
  }
  if (Math.max(nl, en) < 2 || nl === en) return "other";
  return nl > en ? "nl" : "en";
}
var escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var patternCache = /* @__PURE__ */ new Map();
function countMatches(text, words) {
  let re = patternCache.get(words);
  if (!re) {
    re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(escape).join("|")})(?![\\p{L}\\p{N}])`, "giu");
    patternCache.set(words, re);
  }
  return text.match(re)?.length ?? 0;
}
var TEST_RUNNER_RE = /\b(?:vitest|jest|pytest|phpunit|rspec)\b|\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?test\b|(?:\bmvn|\.\/mvnw)\s+(?:-\S+\s+)*test\b|(?:\bgradle|\.\/gradlew)\s+(?:-\S+\s+)*test\b|\b(?:go|cargo|dotnet)\s+test\b/;
var GIT_COMMIT_RE = /\bgit\s+commit\b/;

// src/time.ts
var formatters = /* @__PURE__ */ new Map();
function parts(ts, tz) {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23"
    });
    formatters.set(tz, f);
  }
  const out = {};
  for (const p of f.formatToParts(new Date(ts))) out[p.type] = p.value;
  return out;
}
function localDate(ts, tz) {
  const p = parts(ts, tz);
  return `${p.year}-${p.month}-${p.day}`;
}
function localHour(ts, tz) {
  return Number(parts(ts, tz).hour);
}
function localMonth(ts, tz) {
  return localDate(ts, tz).slice(0, 7);
}

// src/sources/history.ts
var MAX_TIME = 864e13;
var isValidTime = (v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= MAX_TIME;
async function readHistory(file, opts) {
  const h = {
    from: null,
    prompts: 0,
    slashCommands: 0,
    politeness: 0,
    corrections: 0,
    languages: { en: 0, nl: 0, other: 0 },
    hourCounts: Array(24).fill(0),
    sessions: 0,
    lateNightSessions: 0,
    projects: {},
    byMonth: []
  };
  const firstBySession = /* @__PURE__ */ new Map();
  const months = /* @__PURE__ */ new Map();
  const year = String(opts.year);
  for await (const row2 of readJsonl(file)) {
    const r = row2;
    if (typeof r.display !== "string" || !isValidTime(r.timestamp)) continue;
    const date = localDate(r.timestamp, opts.tz);
    if (!date.startsWith(year)) continue;
    if (typeof r.sessionId === "string") {
      const prev = firstBySession.get(r.sessionId);
      if (prev === void 0 || r.timestamp < prev) firstBySession.set(r.sessionId, r.timestamp);
    }
    if (r.display.trimStart().startsWith("/")) {
      h.slashCommands++;
      continue;
    }
    if (!h.from || date < h.from) h.from = date;
    h.prompts++;
    const corrections = countMatches(r.display, CORRECTION_PHRASES);
    h.politeness += countMatches(r.display, POLITE_WORDS);
    h.corrections += corrections;
    h.languages[classifyLanguage(r.display)]++;
    h.hourCounts[localHour(r.timestamp, opts.tz)]++;
    if (typeof r.project === "string") h.projects[r.project] = (h.projects[r.project] ?? 0) + 1;
    const m = months.get(localMonth(r.timestamp, opts.tz)) ?? { prompts: 0, corrections: 0 };
    m.prompts++;
    m.corrections += corrections;
    months.set(localMonth(r.timestamp, opts.tz), m);
  }
  h.sessions = firstBySession.size;
  for (const ts of firstBySession.values()) if (localHour(ts, opts.tz) < 5) h.lateNightSessions++;
  h.byMonth = [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month2, v]) => ({ month: month2, ...v }));
  return h;
}

// src/sources/statsCache.ts
import fs2 from "node:fs";
var EMPTY = { through: null, daily: [], dailyTokens: [], firstSessionDate: null, longestSession: null, modelUsage: {} };
var num = (v) => typeof v === "number" && Number.isFinite(v) ? v : 0;
var str = (v) => typeof v === "string" ? v : null;
var arr = (v) => Array.isArray(v) ? v : [];
async function readStatsCache(file) {
  let raw;
  try {
    raw = JSON.parse(await fs2.promises.readFile(file, "utf8"));
  } catch {
    return { ...EMPTY };
  }
  if (!raw || typeof raw !== "object") return { ...EMPTY };
  const ls = raw.longestSession;
  const daily = arr(raw.dailyActivity).filter((d) => typeof d?.date === "string").map((d) => ({ date: d.date, messages: num(d.messageCount), sessions: num(d.sessionCount), toolCalls: num(d.toolCallCount) }));
  return {
    // Without lastComputedDate, the latest cached day is the best cutoff we have.
    through: str(raw.lastComputedDate) ?? (daily.map((d) => d.date).sort().at(-1) ?? null),
    daily,
    dailyTokens: arr(raw.dailyModelTokens).filter((d) => typeof d?.date === "string" && d.tokensByModel && typeof d.tokensByModel === "object").map((d) => ({ date: d.date, tokensByModel: d.tokensByModel })),
    firstSessionDate: str(raw.firstSessionDate),
    modelUsage: Object.fromEntries(Object.entries(raw.modelUsage && typeof raw.modelUsage === "object" ? raw.modelUsage : {}).filter(([, u]) => u && typeof u === "object").map(([m, u]) => [m, { input: num(u.inputTokens), output: num(u.outputTokens), cacheRead: num(u.cacheReadInputTokens), cacheCreation: num(u.cacheCreationInputTokens) }])),
    longestSession: ls && typeof ls === "object" ? { durationMs: num(ls.duration), messages: num(ls.messageCount), timestamp: str(ls.timestamp) ?? "" } : null
  };
}

// src/sources/tooling.ts
import fs3 from "node:fs";
import path2 from "node:path";
async function entries(dir) {
  try {
    return await fs3.promises.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}
async function readTooling(claudeDir) {
  let skills = 0;
  for (const e of await entries(path2.join(claudeDir, "skills"))) {
    if (e.isDirectory() && fs3.existsSync(path2.join(claudeDir, "skills", e.name, "SKILL.md"))) skills++;
  }
  const agents = (await entries(path2.join(claudeDir, "agents"))).filter((e) => e.isFile() && e.name.endsWith(".md")).length;
  let settings = {};
  try {
    settings = JSON.parse(await fs3.promises.readFile(path2.join(claudeDir, "settings.json"), "utf8")) ?? {};
  } catch {
  }
  let hooks = 0;
  if (settings.hooks && typeof settings.hooks === "object") {
    for (const groups of Object.values(settings.hooks)) {
      for (const g of Array.isArray(groups) ? groups : []) hooks += Array.isArray(g?.hooks) ? g.hooks.length : 0;
    }
  }
  const plugins = settings.enabledPlugins && typeof settings.enabledPlugins === "object" ? Object.values(settings.enabledPlugins).filter((v) => v === true).length : 0;
  const c = settings.cleanupPeriodDays;
  return { skills, agents, hooks, plugins, cleanupPeriodDays: typeof c === "number" && Number.isFinite(c) ? c : null };
}

// src/sources/transcripts.ts
import path3 from "node:path";
var IDLE_GAP_MS = 30 * 6e4;
function longestActiveMinutes(sorted) {
  let best = 0;
  let start = sorted[0];
  for (let i = 1; i <= sorted.length; i++) {
    if (i === sorted.length || sorted[i] - sorted[i - 1] > IDLE_GAP_MS) {
      best = Math.max(best, sorted[i - 1] - start);
      start = sorted[i];
    }
  }
  return Math.round(best / 6e4);
}
function toolLabel(name) {
  if (!name.startsWith("mcp__")) return name;
  const server = name.split("__")[1] ?? "";
  return !server || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(server) ? "mcp:connector" : `mcp:${server}`;
}
var EDIT_TOOLS = /* @__PURE__ */ new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
var num2 = (v) => typeof v === "number" && Number.isFinite(v) ? v : 0;
var bump = (o, k, by = 1) => {
  o[k] = (o[k] ?? 0) + by;
};
async function readTranscripts(files, opts) {
  const t2 = {
    from: null,
    to: null,
    daily: [],
    dailyTokens: [],
    dailyUsage: {},
    tokens: { input: 0, output: 0, cacheRead: 0, cacheCreation: 0, thinking: 0, byModel: {} },
    tools: { calls: 0, byName: {}, bash: 0, testRuns: 0, commits: 0, mcpCalls: 0, webSearches: 0 },
    denials: { userRejected: 0, automatic: 0, byTool: {} },
    permissionModes: {},
    effort: {},
    entrypoints: {},
    files: { edited: 0, byExtension: {} },
    sessions: { count: 0, subagentSessions: 0, longestMinutes: 0, compactions: 0, apiErrors: 0, hookErrors: 0 },
    projects: {}
  };
  const year = String(opts.year);
  const days2 = /* @__PURE__ */ new Map();
  const sessionTimes = /* @__PURE__ */ new Map();
  const sessionCwd = /* @__PURE__ */ new Map();
  const sessionEntry = /* @__PURE__ */ new Map();
  const sessionTitles = /* @__PURE__ */ new Map();
  const branches = /* @__PURE__ */ new Map();
  const edited = /* @__PURE__ */ new Set();
  const tokensByDate = /* @__PURE__ */ new Map();
  const day2 = (date) => {
    let d = days2.get(date);
    if (!d) days2.set(date, d = { messages: 0, toolCalls: 0 });
    return d;
  };
  for (const file of files) {
    const isSubagentFile = file.split(/[\\/]/).includes("subagents");
    if (isSubagentFile) t2.sessions.subagentSessions++;
    const toolNames = /* @__PURE__ */ new Map();
    const fileEffort = {};
    let fileInYear = false;
    for await (const row2 of readJsonl(file)) {
      const r = row2;
      if (!r || typeof r !== "object") continue;
      const sid = typeof r.sessionId === "string" ? r.sessionId : void 0;
      if (r.type === "custom-title" && typeof r.customTitle === "string" && sid) {
        if (!sessionTitles.has(sid)) sessionTitles.set(sid, /* @__PURE__ */ new Set());
        sessionTitles.get(sid).add(r.customTitle);
        continue;
      }
      if (r.type === "api-request-blob") {
        const effort = r.message?.output_config?.effort;
        if (typeof effort === "string") bump(fileEffort, effort);
        continue;
      }
      if (typeof r.timestamp !== "string") continue;
      const ts = Date.parse(r.timestamp);
      if (Number.isNaN(ts)) continue;
      const date = localDate(ts, opts.tz);
      if (!date.startsWith(year)) continue;
      const main2 = !isSubagentFile && r.isSidechain !== true;
      fileInYear = true;
      if (!t2.from || date < t2.from) t2.from = date;
      if (!t2.to || date > t2.to) t2.to = date;
      if (main2 && sid) {
        if (!sessionTimes.has(sid)) sessionTimes.set(sid, []);
        sessionTimes.get(sid).push(ts);
        if (typeof r.cwd === "string" && !sessionCwd.has(sid)) sessionCwd.set(sid, r.cwd);
        if (typeof r.entrypoint === "string" && !sessionEntry.has(sid)) sessionEntry.set(sid, r.entrypoint);
        if (typeof r.cwd === "string" && typeof r.gitBranch === "string" && r.gitBranch) {
          if (!branches.has(r.cwd)) branches.set(r.cwd, /* @__PURE__ */ new Set());
          branches.get(r.cwd).add(r.gitBranch);
        }
      }
      if (r.type === "system") {
        if (r.subtype === "compact_boundary") t2.sessions.compactions++;
        if (r.subtype === "api_error") t2.sessions.apiErrors++;
      }
      if (Array.isArray(r.hookErrors)) t2.sessions.hookErrors += r.hookErrors.length;
      if (r.type === "user") {
        if (typeof r.permissionMode === "string") bump(t2.permissionModes, r.permissionMode);
        if (typeof r.toolDenialKind === "string") {
          if (r.toolDenialKind === "user-rejected") t2.denials.userRejected++;
          else t2.denials.automatic++;
          const result = Array.isArray(r.message?.content) ? r.message.content.find((b) => b?.type === "tool_result") : void 0;
          bump(t2.denials.byTool, toolNames.get(result?.tool_use_id) ?? "unknown");
        }
      }
      if (main2 && sid && (r.type === "user" || r.type === "assistant")) {
        day2(date).messages++;
      }
      if (r.type === "assistant" && r.message && typeof r.message === "object") {
        const u = r.message.usage ?? {};
        const input = num2(u.input_tokens), output = num2(u.output_tokens);
        const cacheRead = num2(u.cache_read_input_tokens), cacheCreation = num2(u.cache_creation_input_tokens);
        t2.tokens.input += input;
        t2.tokens.output += output;
        t2.tokens.cacheRead += cacheRead;
        t2.tokens.cacheCreation += cacheCreation;
        t2.tokens.thinking += num2(u.output_tokens_details?.thinking_tokens);
        t2.tools.webSearches += num2(u.server_tool_use?.web_search_requests);
        if (typeof r.message.model === "string") {
          const total = input + output + cacheRead + cacheCreation;
          bump(t2.tokens.byModel, r.message.model, total);
          if (!tokensByDate.has(date)) tokensByDate.set(date, {});
          bump(tokensByDate.get(date), r.message.model, total);
          const day3 = t2.dailyUsage[date] ??= {};
          const u2 = day3[r.message.model] ??= { input: 0, output: 0, cacheRead: 0, cacheCreation: 0 };
          u2.input += input;
          u2.output += output;
          u2.cacheRead += cacheRead;
          u2.cacheCreation += cacheCreation;
        }
        for (const b of Array.isArray(r.message.content) ? r.message.content : []) {
          if (b?.type !== "tool_use" || typeof b.name !== "string") continue;
          if (typeof b.id === "string") toolNames.set(b.id, toolLabel(b.name));
          t2.tools.calls++;
          day2(date).toolCalls++;
          bump(t2.tools.byName, toolLabel(b.name));
          if (b.name.startsWith("mcp__")) t2.tools.mcpCalls++;
          if (b.name === "WebSearch") t2.tools.webSearches++;
          if (b.name === "Bash" && typeof b.input?.command === "string") {
            t2.tools.bash++;
            if (TEST_RUNNER_RE.test(b.input.command)) t2.tools.testRuns++;
            if (GIT_COMMIT_RE.test(b.input.command)) t2.tools.commits++;
          }
          if (EDIT_TOOLS.has(b.name)) {
            const fp = b.input?.file_path ?? b.input?.notebook_path;
            if (typeof fp === "string" && !edited.has(fp)) {
              edited.add(fp);
              const ext = path3.extname(fp.replaceAll("\\", "/")).toLowerCase();
              if (ext) bump(t2.files.byExtension, ext);
            }
          }
        }
      }
    }
    if (fileInYear) for (const [k, n] of Object.entries(fileEffort)) bump(t2.effort, k, n);
  }
  t2.files.edited = edited.size;
  t2.sessions.count = sessionTimes.size;
  const sessionsByFirstDay = {};
  for (const times of sessionTimes.values()) {
    times.sort((a, b) => a - b);
    bump(sessionsByFirstDay, localDate(times[0], opts.tz));
    t2.sessions.longestMinutes = Math.max(t2.sessions.longestMinutes, longestActiveMinutes(times));
  }
  for (const e of sessionEntry.values()) bump(t2.entrypoints, e);
  for (const [sid, cwd] of sessionCwd) {
    const p = t2.projects[cwd] ??= { sessions: 0, branches: [...branches.get(cwd) ?? []], titles: [] };
    p.sessions++;
    for (const title of sessionTitles.get(sid) ?? []) if (!p.titles.includes(title)) p.titles.push(title);
  }
  t2.daily = [...days2].sort(([a], [b]) => a.localeCompare(b)).map(([date, d]) => ({ date, messages: d.messages, sessions: sessionsByFirstDay[date] ?? 0, toolCalls: d.toolCalls }));
  t2.dailyTokens = [...tokensByDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, tokensByModel]) => ({ date, tokensByModel }));
  return t2;
}

// src/streaks.ts
var DAY = 864e5;
function toDays(dates) {
  return [...new Set(dates)].map((d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / DAY).sort((a, b) => a - b);
}
function longestStreak(dates) {
  const days2 = toDays(dates);
  let best = 0;
  let run = 0;
  for (let i = 0; i < days2.length; i++) {
    run = i > 0 && days2[i] - days2[i - 1] === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}
function longestGap(dates) {
  const days2 = toDays(dates);
  let best = 0;
  for (let i = 1; i < days2.length; i++) best = Math.max(best, days2[i] - days2[i - 1] - 1);
  return best;
}

// src/strengths.ts
var RULES = [
  { id: "plansFirst", value: (s) => s.modes.planShare, placeholder: "modes.planShare", threshold: 0.1 },
  { id: "keepsControl", value: (s) => s.denials.userRejected, placeholder: "denials.userRejected", threshold: 10 },
  { id: "tests", value: (s) => s.tools.testRuns, placeholder: "tools.testRuns", threshold: 20 },
  { id: "ships", value: (s) => s.tools.commits, placeholder: "tools.commits", threshold: 20 },
  { id: "buildsTooling", value: (s) => s.tooling.total, placeholder: "tooling.total", threshold: 5 },
  { id: "researches", value: (s) => s.tools.webSearches, placeholder: "tools.webSearches", threshold: 25 },
  { id: "range", value: (s) => s.files.byLanguage.length, placeholder: "files.byLanguage.length", threshold: 3 },
  { id: "consistency", value: (s) => s.activity.longestStreakDays, placeholder: "activity.longestStreakDays", threshold: 7 }
];
function strengthCandidates(stats) {
  return RULES.map((r) => {
    const value = r.value(stats);
    return { id: r.id, value, placeholder: r.placeholder, score: value / r.threshold };
  }).filter((c) => c.value > 0).sort((a, b) => b.score - a.score);
}

// src/stats/extras.ts
function growth(byMonth) {
  const months = byMonth.filter((m) => m.messages > 0);
  if (months.length < 2) return null;
  const first = months[0];
  const peak = months.reduce((best, m) => m.messages > best.messages ? m : best, first);
  return {
    first: { month: first.month, messages: first.messages },
    peak: { month: peak.month, messages: peak.messages },
    factor: Math.round(peak.messages / first.messages)
  };
}
var add = (a, b) => ({
  input: a.input + b.input,
  output: a.output + b.output,
  cacheRead: a.cacheRead + b.cacheRead,
  cacheCreation: a.cacheCreation + b.cacheCreation
});
function yearUsageByModel(cache, transcripts, year, tz, fromCache) {
  const usage = {};
  const first = cache.firstSessionDate && !Number.isNaN(Date.parse(cache.firstSessionDate)) ? localDate(cache.firstSessionDate, tz) : null;
  const cacheCovers = first?.startsWith(String(year)) ?? false;
  let from = null;
  if (cacheCovers) for (const [m, u] of Object.entries(cache.modelUsage)) usage[m] = { ...u };
  for (const [date, models] of Object.entries(transcripts.dailyUsage)) {
    if (!date.startsWith(String(year)) || fromCache(date)) continue;
    if (!cacheCovers && (from === null || date < from)) from = date;
    for (const [m, u] of Object.entries(models)) usage[m] = usage[m] ? add(usage[m], u) : { ...u };
  }
  return Object.keys(usage).length > 0 ? { usage, from: cacheCovers ? null : from } : null;
}

// src/stats/pricing.ts
var PRICES_AS_OF = "2026-11-03";
var std = (input, output, cacheRead = input * 0.1) => ({ input, output, cacheWrite: input * 1.25, cacheRead });
var PRICES = {
  "claude-fable-5-2": std(8, 40, 0.2),
  "claude-fable-5-1": std(10, 50),
  "claude-fable-5": std(10, 50),
  "claude-opus-5-5": std(4, 20, 0.2),
  "claude-opus-5": std(5, 25),
  "claude-opus-4-8": std(5, 25),
  "claude-opus-4-7": std(5, 25),
  "claude-opus-4-6": std(5, 25),
  "claude-sonnet-5-5": std(2, 10, 0.1),
  "claude-sonnet-5": std(2, 10),
  "claude-sonnet-4-6": std(3, 15),
  "claude-haiku-5-5": std(0.1, 0.5),
  "claude-haiku-4-5": std(1, 5)
};
function priceFor(model) {
  const base = model.replace(/-\d{8}$/, "");
  return Object.prototype.hasOwnProperty.call(PRICES, base) ? PRICES[base] : void 0;
}
function apiValue(usage) {
  const entries2 = Object.entries(usage).filter(([m, u]) => m !== "<synthetic>" && u.input + u.output + u.cacheRead + u.cacheCreation > 0);
  if (entries2.length === 0) return null;
  let usd = 0;
  const models = [];
  const skippedModels = [];
  for (const [model, u] of entries2) {
    const p = priceFor(model);
    if (!p) {
      skippedModels.push(model);
      continue;
    }
    models.push(model);
    usd += (u.input * p.input + u.output * p.output + u.cacheRead * p.cacheRead + u.cacheCreation * p.cacheWrite) / 1e6;
  }
  return { usd, models: models.sort(), skippedModels: skippedModels.sort(), pricesAsOf: PRICES_AS_OF };
}

// src/buildStats.ts
var LANGUAGES = {
  ".ts": "TypeScript",
  ".tsx": "TypeScript",
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".mjs": "JavaScript",
  ".cjs": "JavaScript",
  ".py": "Python",
  ".java": "Java",
  ".kt": "Kotlin",
  ".cs": "C#",
  ".go": "Go",
  ".rs": "Rust",
  ".rb": "Ruby",
  ".php": "PHP",
  ".swift": "Swift",
  ".css": "CSS",
  ".scss": "CSS",
  ".html": "HTML",
  ".sql": "SQL",
  ".md": "Markdown",
  ".json": "Config",
  ".yaml": "Config",
  ".yml": "Config",
  ".toml": "Config"
};
var DEFAULT_RETENTION_DAYS = 30;
var MAX_TRUSTED_CACHE_SESSION_MINUTES = 12 * 60;
function pickLongestSessionMinutes(cacheMinutes, transcriptMinutes) {
  if (cacheMinutes === null || cacheMinutes > MAX_TRUSTED_CACHE_SESSION_MINUTES) return null;
  return Math.max(cacheMinutes, transcriptMinutes);
}
var share = (part, whole) => whole > 0 ? part / whole : 0;
var maxEntry = (o) => Object.entries(o).sort(([a, x], [b, y]) => y - x || a.localeCompare(b))[0]?.[0] ?? null;
var baseName = (p) => p.includes("\\") ? path4.win32.basename(p) : path4.posix.basename(p);
function favoriteModel(byModel) {
  const total = Object.values(byModel).reduce((a, b) => a + b, 0);
  const top = maxEntry(byModel);
  return top && total > 0 ? { model: top, share: byModel[top] / total } : null;
}
async function buildStats(opts) {
  const { claudeDir, year, tz } = opts;
  const y = String(year);
  const inYear = (date) => date.startsWith(y);
  const [cache, history, tooling, transcripts] = await Promise.all([
    readStatsCache(path4.join(claudeDir, "stats-cache.json")),
    readHistory(path4.join(claudeDir, "history.jsonl"), { year, tz }),
    readTooling(claudeDir),
    findTranscripts(path4.join(claudeDir, "projects")).then((files) => readTranscripts(files, { year, tz }))
  ]);
  const through = cache.through;
  const fromCache = (date) => through !== null && date <= through;
  const daily = [
    ...cache.daily.filter((d) => inYear(d.date) && fromCache(d.date)),
    ...transcripts.daily.filter((d) => !fromCache(d.date))
  ].sort((a, b) => a.date.localeCompare(b.date));
  const byModel = {};
  for (const d of [...cache.dailyTokens.filter((d2) => inYear(d2.date) && fromCache(d2.date)), ...transcripts.dailyTokens.filter((d2) => !fromCache(d2.date))]) {
    for (const [m, n] of Object.entries(d.tokensByModel)) if (typeof n === "number") byModel[m] = (byModel[m] ?? 0) + n;
  }
  const months = /* @__PURE__ */ new Map();
  for (const d of daily) {
    const m = months.get(d.date.slice(0, 7)) ?? { activeDays: 0, messages: 0, sessions: 0 };
    m.activeDays++;
    m.messages += d.messages;
    m.sessions += d.sessions;
    months.set(d.date.slice(0, 7), m);
  }
  const byMonth = [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month2, v]) => ({ month: month2, ...v }));
  const dates = daily.map((d) => d.date);
  const busiestDay = daily.reduce((best, d) => !best || d.messages > best.messages ? d : best, null);
  const busiestMonth = byMonth.reduce((best, m) => !best || m.messages > best.messages ? m : best, null);
  const projectSource = Object.keys(transcripts.projects).length > 0 ? transcripts.projects : Object.fromEntries(Object.entries(history.projects).map(([k, n]) => [k, { sessions: n, branches: [], titles: [] }]));
  const list = Object.entries(projectSource).map(([key, p]) => ({ key, label: baseName(key), sessions: p.sessions, titles: [...p.titles], branches: [...p.branches] })).sort((a, b) => b.sessions - a.sessions || a.label.localeCompare(b.label));
  const languageCounts = {};
  for (const [ext, n] of Object.entries(transcripts.files.byExtension)) {
    const lang = LANGUAGES[ext];
    if (lang) languageCounts[lang] = (languageCounts[lang] ?? 0) + n;
  }
  const yearUsage = yearUsageByModel(cache, transcripts, year, tz, fromCache);
  const usage = yearUsage?.usage ?? null;
  const yearOutput = usage ? Object.values(usage).reduce((a, u) => a + u.output, 0) || null : null;
  const windowRead = usage ? Object.values(usage).reduce((a, u) => a + u.input + u.output + u.cacheRead + u.cacheCreation, 0) : 0;
  const byLanguage = Object.entries(languageCounts).sort(([a, x], [b2, y2]) => y2 - x || a.localeCompare(b2)).map(([language, count2]) => ({ language, count: count2 }));
  const modeTotal = Object.values(transcripts.permissionModes).reduce((a, b) => a + b, 0);
  const ls = cache.longestSession;
  const yearFrom = [dates[0], history.from, transcripts.from].filter((d) => !!d).sort()[0] ?? null;
  const stats = {
    schemaVersion: 1,
    year,
    generatedAt: opts.now.toISOString(),
    tz,
    coverage: {
      yearFrom,
      statsCacheThrough: through,
      detailedFrom: transcripts.from,
      detailedTo: transcripts.to,
      historyFrom: history.from
    },
    retention: { cleanupPeriodDays: tooling.cleanupPeriodDays, effectiveDays: tooling.cleanupPeriodDays ?? DEFAULT_RETENTION_DAYS },
    activity: {
      activeDays: daily.length,
      sessions: daily.reduce((a, d) => a + d.sessions, 0),
      messages: daily.reduce((a, d) => a + d.messages, 0),
      toolCalls: daily.reduce((a, d) => a + d.toolCalls, 0),
      longestStreakDays: longestStreak(dates),
      longestGapDays: longestGap(dates),
      busiestDay: busiestDay ? { date: busiestDay.date, messages: busiestDay.messages } : null,
      busiestMonth: busiestMonth ? { month: busiestMonth.month, messages: busiestMonth.messages } : null,
      hourCounts: history.hourCounts,
      lateNightSessionShare: share(history.lateNightSessions, history.sessions),
      byMonth,
      daily: daily.map((d) => ({ date: d.date, messages: d.messages })),
      growth: growth(byMonth)
    },
    tokens: {
      yearTotal: Object.values(byModel).reduce((a, b2) => a + b2, 0),
      byModel,
      detailed: transcripts.tokens,
      yearOutput,
      usageFrom: yearUsage?.from ?? null,
      readPerWritten: null,
      favoriteModel: favoriteModel(byModel)
    },
    prompts: {
      count: history.prompts,
      slashCommands: history.slashCommands,
      politeness: history.politeness,
      corrections: history.corrections,
      languages: history.languages,
      byMonth: history.byMonth,
      firstDate: history.from
    },
    tools: {
      ...transcripts.tools,
      top: Object.entries(transcripts.tools.byName).sort(([a, x], [b, y2]) => y2 - x || a.localeCompare(b)).slice(0, 10).map(([name, count2]) => ({ name, count: count2 }))
    },
    denials: {
      userRejected: transcripts.denials.userRejected,
      automatic: transcripts.denials.automatic,
      topDeniedTool: maxEntry(Object.fromEntries(Object.entries(transcripts.denials.byTool).filter(([k]) => k !== "unknown")))
    },
    modes: { planShare: share(transcripts.permissionModes.plan ?? 0, modeTotal), byMode: transcripts.permissionModes },
    effort: transcripts.effort,
    entrypoints: transcripts.entrypoints,
    files: {
      edited: transcripts.files.edited,
      byLanguage,
      topLanguage: byLanguage[0]?.language ?? null
    },
    sessions: {
      ...transcripts.sessions,
      longestMinutesYear: pickLongestSessionMinutes(
        ls && ls.timestamp && !Number.isNaN(Date.parse(ls.timestamp)) && inYear(localDate(ls.timestamp, tz)) ? Math.round(ls.durationMs / 6e4) : null,
        transcripts.sessions.longestMinutes
      )
    },
    projects: { count: list.length, branchCount: list.reduce((a, p) => a + p.branches.length, 0), list },
    tooling: {
      skills: tooling.skills,
      agents: tooling.agents,
      hooks: tooling.hooks,
      plugins: tooling.plugins,
      total: tooling.skills + tooling.agents + tooling.hooks
    },
    strengthCandidates: [],
    equivalents: computeEquivalents(history.prompts),
    apiValue: usage ? apiValue(usage) : null
  };
  const readBase = yearUsage?.from ? windowRead : stats.tokens.yearTotal;
  stats.tokens.readPerWritten = yearOutput && readBase ? Math.round(readBase / yearOutput) : null;
  stats.strengthCandidates = strengthCandidates(stats);
  return stats;
}

// src/paths.ts
import path5 from "node:path";
function resolveClaudeDir(env, home) {
  return env.CLAUDE_CONFIG_DIR || path5.join(home, ".claude");
}

// src/redact.ts
var SECRET_PATTERNS = [
  /sk-ant-[A-Za-z0-9_-]{8,}/,
  /\bsk-[A-Za-z0-9_-]{20,}/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /\bAIza[0-9A-Za-z_-]{35}/,
  /-----BEGIN/,
  /\beyJ[\w-]+\.[\w-]+\.[\w-]+/,
  /[\w.+-]+@[\w-]+\.[\w.-]+/,
  /\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:[^@\s]+@/i,
  /\b[0-9a-fA-F]{32,}\b/
];
function looksRandom(text) {
  for (const run of text.match(/[A-Za-z0-9+/=_-]{40,}/g) ?? []) {
    if (/[A-Z]/.test(run) && /[a-z]/.test(run) && /[0-9]/.test(run)) return true;
  }
  return false;
}
function scanSecrets(text) {
  return SECRET_PATTERNS.some((re) => re.test(text)) || looksRandom(text);
}
function redactStats(stats, opts) {
  const allow = new Set(opts.allow);
  const visible = (p) => !scanSecrets(p.label) && (opts.mode === "show" || opts.mode === "pick" && allow.has(p.label));
  const shown = stats.projects.list.filter(visible);
  const hidden = stats.projects.list.filter((p) => !visible(p));
  const list = [
    ...shown.map((p) => ({
      key: p.label,
      label: p.label,
      sessions: p.sessions,
      titles: p.titles.filter((t2) => !scanSecrets(t2)),
      branches: p.branches.filter((b) => !scanSecrets(b))
    })),
    ...hidden.map((p, i) => {
      const label = `Project ${letters(i)}`;
      return { key: label, label, sessions: p.sessions, titles: [], branches: [] };
    })
  ].sort((a, b) => b.sessions - a.sessions || a.label.localeCompare(b.label));
  return {
    ...structuredClone(stats),
    projects: { count: list.length, branchCount: list.reduce((a, p) => a + p.branches.length, 0), list }
  };
}
function letters(i) {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
}

// src/browser.ts
import { execFile } from "node:child_process";
import fs4 from "node:fs";
import os from "node:os";
import path6 from "node:path";
import { pathToFileURL } from "node:url";
var WIN_CANDIDATES = [
  ["ProgramFiles(x86)", "Microsoft\\Edge\\Application\\msedge.exe"],
  ["ProgramFiles", "Microsoft\\Edge\\Application\\msedge.exe"],
  ["ProgramFiles", "Google\\Chrome\\Application\\chrome.exe"],
  ["ProgramFiles(x86)", "Google\\Chrome\\Application\\chrome.exe"],
  ["LOCALAPPDATA", "Google\\Chrome\\Application\\chrome.exe"],
  ["ProgramFiles", "BraveSoftware\\Brave-Browser\\Application\\brave.exe"],
  ["LOCALAPPDATA", "Chromium\\Application\\chrome.exe"]
];
var MAC_CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Chromium.app/Contents/MacOS/Chromium"
];
var LINUX_NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"];
function findBrowser(opts) {
  const { platform, env, exists } = opts;
  const candidates = [];
  if (env.PROMPTFOLIO_BROWSER) candidates.push(env.PROMPTFOLIO_BROWSER);
  if (platform === "win32") {
    for (const [v, rel] of WIN_CANDIDATES) if (env[v]) candidates.push(path6.win32.join(env[v], rel));
  } else if (platform === "darwin") {
    candidates.push(...MAC_CANDIDATES);
  } else {
    const dirs = (env.PATH ?? "").split(path6.posix.delimiter).filter(Boolean);
    for (const name of LINUX_NAMES) for (const dir of dirs) candidates.push(path6.posix.join(dir, name));
  }
  return candidates.find(exists) ?? null;
}
function fileUrl(p) {
  if (/^[A-Za-z]:[\\/]/.test(p)) {
    return "file:///" + encodeURI(p.replaceAll("\\", "/")).replaceAll("#", "%23").replaceAll("?", "%3F");
  }
  return pathToFileURL(p).href;
}
function screenshotArgs(opts) {
  return [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `--user-data-dir=${opts.userDataDir}`,
    `--screenshot=${opts.outPng}`,
    `--window-size=${opts.width},${opts.height}`,
    "--virtual-time-budget=3000",
    fileUrl(opts.htmlPath)
  ];
}
function pngSize(buf) {
  const sig = "89504e470d0a1a0a";
  if (buf.length < 24 || buf.subarray(0, 8).toString("hex") !== sig) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
async function screenshot(opts) {
  const userDataDir = await fs4.promises.mkdtemp(path6.join(os.tmpdir(), "promptfolio-browser-"));
  try {
    await fs4.promises.rm(opts.outPng, { force: true });
    await new Promise((resolve, reject) => {
      execFile(
        opts.browser,
        screenshotArgs({ ...opts, userDataDir }),
        { timeout: opts.timeoutMs ?? 3e4, windowsHide: true },
        (err) => err ? reject(new Error(`Browser screenshot failed: ${err.message}`)) : resolve()
      );
    });
    const size = fs4.existsSync(opts.outPng) ? pngSize(await fs4.promises.readFile(opts.outPng)) : null;
    if (!size) throw new Error(`Browser did not write a PNG to ${opts.outPng}`);
    if (size.width !== opts.width || size.height !== opts.height) {
      throw new Error(`PNG is ${size.width}x${size.height}, expected ${opts.width}x${opts.height}`);
    }
  } finally {
    await fs4.promises.rm(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {
    });
  }
}

// src/render/brand.ts
var REPO = "github.com/Tiebe-Vaes/promptfolio";
var REPO_URL = `https://${REPO}`;

// src/render/escape.ts
var ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ENTITIES[c]);
}
function num3(n, _lang = "en", digits = 0) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(n);
}
function compact(n, lang = "en") {
  const units = [[1e9, "B"], [1e6, "M"], [1e3, "K"]];
  for (const [v, u] of units) if (n >= v) return `${num3(n / v, lang, n / v < 100 ? 1 : 0)}${u}`;
  return num3(n, lang);
}

// src/render/model.ts
var CARD_IDS = ["tokens", "year", "toolkit", "growth"];
function toolName(name) {
  const server = name.startsWith("mcp:") ? name.slice(4) : null;
  const out = server === null ? name : server === "connector" ? "Connector" : server.replace(/[_-]+/g, " ");
  return out.length > 18 ? `${out.slice(0, 15)}...` : out;
}
function modelLabel(id) {
  if (!id.startsWith("claude-")) return id;
  const [family, ...version] = id.slice(7).replace(/-\d{8}$/, "").split("-");
  return `${family.charAt(0).toUpperCase()}${family.slice(1)}${version.length ? ` ${version.join(".")}` : ""}`;
}

// src/render/shell.ts
var SIZES = {
  story: { name: "story", w: 1080, h: 1920 },
  square: { name: "square", w: 1080, h: 1080 },
  wide: { name: "wide", w: 1200, h: 675 },
  readme: { name: "readme", w: 1200, h: 400 }
};
function page(opts) {
  return `<!doctype html>
<html lang="${opts.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${opts.title}</title>
<style>
${opts.fontsCss}
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; }
body { -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; font-variant-numeric: tabular-nums; }
${opts.css}
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
</style>
</head>
<body>
${opts.body}
</body>
</html>
`;
}

// src/render/theme.ts
import fs5 from "node:fs";
import path7 from "node:path";
var PALETTES = {
  ink: "#10151C",
  grape: "#7048E8",
  sunset: "#E8590C"
};
var FONT_FILES = [
  { family: "Archivo", file: "archivo-latin-wdth-normal.woff2", weight: "100 900", stretch: "62% 125%" },
  { family: '"IBM Plex Mono"', file: "ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
  { family: '"IBM Plex Mono"', file: "ibm-plex-mono-latin-600-normal.woff2", weight: "600" },
  { family: '"Big Shoulders Display"', file: "big-shoulders-display-latin-900-normal.woff2", weight: "900" },
  { family: '"Libre Franklin"', file: "libre-franklin-latin-400-normal.woff2", weight: "400" },
  { family: '"Libre Franklin"', file: "libre-franklin-latin-600-normal.woff2", weight: "600" },
  { family: '"Libre Franklin"', file: "libre-franklin-latin-900-normal.woff2", weight: "900" }
];
var fontCache = /* @__PURE__ */ new Map();
function fontFaceCss(assetsDir, only) {
  const key = `${assetsDir}|${only?.join(",") ?? "*"}`;
  const cached = fontCache.get(key);
  if (cached) return cached;
  const css = FONT_FILES.filter((f) => !only || only.includes(f.family.replaceAll('"', ""))).map((f) => {
    const data = fs5.readFileSync(path7.join(assetsDir, "fonts", f.file)).toString("base64");
    return `@font-face { font-family: ${f.family}; src: url(data:font/woff2;base64,${data}) format('woff2'); font-weight: ${f.weight};${f.stretch ? ` font-stretch: ${f.stretch};` : ""} font-display: block; }`;
  }).join("\n");
  fontCache.set(key, css);
  return css;
}

// src/render/recap.ts
var COLORS = { ocean: "#2563A6", forest: "#24734D", ...PALETTES };
var day = (date) => (/* @__PURE__ */ new Date(date + "T12:00:00Z")).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
var month = (m, style) => (/* @__PURE__ */ new Date(m + "-01T12:00Z")).toLocaleDateString("en-US", { month: style, timeZone: "UTC" });
var since = (s) => s.tokens.usageFrom ? " since " + day(s.tokens.usageFrom) : "";
var count = (v, f = num3) => v ? f(v) : null;
var days = (v) => v ? num3(v) + (v === 1 ? " day" : " days") : null;
var row = (label, value) => `<div class="row"><span>${escapeHtml(label)}</span><b>${escapeHtml(value)}</b></div>`;
var STATS = {
  tokens: { section: "tokens", label: "Tokens recorded", value: (s) => count(s.tokens.yearTotal, compact) },
  written: { section: "tokens", label: (s) => "Written" + since(s), value: (s) => count(s.tokens.yearOutput, compact) },
  topModel: { section: "tokens", label: "Top model", value: (s) => {
    const known = s.tokens.favoriteModel?.model.match(/(?:^|-)claude-(?:(?:[\d.]+-)?(?:opus|sonnet|haiku))(?:-[\d.]+)*/i)?.[0].replace(/^-/, "");
    return known ? modelLabel(known) : null;
  } },
  apiValue: { section: "tokens", label: (s) => "Est. API value" + since(s), value: (s) => s.apiValue && s.apiValue.usd >= 1 ? "$" + num3(Math.round(s.apiValue.usd)) : null },
  energy: { section: "tokens", label: "Est. energy", value: (s) => {
    const wh = s.equivalents.find((e) => e.id === "energy")?.value;
    return wh && wh >= 0.5 ? num3(wh) + " Wh" : null;
  } },
  sessions: { section: "year", label: "Recorded sessions", value: (s) => count(s.activity.sessions) },
  activeDays: { section: "year", label: "Active days", value: (s) => count(s.activity.activeDays) },
  prompts: { section: "year", label: "Prompts", value: (s) => count(s.prompts.count) },
  slashCommands: { section: "year", label: "Slash commands", value: (s) => count(s.prompts.slashCommands) },
  politeness: { section: "year", label: "Pleases and thanks", value: (s) => count(s.prompts.politeness) },
  toolCalls: { section: "year", label: "Tool calls", value: (s) => count(s.activity.toolCalls) },
  commits: { section: "year", label: "Commits", value: (s) => count(s.tools.commits) },
  filesEdited: { section: "year", label: "Files edited", value: (s) => count(s.files.edited) },
  webSearches: { section: "year", label: "Web searches", value: (s) => count(s.tools.webSearches) },
  subagents: { section: "year", label: "Subagent sessions", value: (s) => count(s.sessions.subagentSessions) },
  topTool: { section: "toolkit", label: "Top tool", value: (s) => s.tools.top[0] ? toolName(s.tools.top[0].name) : null },
  topLanguage: { section: "toolkit", label: "Top language", value: (s) => s.files.topLanguage },
  languages: { section: "toolkit", label: "Languages", value: (s) => count(s.files.byLanguage.length) },
  skills: { section: "toolkit", label: "Skills", value: (s) => count(s.tooling.skills) },
  agents: { section: "toolkit", label: "Agents", value: (s) => count(s.tooling.agents) },
  hooks: { section: "toolkit", label: "Hooks", value: (s) => count(s.tooling.hooks) },
  plugins: { section: "toolkit", label: "Plugins", value: (s) => count(s.tooling.plugins) },
  months: { section: "growth", label: "Messages by month", value: (s) => s.activity.byMonth.length >= 2 && s.activity.byMonth.some((m) => m.messages) ? "bars" : null },
  messages: { section: "growth", label: "Messages", value: (s) => count(s.activity.messages) },
  busiestMonth: { section: "growth", label: "Busiest month", value: (s) => s.activity.busiestMonth ? month(s.activity.busiestMonth.month, "long") : null },
  busiestDay: { section: "growth", label: "Busiest day", value: (s) => s.activity.busiestDay ? day(s.activity.busiestDay.date) : null },
  streak: { section: "growth", label: "Longest streak", value: (s) => days(s.activity.longestStreakDays) },
  gap: { section: "growth", label: "Longest break", value: (s) => days(s.activity.longestGapDays) },
  lateNight: { section: "growth", label: "Late-night sessions", value: (s) => s.activity.lateNightSessionShare ? Math.round(s.activity.lateNightSessionShare * 100) + "%" : null }
};
var STAT_IDS = Object.keys(STATS);
var DEFAULT_STATS = ["tokens", "written", "topModel", "sessions", "activeDays", "skills", "agents", "hooks", "months"];
var HEADINGS = { tokens: "Tokens", year: "Year in numbers", toolkit: "Toolkit", growth: "Growth" };
function bars(s) {
  const peak = Math.max(...s.activity.byMonth.map((m) => m.messages));
  return '<div class="bars">' + s.activity.byMonth.map((m) => `<div class="column"><b>${compact(m.messages)}</b><i style="height:${Math.round(68 * m.messages / peak)}%"></i><span>${month(m.month, "short")}</span></div>`).join("") + "</div>";
}
function note(id, ids, s) {
  if (id === "year") {
    const periods = [];
    if (s.coverage.statsCacheThrough) periods.push("Summary through " + day(s.coverage.statsCacheThrough));
    if (s.coverage.detailedFrom && s.coverage.detailedTo) periods.push("Logs " + day(s.coverage.detailedFrom) + "\u2013" + day(s.coverage.detailedTo));
    return periods.length ? "<small>" + periods.join(" \xB7 ") + "</small>" : "";
  }
  return id === "toolkit" && ids.some((x) => ["skills", "agents", "hooks", "plugins"].includes(x)) ? "<small>Current configuration</small>" : "";
}
function recapDocument(stats, picked, format, palette, assetsDir) {
  const shownStats = STAT_IDS.filter((id) => picked.includes(id) && STATS[id].value(stats) !== null);
  const panels = CARD_IDS.map((section) => {
    const ids = shownStats.filter((id) => STATS[id].section === section);
    if (!ids.length) return "";
    const hero = ids[0] === "tokens" ? `<strong>${STATS.tokens.value(stats)}</strong><label>Tokens recorded</label>` : "<h2>" + HEADINGS[section] + "</h2>";
    const body = ids.filter((id) => id !== "tokens").map((id) => {
      const stat = STATS[id];
      return id === "months" ? bars(stats) : row(typeof stat.label === "string" ? stat.label : stat.label(stats), stat.value(stats));
    });
    return `<section class="${section}">${hero}${body.join("")}${note(section, ids, stats)}</section>`;
  });
  const shownSections = CARD_IDS.filter((section) => shownStats.some((id) => STATS[id].section === section));
  if (!shownStats.length || !stats.activity.daily.length && !stats.tokens.yearTotal && !stats.prompts.count)
    throw new Error("Insufficient recorded data for the selected year and stats.");
  const size = SIZES[format];
  const title = "Claude Code " + stats.year;
  const css = `body{width:${size.w}px;height:${size.h}px;padding:5vmin 6vmin;color:#10151c;background:white;font:3.3vmin "Libre Franklin",sans-serif;display:flex;flex-direction:column;gap:3vmin}
  h1,h2,strong,b,label{font-family:Archivo,sans-serif}h1,h2{margin:0}h1{font-size:6vmin}h2{font-size:4.2vmin;margin-bottom:1.3vmin}
  main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3vmin 5vmin;align-content:space-evenly;flex:1}
  section{min-width:0}.tokens,.growth{grid-column:1/-1}strong{display:block;font-size:18vmin;letter-spacing:-.055em;line-height:.96}
  label{display:block;color:${COLORS[palette]};font-weight:700;margin:1vmin 0 2.4vmin}.row{display:flex;justify-content:space-between;align-items:baseline;gap:1vmin;border-top:2px solid #e3e7ec;padding:.8vmin 0}
  small,footer{color:#495663;font-size:2.4vmin}.bars{display:flex;gap:.8vmin;height:16vmin}.column{flex:1;display:flex;flex-direction:column;justify-content:end;align-items:center;gap:.3vmin;font-size:1.9vmin}
  i{background:${COLORS[palette]};width:100%;min-height:2px;border-radius:3px 3px 0 0}footer{align-self:flex-end}
  @media(aspect-ratio:1/1){body{padding:4vmin 5vmin;font-size:2.7vmin;gap:1.4vmin}h1{font-size:5vmin}strong{font-size:12vmin}h2{font-size:3.4vmin}main{gap:1.2vmin 4vmin}.bars{height:12vmin}.row{padding:.5vmin 0}small,footer{font-size:2vmin}}
  @media(min-aspect-ratio:3/2){.tokens,.growth{grid-column:auto}strong{font-size:15vmin}.bars{height:20vmin}}
  @media(max-aspect-ratio:2/3){main{grid-template-columns:1fr}.bars{height:26vmin}}`;
  return { shownSections, shownStats, html: page({
    title,
    css,
    lang: "en",
    fontsCss: fontFaceCss(assetsDir, ["Archivo", "Libre Franklin"]),
    body: `<h1>${title}</h1><main>${panels.join("")}</main><footer>${REPO}</footer>`
  }) };
}

// src/render/cards.ts
var CARD_FORMATS = ["story", "square", "wide"];

// src/cli/recap.ts
function choice(name, value, choices) {
  const result = choices.find((x) => x === value);
  if (!result) throw new Error("Invalid " + name + ". Choose " + choices.join(", ") + ".");
  return result;
}
function reserve(base) {
  for (let i = 1; ; i++) {
    const folder = path8.resolve(i === 1 ? base : base + "-" + i);
    try {
      fs6.mkdirSync(folder);
      return folder;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
}
async function main() {
  const { values } = parseArgs({ options: {
    year: { type: "string" },
    format: { type: "string" },
    palette: { type: "string" },
    sections: { type: "string" },
    stats: { type: "string" },
    "claude-dir": { type: "string" }
  } });
  const now = /* @__PURE__ */ new Date();
  const year = Number(values.year ?? now.getFullYear());
  if (!Number.isInteger(year) || year < 1e3 || year > 9999) throw new Error("Expected a four-digit year.");
  const format = choice("format", values.format ?? "story", CARD_FORMATS);
  const color = choice("palette", values.palette ?? "ocean", Object.keys(COLORS));
  const list = (name, value, choices) => [...new Set(value.split(",").map((s) => choice(name, s.trim(), choices)))];
  const sections = list("section", values.sections ?? CARD_IDS.join(","), CARD_IDS);
  const picked = values.stats ? list("stat", values.stats, STAT_IDS) : DEFAULT_STATS.filter((id) => sections.includes(STATS[id].section));
  if (picked.length > 13) throw new Error("Pick at most 13 stats.");
  const claudeDir = values["claude-dir"] ?? resolveClaudeDir(process.env, os2.homedir());
  if (!fs6.existsSync(claudeDir)) throw new Error("Claude Code data folder was not found.");
  const stats = redactStats(await buildStats({ year, now, claudeDir, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }), { mode: "hide", allow: [] });
  const assets = path8.join(path8.dirname(fileURLToPath(import.meta.url)), "..", "assets");
  const { html, shownSections, shownStats } = recapDocument(stats, picked, format, color, assets);
  const browser = process.env.PROMPTFOLIO_BROWSER !== "none" && findBrowser({ platform: process.platform, env: process.env, exists: fs6.existsSync });
  if (!browser) throw new Error("A Chromium browser is required. Install Edge, Chrome or Brave, or set PROMPTFOLIO_BROWSER to its executable.");
  const staging = fs6.mkdtempSync(path8.join(os2.tmpdir(), "promptfolio-recap-"));
  try {
    const base = "promptfolio-" + year;
    const htmlPath = path8.join(staging, "card.html");
    const outPng = path8.join(staging, "card.png");
    fs6.writeFileSync(htmlPath, html);
    const { w, h } = SIZES[format];
    await screenshot({ browser, htmlPath, outPng, width: w, height: h });
    const folderPath = reserve(base);
    const imagePath = path8.join(folderPath, base + ".png");
    try {
      fs6.copyFileSync(outPng, imagePath, fs6.constants.COPYFILE_EXCL);
    } catch (error) {
      fs6.rmdirSync(folderPath);
      throw error;
    }
    console.log(JSON.stringify({ folderPath, imagePath, shownSections, shownStats, caption: "My " + year + " with Claude Code \xB7 " + REPO_URL }));
  } finally {
    fs6.rmSync(staging, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

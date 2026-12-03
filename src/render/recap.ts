import type { Stats } from '../types.js';
import { REPO } from './brand.js';
import type { CardFormat } from './cards.js';
import { compact, escapeHtml, num } from './escape.js';
import { CARD_IDS, modelLabel, toolName, type CardId } from './model.js';
import { page, SIZES } from './shell.js';
import { fontFaceCss, PALETTES } from './theme.js';

export const COLORS = { ocean: '#2563A6', forest: '#24734D', ...PALETTES };
export type Color = keyof typeof COLORS;
const day = (date: string) => new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', {month:'short', day:'numeric', timeZone:'UTC'});
const month = (m: string, style: 'short' | 'long') => new Date(m + '-01T12:00Z').toLocaleDateString('en-US', {month:style, timeZone:'UTC'});
const since = (s: Stats) => s.tokens.usageFrom ? ' since ' + day(s.tokens.usageFrom) : '';
const count = (v: number | null | undefined, f = num) => v ? f(v) : null;
const days = (v: number) => v ? num(v) + (v === 1 ? ' day' : ' days') : null;
const row = (label: string, value: string) => `<div class="row"><span>${escapeHtml(label)}</span><b>${escapeHtml(value)}</b></div>`;

interface Stat { section: CardId; label: string | ((s: Stats) => string); value: (s: Stats) => string | null }
/** Every stat the recap can show, in display order. `tokens` renders as the hero number, `months` as bars. */
export const STATS = {
  tokens: {section:'tokens', label:'Tokens recorded', value: s => count(s.tokens.yearTotal, compact)},
  written: {section:'tokens', label: s => 'Written' + since(s), value: s => count(s.tokens.yearOutput, compact)},
  topModel: {section:'tokens', label:'Top model', value: s => {
    const known = s.tokens.favoriteModel?.model.match(/(?:^|-)claude-(?:(?:[\d.]+-)?(?:opus|sonnet|haiku))(?:-[\d.]+)*/i)?.[0].replace(/^-/, '');
    return known ? modelLabel(known) : null;
  }},
  apiValue: {section:'tokens', label: s => 'Est. API value' + since(s), value: s => s.apiValue && s.apiValue.usd >= 1 ? '$' + num(Math.round(s.apiValue.usd)) : null},
  energy: {section:'tokens', label:'Est. energy', value: s => {
    const wh = s.equivalents.find(e => e.id === 'energy')?.value;
    return wh && wh >= 0.5 ? num(wh) + ' Wh' : null;
  }},
  sessions: {section:'year', label:'Recorded sessions', value: s => count(s.activity.sessions)},
  activeDays: {section:'year', label:'Active days', value: s => count(s.activity.activeDays)},
  prompts: {section:'year', label:'Prompts', value: s => count(s.prompts.count)},
  slashCommands: {section:'year', label:'Slash commands', value: s => count(s.prompts.slashCommands)},
  politeness: {section:'year', label:'Pleases and thanks', value: s => count(s.prompts.politeness)},
  toolCalls: {section:'year', label:'Tool calls', value: s => count(s.activity.toolCalls)},
  commits: {section:'year', label:'Commits', value: s => count(s.tools.commits)},
  filesEdited: {section:'year', label:'Files edited', value: s => count(s.files.edited)},
  webSearches: {section:'year', label:'Web searches', value: s => count(s.tools.webSearches)},
  subagents: {section:'year', label:'Subagent sessions', value: s => count(s.sessions.subagentSessions)},
  topTool: {section:'toolkit', label:'Top tool', value: s => s.tools.top[0] ? toolName(s.tools.top[0].name) : null},
  topLanguage: {section:'toolkit', label:'Top language', value: s => s.files.topLanguage},
  languages: {section:'toolkit', label:'Languages', value: s => count(s.files.byLanguage.length)},
  skills: {section:'toolkit', label:'Skills', value: s => count(s.tooling.skills)},
  agents: {section:'toolkit', label:'Agents', value: s => count(s.tooling.agents)},
  hooks: {section:'toolkit', label:'Hooks', value: s => count(s.tooling.hooks)},
  plugins: {section:'toolkit', label:'Plugins', value: s => count(s.tooling.plugins)},
  months: {section:'growth', label:'Messages by month', value: s => s.activity.byMonth.length >= 2 && s.activity.byMonth.some(m => m.messages) ? 'bars' : null},
  messages: {section:'growth', label:'Messages', value: s => count(s.activity.messages)},
  busiestMonth: {section:'growth', label:'Busiest month', value: s => s.activity.busiestMonth ? month(s.activity.busiestMonth.month, 'long') : null},
  busiestDay: {section:'growth', label:'Busiest day', value: s => s.activity.busiestDay ? day(s.activity.busiestDay.date) : null},
  streak: {section:'growth', label:'Longest streak', value: s => days(s.activity.longestStreakDays)},
  gap: {section:'growth', label:'Longest break', value: s => days(s.activity.longestGapDays)},
  lateNight: {section:'growth', label:'Late-night sessions', value: s => s.activity.lateNightSessionShare ? Math.round(s.activity.lateNightSessionShare * 100) + '%' : null},
} satisfies Record<string, Stat>;
export type StatId = keyof typeof STATS;
export const STAT_IDS = Object.keys(STATS) as StatId[];
/** What a recap shows when the user picks nothing. */
export const DEFAULT_STATS: StatId[] = ['tokens', 'written', 'topModel', 'sessions', 'activeDays', 'skills', 'agents', 'hooks', 'months'];
const HEADINGS: Record<CardId, string> = {tokens:'Tokens', year:'Year in numbers', toolkit:'Toolkit', growth:'Growth'};

function bars(s: Stats): string {
  const peak = Math.max(...s.activity.byMonth.map(m => m.messages));
  return '<div class="bars">' + s.activity.byMonth.map(m =>
    `<div class="column"><b>${compact(m.messages)}</b><i style="height:${Math.round(68*m.messages/peak)}%"></i><span>${month(m.month, 'short')}</span></div>`).join('') + '</div>';
}

function note(id: CardId, ids: StatId[], s: Stats): string {
  if (id === 'year') {
    const periods = [];
    if (s.coverage.statsCacheThrough) periods.push('Summary through ' + day(s.coverage.statsCacheThrough));
    if (s.coverage.detailedFrom && s.coverage.detailedTo) periods.push('Logs ' + day(s.coverage.detailedFrom) + '–' + day(s.coverage.detailedTo));
    return periods.length ? '<small>' + periods.join(' · ') + '</small>' : '';
  }
  return id === 'toolkit' && ids.some(x => ['skills', 'agents', 'hooks', 'plugins'].includes(x)) ? '<small>Current configuration</small>' : '';
}

export function recapDocument(stats: Stats, picked: StatId[], format: CardFormat, palette: Color, assetsDir: string) {
  const shownStats = STAT_IDS.filter(id => picked.includes(id) && STATS[id].value(stats) !== null);
  const panels = CARD_IDS.map(section => {
    const ids = shownStats.filter(id => STATS[id].section === section);
    if (!ids.length) return '';
    const hero = ids[0] === 'tokens' ? `<strong>${STATS.tokens.value(stats)}</strong><label>Tokens recorded</label>` : '<h2>' + HEADINGS[section] + '</h2>';
    const body = ids.filter(id => id !== 'tokens').map(id => {
      const stat: Stat = STATS[id];
      return id === 'months' ? bars(stats) : row(typeof stat.label === 'string' ? stat.label : stat.label(stats), stat.value(stats)!);
    });
    return `<section class="${section}">${hero}${body.join('')}${note(section, ids, stats)}</section>`;
  });
  const shownSections = CARD_IDS.filter(section => shownStats.some(id => STATS[id].section === section));
  if (!shownStats.length || (!stats.activity.daily.length && !stats.tokens.yearTotal && !stats.prompts.count))
    throw new Error('Insufficient recorded data for the selected year and stats.');
  const size = SIZES[format];
  const title = 'Claude Code ' + stats.year;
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
  return {shownSections, shownStats, html:page({title,css,lang:'en',fontsCss:fontFaceCss(assetsDir,['Archivo','Libre Franklin']),
    body:`<h1>${title}</h1><main>${panels.join('')}</main><footer>${REPO}</footer>`})};
}

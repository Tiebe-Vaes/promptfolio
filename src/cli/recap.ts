import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { buildStats } from '../buildStats.js';
import { resolveClaudeDir } from '../paths.js';
import { redactStats } from '../redact.js';
import { findBrowser, screenshot } from '../browser.js';
import { recapDocument, COLORS, DEFAULT_STATS, STAT_IDS, STATS, type Color } from '../render/recap.js';
import { CARD_IDS } from '../render/model.js';
import { CARD_FORMATS } from '../render/cards.js';
import { SIZES } from '../render/shell.js';
import { REPO_URL } from '../render/brand.js';

function choice<T extends string>(name: string, value: string, choices: readonly T[]): T {
  const result = choices.find(x => x === value);
  if (!result) throw new Error('Invalid ' + name + '. Choose ' + choices.join(', ') + '.');
  return result;
}
function reserve(base: string) {
  for (let i = 1; ; i++) {
    const folder = path.resolve(i === 1 ? base : base + '-' + i);
    try { fs.mkdirSync(folder); return folder; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  }
}
async function main() {
  const { values } = parseArgs({ options: {
    year:{type:'string'}, format:{type:'string'}, palette:{type:'string'}, sections:{type:'string'}, stats:{type:'string'}, 'claude-dir':{type:'string'}
  }});
  const now = new Date();
  const year = Number(values.year ?? now.getFullYear());
  if (!Number.isInteger(year) || year < 1000 || year > 9999) throw new Error('Expected a four-digit year.');
  const format = choice('format', values.format ?? 'story', CARD_FORMATS);
  const color = choice('palette', values.palette ?? 'ocean', Object.keys(COLORS) as Color[]);
  const list = <T extends string>(name: string, value: string, choices: readonly T[]) => [...new Set(value.split(',').map(s => choice(name, s.trim(), choices)))];
  const sections = list('section', values.sections ?? CARD_IDS.join(','), CARD_IDS);
  const picked = values.stats ? list('stat', values.stats, STAT_IDS) : DEFAULT_STATS.filter(id => sections.includes(STATS[id].section));
  // 13 is what still fits the portrait card (checked on story, square and wide).
  if (picked.length > 13) throw new Error('Pick at most 13 stats.');
  const claudeDir = values['claude-dir'] ?? resolveClaudeDir(process.env, os.homedir());
  if (!fs.existsSync(claudeDir)) throw new Error('Claude Code data folder was not found.');
  const stats = redactStats(await buildStats({year,now,claudeDir,tz:Intl.DateTimeFormat().resolvedOptions().timeZone}), {mode:'hide',allow:[]});
  const assets = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
  const {html,shownSections,shownStats} = recapDocument(stats,picked,format,color,assets);
  const browser = process.env.PROMPTFOLIO_BROWSER !== 'none' && findBrowser({platform:process.platform,env:process.env,exists:fs.existsSync});
  if (!browser) throw new Error('A Chromium browser is required. Install Edge, Chrome or Brave, or set PROMPTFOLIO_BROWSER to its executable.');
  const staging = fs.mkdtempSync(path.join(os.tmpdir(),'promptfolio-recap-'));
  try {
    const base = 'promptfolio-' + year;
    const htmlPath = path.join(staging,'card.html');
    const outPng = path.join(staging,'card.png');
    fs.writeFileSync(htmlPath,html);
    const {w,h} = SIZES[format];
    await screenshot({browser,htmlPath,outPng,width:w,height:h});
    const folderPath = reserve(base);
    const imagePath = path.join(folderPath,base + '.png');
    try { fs.copyFileSync(outPng,imagePath,fs.constants.COPYFILE_EXCL); }
    catch (error) { fs.rmdirSync(folderPath); throw error; }
    console.log(JSON.stringify({folderPath,imagePath,shownSections,shownStats,caption:'My ' + year + ' with Claude Code · ' + REPO_URL}));
  } finally { fs.rmSync(staging,{recursive:true,force:true}); }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });

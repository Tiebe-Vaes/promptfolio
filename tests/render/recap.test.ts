import path from 'node:path';
import {expect, test} from 'vitest';
import {DEFAULT_STATS, recapDocument, STAT_IDS} from '../../src/render/recap.js';
import {fixtureStats} from './ctx.js';

const assets = path.resolve('plugins/promptfolio/skills/promptfolio/assets');
test('publishes selected public metrics with coverage and fixed branding', async () => {
  const stats = await fixtureStats();
  const {html,shownSections} = recapDocument(stats,['sessions','activeDays','tokens','written','topModel'],'wide','ocean',assets);
  expect(shownSections).toEqual(['tokens','year']);
  for (const text of ['Summary through Nov 11','Logs Nov 20–Nov 23','Written since Nov 20','github.com/Tiebe-Vaes/promptfolio','#2563A6'])
    expect(html).toContain(text);
  for (const text of ['<h2>Toolkit','<h2>Growth','feat/login','Python builder','Shell Warlock'])
    expect(html).not.toContain(text);
  stats.activity.byMonth = stats.activity.byMonth.slice(0,1);
  expect(() => recapDocument(stats,['months'],'story','ink',assets)).toThrow(/insufficient/i);
});

test('shows exactly the picked stats, in catalog order', async () => {
  const stats = await fixtureStats();
  const {html,shownStats} = recapDocument(stats,['commits','prompts','streak'],'story','ocean',assets);
  expect(shownStats).toEqual(['prompts','commits','streak']);
  expect(html).toContain('<span>Commits</span>');
  expect(html).toContain('<h2>Growth</h2><div class="row"><span>Longest streak');
  expect(html).not.toContain('Recorded sessions');
  expect(html).not.toContain('class="bars"');
  expect(DEFAULT_STATS.every(id => STAT_IDS.includes(id))).toBe(true);
  // Every stat renders on the fixture without throwing; empty ones are left out.
  expect(recapDocument(stats,STAT_IDS,'story','ocean',assets).shownStats.length).toBeGreaterThan(DEFAULT_STATS.length);
});

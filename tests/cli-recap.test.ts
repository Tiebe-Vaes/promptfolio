import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';
import { fixture } from './helpers.js';
import { findBrowser, pngSize } from '../src/browser.js';

const script = path.resolve('plugins/promptfolio/skills/promptfolio/scripts/recap.mjs');
const run = (cwd: string, args: string[], browser?: string) => spawnSync(process.execPath,
  [script, '--year', '2026', '--claude-dir', fixture(), ...args], {
    cwd, encoding: 'utf8', env: browser ? { ...process.env, PROMPTFOLIO_BROWSER: browser } : process.env
  });
test('recap reports errors without publishing a file', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'recap empty '));
  try {
    for (const [args, message] of [
      [['--palette', 'auto'], 'palette'], [['--stats', 'tokens,nope'], 'stat'], [['--stats', 'tokens,written,topModel,apiValue,energy,sessions,activeDays,prompts,slashCommands,politeness,toolCalls,commits,filesEdited,webSearches'], 'at most'],[['--claude-dir', cwd], 'data'],
      [[], 'browser'], [['--claude-dir', path.join(cwd, 'missing')], 'folder'],
    ] as const) {
      const r = run(cwd, [...args], 'none');
      expect(r.status).not.toBe(0);
      expect(r.stderr.toLowerCase()).toContain(message);
      expect(fs.readdirSync(cwd)).toEqual([]);
    }
    const failed = run(cwd, [], process.execPath);
    expect(failed.status).not.toBe(0);
    expect(failed.stderr).toMatch(/screenshot failed/i);
    expect(fs.readdirSync(cwd)).toEqual([]);
  } finally { fs.rmSync(cwd, { recursive: true, force: true }); }
});
const browser = findBrowser({ platform: process.platform, env: process.env, exists: fs.existsSync });
test.skipIf(!browser)('exports exactly one selected PNG and preserves previous runs', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'recap output '));
  try {
    for (const [format, width, height] of [['story',1080,1920], ['square',1080,1080], ['wide',1200,675]] as const) {
      const args = format === 'story' ? [] : format === 'square' ? ['--format', format, '--sections', 'tokens,year', '--palette', 'forest']
        : ['--format', format, '--stats', 'tokens,commits'];
      const r = run(cwd, args);
      expect(r.status, r.stderr).toBe(0);
      const result = JSON.parse(r.stdout);
      expect(fs.readdirSync(result.folderPath)).toEqual(['promptfolio-2026.png']);
      expect(pngSize(fs.readFileSync(result.imagePath))).toEqual({width, height});
      if (format !== 'story') expect(result.shownSections).toEqual(['tokens','year']);
      if (format === 'wide') expect(result.shownStats).toEqual(['tokens','commits']);
    }
    expect(fs.readdirSync(cwd)).toHaveLength(3);
  } finally { fs.rmSync(cwd, { recursive: true, force: true }); }
}, 120000);

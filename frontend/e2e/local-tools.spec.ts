import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { runBrowserTool } from '../src/local-tools';

const fixtures = JSON.parse(readFileSync(
  new URL('../../shared/local-tool-fixtures.json', import.meta.url), 'utf8'));

test('7 tool browser setara fixture bersama backend lokal', () => {
  expect(fixtures.cases).toHaveLength(16);
  for (const item of fixtures.cases) {
    expect(runBrowserTool(item.tool_id, item.inputs), item.id)
      .toBe(item.expected);
  }
});

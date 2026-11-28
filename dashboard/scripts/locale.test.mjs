import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import {getLocale,localeUrl} from '../ui/locale.js';

test('English is the default and Chinese uses an explicit, shareable URL', async () => {
  assert.equal(getLocale(), 'en');
  assert.equal(getLocale('?lang=en'), 'en');
  assert.equal(getLocale('?lang=fr'), 'en');
  assert.equal(getLocale('?lang=zh-CN'), 'zh-CN');

  const home = await fs.readFile(new URL('../ui/index.html', import.meta.url), 'utf8');
  assert.match(home, /<html lang="en">/);
  assert.match(home, />Performance overview<\/h1>/);
  assert.match(home, /href="\/\?lang=zh-CN" data-ui-language="zh-CN"/);
});

test('changing language keeps the current view and other URL parameters', () => {
  const url = 'https://example.test/?source=bookmark#mechanics';
  assert.equal(localeUrl(url, 'zh-CN'), '/?source=bookmark&lang=zh-CN#mechanics');
  assert.equal(localeUrl(url.replace('#', '&lang=zh-CN#'), 'en'), '/?source=bookmark#mechanics');
});

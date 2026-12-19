'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const copy = require('../panorama-i18n');

test('the live planner covers all eight locales with matching labels and placeholders', () => {
  const languages = runInNewContext(readFileSync(require.resolve('../languages'), 'utf8') + ';strings');
  const keys = Object.keys(copy.en).sort();
  assert.equal(Object.keys(copy).length, 8);
  assert.deepEqual(Object.keys(copy).sort(), Object.keys(languages).sort());
  for (const [lang, labels] of Object.entries(copy)) {
    assert.deepEqual(Object.keys(labels).sort(), keys, lang);
    for (const [key, text] of Object.entries(labels)) {
      assert.ok(text.trim(), lang + '.' + key);
      const expected = key === 'subtitle' ? ['{year}'] : key === 'tier' ? ['{n}'] : [];
      assert.deepEqual(text.match(/\{[^}]+\}/g) || [], expected, lang + '.' + key);
    }
  }
});

test('the browser can load the same planner copy without a module loader', () => {
  const browser = {};
  runInNewContext(readFileSync(require.resolve('../panorama-i18n'), 'utf8'), browser);
  assert.deepEqual(JSON.parse(JSON.stringify(browser.PanoramaCopy)), copy);
});

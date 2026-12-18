'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'analytics.js'), 'utf8');
const measurementId = 'G-TEST123456';

function page({origin = 'https://lvlcs2.com', id = measurementId, search = '', storage = new Map()} = {}) {
  const scripts = [];
  const listeners = {};
  const controls = {};
  for (const name of ['analyticsNotice', 'analyticsOptions', 'analyticsAllow', 'analyticsDecline']) {
    controls[name] = {hidden: true, setAttribute() {}, focus() {}};
  }
  const window = {
    URL, URLSearchParams, location: {origin, search},
    addEventListener(type, handler) { listeners[type] = handler; },
    document: {
      referrer: 'https://steamcommunity.com/private-path?user=123',
      cookie: '',
      querySelector: selector => selector === 'meta[name="google-analytics-id"]' ? {content: id} : null,
      getElementById: name => controls[name],
      createElement: tagName => ({tagName}),
      head: {append: script => scripts.push(script)}
    },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value)
    }
  };
  window.window = window;
  vm.runInNewContext(source, window);
  return {window, scripts, listeners, ...controls};
}

test('previews and invalid IDs cannot load the tag even with prior consent', () => {
  const storage = new Map();
  page({storage}).analyticsAllow.onclick();
  for (const options of [{origin: 'http://localhost:3000'}, {origin: 'null'}, {id: ''}, {id: 'invalid'}]) {
    const {analyticsNotice, analyticsOptions, scripts} = page({...options, storage});
    assert.ok(analyticsNotice.hidden && analyticsOptions.hidden);
    assert.equal(scripts.length, 0);
  }
});

test('declining analytics keeps the tag unloaded across visits', () => {
  const storage = new Map();
  const first = page({storage});
  assert.equal(first.analyticsNotice.hidden, false);
  assert.equal(first.scripts.length, 0);
  first.analyticsDecline.onclick();
  assert.equal(first.scripts.length, 0);
  const next = page({storage});
  assert.ok(next.analyticsNotice.hidden);
  assert.equal(next.scripts.length, 0);
});

test('opt-in loads one tag and the visitor can revoke consent', () => {
  const storage = new Map();
  const {analyticsOptions, analyticsAllow, analyticsDecline, scripts, window} = page({storage});
  assert.equal(scripts.length, 0);
  analyticsAllow.onclick();
  assert.equal(page({storage}).scripts.length, 1);
  analyticsOptions.onclick();
  analyticsAllow.onclick();
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=' + measurementId);
  analyticsOptions.onclick();
  analyticsDecline.onclick();
  assert.equal(window['ga-disable-' + measurementId], true);
  assert.equal(page({storage}).scripts.length, 0);
});

test('clearing storage in another tab disables analytics and restores the choice', () => {
  const {analyticsAllow, analyticsNotice, window, listeners} = page();
  analyticsAllow.onclick();
  assert.ok(analyticsNotice.hidden);
  listeners.storage({key: null, newValue: null});
  assert.equal(window['ga-disable-' + measurementId], true);
  assert.equal(analyticsNotice.hidden, false);
});

test('analytics keeps campaign attribution and strips unrelated query data and referrer paths', () => {
  const campaign = 'utm_source=steam&utm_medium=social&utm_campaign=launch_2027';
  const {analyticsAllow, window} = page({search: '?' + campaign + '&profile=private-data'});
  analyticsAllow.onclick();
  const config = window.dataLayer.find(args => args[0] === 'config' && args[1] === measurementId);
  assert.ok(config);
  assert.equal(config[2].page_location, 'https://lvlcs2.com/?' + campaign);
  assert.equal(config[2].page_referrer, 'https://steamcommunity.com/');
  assert.doesNotMatch(JSON.stringify(window.dataLayer), /private-path|user=123|private-data/);
});

test('unrecognized campaign values are excluded even for a known source', () => {
  const {analyticsAllow, window} = page({search: '?utm_source=x&utm_medium=private&utm_campaign=profile'});
  analyticsAllow.onclick();
  const config = window.dataLayer.find(args => args[0] === 'config');
  assert.equal(config[2].page_location, 'https://lvlcs2.com/?utm_source=x');
});

test('all launch links use the same campaign without transmitting calculator settings', () => {
  for (const platform of ['steam', 'discord', 'x', 'youtube']) {
    const campaign = 'utm_source=' + platform + '&utm_medium=social&utm_campaign=launch_2027';
    const {analyticsAllow, window} = page({search: '?lang=ar&season=2027&' + campaign + '&level=19'});
    analyticsAllow.onclick();
    const config = window.dataLayer.find(args => args[0] === 'config');
    assert.equal(config[2].page_location, 'https://lvlcs2.com/?' + campaign);
    assert.equal(config[2].allow_google_signals, false);
    assert.equal(config[2].allow_ad_personalization_signals, false);
  }
});

test('untrusted sources and session storage cannot inject campaigns or grant consent', () => {
  const {listeners, scripts, analyticsAllow, window} = page({search: '?utm_source=player&utm_campaign=launch_2027'});
  listeners.storage({storageArea: {}, key: 'lvlcs2.analytics.' + measurementId, newValue: 'allow'});
  assert.equal(scripts.length, 0);
  analyticsAllow.onclick();
  assert.equal(window.dataLayer.find(args => args[0] === 'config')[2].page_location, 'https://lvlcs2.com/');
});

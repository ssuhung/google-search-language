const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const handlerSrc = fs.readFileSync(path.join(ROOT, 'handler.js'), 'utf8');
const prefHtml = fs.readFileSync(path.join(ROOT, 'preference.html'), 'utf8');

const sandbox = { URL };
const prefix = handlerSrc.slice(0, handlerSrc.indexOf('function getLanguageOn'));
vm.runInNewContext(prefix, sandbox);

const { buildLanguageUrl } = sandbox;
const languageToCode = vm.runInNewContext('language_to_code', sandbox);

describe('buildLanguageUrl', () => {
  test('adds lr when absent', () => {
    const out = buildLanguageUrl('https://www.google.com/search?q=Asus&hl=zh-TW', 'lang_ja');
    const u = new URL(out);
    assert.equal(u.searchParams.get('lr'), 'lang_ja');
    assert.equal(u.searchParams.get('q'), 'Asus');
    assert.equal(u.searchParams.get('hl'), 'zh-TW');
  });

  test('replaces existing lr', () => {
    const out = buildLanguageUrl('https://www.google.com/search?q=Asus&lr=lang_zh-TW', 'lang_en');
    const u = new URL(out);
    assert.equal(u.searchParams.get('lr'), 'lang_en');
  });

  test('deletes lr when empty or null', () => {
    for (const val of ['', null, undefined]) {
      const out = buildLanguageUrl('https://www.google.com/search?q=Asus&lr=lang_zh-TW', val);
      const u = new URL(out);
      assert.equal(u.searchParams.has('lr'), false);
    }
  });

  test('strips lr: clauses from tbs while preserving other filters', () => {
    const out = buildLanguageUrl(
      'https://www.google.com/search?q=Asus&tbs=qdr:w,lr:lang_1zh-TW&lr=lang_zh-TW',
      'lang_ja'
    );
    const u = new URL(out);
    assert.equal(u.searchParams.get('lr'), 'lang_ja');
    assert.equal(u.searchParams.get('tbs'), 'qdr:w');
  });

  test('deletes tbs completely when lr: was the only clause', () => {
    const out = buildLanguageUrl(
      'https://www.google.com/search?q=Asus&tbs=lr:lang_1zh-TW&lr=lang_zh-TW',
      'lang_en'
    );
    const u = new URL(out);
    assert.equal(u.searchParams.get('lr'), 'lang_en');
    assert.equal(u.searchParams.has('tbs'), false);
  });

  test('deletes tbas=0', () => {
    const out = buildLanguageUrl('https://www.google.com/search?q=Asus&tbas=0&lr=lang_ja', 'lang_fr');
    const u = new URL(out);
    assert.equal(u.searchParams.get('lr'), 'lang_fr');
    assert.equal(u.searchParams.has('tbas'), false);
  });

  test('preserves URL hash fragments', () => {
    const out = buildLanguageUrl('https://www.google.com/search?q=Asus#top', 'lang_ko');
    const u = new URL(out);
    assert.equal(u.searchParams.get('lr'), 'lang_ko');
    assert.equal(u.hash, '#top');
  });
});

describe('preference.html and handler.js parity', () => {
  test('all 46 checkboxes match language_to_code entries', () => {
    const ids = [...prefHtml.matchAll(/class="form-check-input option"[^>]*id="([^"]+)"/g)].map(
      (m) => m[1]
    );
    assert.equal(ids.length, 46);

    for (const id of ids) {
      assert.ok(id in languageToCode, `Missing language_to_code entry for checkbox id="${id}"`);
    }
    for (const codeKey of Object.keys(languageToCode)) {
      assert.ok(ids.includes(codeKey), `Extra language_to_code entry without checkbox: "${codeKey}"`);
    }
  });
});

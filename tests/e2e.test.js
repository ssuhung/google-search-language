const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { buildGoogleSearchFixtureHtml } = require('./fixtures/google-search');

const EXT_DIR = path.resolve(__dirname, '..');

async function getExtensionId(context, userDataDir) {
  const page = await context.newPage();
  await page.goto('chrome://extensions/', { waitUntil: 'domcontentloaded' });
  const extId = await page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 20; i++) {
      const manager = document.querySelector('extensions-manager');
      const itemList = manager?.shadowRoot?.querySelector('extensions-item-list');
      const items = itemList?.shadowRoot?.querySelectorAll('extensions-item') || [];
      for (const item of items) {
        const nameEl = item.shadowRoot?.querySelector('#name');
        if (nameEl && nameEl.textContent.includes('Google Search Language')) {
          return item.getAttribute('id');
        }
      }
      await wait(150);
    }
    return null;
  });
  await page.close();
  if (extId) return extId;

  const prefsPath = path.join(userDataDir, 'Default', 'Preferences');
  if (fs.existsSync(prefsPath)) {
    const prefs = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
    const settings = prefs?.extensions?.settings || {};
    for (const [id, info] of Object.entries(settings)) {
      if (info?.path === EXT_DIR) return id;
    }
  }
  throw new Error('Could not determine extension ID');
}

async function getVisibleMenus(page) {
  return page.evaluate(() => {
    const menus = [...document.querySelectorAll('[jsname="xl07Ob"]')].filter(
      (el) => el.getBoundingClientRect().width > 0 || el.offsetParent !== null
    );
    return menus.map((menu) => ({
      id: menu.id,
      items: [...menu.querySelectorAll('[role="listitem"]')]
        .map((li) => {
          const a = li.querySelector('a');
          return {
            text: li.textContent.trim(),
            href: a ? a.getAttribute('href') : null,
            ariaCurrent: a ? a.getAttribute('aria-current') : null,
            hasWf7Nsf: !!li.querySelector('.Wf7Nsf'),
            isGsl: li.hasAttribute('data-gsl-item'),
            gslLang: li.getAttribute('data-gsl-item'),
          };
        })
        .filter((x) => x.text.length > 0),
    }));
  });
}

describe('Google Search Language extension E2E', () => {
  let context;
  let userDataDir;
  let extId;
  let popup;
  let searchPage;
  const pageErrors = [];

  before(async () => {
    userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsl-e2e-'));
    context = await chromium.launchPersistentContext(userDataDir, {
      channel: 'chromium',
      headless: process.env.HEADED !== '1',
      args: [
        `--disable-extensions-except=${EXT_DIR}`,
        `--load-extension=${EXT_DIR}`,
      ],
    });

    context.on('page', (p) => {
      p.on('pageerror', (err) => pageErrors.push({ page: p.url(), type: 'pageerror', msg: String(err) }));
      p.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          // Ignore offline Bootstrap CDN failure in preference.html
          if (text.includes('ERR_NAME_NOT_RESOLVED')) return;
          pageErrors.push({ page: p.url(), type: 'console.error', msg: text });
        }
      });
    });

    await context.route('https://www.google.com/search*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: buildGoogleSearchFixtureHtml(route.request().url()),
      });
    });

    extId = await getExtensionId(context, userDataDir);
    popup = await context.newPage();
    searchPage = await context.newPage();
  });

  after(async () => {
    await context?.close();
    if (userDataDir) fs.rmSync(userDataDir, { recursive: true, force: true });
    assert.deepEqual(pageErrors, [], `Unexpected extension runtime errors: ${JSON.stringify(pageErrors)}`);
  });

  test('popup saves selected languages and persists across reload', async () => {
    await popup.goto(`chrome-extension://${extId}/preference.html`, { waitUntil: 'domcontentloaded' });
    await popup.locator('#en').click();
    await popup.locator('#ja').click();
    await popup.locator('#zh-TW').click();
    await popup.waitForTimeout(200);

    await popup.reload({ waitUntil: 'domcontentloaded' });
    await popup.waitForTimeout(200);

    const checkedIds = await popup.evaluate(() =>
      [...document.querySelectorAll('input.option:checked')].map((el) => el.id).sort()
    );
    assert.deepEqual(checkedIds, ['en', 'ja', 'zh-TW']);
  });

  test('does not inject items into Time or Results submenus', async () => {
    await searchPage.goto('https://www.google.com/search?q=Asus&hl=zh-TW', {
      waitUntil: 'domcontentloaded',
    });
    await searchPage.locator('#hdtb-tls').click();
    await searchPage.waitForSelector('#time-trigger');

    await searchPage.locator('#time-trigger').click();
    await searchPage.waitForSelector('#_fixture_time_menu');
    await searchPage.waitForTimeout(200);
    let menus = await getVisibleMenus(searchPage);
    assert.equal(
      menus.some((m) => m.items.some((i) => i.isGsl)),
      false,
      'Time submenu must not receive injected language items'
    );

    await searchPage.locator('#results-trigger').click();
    await searchPage.waitForSelector('#_fixture_results_menu');
    await searchPage.waitForTimeout(200);
    menus = await getVisibleMenus(searchPage);
    assert.equal(
      menus.some((m) => m.items.some((i) => i.isGsl)),
      false,
      'Results submenu must not receive injected language items'
    );
  });

  test('injects selected languages into Language submenu in order with clean URLs', async () => {
    await searchPage.locator('#lang-trigger').click();
    await searchPage.waitForSelector('[data-gsl-item="en"]');

    const menus = await getVisibleMenus(searchPage);
    const langMenu = menus.find((m) => m.id === '_fixture_lang_menu');
    assert.ok(langMenu, 'Language submenu should be visible');

    const gslItems = langMenu.items.filter((i) => i.isGsl);
    assert.deepEqual(
      gslItems.map((i) => i.text),
      ['English', 'Japanese', 'Traditional Chinese']
    );

    const expectedCodes = ['lang_en', 'lang_ja', 'lang_zh-TW'];
    for (const [idx, code] of expectedCodes.entries()) {
      const u = new URL(gslItems[idx].href, searchPage.url());
      assert.equal(u.searchParams.get('lr'), code);
      assert.equal((u.searchParams.get('tbs') || '').includes('lr:'), false);
      assert.equal(u.searchParams.has('tbas'), false);
    }
  });

  test('clicking Japanese navigates to lr=lang_ja without leaking active styling', async () => {
    await Promise.all([
      searchPage.waitForNavigation({ waitUntil: 'domcontentloaded' }),
      searchPage.locator('[data-gsl-item="ja"] a').click(),
    ]);

    const current = new URL(searchPage.url());
    assert.equal(current.searchParams.get('lr'), 'lang_ja');
    assert.equal((current.searchParams.get('tbs') || '').includes('lr:'), false);

    await searchPage.locator('#hdtb-tls').click();
    await searchPage.locator('#lang-trigger').click();
    await searchPage.waitForSelector('[data-gsl-item="en"]');

    const menus = await getVisibleMenus(searchPage);
    const langMenu = menus.find((m) => m.id === '_fixture_lang_menu');
    const gslItems = langMenu.items.filter((i) => i.isGsl);
    assert.deepEqual(
      gslItems.map((i) => i.text),
      ['English', 'Japanese', 'Traditional Chinese']
    );

    for (const item of gslItems) {
      if (item.gslLang !== 'ja') {
        assert.equal(item.hasWf7Nsf, false, `${item.text} must not inherit .Wf7Nsf`);
        assert.equal(item.ariaCurrent, null, `${item.text} must not inherit aria-current`);
      }
    }
  });

  test('preserves non-language tbs filters like qdr:w when switching language', async () => {
    await searchPage.goto(
      'https://www.google.com/search?q=Asus&hl=zh-TW&tbs=qdr%3Aw%2Clr%3Alang_1zh-TW&lr=lang_zh-TW',
      { waitUntil: 'domcontentloaded' }
    );
    await searchPage.locator('#hdtb-tls').click();
    await searchPage.locator('#lang-trigger').click();
    await searchPage.waitForSelector('[data-gsl-item="en"] a');

    await Promise.all([
      searchPage.waitForNavigation({ waitUntil: 'domcontentloaded' }),
      searchPage.locator('[data-gsl-item="en"] a').click(),
    ]);

    const current = new URL(searchPage.url());
    assert.equal(current.searchParams.get('lr'), 'lang_en');
    assert.equal(current.searchParams.get('tbs'), 'qdr:w');
    assert.equal(current.searchParams.has('tbas'), false);
  });

  test('updates an already-open Language submenu live when preferences change', async () => {
    await searchPage.locator('#hdtb-tls').click();
    await searchPage.locator('#lang-trigger').click();
    await searchPage.waitForSelector('[data-gsl-item="zh-TW"]');

    await popup.bringToFront();
    await popup.locator('#zh-TW').click();
    await popup.locator('#fr').click();

    await searchPage.bringToFront();
    await searchPage.waitForFunction(
      () =>
        document.querySelector('[data-gsl-item="fr"]') !== null &&
        document.querySelector('[data-gsl-item="zh-TW"]') === null
    );

    const menus = await getVisibleMenus(searchPage);
    const langMenu = menus.find((m) => m.id === '_fixture_lang_menu');
    const gslItems = langMenu.items.filter((i) => i.isGsl);
    assert.deepEqual(
      gslItems.map((i) => i.text),
      ['English', 'French', 'Japanese']
    );
  });

  test('handles minimal locale where native links omit lr= via aria-controls fallback', async () => {
    await searchPage.goto('https://www.google.com/search?q=Asus&hl=en&minimal=1&lr=lang_ja', {
      waitUntil: 'domcontentloaded',
    });
    await searchPage.locator('#hdtb-tls').click();
    await searchPage.locator('#lang-trigger').click();
    await searchPage.waitForSelector('[data-gsl-item="en"]');

    const menus = await getVisibleMenus(searchPage);
    const langMenu = menus.find((m) => m.id === '_fixture_lang_menu');
    const gslItems = langMenu.items.filter((i) => i.isGsl);
    assert.deepEqual(
      gslItems.map((i) => i.text),
      ['English', 'French', 'Japanese']
    );
    for (const item of gslItems) {
      assert.equal(item.hasWf7Nsf, false, `${item.text} must not inherit .Wf7Nsf`);
      assert.equal(item.ariaCurrent, null, `${item.text} must not inherit aria-current`);
    }
  });
});

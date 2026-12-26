# Google search language

Add buttons to google search result page that can switch to results of certain languages.

![Function showcase](showcase.png)

# Install

For regular users, the extension can be installed from the [Chrome Web Store](https://chromewebstore.google.com/detail/google-search-language/imldhilgomaifdmkenenphbmhdloklmk?pli=1)

## TODO

* Launch on all google search urls (menifest.json)
* Adjust button's CSS
* Detect if current search language is set
* Better looking option
* Button on google search home page too
* Reload button when preference changed
* Grab the color of original bottoms instead of detect system setting

* Interchangable order

## Development (Load Unpacked)

1. Open `chrome://extensions/` and enable **Developer mode**.
2. Click **Load unpacked** and select this repository folder.
3. After editing `handler.js`, `preference.js`, `preference.html`, or `manifest.json`, click **Reload** on the extension card and refresh Google Search.

## Testing

One-time setup:

```bash
npm install
npx playwright install chromium
```

Run the test suite:

```bash
npm test
```

Individual commands:

- `npm run test:unit` — unit tests for URL rewriting (`buildLanguageUrl`) and `preference.html` ↔ `handler.js` language parity
- `npm run test:e2e` — headless Playwright Chromium E2E tests loading the unpacked extension against a local Google Search DOM fixture
- `npm run test:e2e:headed` — run the E2E suite in a visible Chromium window

## Build & Release (Chrome Web Store)

1. Bump `"version"` in `manifest.json` (and optionally `package.json`).
2. Run:
   ```bash
   npm run pack
   ```
   This builds a clean archive at `build/google-search-language.zip` containing only the runtime extension files (`build/`, `tests/`, and `node_modules/` are excluded and git-ignored).
3. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), select **Google Search Language**, go to **Package → Upload new package**, upload `build/google-search-language.zip`, and click **Submit for review**.

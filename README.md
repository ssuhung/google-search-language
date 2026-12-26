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

## Testing

```bash
npm install
npx playwright install chromium
npm test
```

Individual suites:

- `npm run test:unit` — URL builder and `preference.html` ↔ `handler.js` language parity checks
- `npm run test:e2e` — headless Playwright Chromium E2E tests loading the unpacked extension against a local Google Search DOM fixture
- `npm run test:e2e:headed` — run the E2E tests in a visible browser window
- `npm run pack` — package a clean extension archive (`dist-extension.zip`)
function buildGoogleSearchFixtureHtml(requestUrl) {
  const url = new URL(requestUrl);
  const q = url.searchParams.get('q') || 'Asus';
  const hl = url.searchParams.get('hl') || 'zh-TW';
  const lr = url.searchParams.get('lr') || '';
  const minimal = url.searchParams.get('minimal') === '1';
  const isJa = lr === 'lang_ja';
  const isZhTw = lr === 'lang_zh-TW';

  const baseSearch = (params) => {
    const u = new URL('/search', 'https://www.google.com');
    u.searchParams.set('q', q);
    u.searchParams.set('hl', hl);
    for (const [k, v] of Object.entries(params)) {
      u.searchParams.set(k, v);
    }
    return u.pathname + u.search;
  };

  let langLabel;
  let langItems;
  if (minimal) {
    langLabel = isJa ? 'Pages in Japanese' : 'Any language';
    langItems = isJa
      ? [
          { text: 'Any language', href: baseSearch({ tbas: '0', source: 'lnt' }), active: false },
          { text: 'Pages in Japanese', href: '#', active: true },
        ]
      : [
          { text: 'Any language', href: '#', active: true },
          { text: 'Pages in English', href: baseSearch({ tbas: '0', source: 'lnt' }), active: false },
        ];
  } else if (isJa) {
    langLabel = '搜尋日文網頁';
    langItems = [
      { text: '不限語言', href: baseSearch({ tbas: '0', source: 'lnt' }), active: false },
      {
        text: '搜尋所有中文網頁',
        href: baseSearch({
          source: 'lnt',
          tbs: 'lr:lang_1zh-CN|lang_1zh-TW',
          lr: 'lang_zh-CN|lang_zh-TW',
        }),
        active: false,
      },
      { text: '搜尋日文網頁', href: '#', active: true },
    ];
  } else {
    langLabel = isZhTw ? '搜尋繁體中文網頁' : '不限語言';
    langItems = [
      {
        text: '不限語言',
        href: isZhTw ? baseSearch({ tbas: '0', source: 'lnt' }) : '#',
        active: !isZhTw,
      },
      {
        text: '搜尋所有中文網頁',
        href: baseSearch({
          source: 'lnt',
          tbs: 'lr:lang_1zh-CN|lang_1zh-TW',
          lr: 'lang_zh-CN|lang_zh-TW',
        }),
        active: false,
      },
      {
        text: '搜尋繁體中文網頁',
        href: isZhTw
          ? '#'
          : baseSearch({
              source: 'lnt',
              tbs: 'lr:lang_1zh-TW',
              lr: 'lang_zh-TW',
            }),
        active: isZhTw,
      },
    ];
  }

  const renderMenuItems = (items) =>
    items
      .map(
        (item) => `
        <div class="XhWQv" jscontroller="pzkXnb" jsname="qRxief" data-l="" data-v="" role="listitem">
          <div jsname="SI1R2c" class="sjVJQd ${item.active ? 'Wf7Nsf ' : ''}rNHry">
            <div jsname="ibnC6b" class="iXhQd Urm71" jsslot="">
              <a href="${item.href}"${item.active ? ' aria-current="page"' : ''}>${item.text}</a>
            </div>
          </div>
        </div>`
      )
      .join('');

  const langMenuHtml = `
    <div class="vH6rvf FJCJfd vpR9sb" data-mw="240" jsname="xl07Ob" id="_fixture_lang_menu" role="list" jsowner="ow26" style="z-index: 131; width: 170px; left: 260px; top: 108px;">
      <div style="display:none"></div>
      <div style="display:none"></div>
      ${renderMenuItems(langItems)}
      <div style="display:none"></div>
      <div style="display:none"></div>
    </div>`;

  const timeMenuHtml = `
    <div class="vH6rvf FJCJfd vpR9sb" data-mw="240" jsname="xl07Ob" id="_fixture_time_menu" role="list" jsowner="ow27" style="z-index: 131; width: 170px; left: 260px; top: 148px;">
      <div style="display:none"></div>
      <div style="display:none"></div>
      ${renderMenuItems([
        { text: '不限時間', href: '#', active: true },
        { text: '過去 1 小時', href: baseSearch({ source: 'lnt', tbs: 'qdr:h' }), active: false },
        { text: '過去 24 小時', href: baseSearch({ source: 'lnt', tbs: 'qdr:d' }), active: false },
        { text: '過去 1 週', href: baseSearch({ source: 'lnt', tbs: 'qdr:w' }), active: false },
      ])}
      <div style="display:none"></div>
      <div style="display:none"></div>
    </div>`;

  const resultsMenuHtml = `
    <div class="vH6rvf FJCJfd vpR9sb" data-mw="240" jsname="xl07Ob" id="_fixture_results_menu" role="list" jsowner="ow28" style="z-index: 131; width: 170px; left: 260px; top: 188px;">
      <div style="display:none"></div>
      <div style="display:none"></div>
      ${renderMenuItems([
        { text: '所有結果', href: '#', active: true },
        { text: '一字不差', href: baseSearch({ source: 'lnt', tbs: 'li:1' }), active: false },
      ])}
      <div style="display:none"></div>
      <div style="display:none"></div>
    </div>`;

  const clearHtml = lr
    ? `<div class="XhWQv jq0jdf" jscontroller="pzkXnb" jsname="qRxief" data-l="" data-v="" role="listitem">
         <div jsname="SI1R2c" class="sjVJQd rNHry">
           <div jsname="ibnC6b" class="iXhQd Urm71" jsslot="">
             <a href="${baseSearch({ tbas: '0' })}" aria-label="清除所有選取的篩選條件">清除</a>
           </div>
         </div>
       </div>`
    : '';

  const toolsMenuHtml = `
    <div class="vH6rvf FJCJfd vpR9sb" data-mw="240" jsname="xl07Ob" id="_fixture_tools_menu" role="list" jsowner="ow24" style="z-index: 129; width: 240px; left: 430px; top: 108px;">
      <div style="display:none"></div>
      <div style="display:none"></div>
      <div>
        <div class="XhWQv" jscontroller="eBYPP" data-sm="" role="listitem" jsshadow="" id="ow26" aria-owns="_fixture_lang_menu">
          <div jsname="oYxtQd" class="UsmT1" jsslot="">
            <div class="mTpL7c rNHry sjVJQd" id="lang-trigger" aria-controls="_fixture_lang_menu" aria-expanded="false" role="button" tabindex="0" jscontroller="pzkXnb" jsname="qRxief">
              <div jsname="ibnC6b" class="iXhQd" jsslot="">${langLabel}</div>
            </div>
          </div>
        </div>
      </div>
      <div>
        <div class="XhWQv" jscontroller="eBYPP" data-sm="" role="listitem" jsshadow="" id="ow27" aria-owns="_fixture_time_menu">
          <div jsname="oYxtQd" class="UsmT1" jsslot="">
            <div class="mTpL7c rNHry sjVJQd" id="time-trigger" aria-controls="_fixture_time_menu" aria-expanded="false" role="button" tabindex="0" jscontroller="pzkXnb" jsname="qRxief">
              <div jsname="ibnC6b" class="iXhQd" jsslot="">不限時間</div>
            </div>
          </div>
        </div>
      </div>
      <div>
        <div class="XhWQv" jscontroller="eBYPP" data-sm="" role="listitem" jsshadow="" id="ow28" aria-owns="_fixture_results_menu">
          <div jsname="oYxtQd" class="UsmT1" jsslot="">
            <div class="mTpL7c rNHry sjVJQd" id="results-trigger" aria-controls="_fixture_results_menu" aria-expanded="false" role="button" tabindex="0" jscontroller="pzkXnb" jsname="qRxief">
              <div jsname="ibnC6b" class="iXhQd" jsslot="">所有結果</div>
            </div>
          </div>
        </div>
      </div>
      <div>
        <div class="XhWQv" jscontroller="pzkXnb" jsname="qRxief" data-v="" role="listitem">
          <div jsname="SI1R2c" class="sjVJQd rNHry" role="link" tabindex="0">
            <div jsname="ibnC6b" class="iXhQd" jsslot="">
              <span data-href="https://www.google.com/advanced_search?q=${encodeURIComponent(q)}">進階搜尋</span>
            </div>
          </div>
        </div>
        ${clearHtml}
        <div class="btCOFd XYRUld"></div>
        <div class="XhWQv qd6zO ApHyTb" role="listitem">
          <div id="result-stats">約有 17,700,000 項結果<nobr> (0.30 秒) </nobr></div>
        </div>
      </div>
      <div style="display:none"></div>
      <div style="display:none"></div>
    </div>`;

  return `<!DOCTYPE html>
<html lang="${hl}">
<head>
  <meta charset="UTF-8">
  <title>${q} - Google Search</title>
  <style>
    body { margin: 0; font-family: Arial, sans-serif; background: #202124; color: #e8eaed; }
    .header { padding: 20px 32px 0; border-bottom: 1px solid #3c4043; }
    .search-box { background: #303134; color: #e8eaed; border-radius: 24px; padding: 10px 20px; width: 420px; margin-bottom: 16px; }
    .rQTE8b { display: flex; align-items: center; gap: 20px; padding-bottom: 10px; font-size: 14px; color: #9aa0a6; }
    .beZ0tf { display: flex; gap: 18px; }
    .mXwfNd { cursor: pointer; }
    .mXwfNd[aria-current="page"] { color: #e8eaed; border-bottom: 3px solid #e8eaed; padding-bottom: 8px; margin-bottom: -10px; }
    #hdtb-tls { cursor: pointer; padding: 4px 10px; border-radius: 4px; color: #e8eaed; }
    #hdtb-tls:hover { background: #303134; }
    .results { padding: 24px 32px; max-width: 650px; }
    .result-title { color: #8ab4f8; font-size: 20px; margin-bottom: 4px; }
    .result-snippet { color: #bdc1c6; font-size: 14px; }
    .OLKT8d .vH6rvf { position: fixed; background: #303134; border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,0.45); padding: 6px 0; }
    .XhWQv { font-size: 14px; }
    .sjVJQd { display: flex; align-items: center; justify-content: space-between; padding: 8px 16px; cursor: pointer; color: #e8eaed; }
    .sjVJQd:hover { background: #3c4043; }
    .sjVJQd a { color: #e8eaed; text-decoration: none; display: block; width: 100%; }
    .sjVJQd.Wf7Nsf { background: #394457; }
    .sjVJQd.Wf7Nsf::after { content: "✓"; color: #e8eaed; font-weight: bold; margin-left: 12px; }
    .btCOFd { border-top: 1px solid #3c4043; margin: 6px 0; }
    .qd6zO { padding: 6px 16px; color: #9aa0a6; font-size: 12px; }
    .jq0jdf a { color: #f28b82; }
  </style>
</head>
<body>
  <div class="header">
    <div class="search-box">${q} ${lr ? '(' + lr + ')' : ''}</div>
    <div role="navigation" class="GG4mbd mjAqnb P3mIxe">
      <div class="rQTE8b">
        <div class="beZ0tf" role="list">
          <div role="listitem"><div class="mXwfNd" aria-current="page">全部</div></div>
          <div role="listitem"><div class="mXwfNd">購物</div></div>
          <div role="listitem"><div class="mXwfNd">圖片</div></div>
          <div role="listitem"><div class="mXwfNd">新聞</div></div>
          <div role="listitem"><div class="mXwfNd">影片</div></div>
        </div>
        <div class="yeKjxb" id="_fixture_tls_wrap" aria-owns="_fixture_tools_menu">
          <div class="mOKdDc" id="hdtb-tls" aria-controls="_fixture_tools_menu" aria-expanded="false" role="button" tabindex="0">
            <div class="mXwfNd"><div class="mVH5Fc"><span class="R1QWuf">工具 ▾</span></div></div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="results">
    <div class="result-title">${isJa ? 'ASUS 日本公式' : 'ASUS Official Site'}</div>
    <div class="result-snippet">Current URL: ${requestUrl}</div>
  </div>
  <div id="sZmt3b" class="OLKT8d" data-st-cnt="lb"></div>
  <script>
    const container = document.getElementById('sZmt3b');
    const templates = {
      tools: ${JSON.stringify(toolsMenuHtml)},
      lang: ${JSON.stringify(langMenuHtml)},
      time: ${JSON.stringify(timeMenuHtml)},
      results: ${JSON.stringify(resultsMenuHtml)},
    };
    const subIdMap = {
      lang: '_fixture_lang_menu',
      time: '_fixture_time_menu',
      results: '_fixture_results_menu',
    };
    function openSubmenu(key) {
      for (const id of Object.values(subIdMap)) {
        const existing = document.getElementById(id);
        if (existing) existing.remove();
      }
      const wrapper = document.createElement('div');
      wrapper.innerHTML = templates[key].trim();
      container.appendChild(wrapper.firstElementChild);
    }
    document.getElementById('hdtb-tls').addEventListener('click', () => {
      const tls = document.getElementById('hdtb-tls');
      const existing = document.getElementById('_fixture_tools_menu');
      if (existing) {
        existing.remove();
        for (const id of Object.values(subIdMap)) {
          const s = document.getElementById(id);
          if (s) s.remove();
        }
        tls.setAttribute('aria-expanded', 'false');
        return;
      }
      const wrapper = document.createElement('div');
      wrapper.innerHTML = templates.tools.trim();
      container.appendChild(wrapper.firstElementChild);
      tls.setAttribute('aria-expanded', 'true');
      document.getElementById('lang-trigger').addEventListener('click', () => openSubmenu('lang'));
      document.getElementById('time-trigger').addEventListener('click', () => openSubmenu('time'));
      document.getElementById('results-trigger').addEventListener('click', () => openSubmenu('results'));
    });
  </script>
</body>
</html>`;
}

module.exports = { buildGoogleSearchFixtureHtml };

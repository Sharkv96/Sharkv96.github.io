/*
 * BLUE-BUTTON NEXT – личная доработка (не официальная версия).
 *
 * Дополнение к плагину BLUE-BUTTON NEXT, автор ANDRPROD.
 * Оригинал: https://fikus-sup4ik.github.io/sinia_knopka.io/blue_button
 *
 * Ставится в Lampa отдельной ссылкой ПОСЛЕ оригинала. Файл оригинала не меняет:
 *   1. кнопка на карточке – тёмно-зелёная (#16a34a);
 *   2. логотип на экране поиска убран, в настройках плагина – строка о доработке и ссылка на оригинал;
 *   3. в настройках – "Качество": показываются только варианты выбранного качества,
 *      а если их нет – ближайшее качество выше и ближайшее ниже;
 *   4. источники не выключает (Collaps, выключенный версией 1.1.0, включается обратно);
 *   5. результаты – компактными строками вместо одинаковых больших картинок;
 *   6. на экране поиска у пустого источника видна причина ("нет фильма", "недоступен" и т. п.);
 *   7. качество, выбранное кнопкой "Качество" на экране результатов, запоминается для следующих поисков;
 *   8. убраны кнопки и пункт "Поддержать автора";
 *   9. понятнее текст об источниках, не успевших за лимит времени;
 *  10. "Размер экрана BLUE-BUTTON" 75–200 % с шагом 5 %; на телевизоре – компактный верхний блок;
 *      контрастные ярлыки качества.
 * Если оригинал не найден за 60 с, дополнение ничего не делает.
 * Strict ES5 (старые телевизоры).
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.bb_green_addon_loaded) return;
  window.bb_green_addon_loaded = true;

  var ADDON_VERSION = '1.4.0';
  var ORIGINAL_URL = 'https://fikus-sup4ik.github.io/sinia_knopka.io/blue_button';
  var GREEN = '#16a34a';
  var GREEN_SOFT = 'rgba(22,163,74,.3)';
  var QUALITY_KEY = 'bbx_quality';
  var QUALITY_VALUES = { all: 'Любое', '2160': '4K (2160p)', '1440': '2K (1440p)', '1080': '1080p', '720': '720p', '480': '480p' };

  // Lampa's "Проверить статус" looks for the text "Lampa." in the file (no match -> "500, не подтверждён")
  function L() { return window.Lampa; }
  function lampaReady() { return !!(window.Lampa && window.Lampa.Storage && window.Lampa.SettingsApi); }

  // ---------------------------------------------------------------- 1. цвет кнопки
  function injectCss() {
    if (document.getElementById('bbx-green-css')) return;
    var css =
      '.full-start__button.button--bb3{background:' + GREEN_SOFT + '!important}' +
      '.full-start__button.button--bb3.focus,.full-start__button.button--bb3:hover{background:' + GREEN + '!important;color:#fff!important}' +
      '.full-start__button.button--bb3 svg circle{fill:' + GREEN + '!important}' +
      // compact result rows: quality on the left, voice and source on the right
      '.bb5-cards{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:.6em!important}' +
      '@media(max-width:860px){.bb5-cards{grid-template-columns:1fr!important}}' +
      '.bb5-card{display:flex!important;align-items:center;min-height:4.4em}' +
      '.bb5-card.focus,.bb5-card:hover{transform:scale(1.015)!important}' +
      '.bb5-card__poster{flex:0 0 6.2em;width:6.2em!important;padding-top:0!important;height:auto!important;align-self:stretch;' +
        'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3em;background:rgba(255,255,255,.04)!important}' +
      '.bb5-card__img,.bb5-card__shade,.bb5-card__play,.bb5-card__srcbadge{display:none!important}' +
      '.bb5-card__qbadge,.bb5-card__epnum{position:static!important;font-size:.95em!important}' +
      '.bb5-card__body{flex:1 1 auto;min-width:0;padding:.55em .9em!important}' +
      '.bb5-card__title{font-size:.95em!important;opacity:.75}' +
      '.bb5-card__sub{font-size:1.02em!important;opacity:1!important;font-weight:600;margin-top:.15em!important}' +
      '.bb5-card__src{font-size:.82em!important}' +
      '.bb5-chip--support{display:none!important}' +
      TV_CSS + BADGE_CSS;
    var s = document.createElement('style');
    s.id = 'bbx-green-css';
    s.type = 'text/css';
    s.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(s);
  }

  // ---------------------------------------------------------------- 3. качество
  function preferredQuality() {
    var v = 'all';
    try { v = String(L().Storage.get(QUALITY_KEY, 'all')); } catch (e) {}
    return QUALITY_VALUES.hasOwnProperty(v) ? v : 'all';
  }

  function itemRank(BB, it) {
    var r = Number(it.qualityRank);
    if (r > 0) return r;
    try {
      var q = BB.Utils.normalizeQuality(it.quality || it.rawQuality || '');
      if (Number(q.rank) > 0) return Number(q.rank);
      // Z01 and others put the quality only into the name ("VeoVeo ~ 1080p")
      var txt = [it.title, it.name, it.voice, it.label, it.translation].join(' ');
      var m = /(?:^|[^0-9])(2160|1440|1080|720|480|360|240)p(?![a-z0-9])/i.exec(txt);
      if (m) return Number(m[1]);
      if (/(?:^|[^a-z0-9])(4k|uhd)(?:[^a-z0-9]|$)/i.test(txt)) return 2160;
      return 0;
    } catch (e) { return 0; }
  }

  // Exact quality if present; otherwise the nearest higher AND the nearest lower quality.
  // Series: decided per episode, so an episode is never lost because others have another quality.
  // Unknown quality is shown only when nothing in the group has a known quality.
  function groupKey(it) {
    return (it.episode != null && it.episode !== '') ? ((it.season || 1) + '|' + it.episode) : '_';
  }

  function filterByQuality(BB, items, pref) {
    if (pref === 'all' || !items || !items.length) return items;
    var want = Number(pref);
    var i, it, r, k, g;
    var ranks = [];
    var groups = {};
    for (i = 0; i < items.length; i++) {
      it = items[i];
      ranks[i] = it ? itemRank(BB, it) : 0;
      if (!it || ranks[i] <= 0) continue;
      k = groupKey(it);
      g = groups[k] || (groups[k] = { exact: false, above: 0, below: 0 });
      r = ranks[i];
      if (r === want) g.exact = true;
      else if (r > want && (!g.above || r < g.above)) g.above = r;
      else if (r < want && r > g.below) g.below = r;
    }
    var out = [];
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (!it) continue;
      g = groups[groupKey(it)];
      r = ranks[i];
      if (!g) out.push(it); // only unknown quality in this group
      else if (g.exact ? r === want : (r > 0 && (r === g.above || r === g.below))) out.push(it);
    }
    return out;
  }

  function wrapSearch(BB) {
    var SE = BB.SearchEngine;
    if (!SE || typeof SE.createSession !== 'function' || SE.createSession.__bbx) return;
    var orig = SE.createSession;
    var wrapped = function () {
      var session = orig.apply(this, arguments);
      lastSession = session;
      if (session && typeof session.getItems === 'function') {
        var origGet = session.getItems;
        session.getItems = function () {
          var all = origGet.apply(this, arguments);
          try { return filterByQuality(BB, all, preferredQuality()); } catch (e) { return all; }
        };
      }
      // Source tiles and "N источников" count variants from the statuses: count only shown ones
      if (session && typeof session.getStatuses === 'function') {
        var origStatuses = session.getStatuses;
        session.getStatuses = function () {
          var st = origStatuses.apply(this, arguments);
          if (!st || preferredQuality() === 'all' || typeof session.getItems !== 'function') return st;
          try {
            var shown = session.getItems();
            var per = {};
            for (var i = 0; i < shown.length; i++) {
              if (shown[i]) per[shown[i].sourceId] = (per[shown[i].sourceId] || 0) + 1;
            }
            var out = {};
            for (var id in st) {
              if (!Object.prototype.hasOwnProperty.call(st, id)) continue;
              var s = st[id];
              if (!s || typeof s !== 'object' || !(s.count > 0)) { out[id] = s; continue; }
              var c = {};
              for (var f in s) if (Object.prototype.hasOwnProperty.call(s, f)) c[f] = s[f];
              c.count = per[s.id || id] || 0;
              out[id] = c;
            }
            return out;
          } catch (e) { return st; }
        };
      }
      return session;
    };
    wrapped.__bbx = true;
    SE.createSession = wrapped;
  }

  // ---------------------------------------------------------------- Collaps
  // 1.1.0 switched Collaps off once; 1.1.1 does not. If 1.1.0 did it, switch it back on (once).
  function undoCollapsOff(BB) {
    try {
      if (L().Storage.get('bbx_collaps_off_v1', '') !== 'done') return;
      if (BB.Storage && typeof BB.Storage.setSourceEnabled === 'function') {
        BB.Storage.setSourceEnabled('onlinemod_collaps', true);
      }
      L().Storage.set('bbx_collaps_off_v1', 'reverted');
    } catch (e) {}
  }

  // ---------------------------------------------------------------- 6. причины на экране поиска
  var lastSession = null;

  function reasonText(st) {
    var S = (window.BB8 && window.BB8.STATUS) || {};
    var err = String(st.error || '');
    if (/cloudflare|captcha/i.test(err)) return 'капча';
    switch (st.state) {
      case S.EMPTY: return 'нет фильма';
      case S.NETWORK_ERROR:
      case S.CORS_ERROR: return 'недоступен';
      case S.TIMEOUT: return 'не успел';
      case S.AUTH_REQUIRED: return 'нужен токен';
      case S.PARSE_ERROR: return 'ошибка ответа';
      case S.HTTP_ERROR:
        // jQuery reports a failed connection as "error" (HTTP 0)
        if (!err || /^error$/i.test(err) || /HTTP 0\b|сетев/i.test(err)) return 'недоступен';
        if (/\b(404|410)\b/.test(err)) return 'адрес удалён';
        if (/\b(401|403)\b/.test(err)) return 'доступ закрыт';
        return 'ошибка сайта';
      default: return '';
    }
  }

  // Chips are drawn in the order of getStatuses(), without DISABLED / SKIPPED (see renderLoader)
  function annotateChips(listEl) {
    var BB = window.BB8;
    if (!lastSession || !BB) return;
    var statuses = lastSession.getStatuses();
    var order = [];
    for (var k in statuses) {
      if (!Object.prototype.hasOwnProperty.call(statuses, k)) continue;
      var st = statuses[k];
      if (!st || st.state === BB.STATUS.DISABLED || st.state === BB.STATUS.SKIPPED) continue;
      order.push(st);
    }
    var chips = listEl.querySelectorAll('.bb5-loader__src');
    if (chips.length !== order.length) return;
    for (var i = 0; i < chips.length; i++) {
      var txt = chips[i].textContent || '';
      // found something, but nothing in the chosen quality (count comes from the quality filter)
      if (/ 0$/.test(txt) && !order[i].count && (order[i].state === BB.STATUS.SUCCESS || order[i].state === BB.STATUS.PARTIAL)) {
        chips[i].textContent = txt.replace(/ 0$/, ': другое качество');
        continue;
      }
      if (!/ —$/.test(txt)) continue;
      var r = reasonText(order[i]);
      if (r) chips[i].textContent = txt.replace(/ —$/, ': ' + r);
    }
  }

  function watchLoader() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    var listObs = null, watched = null;
    new MutationObserver(function () {
      try { updateQualityChip(); } catch (eq) {}
      try { removeSupport(); } catch (es) {}
      try { rewritePartialNote(); } catch (en) {}
      var el = document.querySelector('.bb5-loader__list');
      if (!el || el === watched) return;
      if (listObs) listObs.disconnect();
      watched = el;
      listObs = new MutationObserver(function () { try { annotateChips(el); } catch (e) {} });
      listObs.observe(el, { childList: true });
      try { annotateChips(el); } catch (e2) {}
    }).observe(document.body, { childList: true, subtree: true });
  }

  // ---------------------------------------------------------------- 7. выбор качества на экране -> запоминается
  // The "Качество" chip of the results screen opens Lampa.Select with values 'all', '2160p', ...
  // The choice is saved to the same setting as in the plugin settings, so the next search uses it.
  var CHIP_TO_SETTING = { all: 'all', '2160p': '2160', '1440p': '1440', '1080p': '1080', '720p': '720', '480p': '480' };

  function isQualityMenu(params) {
    if (!params || !params.items || !params.items.length || typeof params.onSelect !== 'function') return false;
    var BB = window.BB8;
    var t = '';
    try { t = BB && BB.I18n ? BB.I18n.t('btn_quality') : ''; } catch (e) {}
    if (!t || params.title !== t) return false;
    for (var i = 0; i < params.items.length; i++) {
      var v = params.items[i] && params.items[i].value;
      if (v !== 'all' && v !== 'below_480' && v !== 'unknown' && !CHIP_TO_SETTING.hasOwnProperty(v)) return false;
    }
    return true;
  }

  function hookQualityMenu() {
    var Sel = L() && L().Select;
    if (!Sel || typeof Sel.show !== 'function' || Sel.show.__bbx) return;
    var origShow = Sel.show;
    var wrapped = function (params) {
      try {
        if (isQualityMenu(params)) {
          var pref = preferredQuality();
          var origSelect = params.onSelect;
          // the screen's own filter says "все" while the saved quality already limits the list
          for (var i = 0; i < params.items.length; i++) {
            var it = params.items[i];
            if (pref !== 'all') it.selected = CHIP_TO_SETTING[it.value] === pref;
          }
          params.onSelect = function (a) {
            if (a && CHIP_TO_SETTING.hasOwnProperty(a.value)) {
              try { window.Lampa.Storage.set(QUALITY_KEY, CHIP_TO_SETTING[a.value]); } catch (e1) {}
              // the saved quality now does the filtering (with the nearest-quality fallback)
              a = { title: a.title, value: 'all' };
            }
            return origSelect.call(this, a);
          };
        }
      } catch (e) {}
      return origShow.apply(this, arguments);
    };
    wrapped.__bbx = true;
    Sel.show = wrapped;
  }

  // Chip text: "Качество все" -> "Качество 720p" when the saved quality is active
  function settingLabel(pref) {
    if (pref === '2160') return '4K';
    if (pref === '1440') return '2K';
    return pref + 'p';
  }

  function updateQualityChip() {
    var pref = preferredQuality();
    if (pref === 'all') return;
    var keys = document.querySelectorAll('.bb5-chip__k');
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!/^(Качество|Якість)$/.test(k.textContent || '')) continue;
      var v = k.parentNode && k.parentNode.querySelector('.bb5-chip__v');
      if (!v || !/^(все|усі)$/.test(v.textContent || '')) continue;
      v.textContent = settingLabel(pref);
      k.parentNode.className += ' bb5-chip--on';
    }
  }

  // ---------------------------------------------------------------- 8. без "Поддержать автора"
  // Three places in the original: the chip on the results screen, the button in its "Настройки"
  // window and the first item of the plugin settings in Lampa. They are removed from the page.
  var SUPPORT_RE = /Поддержать автора|Підтримати автора/;

  function removeSupport() {
    var i, list;
    list = document.querySelectorAll('.bb5-chip--support');
    for (i = 0; i < list.length; i++) list[i].parentNode && list[i].parentNode.removeChild(list[i]);
    list = document.querySelectorAll('.bb5-btn');
    for (i = 0; i < list.length; i++) {
      if (!SUPPORT_RE.test(list[i].textContent || '')) continue;
      var bar = list[i].parentNode;
      var target = (bar && /\bbb5-bar\b/.test(bar.className) && bar.children.length === 1) ? bar : list[i];
      if (target.parentNode) target.parentNode.removeChild(target);
    }
    list = document.querySelectorAll('.settings-param');
    for (i = 0; i < list.length; i++) {
      if (SUPPORT_RE.test(list[i].textContent || '') && list[i].parentNode) list[i].parentNode.removeChild(list[i]);
    }
  }

  // ---------------------------------------------------------------- 9. текст о неполной выдаче
  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  function rewritePartialNote() {
    var notes = document.querySelectorAll('.bb5-note');
    for (var i = 0; i < notes.length; i++) {
      var t = notes[i].textContent || '';
      var m = /^(Источников с неполной выдачей|Джерел із неповною видачею)[^:]*:\s*(\d+)/.exec(t);
      if (!m) continue;
      var n = Number(m[2]);
      var secs = Math.round(((window.BB8 && window.BB8.SEARCH_HARD_LIMIT_MS) || 12000) / 1000);
      if (/^Джерел/.test(m[1])) {
        notes[i].textContent = n + ' ' + plural(n, 'джерело не встигло', 'джерела не встигли', 'джерел не встигли') +
          ' віддати всі результати за ' + secs + ' ' + plural(secs, 'секунду', 'секунди', 'секунд') + '. Показано те, що встигли знайти.';
      } else {
        notes[i].textContent = n + ' ' + plural(n, 'источник не успел', 'источника не успели', 'источников не успели') +
          ' отдать все результаты за ' + secs + ' ' + plural(secs, 'секунду', 'секунды', 'секунд') + '. Показано то, что успели найти.';
      }
    }
  }

  // ---------------------------------------------------------------- 10. размер экрана, телевизор, ярлыки
  var SCALE_KEY = 'bbx_scale';
  var SCALE_VALUES = (function () {
    var v = {};
    for (var n = 75; n <= 200; n += 5) v[String(n)] = n + '%' + (n === 100 ? ' (как в оригинале)' : '');
    return v;
  })();

  function currentScale() {
    var v = '100';
    try { v = String(window.Lampa.Storage.get(SCALE_KEY, '100')); } catch (e) {}
    return SCALE_VALUES.hasOwnProperty(v) ? v : '100';
  }

  // The whole BLUE-BUTTON screen is sized in em from these two blocks, so one font-size scales it all
  function applyScale() {
    var el = document.getElementById('bbx-scale-css');
    if (!el) {
      el = document.createElement('style');
      el.id = 'bbx-scale-css';
      el.type = 'text/css';
      (document.head || document.documentElement).appendChild(el);
    }
    var v = currentScale();
    el.textContent = v === '100' ? '' : '.bb5-page,.bb5-loader{font-size:' + v + '%!important}';
  }

  // Lampa's own test for a TV-style screen (TV, Android TV box, no touch)
  function isTvScreen() {
    try {
      var P = window.Lampa.Platform;
      if (P && typeof P.screen === 'function') return !!P.screen('tv');
      if (P && typeof P.tv === 'function') return !!P.tv();
    } catch (e) {}
    return false;
  }

  function markTv() {
    if (isTvScreen() && document.body && !/\bbbx-tv\b/.test(document.body.className)) document.body.className += ' bbx-tv';
  }

  // On a TV the header (poster, title, rating) is made smaller so more result rows fit on the screen
  var TV_CSS =
    '.bbx-tv .bb5-hero{gap:1em!important;margin-bottom:.6em!important;align-items:center!important}' +
    '.bbx-tv .bb5-hero__poster{flex:0 0 3.6em!important;width:3.6em!important;height:5.4em!important;box-shadow:none!important}' +
    '.bbx-tv .bb5-hero__brand{font-size:.6em!important}' +
    '.bbx-tv .bb5-hero__title{font-size:1.5em!important;margin-top:.1em!important}' +
    '.bbx-tv .bb5-hero__meta{margin-top:.3em!important;font-size:.8em!important}' +
    '.bbx-tv .bb5-status{margin-top:.4em!important}' +
    '.bbx-tv .bb5-page{padding-top:1em!important}';

  // Quality labels: solid colours and white text, readable on any TV
  var BADGE_CSS =
    '.bb5-card__qbadge{background:#15803d!important;color:#fff!important;font-weight:800!important;font-size:1em!important;' +
      'padding:.25em .6em!important;border-radius:.4em!important;box-shadow:0 0 0 1px rgba(255,255,255,.25)!important}' +
    '.bb5-card__qbadge--4k{background:#1d4ed8!important}' +
    '.bb5-card__qbadge--hd{background:#0369a1!important}' +
    '.bb5-card__qbadge--sd{background:#b45309!important}';

  // ---------------------------------------------------------------- 5. "Качество" в начале настроек
  function moveQualityUp() {
    var S = L() && L().Settings;
    if (!S || !S.listener || typeof S.listener.follow !== 'function') return;
    S.listener.follow('open', function (e) {
      try {
        var body = e && e.body;
        if (!body || !body.find) return;
        // remove "Поддержать автора" before Lampa puts the remote focus on the first item
        body.find('.settings-param').each(function () {
          if (SUPPORT_RE.test(this.textContent || '')) window.$(this).remove();
        });
        var q = body.find('[data-name="' + QUALITY_KEY + '"]');
        var firstTitle = body.find('.settings-param-title').first();
        if (q.length && firstTitle.length) q.insertAfter(firstTitle);
        var sc = body.find('[data-name="' + SCALE_KEY + '"]');
        if (sc.length && q.length) sc.insertAfter(q);
      } catch (err) {}
    });
  }

  // ---------------------------------------------------------------- 2. логотип и подпись
  function removeLogo(BB) {
    if (BB.ASSETS) BB.ASSETS.ANDRPROD_LOGO = '';
  }

  function addSettings(BB) {
    var api = L() && L().SettingsApi;
    if (!api || typeof api.addParam !== 'function') return;
    var compId = (BB.PLUGIN_ID || 'blue_button_next_v2_full') + '_settings';
    api.addParam({
      component: compId,
      param: { name: QUALITY_KEY, type: 'select', values: QUALITY_VALUES, default: 'all' },
      field: {
        name: 'Качество',
        description: 'Показывать только это качество. Если его нет – ближайшее выше и ближайшее ниже.'
      }
    });
    api.addParam({
      component: compId,
      param: { name: SCALE_KEY, type: 'select', values: SCALE_VALUES, default: '100' },
      field: {
        name: 'Размер экрана BLUE-BUTTON',
        description: 'Текст, кнопки и строки результатов. На телевизоре обычно удобно 125–150%.'
      },
      onChange: function () { applyScale(); }
    });
    api.addParam({
      component: compId,
      param: { type: 'button' },
      field: {
        name: 'Личная доработка ' + ADDON_VERSION,
        description: 'Это не официальная версия. Зелёная кнопка и фильтр качества добавлены к плагину ' +
          'BLUE-BUTTON NEXT (автор ANDRPROD). Оригинал: ' + ORIGINAL_URL
      },
      onChange: function () {
        try { L().Noty.show('Оригинал плагина: ' + ORIGINAL_URL); } catch (e) {}
      }
    });
  }

  // ---------------------------------------------------------------- запуск
  var applied = false;
  function apply() {
    var BB = window.BB8;
    if (applied || !lampaReady() || !BB || !BB.SearchEngine || !BB.UI) return false;
    applied = true;
    injectCss();
    try { removeLogo(BB); } catch (e1) {}
    try { wrapSearch(BB); } catch (e2) {}
    try { addSettings(BB); } catch (e3) {}
    try { undoCollapsOff(BB); } catch (e4) {}
    try { moveQualityUp(); } catch (e5) {}
    try { watchLoader(); } catch (e6) {}
    try { hookQualityMenu(); } catch (e7) {}
    try { applyScale(); markTv(); } catch (e8) {}
    try {
      if (window.Lampa.Storage.listener && typeof window.Lampa.Storage.listener.follow === 'function') {
        window.Lampa.Storage.listener.follow('change', function (e) { if (e && e.name === SCALE_KEY) applyScale(); });
      }
    } catch (e9) {}
    return true;
  }

  var waited = 0;
  (function wait() {
    if (apply()) return;
    waited += 500;
    if (waited < 60000) setTimeout(wait, 500);
  })();
})();

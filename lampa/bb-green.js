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
 *      а если их нет – ближайшее качество выше и ближайшее ниже.
 * Если оригинал не найден за 60 с, дополнение ничего не делает.
 * Strict ES5 (старые телевизоры).
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.bb_green_addon_loaded) return;
  window.bb_green_addon_loaded = true;

  var ADDON_VERSION = '1.0.0';
  var ORIGINAL_URL = 'https://fikus-sup4ik.github.io/sinia_knopka.io/blue_button';
  var GREEN = '#16a34a';
  var GREEN_SOFT = 'rgba(22,163,74,.3)';
  var QUALITY_KEY = 'bbx_quality';
  var QUALITY_VALUES = { all: 'Любое', '2160': '4K (2160p)', '1440': '2K (1440p)', '1080': '1080p', '720': '720p', '480': '480p' };

  function L() { return window.Lampa; }

  // ---------------------------------------------------------------- 1. цвет кнопки
  function injectCss() {
    if (document.getElementById('bbx-green-css')) return;
    var css =
      '.full-start__button.button--bb3{background:' + GREEN_SOFT + '!important}' +
      '.full-start__button.button--bb3.focus,.full-start__button.button--bb3:hover{background:' + GREEN + '!important;color:#fff!important}' +
      '.full-start__button.button--bb3 svg circle{fill:' + GREEN + '!important}';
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
      return Number(q.rank) || 0;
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
    if (applied || !BB || !BB.SearchEngine || !BB.UI) return false;
    applied = true;
    injectCss();
    try { removeLogo(BB); } catch (e1) {}
    try { wrapSearch(BB); } catch (e2) {}
    try { addSettings(BB); } catch (e3) {}
    return true;
  }

  var waited = 0;
  (function wait() {
    if (apply()) return;
    waited += 500;
    if (waited < 60000) setTimeout(wait, 500);
  })();
})();

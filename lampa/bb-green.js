/*
 * GREEN-BUTTON – личная доработка плагина BLUE-BUTTON NEXT (не официальная версия).
 *
 * Дополнение к плагину BLUE-BUTTON NEXT, автор ANDRPROD.
 * Оригинал: https://fikus-sup4ik.github.io/sinia_knopka.io/blue_button
 *
 * Ставится в Lampa отдельной ссылкой ПОСЛЕ оригинала. Файл оригинала не меняет:
 *   1. кнопка на карточке – белые буквы GB на обычном фоне, как у соседних кнопок;
 *   2. логотип на экране поиска убран, в настройках плагина – строка о доработке и ссылка на оригинал;
 *   3. в настройках – "Качество": показываются только варианты выбранного качества,
 *      а если их нет – ближайшее качество выше и ближайшее ниже;
 *   4. источники не выключает (Collaps, выключенный версией 1.1.0, включается обратно);
 *   5. результаты – компактными строками вместо одинаковых больших картинок;
 *   6. на экране поиска у пустого источника видна причина ("нет фильма", "недоступен" и т. п.);
 *   7. качество, выбранное кнопкой "Качество" на экране результатов, запоминается для следующих поисков;
 *   8. убраны кнопки и пункт "Поддержать автора";
 *   9. понятнее текст об источниках, не успевших за лимит времени;
 *  10. "Размер экрана" 75–200 % с шагом 5 %; на телевизоре – компактный верхний блок;
 *      контрастные ярлыки качества;
 *  11. название на экране и в меню – GREEN-BUTTON с номером версии дополнения, синие элементы экрана –
 *      приглушённые тёмно-зелёные, спокойные ярлыки качества (строка об авторе ANDRPROD остаётся как есть);
 *  12. HDrezka: запросы через Android-приложение Lampa (без ограничений CORS),
 *      в настройках можно указать своё зеркало;
 *  13. у недоступного источника видно, какой адрес не ответил и почему;
 *  14. отдельный "Размер окон настроек" 75–200 %.
 *  Везде на экране вместо "BLUE-BUTTON NEXT 2.8.6" – "GREEN-BUTTON 1.6.0" (и в списке видеоплагинов Lampa);
 *  версия оригинала указана только в пункте "Личная доработка".
 * Если оригинал не найден за 60 с, дополнение ничего не делает.
 * Strict ES5 (старые телевизоры).
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.bb_green_addon_loaded) return;
  window.bb_green_addon_loaded = true;

  var ADDON_VERSION = '1.6.0';
  var ORIGINAL_URL = 'https://fikus-sup4ik.github.io/sinia_knopka.io/blue_button';
  var QUALITY_KEY = 'bbx_quality';
  var QUALITY_VALUES = { all: 'Любое', '2160': '4K (2160p)', '1440': '2K (1440p)', '1080': '1080p', '720': '720p', '480': '480p' };

  // Lampa's "Проверить статус" looks for the text "Lampa." in the file (no match -> "500, не подтверждён")
  function L() { return window.Lampa; }
  function lampaReady() { return !!(window.Lampa && window.Lampa.Storage && window.Lampa.SettingsApi); }

  // ---------------------------------------------------------------- 1. цвет кнопки
  function injectCss() {
    if (document.getElementById('bbx-green-css')) return;
    var css =
      // the card button: white letters GB on the usual background, like the other buttons of the row
      '.full-start__button.button--bb3 svg.bbx-gb path{fill:none!important;stroke:currentColor!important}' +
      // compact result rows: quality on the left, voice and source on the right
      '.bb5-cards{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:.6em!important}' +
      '@media(max-width:860px){.bb5-cards{grid-template-columns:1fr!important}}' +
      '.bb5-card{display:flex!important;align-items:center;min-height:4.4em}' +
      '.bb5-card.focus,.bb5-card:hover{transform:scale(1.015)!important}' +
      // a picture on the left, like in WTCH: episode still for series, backdrop for films; quality on top of it
      '.bb5-card__poster{flex:0 0 9.6em;width:9.6em!important;padding-top:0!important;height:5.4em!important;align-self:center;' +
        'background:rgba(255,255,255,.06)!important;border-radius:.6em}' +
      '.bb5-card__img{opacity:1!important}' +
      '.bb5-card__shade{background:linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.55) 100%)!important}' +
      '.bb5-card__play,.bb5-card__srcbadge{display:none!important}' +
      '.bb5-card__qbadge{top:auto!important;bottom:.35em!important;right:.35em!important;font-size:.85em!important}' +
      '.bb5-card__epnum{top:.35em!important;left:.35em!important;font-size:.8em!important}' +
      '.bb5-card__body{flex:1 1 auto;min-width:0;padding:.55em .9em!important}' +
      '.bb5-card__title{font-size:.95em!important;opacity:.75}' +
      '.bb5-card__sub{font-size:1.02em!important;opacity:1!important;font-weight:600;margin-top:.15em!important}' +
      '.bb5-card__src{font-size:.82em!important}' +
      '.bbx-tl .time-line{margin-top:.45em}' +
      '.bbx-tl .time-line-details{display:block;margin-top:.3em;font-size:.8em;opacity:.8}' +
      '.bbx-tl .time-line.hide ~ .time-line-details{display:none}' +
      '.bb5-chip--support{display:none!important}' +
      TV_CSS + BADGE_CSS;
    var s = document.createElement('style');
    s.id = 'bbx-green-css';
    s.type = 'text/css';
    s.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(s);
  }

  // ---------------------------------------------------------------- картинки серий
  // Series rows get the still of their own episode from TMDB (the original shows one backdrop everywhere)
  var stillCache = {}; // 'tvId:season' -> {wait:[callbacks]} while loading, then {eps:{n:path}}

  function activeMovie() {
    try {
      var a = L().Activity.active();
      return a && a.movie ? a.movie : null;
    } catch (e) { return null; }
  }

  function loadSeason(tvId, season, done) {
    var key = tvId + ':' + season;
    var c = stillCache[key];
    if (c) { if (c.eps) done(c.eps); else c.wait.push(done); return; }
    c = stillCache[key] = { wait: [done] };
    var q = ['language=ru-RU'];
    try { var k = L().TMDB.key ? L().TMDB.key() : ''; if (k) q.push('api_key=' + encodeURIComponent(k)); } catch (e) {}
    var url;
    try { url = L().TMDB.api('tv/' + tvId + '/season/' + season + '?' + q.join('&')); } catch (e2) { return; }
    var fail = function () { delete stillCache[key]; };
    try {
      var net = new (L().Reguest)();
      net.timeout(12000);
      net.silent(url, function (json) {
        var eps = {};
        var list = (json && json.episodes) || [];
        for (var i = 0; i < list.length; i++) if (list[i].still_path) eps[list[i].episode_number] = list[i].still_path;
        stillCache[key] = { eps: eps };
        for (var j = 0; j < c.wait.length; j++) { try { c.wait[j](eps); } catch (e4) {} }
      }, fail);
    } catch (e3) { fail(); }
  }

  function stillUrl(path) {
    try { return L().TMDB.image('t/p/w300' + path); } catch (e) {}
    return 'https://image.tmdb.org/t/p/w300' + path;
  }

  function episodeStills() {
    var nodes = document.querySelectorAll('.bb5-card__epnum');
    if (!nodes.length) return;
    var movie = activeMovie();
    if (!movie || !movie.id || (movie.source && movie.source !== 'tmdb' && movie.source !== 'cub')) return;
    for (var i = 0; i < nodes.length; i++) {
      var num = nodes[i];
      if (num.getAttribute('data-bbx-still')) continue;
      var m = /S(\d+)E(\d+)/i.exec(num.textContent || '');
      if (!m) continue;
      num.setAttribute('data-bbx-still', '1');
      (function (poster, season, ep) {
        loadSeason(movie.id, season, function (eps) {
          if (!eps[ep] || !poster) return;
          var img = poster.querySelector('.bb5-card__img');
          if (!img) {
            img = document.createElement('img');
            img.className = 'bb5-card__img';
            img.setAttribute('alt', '');
            poster.insertBefore(img, poster.firstChild);
          }
          img.setAttribute('src', stillUrl(eps[ep]));
        });
      })(num.parentNode, parseInt(m[1], 10), parseInt(m[2], 10));
    }
  }

  // ---------------------------------------------------------------- тайм-коды
  // The original saves progress under its own key ("id_season_episode") and draws no progress bar.
  // Here the player gets Lampa's usual key (the one Lampa itself uses for series and films),
  // and every result row shows the bar and the time, like WTCH.
  function tlInfo(card, season, episode) {
    var Lm = L();
    if (!card || !Lm.Utils || !Lm.Utils.hash || !Lm.Timeline) return null;
    var tv = !!card.original_name && season !== null && season !== undefined && episode !== null && episode !== undefined;
    var hash;
    if (tv) {
      season = parseInt(season, 10); episode = parseInt(episode, 10);
      if (isNaN(season) || isNaN(episode)) return null;
      hash = Lm.Utils.hash([season, season > 10 ? ':' : '', episode, card.original_name].join(''));
    } else {
      var t = card.original_title || card.original_name || card.title || card.name;
      if (!t) return null;
      hash = Lm.Utils.hash(t);
    }
    var meta = null;
    try { if (Lm.Timeline.link) meta = tv ? Lm.Timeline.link(card, season, episode) : Lm.Timeline.link(card); } catch (e) {}
    return Lm.Timeline.view(hash, meta || undefined);
  }

  var playCtx = null;

  function fixTimeline(data) {
    if (!data || !playCtx || Date.now() > playCtx.until) return;
    var items = playCtx.items, it = null;
    for (var i = 0; i < items.length; i++) if (items[i] && items[i].url && items[i].url === data.url) { it = items[i]; break; }
    if (!it) return;
    var tl = tlInfo(playCtx.card, it.mediaType === 'tv' ? it.season : null, it.mediaType === 'tv' ? it.episode : null);
    if (tl) data.timeline = tl;
  }

  function wrapPlayer(BB) {
    var PM = BB.PlayerManager, P = L().Player;
    if (!PM || typeof PM.play !== 'function' || !P || typeof P.play !== 'function' || PM.__bbxTl) return;
    PM.__bbxTl = true;
    var origPM = PM.play;
    PM.play = function (item, all, query) {
      // rows of other plugins are started by those plugins with their own time codes
      playCtx = item && !(item.resolveType === 'plugin_harvest' && !item.url)
        ? { items: [item].concat(all || []), card: (query && query.rawCard) || activeMovie(), until: Date.now() + 120000 }
        : null;
      return origPM.apply(this, arguments);
    };
    var origPlay = P.play;
    P.play = function (data) {
      try { fixTimeline(data); } catch (e) {}
      if (playCtx) setTimeout(function () { playCtx = null; }, 0); // the playlist follows right away
      return origPlay.apply(this, arguments);
    };
    if (typeof P.playlist === 'function') {
      var origList = P.playlist;
      P.playlist = function (list) {
        try { if (list && list.length) for (var i = 0; i < list.length; i++) fixTimeline(list[i]); } catch (e) {}
        return origList.apply(this, arguments);
      };
    }
  }

  function rowTimelines() {
    var cards = document.querySelectorAll('.bb5-card');
    if (!cards.length) return;
    var movie = activeMovie();
    if (!movie) return;
    var T = L().Timeline;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.getAttribute('data-bbx-tl')) continue;
      c.setAttribute('data-bbx-tl', '1');
      var body = c.querySelector('.bb5-card__body');
      if (!body) continue;
      var num = c.querySelector('.bb5-card__epnum');
      var tl;
      if (num) {
        var m = /S(\d+)E(\d+)/i.exec(num.textContent || '');
        if (!m) continue;
        tl = tlInfo(movie, m[1], m[2]);
      } else {
        if (movie.original_name) continue; // a series row without an episode number
        tl = tlInfo(movie, null, null);
      }
      if (!tl) continue;
      try {
        var box = window.$('<div class="bbx-tl"></div>');
        box.append(T.render(tl)).append(T.details(tl));
        window.$(body).append(box);
      } catch (e) {}
    }
  }

  // ---------------------------------------------------------------- 1. кнопка GB
  // Letters drawn with lines, so they look the same on every TV whatever fonts it has
  var GB_ICON = '<svg class="bbx-gb" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M14.14 11.53A5.4 5.4 0 1 0 15.4 15.2H11.4M18.6 9.6V20.4M18.6 9.6H22.4A2.7 2.7 0 0 1 22.4 15H18.6' +
    'M18.6 15H22.8A2.7 2.7 0 0 1 22.8 20.4H18.6" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>';

  function gbIcon() {
    var list = document.querySelectorAll('.full-start__button.button--bb3');
    for (var i = 0; i < list.length; i++) {
      var svg = list[i].querySelector('svg');
      if (svg && /\bbbx-gb\b/.test(svg.getAttribute('class') || '')) continue;
      var tmp = document.createElement('div');
      tmp.innerHTML = GB_ICON;
      if (svg) svg.parentNode.replaceChild(tmp.firstChild, svg);
      else list[i].insertBefore(tmp.firstChild, list[i].firstChild);
    }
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

  function hostOf(url) {
    var m = /^[a-z]+:\/\/([^\/?#:]+)/i.exec(String(url || ''));
    return m ? m[1].replace(/^www\./i, '') : '';
  }

  // The last failed request of the source: "rezka.ag, нет ответа" / "kvk.zone, HTTP 403" / "x.com, CORS"
  function failDetail(st) {
    var log = st && st.trace && st.trace.httpLog;
    if (!log || !log.length) return '';
    for (var i = log.length - 1; i >= 0; i--) {
      var e = log[i];
      if (!e) continue;
      // the plugin sometimes logs jQuery's statusCode function instead of a number
      var status = typeof e.status === 'number' ? e.status : (parseInt(e.status, 10) || 0);
      if (!status) {
        var m = /\b(?:HTTP\s*)?([45]\d\d)\b/.exec(String(e.error || ''));
        if (m) status = Number(m[1]);
      }
      var failed = e.corsError || status === 0 || status >= 400 || (e.error && e.state !== 'SUCCESS');
      if (!failed) continue;
      var host = hostOf(e.url);
      var why = e.corsError ? 'CORS' : (status ? 'HTTP ' + status : 'нет ответа');
      return host ? host + ', ' + why : why;
    }
    return '';
  }

  function reasonText(st) {
    var S = (window.BB8 && window.BB8.STATUS) || {};
    var err = String(st.error || '');
    var d = '';
    try { d = failDetail(st); } catch (e) {}
    function wd(t) { return d ? t + ' (' + d + ')' : t; }
    if (/cloudflare|captcha/i.test(err)) return wd('капча');
    switch (st.state) {
      case S.EMPTY: return 'нет фильма';
      case S.NETWORK_ERROR:
      case S.CORS_ERROR: return wd('недоступен');
      case S.TIMEOUT: return 'не успел';
      case S.AUTH_REQUIRED: return 'нужен токен';
      case S.PARSE_ERROR: return 'ошибка ответа';
      case S.HTTP_ERROR:
        // jQuery reports a failed connection as "error" (HTTP 0)
        if (!err || /^error$/i.test(err) || /HTTP 0\b|сетев/i.test(err)) return wd('недоступен');
        if (/\b(404|410)\b/.test(err)) return wd('адрес удалён');
        if (/\b(401|403)\b/.test(err)) return wd('доступ закрыт');
        return wd('ошибка сайта');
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
      try { gbIcon(); } catch (eg) {}
      try { episodeStills(); } catch (est) {}
      try { rowTimelines(); } catch (etl) {}
      try { updateQualityChip(); } catch (eq) {}
      try { removeSupport(); } catch (es) {}
      try { rewritePartialNote(); } catch (en) {}
      try { recolorCss(); } catch (ec) {}
      try { brandVersion(); } catch (ev) {}
      var el = document.querySelector('.bb5-loader__list');
      if (!el || el === watched) return;
      if (listObs) listObs.disconnect();
      watched = el;
      listObs = new MutationObserver(function () { try { annotateChips(el); } catch (e) {} });
      listObs.observe(el, { childList: true });
      try { annotateChips(el); } catch (e2) {}
    }).observe(document.body, { childList: true, subtree: true });
  }

  // ---------------------------------------------------------------- 11. GREEN-BUTTON и зелёный экран
  var NAME_RE = /BLUE-BUTTON(?: NEXT)?/g;
  // the author line and the link to the original keep the original name
  function keepName(t) { return /ANDRPROD|Оригинал|Оригінал|fikus-sup4ik/.test(t); }
  // "BLUE-BUTTON NEXT 2.8.6" / "BLUE-BUTTON NEXT v2.8.6" -> "GREEN-BUTTON 1.6.0": the version of the original
  // is replaced by the version of this add-on; the original version stays only in the "Личная доработка" note
  var versionRe = null;
  function nameVersionRe() {
    if (versionRe) return versionRe;
    var v = window.BB8 && window.BB8.VERSION;
    if (!v) return null;
    versionRe = new RegExp('BLUE-BUTTON(?: NEXT)?( v| )' + String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![0-9])', 'g');
    return versionRe;
  }
  function renameText(t) {
    if (keepName(t)) return t;
    var re = nameVersionRe();
    if (re) t = t.replace(re, function (m, sep) { return 'GREEN-BUTTON' + sep + ADDON_VERSION; });
    return t.replace(NAME_RE, 'GREEN-BUTTON');
  }

  // Lampa's list of video plugins: the original registers itself there as "BLUE-BUTTON NEXT 2.8.6"
  function renameManifest(BB) {
    var list = L().Manifest && L().Manifest.plugins;
    if (!list || !list.length) return;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p || p.component !== BB.COMPONENT_ID) continue;
      p.name = 'GREEN-BUTTON';
      p.version = ADDON_VERSION;
      p.description = 'GREEN-BUTTON ' + ADDON_VERSION + ' – личная доработка BLUE-BUTTON NEXT ' + BB.VERSION + ' (автор ANDRPROD)';
    }
  }

  // Lampa's Extensions screen shows the names the user gave to the plugins: they are not touched
  function inExtensions(node) {
    for (var n = node; n && n.nodeType !== 9; n = n.parentNode) {
      if (n.nodeType === 1 && /(^|\s)extensions(__[a-z-]+)?(\s|$)/.test(n.className || '')) return true;
    }
    return false;
  }

  function renameNode(node) {
    if (!node || inExtensions(node)) return;
    if (node.nodeType === 3) {
      var v = node.nodeValue;
      if (v && v.indexOf('BLUE-BUTTON') !== -1) {
        var n = renameText(v);
        if (n !== v) node.nodeValue = n;
      }
      return;
    }
    if (node.nodeType !== 1 || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
    if ((node.textContent || '').indexOf('BLUE-BUTTON') === -1) return;
    var kids = node.childNodes;
    for (var i = 0; i < kids.length; i++) renameNode(kids[i]);
  }

  function watchNames() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    renameNode(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'characterData') { renameNode(m.target); continue; }
        for (var j = 0; j < m.addedNodes.length; j++) renameNode(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // texts the plugin takes from its dictionary (titles of windows, notes)
  function renameDict(BB) {
    var D = BB.I18n && BB.I18n.DICT;
    if (!D) return;
    for (var lang in D) {
      if (!Object.prototype.hasOwnProperty.call(D, lang) || !D[lang]) continue;
      for (var k in D[lang]) {
        if (Object.prototype.hasOwnProperty.call(D[lang], k) && typeof D[lang][k] === 'string') {
          D[lang][k] = renameText(D[lang][k]);
        }
      }
    }
  }

  // blue of the plugin's own style sheet -> calm dark green (bright green looks acid on a TV)
  var RECOLOR = [
    [/#2563eb/gi, '#166534'], [/#3b82f6/gi, '#15803d'], [/#60a5fa/gi, '#22c55e'], [/#7aa7ff/gi, '#86efac'],
    [/#1d4ed8/gi, '#14532d'], [/#93c5fd/gi, '#86efac'], [/#bfdbfe/gi, '#bbf7d0'],
    [/rgba\(\s*37\s*,\s*99\s*,\s*235/g, 'rgba(22,101,52'],
    [/rgba\(\s*59\s*,\s*130\s*,\s*246/g, 'rgba(21,128,61'],
    [/rgba\(\s*96\s*,\s*165\s*,\s*250/g, 'rgba(34,197,94']
  ];

  function recolorCss() {
    var el = document.getElementById('bb28-css');
    if (!el || el.getAttribute('data-bbx-green') === '1') return;
    var css = el.textContent || '';
    for (var i = 0; i < RECOLOR.length; i++) css = css.replace(RECOLOR[i][0], RECOLOR[i][1]);
    // the card button keeps Lampa's usual background and focus, without any colour of its own
    css = css.replace(/\.button--bb3(?:\.focus\s*,\s*\.button--bb3:hover)?\s*\{[^}]*\}/g, '');
    el.setAttribute('data-bbx-green', '1');
    el.textContent = css;
  }

  // the header shows the version of this add-on, not of the original
  function brandVersion() {
    var el = document.querySelector('.bb5-hero__brand span');
    if (el && el.textContent !== ADDON_VERSION) el.textContent = ADDON_VERSION;
  }

  // ---------------------------------------------------------------- 12. HDrezka
  var MIRROR_KEY = 'bbx_rezka_mirror';
  var REZKA_RE = /^https?:\/\/(?:[^\/?#]*\.)?(?:kvk\.zone|rezka\.ag|hdrezka\.[a-z]+|rezka\.[a-z]+)(?=[\/:?#]|$)/i;

  function rezkaMirror() {
    var v = '';
    try { v = String(L().Storage.get(MIRROR_KEY, '') || ''); } catch (e) {}
    v = v.replace(/^\s+|\s+$/g, '');
    if (!v) return '';
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    var m = /^(https?:\/\/[^\/?#\s]+)/i.exec(v);
    return m ? m[1].replace(/\/+$/, '') : '';
  }

  function isRezkaUrl(url) {
    url = String(url || '');
    if (REZKA_RE.test(url)) return true;
    var mir = rezkaMirror();
    return !!mir && hostOf(url) === hostOf(mir);
  }

  // Lampa on Android sends "native" requests through the app itself: no CORS limits of the WebView.
  // In a browser Lampa falls back to its usual request, so nothing gets worse there.
  function rezkaArgs(url, opts) {
    if (!isRezkaUrl(url)) return null;
    var o = {};
    if (opts) for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) o[k] = opts[k];
    o.transport = 'native';
    var mir = rezkaMirror();
    // the plugin tries kvk.zone first, then rezka.ag: the mirror takes the place of kvk.zone
    if (mir && /^https?:\/\/(?:[^\/?#]*\.)?kvk\.zone(?=[\/:?#]|$)/i.test(url)) {
      url = mir + url.replace(/^https?:\/\/[^\/?#]+/i, '');
    }
    return { url: url, opts: o };
  }

  function wrapHttp(BB) {
    var H = BB.Http;
    if (!H || H.__bbx) return;
    var g = H.getText, p = H.postText, j = H.getJSON;
    if (typeof g === 'function') H.getText = function (url, opts, onOk, onErr) {
      var a = rezkaArgs(url, opts);
      return a ? g.call(this, a.url, a.opts, onOk, onErr) : g.apply(this, arguments);
    };
    if (typeof j === 'function') H.getJSON = function (url, opts, onOk, onErr) {
      var a = rezkaArgs(url, opts);
      return a ? j.call(this, a.url, a.opts, onOk, onErr) : j.apply(this, arguments);
    };
    if (typeof p === 'function') H.postText = function (url, postData, opts, onOk, onErr) {
      var a = rezkaArgs(url, opts);
      return a ? p.call(this, a.url, postData, a.opts, onOk, onErr) : p.apply(this, arguments);
    };
    H.__bbx = true;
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

  var MODAL_KEY = 'bbx_modal_scale';
  function currentModalScale() {
    var v = '100';
    try { v = String(window.Lampa.Storage.get(MODAL_KEY, '100')); } catch (e) {}
    return SCALE_VALUES.hasOwnProperty(v) ? v : '100';
  }

  // the windows "Настройки", "Источники", "Плагины" and the choice of a variant
  function applyModalScale() {
    var el = document.getElementById('bbx-modal-css');
    if (!el) {
      el = document.createElement('style');
      el.id = 'bbx-modal-css';
      el.type = 'text/css';
      (document.head || document.documentElement).appendChild(el);
    }
    var v = currentModalScale();
    el.textContent = v === '100' ? '' : '.bb5-set-wrap{font-size:' + v + '%!important}';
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

  // Quality labels: calm, in the tone of the screen. 1080p dark green, 4K the same with a bright frame,
  // 720p and lower grey (dimmer for SD). Text stays white or near white for a TV.
  var BADGE_CSS =
    '.bb5-card__qbadge{background:#14532d!important;color:#ecfdf5!important;font-weight:800!important;font-size:1em!important;' +
      'padding:.25em .6em!important;border-radius:.4em!important;box-shadow:none!important}' +
    '.bb5-card__qbadge--4k{background:#14532d!important;color:#fff!important;box-shadow:0 0 0 2px #4ade80!important}' +
    '.bb5-card__qbadge--hd{background:rgba(255,255,255,.16)!important;color:#f1f5f9!important}' +
    '.bb5-card__qbadge--sd{background:rgba(255,255,255,.08)!important;color:#cbd5e1!important}';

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
        var ms = body.find('[data-name="' + MODAL_KEY + '"]');
        if (ms.length && sc.length) ms.insertAfter(sc);
        // the mirror goes to the "Сеть" group, after the proxy address
        var mr = body.find('[data-name="' + MIRROR_KEY + '"]');
        var px = body.find('[data-name$="cors_proxy"]').last();
        if (mr.length && px.length) mr.insertAfter(px);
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
        name: 'Размер экрана',
        description: 'Экран поиска: текст, кнопки и строки результатов. На телевизоре обычно удобно 125–150%.'
      },
      onChange: function () { applyScale(); }
    });
    api.addParam({
      component: compId,
      param: { name: MODAL_KEY, type: 'select', values: SCALE_VALUES, default: '100' },
      field: {
        name: 'Размер окон настроек',
        description: 'Окна "Настройки", "Источники", "Плагины" и выбор варианта. Отдельно от размера экрана.'
      },
      onChange: function () { applyModalScale(); }
    });
    api.addParam({
      component: compId,
      param: { name: MIRROR_KEY, type: 'input', values: '', default: '', placeholder: 'например, hdrezka.me' },
      field: {
        name: 'Зеркало HDrezka',
        description: 'Свой адрес HDrezka, если kvk.zone и rezka.ag не открываются. Пусто – как в оригинале.'
      }
    });
    api.addParam({
      component: compId,
      param: { type: 'button' },
      field: {
        name: 'Личная доработка ' + ADDON_VERSION,
        description: 'Это не официальная версия. GREEN-BUTTON – зелёная кнопка, фильтр качества и другие изменения поверх плагина ' +
          'BLUE-BUTTON NEXT ' + (BB.VERSION || '') + ' (автор ANDRPROD). Оригинал: ' + ORIGINAL_URL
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
    try { applyScale(); applyModalScale(); markTv(); } catch (e8) {}
    try { wrapHttp(BB); } catch (e10) {}
    try { renameDict(BB); } catch (e11) {}
    try { recolorCss(); watchNames(); } catch (e12) {}
    try { renameManifest(BB); } catch (e13) {}
    try { wrapPlayer(BB); } catch (e14) {}
    try {
      if (window.Lampa.Storage.listener && typeof window.Lampa.Storage.listener.follow === 'function') {
        window.Lampa.Storage.listener.follow('change', function (e) {
          if (e && e.name === SCALE_KEY) applyScale();
          if (e && e.name === MODAL_KEY) applyModalScale();
        });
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

/*
 * Lampa plugin: "Экспорт плагинов"
 *
 * Отчёт:
 *   - общий: плагины с названиями и версиями из их манифестов, загруженные скрипты, все настройки (секреты скрыты);
 *   - поиск по слову: где слово встречается в коде плагинов и в настройках (пустое слово – общий отчёт);
 *   - настройки одного плагина: показать или сохранить для переноса.
 * Перенос на другое устройство без CUB:
 *   - "Сохранить бэкап": плагины и настройки (по желанию закладки, история, тайм-коды, пароли и токены) в файл .json;
 *   - "Загрузить бэкап": из файла, из буфера обмена, вставкой текста или по ссылке.
 * На Android файлы сохраняет и открывает браузер: страница backup.html из той же папки, что и плагин.
 * Идентификаторы устройства, аккаунт CUB и кеши не сохраняются и не загружаются.
 * Плагин ничего никуда не отправляет.
 */
(function () {
    'use strict';

    if (window.plugin_export_ready) return;
    window.plugin_export_ready = true;

    var VERSION = '2.2.0';

    /* Адрес самого плагина: страница сохранения backup.html лежит в той же папке.
       Кто выложит плагин у себя, выкладывает рядом и страницу, и пользуется своей копией. */
    var SCRIPT_URL = '';
    try { if (document.currentScript && document.currentScript.src) SCRIPT_URL = document.currentScript.src; } catch (e) {}
    var FORMAT = 'lampa-plugin-export';

    try {
        Lampa.Manifest.plugins = { type: 'other', version: VERSION, name: 'Экспорт плагинов', description: 'Отчёт о плагинах, поиск по слову, перенос плагинов и настроек через файл', component: 'plugin_export' };
    } catch (e) {}

    /* ---------------------------------------------------------------- классы ключей */

    /* В отчёте значения таких ключей скрываются */
    var SECRET_RE = /token|pass|auth|secret|email|mail|uid|guid|unic|_id$|did$|dev_id|device|cookie|account|login|profile|session|phone|key$|_key|apikey|credential|ticket|payload|peregon|nws|telemetry|installation/i;
    var EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]+/g;
    var MAX_VALUE = 200;

    /* Привязано к устройству или к аккаунту CUB: не переносится никогда */
    var DEVICE_RE = /^account|^cub_|^app\.js$|^platform$|^lampa_uid$|^metric_|^vast_|^_ym|uid$|uid_|unic_id|_did$|dev_id|device_id|device_name|installation_id|nws|^peregon|telemetry|^activity$|^file_view|^showy_marketing|^plugin_export_/i;
    /* Служебные отметки и кеши: не переносятся */
    var SKIP_RE = /_update_time$|^lumio_content_|^lumio_sources_v|^lumio_voice_coverage|^lumio_serial_choice_|^recomends_|_seen$|_quota$|^helper$|^z01_geo$|_ping$|_np_at$|_ru_ok$|^lampa_tube_(history|affinity|notify_last)|_lsid$|_reqnum$|_lasthit$/i;
    /* Ключи со словом cache: длинные значения – кеш, короткие – настройки вроде "cache_on" */
    var CACHE_RE = /cache/i;
    var CACHE_MIN = 300;
    /* Закладки, история, выбор озвучек: только если выбрано */
    var HISTORY_RE = /^favorite$|^custom_favorite$|^online_view$|^online_watched_last$|^search_history$|^timetable$|^torrents_view$|online_choice_|^online_last_balanser$|^lampac_resume_history|^user_clarifys$|^ser_clarifys$|^bwa_resume$|^bwa_lastvoice$|^bwa_title_src$|^z01_season_last$|^z01_reach$|^shots_/i;
    /* Пароли, токены, ключи: только если выбрано */
    var SECRET_KEY_RE = /token|pass|secret|auth|key$|_key|apikey|credential|ticket|payload|^kinobaza_email$/i;

    function classify(key, value) {
        if (DEVICE_RE.test(key)) return 'device';
        if (SKIP_RE.test(key)) return 'cache';
        if (CACHE_RE.test(key) && String(value || '').length > CACHE_MIN) return 'cache';
        if (HISTORY_RE.test(key)) return 'history';
        if (SECRET_KEY_RE.test(key)) return 'secret';
        return 'setting';
    }

    /* ---------------------------------------------------------------- хранилище */

    function allKeys() {
        try { if (Lampa.Storage.keys) return Lampa.Storage.keys().slice(); } catch (e) {}
        var keys = [];
        try { for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e2) {}
        return keys;
    }

    function readValue(key) {
        try { if (Lampa.Storage.value) return Lampa.Storage.value(key, '') + ''; } catch (e) {}
        try { return localStorage.getItem(key) || ''; } catch (e2) { return ''; }
    }

    function writeValue(key, value) {
        try { if (Lampa.Storage.restore) { Lampa.Storage.restore(key, value); return true; } } catch (e) {}
        try { localStorage.setItem(key, value); return true; } catch (e2) { return false; }
    }

    /* Тайм-коды лежат в file_view или file_view_<профиль CUB> – берём тот, что сейчас используется */
    function timelineFile() {
        try { if (Lampa.Timeline && Lampa.Timeline.filename) return Lampa.Timeline.filename(); } catch (e) {}
        return 'file_view';
    }

    function parseJson(text, def) {
        try { var v = JSON.parse(text); return v === null || v === undefined ? def : v; } catch (e) { return def; }
    }

    function str(v) {
        if (v === undefined || v === null) return '';
        return typeof v === 'string' ? v : JSON.stringify(v);
    }

    function cleanUrl(u) {
        return u ? String(u).split('?')[0].split('#')[0] : '';
    }

    function absUrl(u) {
        if (!u) return '';
        if (/^https?:\/\//i.test(u)) return u;
        if (u.indexOf('//') === 0) return location.protocol + u;
        try { return new URL(u, location.href).href; } catch (e) { return u; }
    }

    function today() { return new Date().toISOString().slice(0, 10); }

    /* Приложение Lampa на Android не умеет сохранять и открывать файлы: это делает браузер */
    function isAndroidApp() {
        return typeof window.AndroidJS !== 'undefined' && typeof window.AndroidJS.openBrowser === 'function';
    }

    function pageUrl() {
        var src = cleanUrl(SCRIPT_URL);
        if (!/^https?:\/\//i.test(src)) return '';
        return src.replace(/[^\/]*$/, '') + 'backup.html';
    }

    /* Браузер можно открыть, если это приложение на Android и известен адрес страницы */
    function canUseBrowser() {
        return isAndroidApp() && !!pageUrl();
    }

    /* Проверяем, что страница лежит рядом с плагином. Если сервер не дал ответа (сеть, CORS) – всё равно пробуем */
    function withPage(cb) {
        var url = pageUrl();
        fetchText(url, function (text, err) {
            if (!text && /HTTP 4\d\d/.test(err || '')) {
                Lampa.Noty.show('Рядом с плагином нет страницы backup.html (' + err + '). Используйте копирование');
                return;
            }
            cb(url);
        });
    }

    function openBrowser(url) {
        try { if (Lampa.Android && Lampa.Android.openBrowser) return Lampa.Android.openBrowser(url); } catch (e) {}
        window.AndroidJS.openBrowser(url);
    }

    function b64url(text) {
        return btoa(unescape(encodeURIComponent(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    /* Текст уходит в часть ссылки после "#": браузер не отправляет её на сервер */
    function saveViaBrowser(text, name, mime, title) {
        var data = '#' + b64url(JSON.stringify({ name: name, mime: mime, title: title || '', text: text }));
        if (data.length > 1500000) { Lampa.Noty.show('Слишком большой для браузера, используйте копирование'); return; }
        Lampa.Noty.show('Открываю браузер…');
        withPage(function (url) { openBrowser(url + data); });
    }

    function plural(n, one, few, many) {
        var m10 = n % 10, m100 = n % 100;
        if (m10 === 1 && m100 !== 11) return one;
        if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
        return many;
    }

    /* ---------------------------------------------------------------- плагины */

    function getPluginsList() {
        var raw = parseJson(readValue('plugins'), []);
        var list = [];
        if (!Array.isArray(raw)) raw = [];
        raw.forEach(function (p) {
            if (typeof p === 'string') list.push({ url: p, status: 1, name: '' });
            else if (p && p.url) list.push({ url: p.url, status: p.status === undefined ? 1 : p.status, name: p.name || '', author: p.author || '' });
        });
        return list;
    }

    function getManifests() {
        var m = [];
        try { m = Lampa.Manifest.plugins; } catch (e) {}
        if (!m) return [];
        if (!Array.isArray(m)) m = [m];
        return m.filter(function (x) { return x && typeof x === 'object' && x.name; });
    }

    function getLoadedScripts() {
        var res = [];
        var scripts = document.getElementsByTagName('script');
        for (var i = 0; i < scripts.length; i++) {
            var src = cleanUrl(scripts[i].src);
            if (src && res.indexOf(src) < 0) res.push(src);
        }
        return res;
    }

    function fetchText(url, cb) {
        try {
            var xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.timeout = 15000;
            xhr.onload = function () {
                var ok = xhr.status >= 200 && xhr.status < 300 && xhr.responseText;
                cb(ok ? xhr.responseText : null, xhr.responseText ? 'HTTP ' + xhr.status : 'пустой ответ, HTTP ' + xhr.status);
            };
            xhr.onerror = function () { cb(null, 'ошибка сети/CORS'); };
            xhr.ontimeout = function () { cb(null, 'таймаут'); };
            xhr.send();
        } catch (e) { cb(null, e.message); }
    }

    /* Скачивает код всех плагинов и загруженных скриптов: url -> {text, err} */
    function fetchSources(done) {
        var urls = [];
        getPluginsList().forEach(function (p) { var u = cleanUrl(absUrl(p.url)); if (u && urls.indexOf(u) < 0) urls.push(u); });
        getLoadedScripts().forEach(function (s) { if (urls.indexOf(s) < 0 && !/\/(app|vender|vendor)[^/]*\.js/i.test(s)) urls.push(s); });
        var res = {};
        var left = urls.length;
        if (!left) return done(urls, res);
        urls.forEach(function (u) {
            fetchText(u, function (text, err) {
                res[u] = { text: text, err: err };
                if (--left === 0) done(urls, res);
            });
        });
    }

    /* Манифест относится к файлу, в коде которого есть его название (и компонент, если он указан) */
    function matchManifests(sources) {
        var byUrl = {};
        var unmatched = [];
        getManifests().forEach(function (m) {
            var found = null;
            for (var u in sources) {
                if (!sources.hasOwnProperty(u) || !sources[u].text) continue;
                var t = sources[u].text;
                var hasName = t.indexOf("'" + m.name + "'") >= 0 || t.indexOf('"' + m.name + '"') >= 0 || t.indexOf('`' + m.name + '`') >= 0;
                var hasComp = !m.component || t.indexOf(m.component) >= 0;
                if (hasName && hasComp) { found = u; break; }
            }
            if (found) (byUrl[found] = byUrl[found] || []).push(m);
            else unmatched.push(m);
        });
        return { byUrl: byUrl, unmatched: unmatched };
    }

    function manifestText(m) {
        return m.name + (m.version ? ' v' + m.version : '') + (m.description ? ' – ' + m.description : '');
    }

    /* ---------------------------------------------------------------- настройки в отчёте */

    function shownValue(key, v) {
        if (SECRET_RE.test(key)) return '*** (скрыто)';
        if (v.length > MAX_VALUE) return '(длинное значение, ' + v.length + ' символов)';
        return v.replace(EMAIL_RE, '***@***');
    }

    function getSettings() {
        return allKeys().sort().map(function (k) {
            var v = readValue(k);
            return { key: k, raw: v, value: shownValue(k, v) };
        });
    }

    function header(title) {
        var out = [];
        out.push('# ' + title);
        out.push('');
        out.push('Дата: ' + new Date().toLocaleString());
        out.push('Версия Lampa: ' + str(Lampa.Manifest && (Lampa.Manifest.app_version || Lampa.Manifest.version)));
        out.push('Платформа: ' + str(Lampa.Platform && Lampa.Platform.get && Lampa.Platform.get()));
        out.push('');
        return out;
    }

    /* ---------------------------------------------------------------- общий отчёт */

    function buildGeneral(done) {
        fetchSources(function (urls, sources) {
            var plugins = getPluginsList();
            var installed = plugins.map(function (p) { return cleanUrl(absUrl(p.url)); });
            var match = matchManifests(sources);
            var out = header('Отчёт о плагинах Lampa');

            out.push('## Установленные плагины (' + plugins.length + ')');
            out.push('');
            plugins.forEach(function (p, i) {
                var u = installed[i];
                var line = (i + 1) + '. ' + cleanUrl(p.url) + (p.status ? '' : '  [ВЫКЛЮЧЕН]');
                if (p.name) line += '  – ' + p.name + (p.author ? ' (' + p.author + ')' : '');
                out.push(line);
                (match.byUrl[u] || []).forEach(function (m) { out.push('    Манифест: ' + manifestText(m)); });
                if (sources[u] && !sources[u].text) out.push('    Код не скачан: ' + sources[u].err);
            });
            out.push('');

            var other = urls.filter(function (u) { return match.byUrl[u] && installed.indexOf(u) < 0; });
            if (other.length) {
                out.push('## Плагины, загруженные другими плагинами');
                out.push('');
                other.forEach(function (u) {
                    out.push('- ' + u);
                    match.byUrl[u].forEach(function (m) { out.push('    Манифест: ' + manifestText(m)); });
                });
                out.push('');
            }

            if (match.unmatched.length) {
                out.push('## Манифесты без найденного файла');
                out.push('');
                match.unmatched.forEach(function (m) { out.push('- ' + manifestText(m)); });
                out.push('');
            }

            var scripts = getLoadedScripts();
            out.push('## Все загруженные скрипты (' + scripts.length + ')');
            out.push('');
            scripts.forEach(function (s) { out.push('- ' + s); });
            out.push('');

            var settings = getSettings();
            out.push('## Все настройки (' + settings.length + ', секреты скрыты)');
            out.push('');
            settings.forEach(function (r) { out.push('- ' + r.key + ' = ' + r.value); });

            done(out.join('\n').replace(EMAIL_RE, '***@***'));
        });
    }

    /* ---------------------------------------------------------------- поиск по слову */

    function searchLines(src, word) {
        var lower = word.toLowerCase();
        var lines = [];
        var parts = src.split(/\n|;(?=\s*[\w$])/);
        for (var i = 0; i < parts.length && lines.length < 15; i++) {
            if (parts[i].toLowerCase().indexOf(lower) < 0) continue;
            var line = parts[i].replace(/\s+/g, ' ').trim();
            if (line.length > 220) {
                var pos = line.toLowerCase().indexOf(lower);
                line = '…' + line.substr(Math.max(0, pos - 100), 200) + '…';
            }
            lines.push(line);
        }
        return lines;
    }

    function buildSearch(word, done) {
        fetchSources(function (urls, sources) {
            var lower = word.toLowerCase();
            var out = header('Поиск "' + word + '" в плагинах Lampa');
            var hits = 0;

            out.push('## Код плагинов');
            out.push('');
            urls.forEach(function (u) {
                var s = sources[u];
                if (!s.text) return;
                var lines = searchLines(s.text, word);
                if (!lines.length) return;
                hits++;
                out.push('### ' + u);
                lines.forEach(function (l) { out.push('    ' + l); });
                out.push('');
            });
            if (!hits) { out.push('Не найдено.'); out.push(''); }
            var failed = urls.filter(function (u) { return !sources[u].text; });
            if (failed.length) {
                out.push('Код не скачан, там не искали:');
                failed.forEach(function (u) { out.push('- ' + u + ' (' + sources[u].err + ')'); });
                out.push('');
            }

            out.push('## Настройки');
            out.push('');
            var found = getSettings().filter(function (r) {
                if (r.key.toLowerCase().indexOf(lower) >= 0) return true;
                return !SECRET_RE.test(r.key) && r.raw.toLowerCase().indexOf(lower) >= 0;
            });
            if (found.length) found.forEach(function (r) { out.push('- ' + r.key + ' = ' + r.value); });
            else out.push('Не найдено.');

            done(out.join('\n').replace(EMAIL_RE, '***@***'));
        });
    }

    /* ---------------------------------------------------------------- настройки одного плагина */

    function stripHtml(s) { return String(s || '').replace(/<[^>]*>/g, '').trim(); }

    function commonPrefix(names) {
        if (!names.length) return '';
        var p = names[0];
        for (var i = 1; i < names.length; i++) {
            while (p && names[i].indexOf(p) !== 0) p = p.slice(0, -1);
        }
        var cut = p.lastIndexOf('_');
        return cut >= 3 ? p.slice(0, cut + 1) : '';
    }

    /* Ключи плагина: его параметры из меню настроек и ключи с тем же префиксом */
    function pluginKeys(component) {
        var params = [];
        try { params = Lampa.SettingsApi.allParams()[component] || []; } catch (e) {}
        var names = [];
        params.forEach(function (p) {
            var t = p && p.param && p.param.type;
            if (p && p.param && p.param.name && t !== 'title' && t !== 'button' && t !== 'static') names.push(p.param.name);
        });
        var prefix = commonPrefix(names);
        var keys = [];
        allKeys().forEach(function (k) {
            if (names.indexOf(k) >= 0 || (prefix && k.indexOf(prefix) === 0)) {
                var c = classify(k, readValue(k));
                if (c !== 'device' && c !== 'cache') keys.push(k);
            }
        });
        return keys.sort();
    }

    function pluginComponents() {
        var comps = {};
        try { comps = Lampa.SettingsApi.allComponents() || {}; } catch (e) {}
        var list = [];
        for (var c in comps) {
            if (!comps.hasOwnProperty(c) || c === 'plugin_export') continue;
            var keys = pluginKeys(c);
            if (!keys.length) continue;
            list.push({ title: stripHtml(comps[c].name) || c, subtitle: keys.length + ' ' + plural(keys.length, 'настройка', 'настройки', 'настроек'), component: c, keys: keys });
        }
        list.sort(function (a, b) { return a.title.localeCompare(b.title); });
        return list;
    }

    function pluginReport(item) {
        var out = header('Настройки плагина "' + item.title + '"');
        item.keys.forEach(function (k) { out.push('- ' + k + ' = ' + shownValue(k, readValue(k))); });
        return out.join('\n').replace(EMAIL_RE, '***@***');
    }

    /* ---------------------------------------------------------------- бэкап */

    function makeBackup(opts) {
        var data = {};
        var skipped = { device: 0, cache: 0, history: 0, secret: 0 };
        (opts.keys || allKeys()).forEach(function (k) {
            var v = readValue(k);
            var c = classify(k, v);
            if (c === 'device' || c === 'cache') { skipped[c]++; return; }
            if (c === 'history' && !opts.history) { skipped.history++; return; }
            if (c === 'secret' && !opts.secrets) { skipped.secret++; return; }
            data[k] = v;
        });
        if (opts.history && !opts.keys) {
            var tl = readValue(timelineFile());
            if (tl) data.file_view = tl;
        }
        return {
            format: FORMAT,
            version: 1,
            kind: opts.keys ? 'plugin' : 'full',
            title: opts.title || 'Плагины и настройки Lampa',
            created: new Date().toISOString(),
            lampa: str(Lampa.Manifest && (Lampa.Manifest.app_version || Lampa.Manifest.version)),
            options: { history: !!opts.history, secrets: !!opts.secrets },
            skipped: skipped,
            data: data
        };
    }

    function urlOf(p) { return typeof p === 'string' ? p : (p && p.url) || ''; }

    /* Плагины объединяются: свои остаются, из файла добавляются недостающие, вкл/выкл берётся из файла */
    function mergePlugins(importText) {
        var cur = parseJson(readValue('plugins'), []);
        var imp = parseJson(importText, []);
        if (!Array.isArray(cur)) cur = [];
        if (!Array.isArray(imp)) return JSON.stringify(cur);
        imp.forEach(function (p) {
            var u = urlOf(p);
            if (!u) return;
            for (var i = 0; i < cur.length; i++) {
                if (cleanUrl(urlOf(cur[i])) === cleanUrl(u)) {
                    if (typeof p === 'object' && typeof cur[i] === 'object' && p.status !== undefined) cur[i].status = p.status;
                    return;
                }
            }
            cur.push(p);
        });
        return JSON.stringify(cur);
    }

    /* Тайм-коды объединяются: из файла берётся то, чего нет, или что новее */
    function mergeTimeline(importText) {
        var cur = parseJson(readValue(timelineFile()), {});
        var imp = parseJson(importText, {});
        if (typeof cur !== 'object' || Array.isArray(cur)) cur = {};
        if (typeof imp !== 'object' || Array.isArray(imp)) return JSON.stringify(cur);
        for (var h in imp) {
            if (!imp.hasOwnProperty(h)) continue;
            var a = cur[h], b = imp[h];
            var ta = a && typeof a === 'object' ? a.updated || 0 : -1;
            var tb = b && typeof b === 'object' ? b.updated || 0 : 0;
            if (a === undefined || tb > ta) cur[h] = b;
        }
        return JSON.stringify(cur);
    }

    function newPlugins(data) {
        if (typeof data.plugins !== 'string') return 0;
        var cur = getPluginsList().map(function (p) { return cleanUrl(p.url); });
        var imp = parseJson(data.plugins, []);
        if (!Array.isArray(imp)) return 0;
        return imp.filter(function (p) {
            var u = urlOf(p);
            return u && cur.indexOf(cleanUrl(u)) < 0;
        }).length;
    }

    function parseBackup(text) {
        var obj = parseJson(String(text || '').replace(/^﻿/, '').trim(), null);
        if (!obj || obj.format !== FORMAT || !obj.data || typeof obj.data !== 'object') return null;
        return obj;
    }

    function applyBackup(obj) {
        var n = 0;
        var data = obj.data;
        for (var k in data) {
            if (!data.hasOwnProperty(k)) continue;
            var v = data[k];
            if (typeof v !== 'string') v = JSON.stringify(v);
            if (k === 'file_view') { if (writeValue(timelineFile(), mergeTimeline(v))) n++; continue; }
            if (classify(k, v) === 'device') continue;
            if (k === 'plugins') v = mergePlugins(v);
            if (writeValue(k, v)) n++;
        }
        return n;
    }

    function confirmImport(text) {
        var obj = parseBackup(text);
        if (!obj) { Lampa.Noty.show('Это не бэкап плагина "Экспорт плагинов"'); back(); return; }
        var count = Object.keys(obj.data).length;
        var info = count + ' ' + plural(count, 'значение', 'значения', 'значений') +
            (typeof obj.data.plugins === 'string' ? ', новых плагинов: ' + newPlugins(obj.data) : '') +
            (obj.created ? ', от ' + String(obj.created).slice(0, 10) : '');
        Lampa.Select.show({
            title: obj.title || 'Бэкап',
            items: [
                { title: 'Загрузить и перезапустить Lampa', subtitle: info, action: 'go' },
                { title: 'Отмена', action: 'no' }
            ],
            onSelect: function (item) {
                if (item.action !== 'go') return back();
                var n = applyBackup(obj);
                back();
                Lampa.Noty.show('Загружено ' + n + ' ' + plural(n, 'значение', 'значения', 'значений') + '. Перезапуск через 3 секунды');
                setTimeout(function () { location.reload(); }, 3000);
            },
            onBack: back
        });
    }

    /* ---------------------------------------------------------------- вывод */

    function back() {
        try { Lampa.Controller.toggle('settings_component'); } catch (e) {}
    }

    function copy(text, okMsg) {
        function fallback() {
            try {
                var ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                var ok = document.execCommand('copy');
                document.body.removeChild(ta);
                Lampa.Noty.show(ok ? okMsg : 'Не удалось скопировать');
            } catch (e) { Lampa.Noty.show('Не удалось скопировать'); }
        }
        if (Lampa.Utils && Lampa.Utils.copyTextToClipboard) {
            Lampa.Utils.copyTextToClipboard(text, function () { Lampa.Noty.show(okMsg); }, fallback);
        } else fallback();
    }

    function download(text, name, mime) {
        try {
            var blob = new Blob([text], { type: mime + ';charset=utf-8' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = name;
            document.body.appendChild(a);
            a.click();
            setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(a.href); }, 1000);
            Lampa.Noty.show('Файл ' + name + ' отправлен на загрузку. Если его нет в папке "Загрузки", используйте копирование');
        } catch (e) { Lampa.Noty.show('Сохранение файла не поддерживается: ' + e.message); }
    }

    function show(text, title) {
        var html = $('<div style="white-space:pre-wrap;word-break:break-all;font-size:0.9em;line-height:1.35"></div>');
        html.text(text);
        Lampa.Modal.open({
            title: title || 'Отчёт',
            html: html,
            size: 'large',
            onBack: function () {
                Lampa.Modal.close();
                back();
            }
        });
    }

    function reportMenu(text, fileBase) {
        Lampa.Select.show({
            title: 'Отчёт готов (' + text.length + ' символов)',
            items: [
                { title: 'Скопировать в буфер обмена', action: 'copy' },
                canUseBrowser()
                    ? { title: 'Сохранить файл через браузер', subtitle: 'Откроется браузер с кнопкой "Сохранить файл"', action: 'browser' }
                    : isAndroidApp() ? null : { title: 'Сохранить файл .md', action: 'file' },
                { title: 'Показать на экране', action: 'show' }
            ].filter(Boolean),
            onSelect: function (item) {
                if (item.action === 'show') return show(text);
                back();
                var name = fileBase + '-' + today() + '.md';
                if (item.action === 'copy') copy(text, 'Отчёт скопирован в буфер обмена');
                else if (item.action === 'browser') saveViaBrowser(text, name, 'text/markdown', 'отчёт');
                else download(text, name, 'text/markdown');
            },
            onBack: back
        });
    }

    function backupMenu(obj, fileBase) {
        var text = JSON.stringify(obj);
        var count = Object.keys(obj.data).length;
        Lampa.Select.show({
            title: 'Бэкап готов: ' + count + ' ' + plural(count, 'значение', 'значения', 'значений'),
            items: [
                canUseBrowser()
                    ? { title: 'Сохранить файл через браузер', subtitle: Math.max(1, Math.round(text.length / 1024)) + ' КБ. Откроется браузер с кнопкой "Сохранить файл"', action: 'browser' }
                    : isAndroidApp() ? null : { title: 'Сохранить файл .json', subtitle: Math.max(1, Math.round(text.length / 1024)) + ' КБ', action: 'file' },
                { title: 'Скопировать в буфер обмена', subtitle: 'На другом устройстве: "Загрузить бэкап" – "Вставить скопированный бэкап"', action: 'copy' }
            ].filter(Boolean),
            onSelect: function (item) {
                back();
                var name = fileBase + '-' + today() + '.json';
                if (item.action === 'copy') copy(text, 'Бэкап скопирован в буфер обмена');
                else if (item.action === 'browser') saveViaBrowser(text, name, 'application/json', obj.title);
                else download(text, name, 'application/json');
            },
            onBack: back
        });
    }

    function input(title, cb) {
        try {
            Lampa.Input.edit({ title: title, value: '', free: true, nosave: true }, function (v) { cb(String(v || '').trim()); });
        } catch (e) { Lampa.Noty.show('Ввод текста недоступен'); back(); }
    }

    /* ---------------------------------------------------------------- действия */

    function runGeneral() {
        Lampa.Noty.show('Собираю отчёт, скачиваю плагины…');
        buildGeneral(function (text) { reportMenu(text, 'lampa-plugins'); });
    }

    function runSearch() {
        input('Слово для поиска (пусто – общий отчёт)', function (word) {
            if (!word) return runGeneral();
            Lampa.Noty.show('Ищу "' + word + '"…');
            buildSearch(word, function (text) { reportMenu(text, 'lampa-search'); });
        });
    }

    function askSecrets(hasSecrets, cb) {
        if (!hasSecrets) return cb(false);
        Lampa.Select.show({
            title: 'Пароли, токены и ключи',
            items: [
                { title: 'Не сохранять', subtitle: 'На новом устройстве придётся войти и ввести ключи заново', action: 'no' },
                { title: 'Сохранить', subtitle: 'Файл никому не передавайте', action: 'yes' }
            ],
            onSelect: function (item) { cb(item.action === 'yes'); },
            onBack: back
        });
    }

    function runPlugin() {
        var list = pluginComponents();
        if (!list.length) { Lampa.Noty.show('Не нашёл плагинов с настройками'); return; }
        Lampa.Select.show({
            title: 'Настройки плагина',
            items: list,
            onSelect: function (item) {
                Lampa.Select.show({
                    title: item.title,
                    items: [
                        { title: 'Показать', action: 'show' },
                        { title: 'Сохранить для переноса', subtitle: 'Загрузка на другом устройстве: "Загрузить бэкап"', action: 'save' }
                    ],
                    onSelect: function (a) {
                        if (a.action === 'show') return show(pluginReport(item), item.title);
                        var hasSecrets = item.keys.some(function (k) { return classify(k, readValue(k)) === 'secret'; });
                        askSecrets(hasSecrets, function (secrets) {
                            var obj = makeBackup({ keys: item.keys, secrets: secrets, history: true, title: 'Настройки плагина "' + item.title + '"' });
                            backupMenu(obj, 'lampa-' + item.component);
                        });
                    },
                    onBack: back
                });
            },
            onBack: back
        });
    }

    function runBackup() {
        Lampa.Select.show({
            title: 'Что сохранить',
            items: [
                { title: 'Плагины и настройки', action: 'base' },
                { title: 'Плагины, настройки, закладки и история', subtitle: 'Плюс тайм-коды и выбранные озвучки', action: 'all' }
            ],
            onSelect: function (item) {
                askSecrets(true, function (secrets) {
                    backupMenu(makeBackup({ history: item.action === 'all', secrets: secrets }), 'lampa-backup');
                });
            },
            onBack: back
        });
    }

    function pickFile() {
        try {
            var el = document.createElement('input');
            el.type = 'file';
            el.accept = '.json,application/json,text/plain';
            el.style.display = 'none';
            el.onchange = function () {
                var f = el.files && el.files[0];
                if (el.parentNode) el.parentNode.removeChild(el);
                if (!f) return;
                var r = new FileReader();
                r.onload = function () { confirmImport(r.result); };
                r.onerror = function () { Lampa.Noty.show('Не удалось прочитать файл'); };
                r.readAsText(f);
            };
            document.body.appendChild(el);
            el.click();
        } catch (e) { Lampa.Noty.show('Выбор файла не поддерживается: ' + e.message); }
    }

    function pasteText() {
        input('Вставьте текст бэкапа', function (t) { if (t) confirmImport(t); else back(); });
    }

    function fromClipboard() {
        var nav = window.navigator;
        if (nav && nav.clipboard && nav.clipboard.readText) {
            nav.clipboard.readText().then(function (t) {
                if (parseBackup(t)) confirmImport(t);
                else pasteText();
            }, function () {
                pasteText();
            });
        } else pasteText();
    }

    function fromUrl() {
        input('Ссылка на файл бэкапа', function (u) {
            if (!u) return back();
            Lampa.Noty.show('Загружаю…');
            fetchText(u, function (text, err) {
                if (text) confirmImport(text);
                else { Lampa.Noty.show('Не загрузилось: ' + err); back(); }
            });
        });
    }

    function runRestore() {
        Lampa.Select.show({
            title: 'Загрузить бэкап',
            items: isAndroidApp() ? (canUseBrowser() ? [
                { title: 'Вставить скопированный бэкап', action: 'clip' },
                { title: 'Открыть файл через браузер', subtitle: 'Браузер скопирует текст файла, потом вернитесь и вставьте', action: 'browser' }
            ] : [
                { title: 'Вставить скопированный бэкап', action: 'clip' }
            ]) : [
                { title: 'Выбрать файл', action: 'file' },
                { title: 'Вставить скопированный бэкап', action: 'clip' },
                { title: 'По ссылке', action: 'url' }
            ],
            onSelect: function (item) {
                back();
                if (item.action === 'file') pickFile();
                else if (item.action === 'clip') fromClipboard();
                else if (item.action === 'browser') withPage(openBrowser);
                else fromUrl();
            },
            onBack: back
        });
    }

    /* ---------------------------------------------------------------- меню */

    function init() {
        var C = 'plugin_export';
        Lampa.SettingsApi.addComponent({
            component: C,
            name: 'Экспорт плагинов',
            icon: '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        });
        function title(name, text) {
            Lampa.SettingsApi.addParam({ component: C, param: { name: name, type: 'title' }, field: { name: text } });
        }
        function button(name, text, descr, fn) {
            Lampa.SettingsApi.addParam({ component: C, param: { name: name, type: 'button' }, field: { name: text, description: descr }, onChange: fn });
        }
        title('plugin_export_t1', 'Отчёт');
        button('plugin_export_run', 'Общий отчёт', 'Плагины с названиями и версиями, загруженные скрипты, все настройки (секреты скрыты)', runGeneral);
        button('plugin_export_search', 'Поиск по слову', 'Где слово встречается в коде плагинов и в настройках', runSearch);
        button('plugin_export_one', 'Настройки одного плагина', 'Показать или сохранить для переноса', runPlugin);
        title('plugin_export_t2', 'Перенос на другое устройство');
        button('plugin_export_backup', 'Сохранить бэкап', 'Плагины и настройки в файл, без аккаунта CUB', runBackup);
        button('plugin_export_restore', 'Загрузить бэкап', 'Из скопированного текста или из файла', runRestore);
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();

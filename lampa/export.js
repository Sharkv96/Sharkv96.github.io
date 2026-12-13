/*
 * Lampa plugin: "Экспорт плагинов"
 * Собирает отчёт: список установленных плагинов, загруженные скрипты,
 * настройки (секреты скрыты) и всё, что связано с логотипами.
 * Отчёт можно скопировать в буфер обмена, сохранить файлом или посмотреть на экране.
 * Ничего никуда не отправляет.
 */
(function () {
    'use strict';

    if (window.plugin_export_ready) return;
    window.plugin_export_ready = true;

    try {
        Lampa.Manifest.plugins = { type: 'other', version: '1.1.0', name: 'Экспорт плагинов', description: 'Отчёт: список плагинов, настройки и всё про логотипы', component: 'plugin_export' };
    } catch (e) {}

    var SECRET_RE = /token|pass|auth|secret|email|mail|uid|guid|unic|_id$|_did$|cookie|account|login|profile|device|session|phone|key$|_key|apikey|credential|ticket|payload|peregon|_nws|nws_|telemetry/i;
    var EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]+/g;
    var LOGO_RE = /logo|лого/i;
    var MAX_VALUE = 200;

    function str(v) {
        if (v === null || v === undefined) return '';
        return typeof v === 'string' ? v : JSON.stringify(v);
    }

    function getPluginsList() {
        var list = [];
        var raw;
        try { raw = Lampa.Storage.get('plugins', '[]'); } catch (e) { raw = []; }
        if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (e) { raw = []; } }
        if (!Array.isArray(raw)) raw = [];

        raw.forEach(function (p) {
            if (typeof p === 'string') list.push({ url: p, status: 1, name: '' });
            else if (p && p.url) list.push({ url: p.url, status: p.status === undefined ? 1 : p.status, name: p.name || '', author: p.author || '' });
        });
        return list;
    }

    /* Lampa добавляет к адресам плагинов ?email=...&uid=..., поэтому параметры отрезаем. */
    function cleanUrl(u) {
        return u ? String(u).split('?')[0].split('#')[0] : '';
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

    function getSettings() {
        var rows = [];
        var keys = [];
        try {
            for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
        } catch (e) {}
        keys.sort();

        keys.forEach(function (k) {
            var v = '';
            try { v = localStorage.getItem(k) || ''; } catch (e) {}
            var shown;
            if (SECRET_RE.test(k)) shown = '*** (скрыто)';
            else if (v.length > MAX_VALUE) shown = '(длинное значение, ' + v.length + ' символов)';
            else shown = v.replace(EMAIL_RE, '***@***');
            rows.push({ key: k, value: shown, logo: LOGO_RE.test(k) });
        });
        return rows;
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

    /* Ищет в исходнике плагина упоминания логотипов: ключи настроек и строки кода. */
    function scanSource(src) {
        var keys = {};
        var re = /['"]([\w.-]*logo[\w.-]*)['"]/gi;
        var m;
        while ((m = re.exec(src))) keys[m[1]] = true;

        var lines = [];
        var parts = src.split(/\n|;(?=\s*[\w$])/);
        for (var i = 0; i < parts.length && lines.length < 15; i++) {
            if (LOGO_RE.test(parts[i])) {
                var line = parts[i].replace(/\s+/g, ' ').trim();
                if (line.length > 220) {
                    var pos = line.search(LOGO_RE);
                    line = '…' + line.substr(Math.max(0, pos - 100), 200) + '…';
                }
                lines.push(line);
            }
        }
        return { keys: Object.keys(keys), lines: lines, size: src.length };
    }

    function absUrl(u) {
        if (/^\/\//.test(u)) return 'https:' + u;
        if (!/^https?:/i.test(u)) return 'http://' + u;
        return u;
    }

    function buildReport(done) {
        var plugins = getPluginsList();
        var scripts = getLoadedScripts();
        var settings = getSettings();

        var urls = [];
        plugins.forEach(function (p) { var u = cleanUrl(absUrl(p.url)); if (urls.indexOf(u) < 0) urls.push(u); });
        scripts.forEach(function (s) { if (urls.indexOf(s) < 0 && !/\/(app|vender|vendor)[^/]*\.js/i.test(s)) urls.push(s); });

        var scans = {};
        var left = urls.length;

        function finish() {
            var out = [];
            out.push('# Отчёт о плагинах Lampa');
            out.push('');
            out.push('Дата: ' + new Date().toLocaleString());
            out.push('Версия Lampa: ' + str(Lampa.Manifest && (Lampa.Manifest.app_version || Lampa.Manifest.version)));
            out.push('Платформа: ' + str(Lampa.Platform && Lampa.Platform.get && Lampa.Platform.get()));
            out.push('');

            out.push('## Установленные плагины (' + plugins.length + ')');
            out.push('');
            plugins.forEach(function (p, i) {
                out.push((i + 1) + '. ' + p.url + (p.status ? '' : '  [ВЫКЛЮЧЕН]') + (p.name ? '  — ' + p.name : '') + (p.author ? ' (' + p.author + ')' : ''));
            });
            out.push('');

            out.push('## Все загруженные скрипты (' + scripts.length + ')');
            out.push('');
            scripts.forEach(function (s) { out.push('- ' + s); });
            out.push('');

            out.push('## Упоминания логотипов в коде плагинов');
            out.push('');
            var anyLogo = false;
            urls.forEach(function (u) {
                var s = scans[u];
                if (!s) return;
                if (s.error) { out.push('- ' + u + ': не удалось скачать (' + s.error + ')'); return; }
                if (!s.keys.length && !s.lines.length) return;
                anyLogo = true;
                out.push('### ' + u);
                if (s.keys.length) out.push('Ключи: ' + s.keys.join(', '));
                s.lines.forEach(function (l) { out.push('    ' + l); });
                out.push('');
            });
            if (!anyLogo) out.push('Ничего не найдено.');
            out.push('');

            out.push('## Настройки со словом logo');
            out.push('');
            var logoSettings = settings.filter(function (r) { return r.logo; });
            if (logoSettings.length) logoSettings.forEach(function (r) { out.push('- ' + r.key + ' = ' + r.value); });
            else out.push('Нет.');
            out.push('');

            out.push('## Все настройки (секреты скрыты)');
            out.push('');
            settings.forEach(function (r) { out.push('- ' + r.key + ' = ' + r.value); });

            done(out.join('\n').replace(EMAIL_RE, '***@***'));
        }

        if (!left) return finish();
        urls.forEach(function (u) {
            fetchText(u, function (text, err) {
                scans[u] = text ? scanSource(text) : { error: err };
                if (--left === 0) finish();
            });
        });
    }

    function copy(text) {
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
                Lampa.Noty.show(ok ? 'Отчёт скопирован в буфер обмена' : 'Не удалось скопировать');
            } catch (e) { Lampa.Noty.show('Не удалось скопировать'); }
        }
        if (Lampa.Utils && Lampa.Utils.copyTextToClipboard) {
            Lampa.Utils.copyTextToClipboard(text, function () { Lampa.Noty.show('Отчёт скопирован в буфер обмена'); }, fallback);
        } else fallback();
    }

    function download(text) {
        try {
            var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'lampa-plugins-' + new Date().toISOString().slice(0, 10) + '.md';
            document.body.appendChild(a);
            a.click();
            setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(a.href); }, 1000);
            Lampa.Noty.show('Файл сохранён (если устройство поддерживает загрузку)');
        } catch (e) { Lampa.Noty.show('Сохранение файла не поддерживается: ' + e.message); }
    }

    function show(text) {
        var html = $('<div style="white-space:pre-wrap;word-break:break-all;font-size:0.9em;line-height:1.35"></div>');
        html.text(text);
        Lampa.Modal.open({
            title: 'Отчёт',
            html: html,
            size: 'large',
            onBack: function () {
                Lampa.Modal.close();
                Lampa.Controller.toggle('settings_component');
            }
        });
    }

    function run() {
        Lampa.Noty.show('Собираю отчёт, скачиваю плагины…');
        buildReport(function (text) {
            Lampa.Select.show({
                title: 'Отчёт готов (' + text.length + ' символов)',
                items: [
                    { title: 'Скопировать в буфер обмена', action: 'copy' },
                    { title: 'Сохранить файл .md', action: 'file' },
                    { title: 'Показать на экране', action: 'show' }
                ],
                onSelect: function (item) {
                    if (item.action === 'show') return show(text);
                    Lampa.Controller.toggle('settings_component');
                    if (item.action === 'copy') copy(text);
                    else download(text);
                },
                onBack: function () { Lampa.Controller.toggle('settings_component'); }
            });
        });
    }

    function init() {
        Lampa.SettingsApi.addComponent({
            component: 'plugin_export',
            name: 'Экспорт плагинов',
            icon: '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        });
        Lampa.SettingsApi.addParam({
            component: 'plugin_export',
            param: { name: 'plugin_export_run', type: 'button' },
            field: { name: 'Собрать отчёт', description: 'Список плагинов, настройки и всё про логотипы' },
            onChange: run
        });
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();

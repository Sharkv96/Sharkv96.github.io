/*
 * Lampa plugin: "Трейлеры"
 * Кнопка YT на карточке фильма или сериала, пункт "Трейлеры" в меню "Источник"
 * и значок YT на постерах, если у фильма есть трейлер.
 * Список берётся из TMDB (YouTube). Языки и первый язык выбираются в настройках,
 * в каждом языке – официальные трейлеры, тизеры, затем остальные ролики.
 * Видео открывается встроенным плеером Lampa, в плейлисте весь список.
 */
(function () {
    'use strict';

    if (window.trailers_plugin_ready) return;
    window.trailers_plugin_ready = true;

    try {
        Lampa.Manifest.plugins = { type: 'other', version: '1.4.0', name: 'Трейлеры', description: 'Трейлеры из TMDB: кнопка на карточке, пункт в "Источнике", значок YT на постерах', component: 'trailers_x' };
    } catch (e) {}

    /* ---------------------------------------------------------------- настройки */

    var S = {
        button: 'trx_button',        // 1. кнопка YT на карточке
        source: 'trx_source',        // 2. пункт в меню "Источник"
        badge: 'trx_badge',          // 3. значок YT на постерах
        hideNative: 'trx_hide_native', // 4. убирать стандартный пункт трейлеров Lampa
        langRu: 'trx_lang_ru',       // 6.1 языки
        langUk: 'trx_lang_uk',
        langEn: 'trx_lang_en',
        langFirst: 'trx_lang_first'  // 6.2 первый язык
    };

    function on(name) {
        var v = Lampa.Storage.get(name, true);
        return v !== false && v !== 'false';
    }

    var ALL_LANGS = ['ru', 'uk', 'en'];
    var LANG_NAME = { ru: 'RU', uk: 'UA', en: 'EN' };

    /* Выбранные языки в нужном порядке: первый язык, затем остальные как RU, UA, EN */
    function langOrder() {
        var enabled = { ru: on(S.langRu), uk: on(S.langUk), en: on(S.langEn) };
        var first = Lampa.Storage.get(S.langFirst, 'ru');
        var order = [];
        if (enabled[first]) order.push(first);
        ALL_LANGS.forEach(function (l) { if (enabled[l] && order.indexOf(l) < 0) order.push(l); });
        return order;
    }

    /* Ролики без языка (часто тизеры без речи) показываются при любых настройках */
    function noLang(code) { return !code || code === 'xx' || code === 'null'; }

    function langAllowed(code, order) { return noLang(code) || order.indexOf(code) >= 0; }

    /* ---------------------------------------------------------------- оформление */

    var TYPE_ORDER = ['Trailer', 'Teaser', 'Clip', 'Featurette', 'Behind the Scenes', 'Opening Credits', 'Bloopers'];
    var TYPE_NAME = {
        'Trailer': 'Трейлер',
        'Teaser': 'Тизер',
        'Clip': 'Отрывок',
        'Featurette': 'О фильме',
        'Behind the Scenes': 'Со съёмок',
        'Opening Credits': 'Титры',
        'Bloopers': 'Неудачные дубли'
    };

    /* Вариант 4b: красная плашка, треугольник и буквы YT. Буквы нарисованы линиями,
       чтобы не зависеть от шрифтов устройства. */
    var ICON = '<svg class="trailers-x-icon" viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg">' +
        '<rect class="tx-bg" x="0.5" y="6" width="29" height="18" rx="5"/>' +
        '<path class="tx-play" d="M4.8 10.4v9.2l6.4-4.6z"/>' +
        '<path class="tx-yt" d="M13.6 11.2l3 4.1 3-4.1M16.6 15.3v4.3M20.4 12.2h6M23.4 12.2v7.4"/></svg>';

    /* Та же иконка, обрезанная по плашке, – для значка на постере */
    var MARK_ICON = ICON.replace('viewBox="0 0 30 30"', 'viewBox="0 5.5 30 19"');

    /* Темы Lampa перекрашивают иконки в currentColor, поэтому цвета закреплены. */
    var CSS = '.trailers-x-icon .tx-bg{fill:#e53935!important;stroke:none!important}' +
        '.trailers-x-icon .tx-play{fill:#fff!important;stroke:none!important}' +
        '.trailers-x-icon .tx-yt{fill:none!important;stroke:#fff!important;stroke-width:2.1!important}' +
        /* Колонка меток слева на постере – та же, что у Flixio, чтобы значки шли друг под другом */
        '.card-marks{position:absolute;top:2.2em;left:-0.2em;display:flex;flex-direction:column;gap:0.15em;z-index:10;pointer-events:none}' +
        '.card__mark.trx-mark{background:none!important;border:0!important;padding:0!important;box-shadow:none!important;line-height:0;align-self:flex-start}' +
        '.trx-mark .trailers-x-icon{display:block;width:2.4em;height:1.5em}';

    function addStyle() {
        if (document.getElementById('trailers-x-style')) return;
        var style = document.createElement('style');
        style.id = 'trailers-x-style';
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    /* ---------------------------------------------------------------- TMDB */

    function mediaType(movie) {
        if (movie.method === 'tv' || movie.media_type === 'tv') return 'tv';
        return movie.name || movie.original_name ? 'tv' : 'movie';
    }

    function tmdbUrl(path, params) {
        var q = [];
        var key = '';
        try { key = Lampa.TMDB.key ? Lampa.TMDB.key() : ''; } catch (e) {}
        if (key) q.push('api_key=' + encodeURIComponent(key));
        for (var k in params) if (params.hasOwnProperty(k)) q.push(k + '=' + encodeURIComponent(params[k]));
        return Lampa.TMDB.api(path + '?' + q.join('&'));
    }

    function httpGet(url, ok, fail) {
        try {
            var net = new Lampa.Reguest();
            net.timeout(12000);
            net.silent(url, ok, fail);
        } catch (e) { fail(e); }
    }

    /* Запрашиваем все три языка сразу: от настроек зависит только показ, а кеш общий */
    var VIDEO_PARAMS = { language: 'ru-RU', include_video_language: 'ru,uk,en,null' };

    function rank(list, value) {
        var i = list.indexOf(value);
        return i < 0 ? list.length : i;
    }

    function sortVideos(videos, order) {
        var seen = {};
        var langRank = function (code) { return noLang(code) ? order.length : rank(order, code) + (order.indexOf(code) < 0 ? 1 : 0); };
        return videos.filter(function (v) {
            if (!v || v.site !== 'YouTube' || !v.key || seen[v.key]) return false;
            seen[v.key] = true;
            return true;
        }).sort(function (a, b) {
            return (langRank(a.iso_639_1) - langRank(b.iso_639_1)) ||
                (rank(TYPE_ORDER, a.type) - rank(TYPE_ORDER, b.type)) ||
                ((b.official ? 1 : 0) - (a.official ? 1 : 0)) ||
                String(b.published_at || '').localeCompare(String(a.published_at || ''));
        });
    }

    function loadVideos(movie, done) {
        var path = mediaType(movie) + '/' + movie.id + '/videos';
        var fallback = function (failedBefore) {
            httpGet(tmdbUrl(path, { language: 'en-US' }), function (json2) {
                done((json2 && json2.results) || []);
            }, function () { done([], true); });
        };
        httpGet(tmdbUrl(path, VIDEO_PARAMS), function (json) {
            var list = (json && json.results) || [];
            if (list.length) done(list);
            else fallback();
        }, function () { fallback(true); });
    }

    /* ---------------------------------------------------------------- список и плеер */

    function shortText(text, len) {
        text = String(text || '');
        return text.length > len ? text.slice(0, len - 1) + '…' : text;
    }

    function describe(v) {
        var lang = noLang(v.iso_639_1) ? 'без языка' : (LANG_NAME[v.iso_639_1] || String(v.iso_639_1).toUpperCase());
        var parts = [lang, TYPE_NAME[v.type] || v.type];
        if (v.official) parts.push('офиц.');
        if (v.published_at) parts.push(String(v.published_at).slice(0, 10));
        return parts.filter(Boolean).join(' · ');
    }

    function toPlayerItem(v) {
        return {
            title: shortText(v.name, 60),
            id: v.key,
            youtube: true,
            url: 'https://www.youtube.com/watch?v=' + v.key,
            icon: '<img class="size-youtube" src="https://img.youtube.com/vi/' + v.key + '/default.jpg" />',
            template: 'selectbox_icon'
        };
    }

    function play(videos, index) {
        var items = videos.map(toPlayerItem);
        var item = items[index];
        if (Lampa.Player && Lampa.Player.play) {
            Lampa.Player.play(item);
            Lampa.Player.playlist(items);
        } else if (Lampa.YouTube && Lampa.YouTube.play) {
            Lampa.YouTube.play(item.id);
        } else {
            window.open(item.url, '_blank');
        }
    }

    function currentController() {
        try {
            var name = Lampa.Controller.enabled().name;
            /* Из меню "Источник" вызывают уже закрывающийся список – возвращаемся на карточку */
            return name && name !== 'select' ? name : 'full_start';
        } catch (e) { return 'full_start'; }
    }

    function showList(videos, back, title) {
        Lampa.Select.show({
            title: title,
            items: videos.map(function (v, i) {
                return { title: shortText(v.name, 70), subtitle: describe(v), index: i };
            }),
            onSelect: function (item) {
                Lampa.Controller.toggle(back);
                play(videos, item.index);
            },
            onBack: function () { Lampa.Controller.toggle(back); }
        });
    }

    var busy = false;
    function open(movie) {
        if (!movie || !movie.id || busy) return;
        busy = true;
        var back = currentController();
        Lampa.Noty.show('Ищу трейлеры…');

        loadVideos(movie, function (raw, failed) {
            busy = false;
            var order = langOrder();
            var all = sortVideos(raw, order);
            if (!all.length) {
                Lampa.Noty.show(failed ? 'Не удалось загрузить трейлеры' : 'Трейлеров не найдено');
                return;
            }
            Badges.remember(movie, raw);

            var chosen = all.filter(function (v) { return langAllowed(v.iso_639_1, order); });
            if (chosen.length) return showList(chosen, back, 'Трейлеры (' + chosen.length + ')');

            /* На выбранных языках нет – предлагаем остальные */
            Lampa.Select.show({
                title: 'Нет трейлеров на выбранных языках',
                items: [{ title: 'Показать на других языках (' + all.length + ')' }],
                onSelect: function () { showList(all, back, 'Трейлеры, другие языки (' + all.length + ')'); },
                onBack: function () { Lampa.Controller.toggle(back); }
            });
        });
    }

    /* ---------------------------------------------------------------- значок на постерах
       Проверяются только карточки, которые видны на экране; одновременно не больше
       3 запросов. В кеше (7 дней) хранятся языки найденных роликов, поэтому смена
       языков в настройках не требует новых запросов. */

    var Badges = (function () {
        var CACHE_KEY = 'trailers_x_cache2';
        var CACHE_DAYS = 7;
        var CACHE_MAX = 3000;
        var SKIP = '.hero-banner, .card--studio, .card--mood, .kino-card, .flixio-more-btn, .card-more, .card--collection, .card--person';

        try { localStorage.removeItem('trailers_x_cache'); } catch (e) {} // формат версии 1.3 (только есть/нет)

        var cache = {};
        try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch (e) { cache = {}; }
        var saveTimer = null;

        function save() {
            clearTimeout(saveTimer);
            saveTimer = setTimeout(function () {
                var keys = Object.keys(cache);
                if (keys.length > CACHE_MAX) {
                    keys.sort(function (a, b) { return cache[a][1] - cache[b][1]; });
                    keys.slice(0, keys.length - CACHE_MAX).forEach(function (k) { delete cache[k]; });
                }
                try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) {}
            }, 2000);
        }

        function keyOf(movie) { return mediaType(movie) + '_' + movie.id; }

        /* Языки роликов: строка вида "ru,en,null"; пустая – роликов нет */
        function langsOf(videos) {
            var res = [];
            (videos || []).forEach(function (v) {
                if (!v || v.site !== 'YouTube' || !v.key) return;
                var code = noLang(v.iso_639_1) ? 'null' : v.iso_639_1;
                if (res.indexOf(code) < 0) res.push(code);
            });
            return res.join(',');
        }

        function store(key, videos) {
            cache[key] = [langsOf(videos), Date.now()];
            save();
            return cache[key][0];
        }

        function cached(key) {
            var c = cache[key];
            if (!c || typeof c[0] !== 'string') return null;
            if (Date.now() - c[1] > CACHE_DAYS * 864e5) { delete cache[key]; return null; }
            return c[0];
        }

        function visible(langs) {
            if (!langs) return false;
            var order = langOrder();
            return langs.split(',').some(function (code) { return langAllowed(code === 'null' ? '' : code, order); });
        }

        var queue = [], active = 0, pending = {};
        function next() {
            while (active < 3 && queue.length) {
                active++;
                (function (job) {
                    var finished = false;
                    function fin() { if (finished) return; finished = true; active--; setTimeout(next, 0); }
                    setTimeout(fin, 20000);
                    try { job(fin); } catch (e) { fin(); }
                })(queue.shift());
            }
        }

        function check(movie, cb, stillNeeded) {
            var key = keyOf(movie);
            var c = cached(key);
            if (c !== null) return cb(c);
            if (pending[key]) return pending[key].push(cb);
            pending[key] = [cb];
            queue.push(function (fin) {
                if (!stillNeeded()) { delete pending[key]; return fin(); }
                httpGet(tmdbUrl(mediaType(movie) + '/' + movie.id + '/videos', VIDEO_PARAMS), function (json) {
                    var langs = store(key, (json && json.results) || []);
                    var cbs = pending[key] || [];
                    delete pending[key];
                    cbs.forEach(function (f) { f(langs); });
                    fin();
                }, function () { delete pending[key]; fin(); });
            });
            next();
        }

        function cardData(el) {
            return el.card_data || $(el).data('item') || el.item || el.heroMovieData || null;
        }

        function inDom(el) { return document.body.contains(el); }

        function putMark(el) {
            var view = $(el).find('.card__view').first();
            if (!view.length || view.find('.trx-mark').length) return;
            var box = view.find('.card-marks').first();
            if (!box.length) { box = $('<div class="card-marks"></div>'); view.append(box); }
            /* Класс card__mark--trailer нужен, чтобы Flixio ставил свои метки выше нашей */
            box.append($('<div class="card__mark card__mark--trailer trx-mark"></div>').html(MARK_ICON));
        }

        function handle(el) {
            var movie = cardData(el);
            if (!movie || !movie.id || movie.size || !/^\d+$/.test(String(movie.id))) return;
            if (!(movie.title || movie.name || movie.original_title || movie.original_name)) return;
            check(movie, function (langs) {
                el.trx_langs = langs;
                if (visible(langs) && inDom(el) && on(S.badge)) putMark(el);
            }, function () { return inDom(el); });
        }

        var io = null;
        if (window.IntersectionObserver) {
            try {
                io = new IntersectionObserver(function (entries) {
                    entries.forEach(function (en) {
                        if (!en.isIntersecting) return;
                        io.unobserve(en.target);
                        handle(en.target);
                    });
                }, { rootMargin: '200px' });
            } catch (e) { io = null; }
        }

        function process() {
            if (!on(S.badge)) return;
            $('.card').each(function () {
                var el = this;
                /* Flixio при повторной отрисовке меток удаляет колонку целиком – возвращаем значок */
                if (typeof el.trx_langs === 'string') { if (visible(el.trx_langs)) putMark(el); return; }
                if (el.trx_seen) return;
                el.trx_seen = true;
                if ($(el).is(SKIP)) return;
                if (io) io.observe(el);
                else handle(el);
            });
        }

        /* После смены настроек: убрать значки и расставить заново по кешу */
        function refresh() {
            $('.trx-mark').remove();
            $('.card').each(function () {
                if (this.trx_langs === undefined) this.trx_seen = false;
            });
            process();
        }

        function clear() {
            cache = {};
            try { localStorage.removeItem(CACHE_KEY); } catch (e) {}
            $('.trx-mark').remove();
            $('.card').each(function () {
                this.trx_seen = false;
                delete this.trx_langs;
            });
            process();
        }

        function remember(movie, videos) {
            store(keyOf(movie), videos);
        }

        function start() {
            if (!window.MutationObserver || !document.body) return;
            var timer = null;
            var run = function () { clearTimeout(timer); timer = setTimeout(process, 250); };
            new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
            run();
        }

        return { start: start, refresh: refresh, clear: clear, remember: remember };
    })();

    /* ---------------------------------------------------------------- карточка */

    function addButton(render, movie) {
        if (render.find('.button--trailers-x').length) return;

        var btn = $('<div class="full-start__button selector button--trailers-x">' + ICON + '<span>Трейлеры</span></div>');
        btn.on('hover:enter click', function () { open(movie); });

        var container = render.find('.full-start-new__buttons').first();
        if (!container.length) container = render.find('.full-start__buttons').first();
        if (!container.length) return;

        var options = container.find('.button--options').first();
        if (options.length) options.before(btn);
        else container.append(btn);
    }

    /* Lampa собирает меню "Источник" в момент нажатия "Смотреть" из видимых кнопок
       скрытого блока .buttons--container: название – текст кнопки, иконка – её svg. */
    function addSource(render, movie) {
        var box = render.find('.buttons--container').first();
        if (!box.length || box.find('.view--trailers-x').length) return;

        var src = $('<div class="full-start__button selector view--trailers-x">' + ICON + '<span>Трейлеры</span></div>');
        src.on('hover:enter', function () { open(movie); });
        box.append(src);
    }

    function onFull(e) {
        if (!e || (e.type !== 'complite' && e.type !== 'complete')) return;
        try {
            var render = e.object && e.object.activity && e.object.activity.render();
            var movie = (e.data && e.data.movie) || (e.object && e.object.card);
            if (!render || !render.find || !movie) return;

            if (on(S.button)) addButton(render, movie);
            if (on(S.source)) addSource(render, movie);
            /* Стандартная кнопка трейлеров Lampa, которая попадает в меню "Источник" */
            if (on(S.hideNative)) render.find('.view--trailer').remove();
        } catch (err) {}
    }

    /* ---------------------------------------------------------------- раздел настроек */

    function addSettings() {
        var api = Lampa.SettingsApi;
        if (!api || !api.addComponent) return;
        var C = 'trailers_x';

        api.addComponent({ component: C, name: 'Трейлеры', icon: ICON });

        function title(text) {
            api.addParam({ component: C, param: { name: 'trx_title_' + text.length + '_' + text.charCodeAt(0), type: 'title' }, field: { name: text } });
        }
        function trigger(name, label, descr, onChange) {
            api.addParam({
                component: C,
                param: { name: name, type: 'trigger', 'default': true },
                field: { name: label, description: descr || '' },
                onChange: onChange || function () {}
            });
        }

        title('Где показывать');
        trigger(S.button, 'Кнопка YT на карточке', 'Красная кнопка в ряду кнопок фильма. Действует на новые карточки');
        trigger(S.source, 'Пункт в меню "Источник"', 'Пункт "Трейлеры" в списке после нажатия "Смотреть"');
        trigger(S.badge, 'Значок YT на постерах', 'Если у фильма есть трейлер на выбранных языках', Badges.refresh);
        trigger(S.hideNative, 'Убирать стандартные трейлеры Lampa', 'Чтобы в меню "Источник" не было двух пунктов "Трейлеры"');

        title('Языки');
        trigger(S.langRu, 'Русский', '', Badges.refresh);
        trigger(S.langUk, 'Українська', '', Badges.refresh);
        trigger(S.langEn, 'English', 'Ролики без языка показываются всегда', Badges.refresh);
        api.addParam({
            component: C,
            param: { name: S.langFirst, type: 'select', values: { ru: 'Русский', uk: 'Українська', en: 'English' }, 'default': 'ru' },
            field: { name: 'Первый язык в списке', description: 'Остальные выбранные языки идут после него' },
            onChange: function () {}
        });

        title('Кеш');
        api.addParam({
            component: C,
            param: { name: 'trx_clear_cache', type: 'button' },
            field: { name: 'Очистить кеш значков', description: 'Результаты проверки хранятся 7 дней. Очистите, если трейлер появился позже' },
            onChange: function () {
                Badges.clear();
                Lampa.Noty.show('Кеш значков очищен');
            }
        });
    }

    /* ---------------------------------------------------------------- запуск */

    function init() {
        addStyle();
        addSettings();
        Badges.start();
        Lampa.Listener.follow('full', onFull);
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();

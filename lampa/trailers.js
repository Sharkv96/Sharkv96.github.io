/*
 * Lampa plugin: "Трейлеры"
 * Добавляет на карточку фильма или сериала кнопку "Трейлеры".
 * Список берётся из TMDB (YouTube): сначала русские, потом украинские и английские,
 * в каждом языке – официальные трейлеры, тизеры, затем остальные ролики.
 * Видео открывается встроенным плеером Lampa, в плейлисте весь список.
 * На постерах в каталоге – значок YT, если у фильма есть трейлер.
 */
(function () {
    'use strict';

    if (window.trailers_plugin_ready) return;
    window.trailers_plugin_ready = true;

    try {
        Lampa.Manifest.plugins = { type: 'other', version: '1.3.0', name: 'Трейлеры', description: 'Кнопка "Трейлеры" на карточке и значок YT на постерах фильмов с трейлером', component: 'trailers_plugin' };
    } catch (e) {}

    var LANG_ORDER = ['ru', 'uk', 'en'];
    var LANG_NAME = { ru: 'RU', uk: 'UA', en: 'EN' };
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

    /* Темы Lampa перекрашивают иконки кнопок в currentColor, поэтому цвета закреплены. */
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

    /* Та же иконка, обрезанная по плашке, – для значка на постере */
    var MARK_ICON = ICON.replace('viewBox="0 0 30 30"', 'viewBox="0 5.5 30 19"');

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

    function rank(list, value) {
        var i = list.indexOf(value);
        return i < 0 ? list.length : i;
    }

    function sortVideos(videos) {
        var seen = {};
        return videos.filter(function (v) {
            if (!v || v.site !== 'YouTube' || !v.key || seen[v.key]) return false;
            seen[v.key] = true;
            return true;
        }).sort(function (a, b) {
            return (rank(LANG_ORDER, a.iso_639_1) - rank(LANG_ORDER, b.iso_639_1)) ||
                (rank(TYPE_ORDER, a.type) - rank(TYPE_ORDER, b.type)) ||
                ((b.official ? 1 : 0) - (a.official ? 1 : 0)) ||
                String(b.published_at || '').localeCompare(String(a.published_at || ''));
        });
    }

    function loadVideos(movie, done) {
        var path = mediaType(movie) + '/' + movie.id + '/videos';
        var all = [];
        // Один запрос на все нужные языки; второй – запасной, без фильтра языка.
        httpGet(tmdbUrl(path, { language: 'ru-RU', include_video_language: 'ru,uk,en,null' }), function (json) {
            all = (json && json.results) || [];
            if (all.length) return done(sortVideos(all));
            httpGet(tmdbUrl(path, { language: 'en-US' }), function (json2) {
                done(sortVideos((json2 && json2.results) || []));
            }, function () { done(sortVideos(all), true); });
        }, function () {
            httpGet(tmdbUrl(path, { language: 'en-US' }), function (json2) {
                done(sortVideos((json2 && json2.results) || []));
            }, function () { done([], true); });
        });
    }

    function shortText(text, len) {
        text = String(text || '');
        return text.length > len ? text.slice(0, len - 1) + '…' : text;
    }

    function describe(v) {
        var parts = [LANG_NAME[v.iso_639_1] || (v.iso_639_1 || '').toUpperCase(), TYPE_NAME[v.type] || v.type];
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
        try { return Lampa.Controller.enabled().name; } catch (e) { return 'full_start'; }
    }

    var busy = false;
    function open(movie) {
        if (!movie || !movie.id || busy) return;
        busy = true;
        var back = currentController();
        Lampa.Noty.show('Ищу трейлеры…');

        loadVideos(movie, function (videos, failed) {
            busy = false;
            if (!videos.length) {
                Lampa.Noty.show(failed ? 'Не удалось загрузить трейлеры' : 'Трейлеров не найдено');
                return;
            }
            Lampa.Select.show({
                title: 'Трейлеры (' + videos.length + ')',
                items: videos.map(function (v, i) {
                    return { title: shortText(v.name, 70), subtitle: describe(v), index: i };
                }),
                onSelect: function (item) {
                    Lampa.Controller.toggle(back);
                    play(videos, item.index);
                },
                onBack: function () {
                    Lampa.Controller.toggle(back);
                }
            });
        });
    }


    /* ------------------------------------------------------------------
       Значок на постере, если у фильма есть трейлер.
       Проверяются только карточки, которые видны на экране; ответ TMDB
       кешируется на 7 дней, одновременно идёт не больше 3 запросов.
       ------------------------------------------------------------------ */
    var Badges = (function () {
        var CACHE_KEY = 'trailers_x_cache';
        var CACHE_DAYS = 7;
        var CACHE_MAX = 3000;
        var SKIP = '.hero-banner, .card--studio, .card--mood, .kino-card, .flixio-more-btn, .card-more, .card--collection, .card--person';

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

        function cached(key) {
            var c = cache[key];
            if (!c) return null;
            if (Date.now() - c[1] > CACHE_DAYS * 864e5) { delete cache[key]; return null; }
            return c[0] === 1;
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
            var type = mediaType(movie);
            var key = type + '_' + movie.id;
            var c = cached(key);
            if (c !== null) return cb(c);
            if (pending[key]) return pending[key].push(cb);
            pending[key] = [cb];
            queue.push(function (fin) {
                if (!stillNeeded()) { delete pending[key]; return fin(); }
                httpGet(tmdbUrl(type + '/' + movie.id + '/videos', { language: 'ru-RU', include_video_language: 'ru,uk,en,null' }), function (json) {
                    var has = ((json && json.results) || []).some(function (v) { return v.site === 'YouTube' && v.key; });
                    cache[key] = [has ? 1 : 0, Date.now()];
                    save();
                    var cbs = pending[key] || [];
                    delete pending[key];
                    cbs.forEach(function (f) { f(has); });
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
            el.trx_has = null;
            check(movie, function (has) {
                el.trx_has = has;
                if (has && inDom(el)) putMark(el);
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
            $('.card').each(function () {
                var el = this;
                /* Flixio при повторной отрисовке меток удаляет колонку целиком – возвращаем значок */
                if (el.trx_has === true) { putMark(el); return; }
                if (el.trx_seen) return;
                el.trx_seen = true;
                if ($(el).is(SKIP)) return;
                if (io) io.observe(el);
                else handle(el);
            });
        }

        function start() {
            if (!window.MutationObserver || !document.body) return;
            var timer = null;
            var run = function () { clearTimeout(timer); timer = setTimeout(process, 250); };
            new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
            run();
        }

        return { start: start };
    })();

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

    function init() {
        addStyle();
        Badges.start();
        Lampa.Listener.follow('full', function (e) {
            if (!e || (e.type !== 'complite' && e.type !== 'complete')) return;
            try {
                var render = e.object && e.object.activity && e.object.activity.render();
                var movie = (e.data && e.data.movie) || (e.object && e.object.card);
                if (render && render.find && movie) {
                    addButton(render, movie);
                    /* Стандартный пункт "Трейлеры" Lampa (меню "Источник") дублирует наш.
                       Lampa собирает меню из кнопок карточки в момент нажатия, поэтому кнопку достаточно убрать. */
                    render.find('.view--trailer').remove();
                }
            } catch (err) {}
        });
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();

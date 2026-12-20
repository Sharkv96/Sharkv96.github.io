/*
 * Lampa plugin: "Название фильма для dvplayer"
 *
 * Lampa для Android отдает внешнему плееру с пакетом DDD Player (это и dvplayer) только поле title,
 * а онлайн-источники кладут туда озвучку и качество: "Дубляж (4K, SDR, ru, MovieDalen)".
 * Just+ Player логотип и фон получает от самой Lampa, а dvplayer ищет их в TMDB по названию -
 * и по такому title ничего не находит.
 *
 * Плагин перед запуском внешнего плеера на Android дописывает в начало title название и год
 * из открытой карточки: "Человек-паук: Нет пути домой (2021) / Дубляж (4K, SDR, ru, MovieDalen)".
 * dvplayer ищет по части до " / " с учетом года и показывает логотип и фон для любого источника.
 *
 * Не трогает: встроенный плеер Lampa, телеканалы (iptv), другие платформы, title, где название
 * фильма уже есть. Strict ES5 (старые телевизоры).
 */
(function () {
    'use strict';
    if (window.dvplayer_title_ready) return;
    window.dvplayer_title_ready = true;

    try {
        Lampa.Manifest.plugins = {
            type: 'other',
            version: '1.0.0',
            name: 'Название фильма для dvplayer',
            description: 'Передает внешнему плееру на Android название и год фильма, чтобы dvplayer показал логотип и фон',
            component: 'dvplayer_title'
        };
    } catch (e) {}

    function activeCard() {
        try {
            var a = Lampa.Activity.active();
            return (a && (a.card || (a.object && a.object.card))) || null;
        } catch (e) {
            return null;
        }
    }

    // Название фильма или сериала с годом: "Дюна (2021)"
    function cardName(card) {
        var title = card.title || card.name || card.original_title || card.original_name || '';
        if (!title) return '';
        var date = String(card.release_date || card.first_air_date || '');
        var year = /^(\d{4})/.exec(date);
        return year ? title + ' (' + year[1] + ')' : title;
    }

    // Видео уйдет во внешний плеер Android (а не во встроенный плеер Lampa)
    function toAndroidPlayer(data) {
        try {
            if (!Lampa.Platform.is('android')) return false;
            if (data.launch_player) return data.launch_player === 'android';
            var need = 'player' + (data.torrent_hash ? '_torrent' : '');
            return Lampa.Storage.field(need) === 'android';
        } catch (e) {
            return false;
        }
    }

    function fixTitle(data) {
        if (!data || data.iptv || data.dvplayer_title || !toAndroidPlayer(data)) return;
        var card = data.card || activeCard();
        if (!card) return;
        var name = cardName(card);
        if (!name) return;
        var title = data.title ? String(data.title) : '';
        var base = card.title || card.name || '';
        // Название фильма уже есть в title - не дублируем
        if (base && title.toLowerCase().indexOf(base.toLowerCase()) !== -1) return;
        data.title = title ? name + ' / ' + title : name;
        data.dvplayer_title = true;
    }

    function init() {
        var P = Lampa.Player;
        if (!P || typeof P.play !== 'function' || P.__dvplayerTitle) return;
        P.__dvplayerTitle = true;
        var origPlay = P.play;
        P.play = function (data) {
            try { fixTitle(data); } catch (e) {}
            return origPlay.apply(this, arguments);
        };
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();

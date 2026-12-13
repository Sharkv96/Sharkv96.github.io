/*
 * Lampa plugin: "Тайм-код в списке серий"
 * Онлайн-плагины на шаблоне online-prestige (WTCH и похожие) рисуют под серией только полосу
 * прогресса. Плагин добавляет под полосу строку Lampa "Просмотрено – 34:12 из 50:00 / 68%".
 * Строку создаёт сама Lampa (Lampa.Timeline.details) и сама обновляет после просмотра.
 * Strict ES5 (старые телевизоры).
 */
(function () {
    'use strict';
    if (window.timecode_details_ready) return;
    window.timecode_details_ready = true;

    try {
        Lampa.Manifest.plugins = { type: 'other', version: '1.0.0', name: 'Тайм-код в списке серий', description: 'Показывает, на какой минуте остановился просмотр, в списках WTCH и похожих онлайн-плагинов', component: 'timecode_details' };
    } catch (e) {}

    var CSS =
        '.online-prestige__timeline .time-line-details{display:block;margin-top:.45em;font-size:.95em;opacity:.8}' +
        '.online-prestige__timeline .time-line-details b{font-weight:600}' +
        /* Пока серия не начата (полоса скрыта), строку тоже не показываем */
        '.online-prestige__timeline .time-line.hide ~ .time-line-details{display:none!important}';

    function addStyle() {
        if (document.getElementById('timecode-details-style')) return;
        var style = document.createElement('style');
        style.id = 'timecode-details-style';
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    function process() {
        var boxes = document.querySelectorAll('.online-prestige__timeline');
        for (var i = 0; i < boxes.length; i++) {
            var box = boxes[i];
            var line = box.querySelector('.time-line[data-hash]');
            if (!line || box.querySelector('.time-line-details')) continue;
            var hash = line.getAttribute('data-hash');
            if (!hash) continue;
            try {
                var details = Lampa.Timeline.details(Lampa.Timeline.view(hash));
                $(line).after(details);
            } catch (e) {}
        }
    }

    function init() {
        if (!Lampa.Timeline || !Lampa.Timeline.details || !window.MutationObserver) return;
        addStyle();
        var timer = null;
        new MutationObserver(function () {
            clearTimeout(timer);
            timer = setTimeout(process, 150);
        }).observe(document.body, { childList: true, subtree: true });
        process();
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();

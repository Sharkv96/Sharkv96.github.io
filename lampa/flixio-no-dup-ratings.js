/*
 * Lampa plugin: убирает дублирующую строку рейтингов Flixio.
 * Модуль "Рейтинг и качество" внутри Flixio всегда добавляет под названием
 * свою строку .applecation__ratings. Она нужна только для карточки в стиле Apple TV.
 * При выключенной "Карточке в стиле Apple TV" эта строка дублирует стандартную,
 * поэтому плагин прячет её на обычной карточке. Apple-карточку не трогает.
 */
(function () {
    'use strict';
    if (window.flixio_no_dup_ratings) return;
    window.flixio_no_dup_ratings = true;

    try {
        Lampa.Manifest.plugins = { type: 'other', version: '1.0.0', name: 'Flixio: без дубля рейтингов', description: 'Прячет вторую строку рейтингов Flixio на обычной карточке', component: 'flixio_no_dup_ratings' };
    } catch (e) {}

    var style = document.createElement('style');
    style.textContent = '.full-start-new:not(.applecation) .applecation__ratings{display:none!important}';
    document.head.appendChild(style);
})();

/*
 * Lampa plugin: текстовое название вместо логотипа на карточке Flixio в стиле Apple TV.
 * Flixio загружает логотип из TMDB, а название держит скрытым (style="display:none").
 * Плагин прячет логотип и всегда показывает название. Остальной вид карточки не меняется.
 */
(function () {
    'use strict';
    if (window.flixio_text_title) return;
    window.flixio_text_title = true;

    var css = [
        '.applecation .applecation__logo{display:none!important}',
        '.applecation .full-start-new__title{display:block!important}',
        '.applecation-description-overlay__logo{display:none!important}',
        '.applecation-description-overlay__title{display:block!important}'
    ].join('');

    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
})();

/*
 * Lampa plugin: убирает кнопку Lumio из ряда кнопок карточки фильма.
 * Lumio всегда ставит свою кнопку (класс nexus--shortcut) первой в ряду, настройки для этого
 * у него нет, а при удалении кнопки он добавляет её снова. Поэтому кнопка прячется стилем.
 * Пункт "Lumio Онлайн" в меню "Источник" остаётся: Lampa берёт его из скрытого блока
 * .buttons--container, который этот стиль не затрагивает.
 */
(function () {
    'use strict';
    if (window.lumio_no_card_button) return;
    window.lumio_no_card_button = true;

    try {
        Lampa.Manifest.plugins = { type: 'other', version: '1.0.0', name: 'Lumio: без кнопки на карточке', description: 'Прячет кнопку Lumio в ряду кнопок фильма, Lumio остаётся в меню "Источник"', component: 'lumio_no_card_button' };
    } catch (e) {}

    var style = document.createElement('style');
    style.textContent =
        '.full-start-new__buttons .nexus--button,' +
        '.full-start__buttons .nexus--button,' +
        '.buttons-container .nexus--button{display:none!important}';
    document.head.appendChild(style);
})();

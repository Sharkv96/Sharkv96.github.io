/*!
 * Студії гумору — плагін для Lampa
 * Коміки України, підбірки студій і телеканалів (Квартал 95, Дизель Студіо, Мамахохотала та ін.),
 * пошук по всьому YouTube і зв'язок із картками Lampa.
 * Шоу, серіали та мультфільми — з ОФІЦІЙНИХ YouTube-каналів студій (готові плейлисти),
 * фільми — додатково з каталогу TMDB.
 *
 * Особиста доробка (не офіційна версія): відео відкриваються у SmartTube.
 * Оригінал: https://fikus-sup4ik.github.io/lampa-studio-shows/studio_shows.js (версія від 24.12.2026)
 * Зміни позначено словом SMARTTUBE. Ставити ЗАМІСТЬ оригіналу, не разом із ним.
 */
(function () {
    'use strict';

    if (window.studio_shows_plugin) return;
    window.studio_shows_plugin = true;

    var PLUGIN = 'studio_shows';
    var YT_API = 'https://www.googleapis.com/youtube/v3/';

    /* Вбудованого ключа немає: кожен указує власний у налаштуваннях плагіна. Ключ у цей файл не вписувати */
    var NO_KEY = 'Вкажіть власний YouTube API ключ: Налаштування – Студії гумору';

    var CACHE_NEW = 3 * 3600000;    // «Новинки» — 3 години
    var CACHE_META = 24 * 3600000;  // обкладинки плейлистів — добу

    /* ==================================================================
     * КАТАЛОГ СТУДІЙ
     * Елемент підбірки:
     *   { t: 'Назва', p: 'PL...' }                         — один плейлист
     *   { t: 'Назва', s: [['1 сезон','PL...'], ...] }       — серіал із сезонами
     *   { t: 'Назва', q: 'Пошук у TMDB', m: 'tv'|'movie', y: рік }  — картка з каталогу TMDB (рік необов'язковий)
     * genre (у підбірки) або g (у серіалу): comedy | drama | detective | world — розділ на вкладці «Серіали»
     * tv: id — серіал є в каталозі TMDB: плитка відкриває картку Lampa з кнопкою YouTube
     * tmdb: { company, method, genre?, nogenre? }  — додати до підбірки все від студії з TMDB
     * ================================================================== */
    var STUDIOS = [
        {
            id: 'kvartal',
            name: 'Квартал 95',
            short: '95',
            tagline: 'Вечірній Квартал, Свати, Слуга народу, Казкова Русь',
            news: 'UUfCVlxInB4VuaDFLGqEQqaA',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Вечірній Квартал — повні випуски', p: 'PL58H4uS5fMRzV7nPb-plAadLKf5uA6wu3' },
                        { t: 'Розсміши коміка', s: [['По-новому, 2024', 'PLVgj_ENHZ-jUaycwclEp5kyp78SE5pCfK'], ['18 сезон українською', 'PLD-rQ2nBHMXA'], ['17 сезон', 'PLLGHMzpQwubU'], ['16 сезон', 'PLVgj_ENHZ-jUWJVKBum9n4mshwPnUfWWj'], ['15 сезон', 'PLVgj_ENHZ-jXrlh6cjQq4E_1RykCyyTb8'], ['14 сезон', 'PLVgj_ENHZ-jWr18s6dZEFze4QKJJ2ISKh'], ['13 сезон', 'PLVgj_ENHZ-jXFBTfrpvnmjRKSfIZU7etF'], ['12 сезон', 'PL58H4uS5fMRwZ8GdgccbwzPzBLdZvj39t'], ['11 сезон', 'PL58H4uS5fMRzoT0XCopGbpbQNBuafcuM1'], ['10 сезон', 'PL58H4uS5fMRyPxOKxvOEIq4XMhTcpb8Wb'], ['9 сезон', 'PL58H4uS5fMRx412LFkO_9SUqIdGRDb-Ie'], ['8 сезон', 'PL58H4uS5fMRz_QTWHsElRpX8os08GOIR3'], ['7 сезон', 'PL58H4uS5fMRxkhfwHWRI5jIQKITIClzhn'], ['6 сезон', 'PL58H4uS5fMRxFN8AlnR-B_1PQCqWdBpZy'], ['5 сезон', 'PL58H4uS5fMRz0DV5CnJHvDaT0Cc7w7tdG'], ['4 сезон', 'PL58H4uS5fMRy2FSyKIg2OhLthAFJ9Ze-Z'], ['3 сезон', 'PLKzTUWWwUWBY'], ['2 сезон', 'PLWSF26pyi1KE'], ['1 сезон', 'PL58H4uS5fMRylWiUxIcr8iG_H8VStufwg']] },
                        { t: 'Розсміши коміка. Діти', s: [['1 сезон', 'PL58H4uS5fMRwtMXKiFi_99N8a-8hAOJm4'], ['2 сезон', 'PLVgj_ENHZ-jWWXnGYa0x7CZpZi7yqzuHs'], ['3 сезон', 'PLVgj_ENHZ-jWFmmNQHtSxHltTMGMuAirE'], ['4 сезон', 'PLVgj_ENHZ-jXr_5haviZKKhFiftZkYLWm']] },
                        { t: 'Квартал 95 — усі випуски', p: 'PL58H4uS5fMRzXJBVgYeOoD1mgik06YOjG' },
                        { t: 'Вечірній Квартал — найкраще', p: 'PL58H4uS5fMRyM2up412FV3-279cQe2Apn' },
                        { t: 'Жіночий Квартал', p: 'PL58H4uS5fMRx04uRHZfwelFyOH-IfVZB9' },
                        { t: 'Ліга Сміху', p: 'UU2iLEQOjbk4CJszj34NtqHg' },
                        { t: 'Чисто News', p: 'PL58H4uS5fMRwCBzcAEqjYujfgmdwSaktu' },
                        { t: 'Байрактар News', p: 'PL58H4uS5fMRzQ8q6hXUCPAjORE57QG62n' },
                        { t: 'Ігри Приколів', p: 'PL58H4uS5fMRxXAGAhwSdkdozQXBEFWr2Q' },
                        { t: 'Пороблено в Україні', p: 'PL58H4uS5fMRyYzDmZztv8-eUM-jsyjbqw' },
                        { t: 'Музичні номери Кварталу', p: 'PL58H4uS5fMRycNQ-yUZrrddooZinkjf9J' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Свати', tv: 46014, s: [['1 сезон', 'PLxXOH1KX3L9z8m8ho7yA2ezkCQ8uQ3Mco'], ['2 сезон', 'PLxXOH1KX3L9wQRLxCjhbq1g9Whp5NeLNt'], ['3 сезон', 'PLxXOH1KX3L9wzoNonZ-uDREXGD1296-PL'], ['4 сезон', 'PLxXOH1KX3L9wKpX68FbGOCT6PilxILq_R'], ['5 сезон', 'PLxXOH1KX3L9y-hq-36fGwEZff_Eqn67JN'], ['6 сезон', 'PLxXOH1KX3L9ySld2U8aYBHx5jRPjSj180']] },
                        { t: 'Слуга народу', tv: 64480, s: [['1 сезон', 'PLxXOH1KX3L9yODx9IMwPRfxSjdALDkigG'], ['2 сезон', 'PLxXOH1KX3L9zN07yilNl-LIyEUE6eVRbh'], ['3 сезон', 'PLxXOH1KX3L9zqj05JNKQgjyZ2f78cNN-_']] },
                        { t: 'Папік', tv: 97917, s: [['1 сезон', 'PLxXOH1KX3L9wxMd0Y5VPT_CgXe4antEpM'], ['2 сезон', 'PLxXOH1KX3L9zkzjTooB3y4R2nZba2gPV9']] },
                        { t: 'Одного разу під Полтавою', tv: 68092, p: 'PLxXOH1KX3L9y1U4fv-ErFf_6Va_Uc8w-N' },
                        { t: 'Танька і Володька', s: [['2 сезон', 'PLxXOH1KX3L9zoLtuoTUGG8zf3Vjxc6KCi'], ['3 сезон', 'PLxXOH1KX3L9yx4tL2rGunlSnYM7j2modB'], ['4 сезон', 'PLxXOH1KX3L9zW4E_f70LbtYGPTJXdbBHX']] },
                        { t: 'Бункер', p: 'PLxXOH1KX3L9yX4UZBGLDuISa9R8MRUL12' },
                        { t: 'Останній москаль', tv: 66363, p: 'PLxXOH1KX3L9zQY1wIDikh1npWI05ghOVA' },
                        { t: 'Недотуркані', tv: 101297, p: 'PLxXOH1KX3L9yZ3OMsA0nhttfFvoFwakDp' },
                        { t: 'Дім Бобринських', p: 'PLxXOH1KX3L9wh4vZo-yJbhOz5fg_bKQcX' },
                        { t: 'Татусі', p: 'PLxXOH1KX3L9xSbOvGl2qouX2keB0YTqUW' },
                        { t: 'Мамочки', p: 'PLxXOH1KX3L9zHMIxIB686gph7aqxtwOsB' },
                        { t: '100 тисяч хвилин разом', tv: 119102, p: 'PLxXOH1KX3L9xf0YdQcwiEtffOd6gYdyBj' },
                        { t: 'Готель Галіція', tv: 292386, p: 'PLxXOH1KX3L9xR60q0suwrSJM5dAw8jNPw' },
                        { t: 'Шерлок', p: 'PLxXOH1KX3L9zDM7PTGPixSNX4BSRqV26i' },
                        { t: 'Родичі', tv: 333317, p: 'PLxXOH1KX3L9xG6UuOPe7csCm4hIDNPxW4' },
                        { t: 'Небесні родичі', tv: 135618, p: 'PLxXOH1KX3L9zT6ZsnsbtYuiILIYGsBhGU' },
                        { t: 'Байки Митяя', tv: 68499, p: 'PLxXOH1KX3L9xofzHeF5TyeQeRZDUelOmL' },
                        { t: 'Між нами, дівчатами', p: 'PLxXOH1KX3L9zw6dr_oTAmhIj6NYB9Y2ZZ' },
                        { t: 'Шукаю дружину з дитиною', tv: 120679, p: 'PLxXOH1KX3L9yAM8CasgBkyeVMxbAbxOzL' },
                        { t: 'Мишоловка для кота', tv: 255993, p: 'PLxXOH1KX3L9zOgjV2waEpEVmLgA6yZol5' },
                        { t: 'Скарби', g: 'drama', tv: 316186, p: 'PLxXOH1KX3L9xOa2Jl8k3lPm6yl2EzBSQd' },
                        { t: 'Зворотний напрямок', g: 'drama', tv: 301860, p: 'PLxXOH1KX3L9wYNcUC7-mCirbx-inm6vgi' }
                    ]
                },
                {
                    title: 'Мультфільми', kind: 'cartoon', items: [
                        { t: 'Казкова Русь', s: [['1 сезон', 'PLtk66NJQmYgXWyDlAzinvpKpaRXblAStF'], ['2 сезон', 'PLtk66NJQmYgXmujWvzf5HlpPpWuNfjPqi'], ['3 сезон', 'PLtk66NJQmYgXCzZSSUXCrn8Mf9kI3_2j8'], ['4 сезон', 'PLtk66NJQmYgWtoF6QkisBff4mgBu-uu1F'], ['5 сезон', 'PLtk66NJQmYgWQBLy1BaqAL7fjs7ziq97p'], ['6 сезон', 'PLtk66NJQmYgVJMZESnMWNXa_o4yYV6hQZ'], ['7 сезон', 'PLtk66NJQmYgVGglrCpsEjbzStksXOWKBF'], ['8 сезон', 'PLtk66NJQmYgWjvh_r-AkDSABafrV9_rAt']] },
                        { t: 'Сватики', p: 'PLxXOH1KX3L9xNBiW4fE2udoifcvQqs0ee' },
                        { t: 'Крихітка Кро', p: 'PLtk66NJQmYgX11QIX4em9qN45FIzWIf0d' },
                        { t: 'Мульти Барбара', p: 'PLtk66NJQmYgV20fjjaVoFMFbXETWqA8_A' },
                        { t: 'Свинка Шмепа', p: 'PLxXOH1KX3L9wpxx2q278Hq3l9iR2Fbovn' },
                        { t: 'Усі мультфільми студії', p: 'PLtk66NJQmYgVQiUhWtDw23w5HTKgcDzAN' },
                        { t: 'Гуллівер повертається', q: 'Гуллівер повертається', m: 'movie' }
                    ]
                },
                {
                    title: 'Фільми', kind: 'movie', items: [
                        { t: 'Повнометражні фільми на YouTube', p: 'PLxXOH1KX3L9zp-fVrxxiutkvWOI9n-R2Y' },
                        { t: 'Ржевський проти Наполеона', q: 'Ржевский против Наполеона', m: 'movie' },
                        { t: '8 перших побачень', q: '8 первых свиданий', m: 'movie' },
                        { t: '8 нових побачень', q: '8 новых свиданий', m: 'movie' },
                        { t: 'Я, ти, він, вона', q: 'Я, ты, он, она', m: 'movie', y: 2018 }
                    ],
                    tmdb: { company: 'Kvartal 95', method: 'movie', nogenre: 16 }
                }
            ]
        },
        {
            id: 'diesel',
            name: 'Дизель Студіо',
            short: 'Д',
            tagline: 'Дизель Шоу, На трьох, Вижити за будь-яку ціну',
            news: 'UUjkpITUKrPHdKa5Jkk7X8gw',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Дизель Шоу — найкращі номери', p: 'PLegxPLa2fca5KHTke5YoY1cSrpFTxMcuA' },
                        { t: 'Дизель Студіо — усі відео', p: 'UUjkpITUKrPHdKa5Jkk7X8gw' },
                        { t: 'Dizel Night', p: 'PLYVyAcyIqGG38IDenWf6d50nkcQg2iwX8' },
                        { t: 'Сімейні приколи', p: 'PLYVyAcyIqGG0PVkYMALS3jqkmNewfxnz_' },
                        { t: 'Український гумор', p: 'PLegxPLa2fca4lqlCcEGXAiju7y0Ipslpy' },
                        { t: 'Дизель Новини', p: 'PLegxPLa2fca4Jl0152gxMNvKF-M0t4YUo' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'На трьох', s: [['1 сезон', 'PL6fbakGE22P8x4gEt0SSK88E5RWK7wHaI'], ['2 сезон', 'PL6fbakGE22P_FA0qMX44FbRu8FcWpfVez'], ['3 сезон', 'PL6fbakGE22P8boP3OSb4rN02hjJAn2iIV'], ['5 сезон', 'PL6fbakGE22P-6wKlIos5M7NHAKC8VSJ3L'], ['6 сезон', 'PL6fbakGE22P8olmIlzDQ3ZT-ca_8qqfPb'], ['7 сезон', 'PLegxPLa2fca71b_BkmdUYl4r19jwsFFa4'], ['8 сезон', 'PL6fbakGE22P_fjLH_PQp_hY6lbWSkvrh-'], ['9 сезон', 'PL6fbakGE22P8plkr0c-yMayV4FMtNiqnj'], ['10 сезон', 'PL6fbakGE22P-t5R9S14lmiCC5o2WTO6Lf'], ['11 сезон', 'PL6fbakGE22P9UWTKF3RYLHxYzAR7PQGZA'], ['12 сезон', 'PL6fbakGE22P8mnJl6nqdd8W_uD0HwgCrM']] },
                        { t: 'Вижити за будь-яку ціну', s: [['1 сезон', 'PLegxPLa2fca777w4xAG5vPym_PyXZZk4l'], ['2 сезон', 'PLegxPLa2fca5DFwjYerDYdyWYo-o6jPmG'], ['3 сезон', 'PLegxPLa2fca42vk_o4oUCfl6KtBUqNXuv'], ['4 сезон', 'PL6fbakGE22P_NUV5PBvzSpg2TAfroyX7Z']] },
                        { t: 'МедФак', p: 'PLegxPLa2fca5YVPcQ3sjNe8RpocBpz8kA' },
                        { t: 'Папаньки', tv: 292490, n: 4, s: [['1 сезон українською', 'PLwZhl1zHLbXfrgKlThdvZO8XcamCT3S0U'], ['2 сезон українською', 'PLwZhl1zHLbXemoQW4q-49wX_w-UU63jT6'], ['3 сезон українською', 'PLwZhl1zHLbXdbBupEfThGiJohJ-f_b7ZC'], ['4 сезон', 'PLZZwBr-za6mGOwNkpSMTPNXGqCyOcO6sR'], ['1 сезон, окремі серії', 'PLwZhl1zHLbXcwhAAQOfs-zNpprEr6EEx4'], ['2 сезон, окремі серії', 'PLwZhl1zHLbXeCpTNtRUuo4v-zJtN1qdov'], ['3 сезон, окремі серії', 'PLwZhl1zHLbXfDERQ_u8k20DnekHPtPCG0']] },
                        { t: 'Очевидець', p: 'PLegxPLa2fca4iskiLAX36O2TL64Gir1L8' },
                        { t: 'На трьох — СТО приколи', p: 'PL6fbakGE22P8WlgUXhV6DHXDucmt1GAyv' }
                    ]
                },
                {
                    title: 'Фільми', kind: 'movie', items: [],
                    tmdb: { company: 'Diesel Studio', method: 'movie' }
                }
            ]
        },
        {
            id: 'mama',
            name: 'Мамахохотала',
            short: 'МХ',
            tagline: 'Шоу, стендап, концерти та серіали',
            news: 'UUblkUWxSdBK28Zk3OhBL7xQ',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Мамахохотала Шоу', p: 'PLkju-SMIVkPhmtf9N1zNGMfCeEKCZNlRg' },
                        { t: 'Новий сезон', p: 'PLkju-SMIVkPhy2cQwLnloT85wiWTsSRL6' },
                        { t: 'Мамахихотала Шоу 2021', p: 'PLkju-SMIVkPi3aS_1WtAp-ln91BRM5JUZ' },
                        { t: '60 найкращих номерів', p: 'PLkju-SMIVkPg0vWcH_MN748sO-MaYMfB8' },
                        { t: 'Стендап Мамахохотала', p: 'PLkju-SMIVkPgjNwGYpfF24Jb8dptMOxOM' },
                        { t: 'Новорічний концерт 2026', p: 'PLkju-SMIVkPjKFP_gt4hMD5vGvrCeiIiw' },
                        { t: 'Небезпечна передача', p: 'PLkju-SMIVkPhVtRpdV33ReB3BpKgee5Ff' },
                        { t: 'Небезпечна зона', p: 'PLkju-SMIVkPheOQZ8xI5gvTG15N2SiETY' },
                        { t: 'БЕZOOMНІ', p: 'PLkju-SMIVkPiXtgRPUdMemtzhPOr_qUQ_' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Прибулець', tv: 243158, p: 'PLG-Ev4aT1exyIiWkRwx40GUnEx31O2bgh' },
                        { t: 'Нова поліція', p: 'PLkju-SMIVkPhTVIn-wg-Q5vdnt6NH9UYc' },
                        { t: 'Касирка Люба', p: 'PLkju-SMIVkPhgIJQCkuer67BTznAZuihZ' }
                    ]
                }
            ]
        },
        {
            id: 'standup',
            name: 'Стендап та імпровізація',
            short: 'SU',
            tagline: 'Стендап-клуби, сольні концерти та імпровізація українською',
            news: 'UUwuzITdbxPSG_9PakpsKNwQ',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Підпільний Стендап', p: 'UUwuzITdbxPSG_9PakpsKNwQ' },
                        { t: 'Improv Live Show', p: 'UUNnqx-sh1_9PYguijPsvbtg' },
                        { t: 'Країна У', tv: 68503, p: 'UU6Z5pS_Csoon7pOvbJpxeHA' }
                    ]
                },
                {
                    title: 'Стендап-концерти', kind: 'show', items: [
                        { t: 'STAND UP Battle Club — концерти', p: 'PLL7-GqOPKeYN5f089GCtslmthVYFUSCwM' },
                        { t: 'Бродячий Стендап', p: 'PLllDC8EyZt_Jhc91GarU4KJvShWxhel_B' },
                        { t: 'Стендап в укритті', p: 'PLh8TmVyzPaIwKQWJmA0rnExUlfrvwPLwr' },
                        { t: 'Стендап українською мовою', p: 'PLL7-GqOPKeYPIPrEA9l-QSyTaCsp9IaA-' },
                        { t: 'Standup UA', p: 'PLfpIHUBYdCQMe-H_KfFqnodXOQ8ZXLSYU' },
                        { t: 'Львівський стендап', p: 'PLh8TmVyzPaIyWLqZzkuSUwvnfT0G05bML' },
                        { t: 'UA Stand-Up Agency', p: 'PLTOhTuMQQ5AdxX0zNXvpMsHGE84nM_4XI' },
                        { t: 'АХ СТЕНДАП', p: 'PL5R7fCJJvAaQSe4es6KujtMXub3cNzxkb' },
                        { t: 'CULT Comedy Hall', p: 'PLhJkm2Q9fcyc2PE-aCKbqIL95-vQt0CXY' },
                        { t: 'Клуб Комедії', p: 'PLOMXybEEY9EVNcOEaIkF4zYhKjs1QgPc4' }
                    ]
                },
                {
                    title: 'Сольний стендап', kind: 'show', items: [
                        { t: 'Андрій Бережко', p: 'PLijSGtivwxGgq6YbbHlS7z6So1-p2uHGg' },
                        { t: 'Славік Мартинюк', p: 'PLZzqhYlpLmxc' },
                        { t: 'Вєста Гунченко', p: 'PLjEPJNTFcfyyicZGir5uVdwnAvcrrz0hG' },
                        { t: 'Бодя Богаченко', p: 'PLrkYsk2oFJK2vX5jltZ6y0k5qP4w0KsL0' },
                        { t: 'Ольга Кропива', p: 'PLdrNm4G0mxwm5wTMcKLGA_g_2ujD328fo' },
                        { t: 'Макс Вишинський', p: 'PLMIEYpyn2-oj4bmkhhxtw1a--N1ddHn2S' },
                        { t: 'Тарас Яремій', p: 'UUvky-YRPQLMErSGGRdJcr3A' }
                    ]
                },
                {
                    title: 'Імпровізація з глядачами', kind: 'show', items: [
                        { t: 'Паша Пінчук', p: 'PLd-_4v4GJqSamcau6y1EulLG1R62tJiaj' },
                        { t: 'Джейхун Сафаров', p: 'PL7MDKyUKi81qjoMSysYPGQqL8lOhEE7xn' },
                        { t: 'Богдан Боярин', p: 'PL2CWEot52Bktj6gUpy8qoagFfTPlYVSIM' },
                        { t: 'Бодя Богаченко — імпровізація', p: 'PLrkYsk2oFJK0dpeoLUrUe0QVvznPDKD1X' }
                    ]
                },
                {
                    title: 'Шоу стендап-коміків', kind: 'show', items: [
                        { t: 'Розгони', p: 'PLllDC8EyZt_JK0lO1Fm5_URQic9ZqWnl4' },
                        { t: 'Не проблема', p: 'PLllDC8EyZt_KKlJaW8phZLIfxR7iQoXl4' },
                        { t: 'Шоу STAND UP Battle Club', p: 'PLL7-GqOPKeYN-4ZCl5tgqyhA1oo90iJq8' },
                        { t: 'Рофли', p: 'PLijSGtivwxGhl_WyeE0qBKwEJP22gExii' },
                        { t: 'Злучка', p: 'PLfpIHUBYdCQMopI6PsDyFlx5jhhfLUyh7' },
                        { t: 'Медичні історії', p: 'PLGELMNSWuDJqdzduhTeMp4NsJ4XgJN_hl' },
                        { t: 'Я знаю, де ти живеш', p: 'PLijSGtivwxGhrxPXqWtjHk75MOehDcmIr' },
                        { t: 'Стендап-переговори', p: 'PLTOhTuMQQ5Ad7d_PwB_U2CF59iFVgx35z' }
                    ]
                }
            ]
        },
        {
            id: 'novyi',
            name: 'Новий канал',
            short: 'Н',
            tagline: 'Вар\'яти, Хто зверху?, VIP Тернопіль, Київ вдень та вночі',
            news: 'UUAptZHV2-xkB4GJGgSKRsHQ',
            collections: [
                {
                    title: 'Шоу', kind: 'show', items: [
                        { t: 'Вар\'яти', p: 'PLdEJCePEX576G4f1b1Krwp0FfAyoiglY2' },
                        { t: 'Хто зверху?', tv: 54941, s: [['2019', 'PLdEJCePEX576jW1MkKUeuI4J4i80a3vrl'], ['8 сезон', 'PLdEJCePEX575GIWl7wrk7iIB4rrm3HvnO'], ['2020', 'PLdEJCePEX577L3hNgrj7EoxWcr49UO0hF'], ['2021', 'PLdEJCePEX574jMvWk3hypBovZ4nZ3xvjT']] },
                        { t: 'VIP Тернопіль 2025', p: 'PLdEJCePEX575Fp8RgbnX-iROdXVOwXqgO' },
                        { t: 'Розсміши коміка по-новому', p: 'PLdEJCePEX575zCL2wX9eDiVG_6keoFgUP' },
                        { t: 'Де логіка? 1 сезон', p: 'PLdEJCePEX577du7j5PwSfaNcOLYXARHBB' },
                        { t: 'Діти проти зірок', s: [['1 сезон', 'PLdEJCePEX5771tPFC64T3SIBo-otpcF5w'], ['2 сезон', 'PLdEJCePEX576KiZKRWhlfGNwwA1h3vKJI'], ['3 сезон', 'PLdEJCePEX575GbTZf8nm4di1F2husMnZp']] },
                        { t: 'Від пацанки до панянки', p: 'PLdEJCePEX575Oy76adWhHcLwnT3twhhxz' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', items: [
                        { t: 'Київ вдень та вночі', g: 'drama', tv: 197108, p: 'PLdEJCePEX576uSPwiV3cRZWJCOgnBtsoc' },
                        { t: 'Серця трьох — 3 сезон', p: 'PLdEJCePEX575Bhwm0yMmHFXlpCZJmXe7o' }
                    ]
                }
            ]
        },
        {
            id: 'oneplus',
            name: 'Серіали 1+1 і ТЕТ',
            short: '1+1',
            tagline: 'Комедії, драми та детективи',
            news: 'UUfjRIKGwl6x6rTJq1M5imbw',
            collections: [
                {
                    title: 'Комедії', kind: 'series', items: [
                        { t: 'СидОренки-СидорЕнки', s: [['1 сезон', 'PLnTiu_mbcH73TcTf1HB2QYPAJ107tSrkA'], ['2 сезон', 'PLYMJjo2Eu1A0']] },
                        { t: 'Великі Вуйки', tv: 94753, p: 'PLnTiu_mbcH70eNd7P6wgQZfxt_K51oAMh' },
                        { t: 'Зозулі', p: 'PLnTiu_mbcH70ElbDj51K7glZW-lhfXAn7' },
                        { t: 'Євродиректор', p: 'PLnTiu_mbcH732s2Q6EwE5wrrS-JHqdTIi' },
                        { t: 'Встигнути до 30', tv: 239628, p: 'PLnTiu_mbcH73F60Crx7ckCK9nhcAFI8SH' },
                        { t: 'Батько рулить', tv: 231388, p: 'PLG-Ev4aT1exwmOLXDpLJaWzQIFEAcyc_J' },
                        { t: 'Село на мільйон', tv: 69025, p: 'PLnTiu_mbcH72CVV2yRm_4fUO-JWPYjgZE' },
                        { t: 'Козирне місце', p: 'PLaI2uV7ANBTk' },
                        { t: 'Сталеві нерви', p: 'PLnTiu_mbcH72NjoF61BL596E73TlVAc8-' }
                    ]
                },
                {
                    title: 'Драми та детективи', kind: 'series', genre: 'drama', items: [
                        { t: 'Школа', s: [['1 сезон', 'PLnTiu_mbcH73gcDfwca4icFQ2DQlZA4EU'], ['Недитячі ігри', 'PLnTiu_mbcH70Ezd0a3RBSeEKR3URquf-s'], ['Випускний', 'PLnTiu_mbcH70moqknYJnSG7oDxXZ55DST']] },
                        { t: 'Жіночий лікар. Нове життя', tv: 261125, s: [['1 сезон', 'PLnTiu_mbcH71wbC078uMUi-ea2kwTt3mG'], ['2 сезон', 'PLnTiu_mbcH73XDQtBE8NY1eh52KPX-jFa']] },
                        { t: 'Центральна лікарня', tv: 241668, p: 'PLnTiu_mbcH70JT9pKbMKvUzA5E-qrShBI' },
                        { t: 'Різниця у віці', tv: 155650, p: 'PLnTiu_mbcH70C5hJ9v1_gafg473rqktSj' },
                        { t: 'Парочка слідчих', g: 'detective', tv: 286700, s: [['1 сезон', 'PLnTiu_mbcH70e9waIetZFDGbq-ygnfJ3z'], ['2 сезон', 'PLV8Rd480fI5U']] },
                        { t: 'Учениця Мольфара', s: [['1 сезон', 'PLAdXHz1oWbvk'], ['2 сезон', 'PLEZjrYqgsMPI']] },
                        { t: 'Ловець снів', p: 'PLf9rWY_RtblM' },
                        { t: 'Хід коня', p: 'PLnTiu_mbcH70Poonpxjy9Hq8C3gsR9hFi' }
                    ]
                }
            ]
        },
        {
            id: 'ictv',
            name: 'Серіали ICTV',
            short: 'ICTV',
            tagline: 'Пес, Марк + Наталка, Дільничний з ДВРЗ, Копи на роботі',
            news: 'UUIvK29pbSwtcyTzutaxu6IA',
            collections: [
                {
                    title: 'Комедії', kind: 'series', items: [
                        { t: 'Марк + Наталка', p: 'PLTKh0HOar-jWIZ1NrN8S2ilKcJYPsqdxk' },
                        { t: 'Копи на роботі', tv: 208162, p: 'PLTKh0HOar-jXz7R3m2Zedj4TadKyl4NY9' },
                        { t: 'Юрчишини — 2 сезон', p: 'PLTKh0HOar-jUsYdYNIzuDUOEbHAsecBvt' },
                        { t: 'Дільничний з ДВРЗ', tv: 247781, s: [['1 сезон', 'PLTKh0HOar-jV3Zi6iElUBBub3GawxIbUE'], ['2 сезон', 'PLTKh0HOar-jUsHrZb8HXlveHzLh9Wg6BG'], ['3 сезон', 'PLTKh0HOar-jVQdod-5oJ03Y3DZUE2Fyml']] },
                        { t: 'Майор Сковорода', tv: 330381, p: 'PLTKh0HOar-jXG6B9aQ-QVsINe0o4bGC2Q' },
                        { t: 'Коп з минулого', tv: 329442, s: [['1 сезон', 'PLTKh0HOar-jWD5qn3WV_Xnz6lD9tESpYZ'], ['Усі сезони', 'PLWXQe1ZWERBQ']] }
                    ]
                },
                {
                    title: 'Детективи', kind: 'series', genre: 'detective', items: [
                        { t: 'Пес', tv: 83611, s: [['2 сезон', 'PLTKh0HOar-jVvspY5X9V91rUwM65bbkld'], ['3 сезон', 'PLTKh0HOar-jUE5Ut4jyS33EbtKggyPWQ6'], ['5 сезон', 'PLTKh0HOar-jVpYuNMqIhGOJM4f-UGPfIM'], ['6 сезон', 'PLTKh0HOar-jXZo1_idF_M7zeklW9ItVgX']] },
                        { t: 'Відділ 44', p: 'PLTKh0HOar-jWh8Bm3BnDBG8k3aHvoumux' },
                        { t: 'Розтин покаже', tv: 86651, s: [['1 сезон', 'PLTKh0HOar-jWmY_26vWkx5ZLTwJX9VvT-'], ['2 сезон', 'PLTKh0HOar-jU9SG2JTDrkKB-zUfuq9EGD']] },
                        { t: 'Морська поліція. Чорноморськ', tv: 302130, p: 'PLTKh0HOar-jWaQBCWhgMEJkWKeMu8iUtm' },
                        { t: 'Слідаки', tv: 242564, p: 'PLTKh0HOar-jV5kUpLxb6snff7zK-N0iXZ' },
                        { t: 'Майор і магія', p: 'PLTKh0HOar-jUYa94vAltZwbQ_7sFqHcEA' }
                    ]
                }
            ]
        },
        {
            id: 'stb',
            name: 'СТБ. Серіали',
            short: 'СТБ',
            tagline: 'Кріпосна, Лікарі, Просто Надія та мелодрами',
            news: 'UUN1tlELysIAlqHKV8k8QX9g',
            collections: [
                {
                    title: 'Серіали', kind: 'series', genre: 'drama', items: [
                        { t: 'Кріпосна', tv: 110180, s: [['1 сезон', 'PL3rV8DRTZCZVJJoQKIiyXP1yqm9mTi-C_'], ['2 сезон', 'PL3rV8DRTZCZXJZtglVxnCs_7UrYpSafJb']] },
                        { t: 'Лікарі', tv: 330885, p: 'PL3rV8DRTZCZX_sl859G4welm20SeCh5Q-' },
                        { t: 'Просто Надія', tv: 250442, p: 'PL3rV8DRTZCZWs0pJsm6Ct_5ke_U2HrNt6' },
                        { t: 'Лікарка Ковальчук — 3 сезон', tv: 99523, p: 'PL3rV8DRTZCZVIQLmXGtliv5WcWeYQSa3m' },
                        { t: 'Колір пристрасті', tv: 213818, p: 'PL3rV8DRTZCZXE37zmxMYVZ7PLHzGrkZrm' },
                        { t: 'Колір помсти', p: 'PL3rV8DRTZCZXM4RDcMIG2Vjh16HxWSrHK' },
                        { t: 'Слідча', g: 'detective', tv: 288021, p: 'PL3rV8DRTZCZXhzoDclekMvQr7Q7Nwza6K' },
                        { t: 'Невірна', tv: 201277, p: 'PL3rV8DRTZCZXU9xgZzTonkUOnM7rxhlXJ' },
                        { t: 'Дві сестри', p: 'PL3rV8DRTZCZUpK0US6MT_5jrIbYwuXShs' }
                    ]
                },
                {
                    title: 'Фільми', kind: 'movie', items: [
                        { t: 'Фільми українською мовою', p: 'PL3rV8DRTZCZWVgMUxHTTzk4UEacTZX387' },
                        { t: 'Фільми про кохання', p: 'PL3rV8DRTZCZUfdIhXpKDrSg_wF7ZkNK85' },
                        { t: 'Новорічні фільми', p: 'PL3rV8DRTZCZXoDgSxmPAnEk4-G-OWcfMk' }
                    ]
                }
            ]
        },
        {
            id: 'cinema',
            name: 'Українське кіно',
            short: 'UA',
            tagline: 'Повнометражні фільми та класична анімація',
            news: 'UUWSOthYP21QwEW0fI7vnzeA',
            collections: [
                {
                    title: 'Фільми', kind: 'movie', items: [
                        { t: 'Українські фільми', p: 'PLNFl0hb2DECPqqQBClRtYmppbCOCL1jmO' },
                        { t: 'Ще українські фільми', p: 'PLNFl0hb2DECPoJX_wDqtxef5jPXgdSo0Z' },
                        { t: 'Фільми про кохання', p: 'PLNFl0hb2DECMJWJZ3W99riKEQo0huDc2o' },
                        { t: 'На Різдво і Новий рік', p: 'PLNFl0hb2DECOkssKFgaqynQ6S9ej0pOp-' }
                    ]
                },
                {
                    title: 'Серіали', kind: 'series', genre: 'drama', items: [
                        { t: 'Українські серіали', p: 'PLNFl0hb2DECP6F7mrzGV0C9SE7kOM2cSp' },
                        { t: 'За вітриною', p: 'PLNFl0hb2DECOUW62r3bk9kYj1sSj_nfQw' }
                    ]
                },
                {
                    title: 'Мультфільми', kind: 'cartoon', items: [
                        { t: 'Шедеври української анімації', p: 'PLWvRSf3ihEDhWFvgVwWVvBaioq95THHzN' },
                        { t: 'Мультфільми українською', p: 'PLWvRSf3ihEDjN91aSWOJN-D3TuQWOQ2Af' },
                        { t: 'Анімація 1970-х', p: 'PLWvRSf3ihEDivpwxC3yWBLE5S8K2amAxO' },
                        { t: 'Анімація 1980-х', p: 'PLWvRSf3ihEDjt6YKE8Leb_zgqjoKUlnum' },
                        { t: 'Лялькова анімація', p: 'PLWvRSf3ihEDheC2jmcWStfwpcIMAj80BY' }
                    ]
                }
            ]
        },
        {
            id: 'world',
            name: 'Світові хіти',
            short: '★',
            tagline: 'Найпопулярніші серіали з каталогу',
            collections: [
                {
                    title: 'Серіали', kind: 'series', genre: 'world', items: [
                        { t: 'Гра престолів', q: 'Game of Thrones', m: 'tv' },
                        { t: 'Дім Дракона', q: 'House of the Dragon', m: 'tv' },
                        { t: 'Друзі', q: 'Friends', m: 'tv' },
                        { t: 'Офіс', q: 'The Office', m: 'tv' },
                        { t: 'Бруклін 9-9', q: 'Brooklyn Nine-Nine', m: 'tv' },
                        { t: 'Теорія великого вибуху', q: 'The Big Bang Theory', m: 'tv' }
                    ]
                }
            ]
        }
    ];

    /* ==================================================================
     * КОМІКИ (список складено вручну; порядок = порядок у ряду)
     * id — ключ для рейтингу; такий самий має бути у списку на сервері (server/src/index.js)
     * fun, calm — смішний і звичайний кадр із відео; late — комік помер: смішного кадру
     * немає, на афіші без «Ха-ха-ха!», у «Розсміши мене» не випадає
     * tmdb — id людини у TMDB: звідти беруться фото, фільми та серіали
     * shows — 'студія:Назва' з каталогу вище або окремий елемент { t, p | s }
     * group — розділ у вкладці «Коміки» (COMIC_GROUPS); more — не показувати в ряду «Популярні коміки»
     * crop — яку частину великого портрета показувати (object-position)
     * channel — власний YouTube-канал (логотип, якщо немає фото)
     * ================================================================== */
    var COMICS = [
        { id: 'zhydkov', group: 'kvartal', fun: '4lqG_mzznl8/default 496 302 457', name: 'Валерій Жидков', role: 'Стендап, Квартал 95', channel: 'UCPwW19wBoUxYb5VOXOrw14w', shows: [{ t: 'Стендап на дивані', p: 'PLDLDOQwUMD3yCOR7c3SInoAlRDEw1III4' }, { t: 'Виступи у «Вечірньому Кварталі»', p: 'PLDLDOQwUMD3zKe2Gw_1v8R8TGsJkXz5_I' }, { t: 'Гуднайтшоу', p: 'PLDLDOQwUMD3wH955HK-1Z4ncPsoQRZgzS' }, 'kvartal:Чисто News'] },
        { id: 'mandziuk', group: 'stand', fun: 'h8iK6aYMdH8/default 904 173 346', name: 'Лєра Мандзюк', role: 'Стендап, Жіночий Квартал', tmdb: 6603953, channel: 'UCEsaVhg_yEhXW_H0BcMBnaw', shows: [{ t: 'Стендап Лєри Мандзюк', p: 'PLqxvhkkVGjnHYt_hxrSWayK5muPIoA3CA' }, { t: 'Жіночий Квартал — повні випуски', p: 'PLL9jC0Fs2ExnaSJfqlvokriRfJZKKrG5E' }] },
        { id: 'koshovyi', group: 'kvartal', fun: 'ta_2VLzDKmI/default 722 230 457', name: 'Євген Кошовий', role: 'Квартал 95', tmdb: 1018835, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Чисто News', 'kvartal:Слуга народу'] },
        { id: 'tkach', group: 'kvartal', fun: '9mslftCG6cg/default 288 240 457', name: 'Юрій Ткач', role: 'Квартал 95', tmdb: 1688973, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Готель Галіція', 'standup:Країна У', 'kvartal:Вечірній Квартал — повні випуски'] },
        { id: 'shumko', group: 'show', fun: 'HSpyuM8cUOs/default 640 201 346', name: 'Володимир Шумко', role: 'Стендап, імпровізація', tmdb: 3359244, shows: [{ t: 'Дуже Серйозна Розмова', p: 'PLVrhQ2lEtHFs' }, { t: 'Територіальна освіта', p: 'PLdY0gE3qXtODt8SdzPzLJLM0K5j9_AYwa' }, { t: 'Шоу історій', p: 'PLL7-GqOPKeYP17DIW_a0RX8KvWxt9M_Ww' }, 'standup:Improv Live Show'] },
        { id: 'kuran', group: 'show', fun: 'xML522UDwOQ/default 843 398 200', calm: '6qUyrbeJNZw/default 222 172 260', name: 'Влад Куран', role: 'Ветерани Космічних Військ', channel: 'UCIPZaYD9-GID_bCEDxCbRXQ', shows: [{ t: 'Еліас', p: 'PLXmpIzZz6DYCrO7lc7W9pUoJhf5jiPTf2' }, { t: 'Вікторина', p: 'PLXmpIzZz6DYB0-pV3OnP7qp0468Q9MhJF' }, { t: 'Музична передача', p: 'PLXmpIzZz6DYCzH8wY1f-1hOQ5A7XTBykc' }, { t: 'Ветерани Космічних Військ у «Лізі Сміху»', p: 'PLP8qlV2aurYr_GVgaYwSfjZAUvmYyECuI' }] },
        { id: 'damnytskyi', group: 'show', fun: 'iMXUcB75IXI/default 1115 255 320', calm: 'xML522UDwOQ/default 641 365 220', name: 'Артем Дамницький', role: 'Ветерани Космічних Військ', channel: 'UCIPZaYD9-GID_bCEDxCbRXQ', shows: [{ t: 'Музична передача', p: 'PLXmpIzZz6DYCzH8wY1f-1hOQ5A7XTBykc' }, { t: 'Вечірня передача', p: 'PLXmpIzZz6DYDA67y33QqYP_n1DWTnoSc9' }, { t: 'Ветерани Космічних Військ у «Лізі Сміху»', p: 'PLP8qlV2aurYr_GVgaYwSfjZAUvmYyECuI' }] },
        { id: 'venedchuk', group: 'show', late: true, calm: 'V6-S3uUufx8/default 782 192 270', name: 'Олександр Венедчук', role: 'Веня з «Ветеранів», помер у 2026', channel: 'UCIPZaYD9-GID_bCEDxCbRXQ', shows: [{ t: 'Еліас. Випуск пам\'яті Вені', p: 'ids:_JYNcoH-eyY' }, { t: 'Вікторина', p: 'PLXmpIzZz6DYB0-pV3OnP7qp0468Q9MhJF' }, { t: 'Вечірня передача', p: 'PLXmpIzZz6DYDA67y33QqYP_n1DWTnoSc9' }, { t: 'Ветерани Космічних Військ у «Лізі Сміху»', p: 'PLP8qlV2aurYr_GVgaYwSfjZAUvmYyECuI' }] },
        { id: 'pikalov', group: 'kvartal', fun: 'VSYatW6xNWg/1 770 312 529', name: 'Олександр Пікалов', role: 'Квартал 95', tmdb: 1722874, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Слуга народу'] },
        { id: 'lastochkin', group: 'show', fun: 'yzpRHWHPe5I/default 1068 268 423', name: 'Ігор Ласточкін', role: 'Ліга Сміху, Країна У', tmdb: 2099894, shows: ['kvartal:Ліга Сміху', 'standup:Країна У', 'kvartal:Готель Галіція'] },
        { id: 'astafieva', group: 'tv', fun: 'WTbgQyTU3yQ/default 750 288 505', name: 'Даша Астаф\'єва', role: 'Акторка комедій, співачка', tmdb: 1706417, crop: '50% 50%', shows: [] },
        { id: 'tymoshenko', group: 'stand', fun: 'd6cQZpuKmkQ/default 640 240 375', name: 'Антон Тимошенко', role: 'Стендап', tmdb: 3656713, shows: ['standup:Підпільний Стендап'] },
        { id: 'baidak', group: 'stand', fun: 'ZVCGskpVCoc/default 374 278 528', name: 'Василь Байдак', role: 'Стендап', tmdb: 4151700, channel: 'UCDJv3_4ptPjgHSWJ_f30KaA', shows: [{ t: 'Український стендап', p: 'PLkblArNzUTlxRq-Ah6Wte_FLDSeok9jtV' }, { t: 'Цейво подкаст', s: [['1 сезон', 'PLkblArNzUTly2eE84BwRU7xDNbgd9AyEB'], ['2 сезон', 'PLkblArNzUTlyt9mHKjdvJm31m1vmL8KY5']] }] },
        { id: 'shchehel', group: 'stand', fun: 'xG5alj6zii8/default 1073 202 404', name: 'Андрій Щегель', role: 'Стендап', channel: 'UCE3bpZGD2cuyETsGM02p5cA', shows: [] },
        { id: 'berezhko', group: 'stand', fun: 'SmBalueN8Dc/default 394 230 404', name: 'Андрій Бережко', role: 'Стендап', channel: 'UC8AmKDLGaWrkJqflv7ZEsPQ', shows: [{ t: 'Сольний стендап', p: 'PLijSGtivwxGgq6YbbHlS7z6So1-p2uHGg' }, 'standup:Рофли', 'standup:Я знаю, де ти живеш'] },
        { id: 'martyniuk', group: 'stand', fun: 'Qn9oBhmICgM/default 1024 230 433', name: 'Славік Мартинюк', role: 'Стендап', channel: 'UC8e827ZUNj7vDESIUV2u_sg', shows: [{ t: 'Сольний стендап', p: 'PLZzqhYlpLmxc' }, 'standup:Медичні історії', 'standup:Злучка'] },
        { id: 'pinchuk', group: 'stand', fun: 'xuCOZ6wFvuE/default 904 220 394', name: 'Паша Пінчук', role: 'Стендап', channel: 'UCb5z8rkQv3jTo14UTC4__dA', shows: [{ t: 'Імпровізація з глядачами', p: 'PLd-_4v4GJqSamcau6y1EulLG1R62tJiaj' }, 'standup:Рофли', 'standup:Не проблема'] },
        { id: 'hunchenko', group: 'stand', fun: 'zklXBqbR2Fg/default 278 216 423', name: 'Вєста Гунченко', role: 'Стендап', channel: 'UCpCgvBz-V0OveQheWWSfqJQ', shows: [{ t: 'Сольний стендап', p: 'PLjEPJNTFcfyyicZGir5uVdwnAvcrrz0hG' }, { t: 'Подкаст «Я спитаю в мами»', p: 'PLjEPJNTFcfywobj6KYs-KTkl0HXOrJBPe' }] },
        { id: 'safarov', group: 'stand', fun: 'i0-0kYRDxa4/default 1048 258 457', name: 'Джейхун Сафаров', role: 'Стендап', channel: 'UC9UvHrpt-kwqEgq3oaRaRBw', shows: [{ t: 'Імпровізація з глядачами', p: 'PL7MDKyUKi81qjoMSysYPGQqL8lOhEE7xn' }, 'standup:Розгони'] },
        { id: 'bohachenko', group: 'stand', fun: 'SgYr0NhhkK0/default 615 230 404', name: 'Бодя Богаченко', role: 'Стендап', channel: 'UCmCVgE6T545XRs5Rb2ZXU5g', shows: [{ t: 'Сольний стендап', p: 'PLrkYsk2oFJK2vX5jltZ6y0k5qP4w0KsL0' }, { t: 'Імпровізація з глядачами', p: 'PLrkYsk2oFJK0dpeoLUrUe0QVvznPDKD1X' }] },
        { id: 'boiaryn', group: 'stand', fun: 'fdaVDaMuTHc/default 934 258 433', name: 'Богдан Боярин', role: 'Стендап', channel: 'UCnsYJDIxSzeenzeaDIQ4GxQ', shows: [{ t: 'Імпровізація з глядачами', p: 'PL2CWEot52Bktj6gUpy8qoagFfTPlYVSIM' }, { t: 'Стендап', p: 'PL2CWEot52BkvVisMbUjmrKqhH34LkSWYL' }] },
        { id: 'yaremii', group: 'stand', fun: 'AxyzP2CZUy8/default 798 240 327', name: 'Тарас Яремій', role: 'Стендап', channel: 'UCvky-YRPQLMErSGGRdJcr3A', shows: [{ t: 'Усі відео', p: 'UUvky-YRPQLMErSGGRdJcr3A' }] },
        { id: 'kropyva', group: 'stand', fun: '9vuoDcflXko/default 274 220 423', name: 'Ольга Кропива', role: 'Стендап', channel: 'UC3cA8r0fYIJRIVThkbuC_GA', shows: [{ t: 'Сольний стендап', p: 'PLdrNm4G0mxwm5wTMcKLGA_g_2ujD328fo' }] },
        { id: 'vyshynskyi', group: 'stand', fun: 'B2ncecayy8w/default 1034 249 442', name: 'Макс Вишинський', role: 'Стендап', channel: 'UCOP4dYMfODUEykh_JkXW9sQ', shows: [{ t: 'Стендап-концерти', p: 'PLMIEYpyn2-oj4bmkhhxtw1a--N1ddHn2S' }, { t: 'Моя тобі порада', p: 'PLMIEYpyn2-oj1Gqg-q-GXSuztlcTvg0yk' }] },
        { id: 'kravets', group: 'kvartal', fun: 'MFOoELBlqDY/default 986 258 471', name: 'Олена Кравець', role: 'Квартал 95', tmdb: 1722846, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Жіночий Квартал', 'kvartal:Слуга народу'] },
        { id: 'bulitko', group: 'diesel', fun: 'mx7fiRJGXiY/default 495 222 340', name: 'Вікторія Булітко', role: 'Дизель Шоу', tmdb: 2463733, shows: ['diesel:Дизель Шоу — найкращі номери', 'kvartal:Байки Митяя'] },
        { id: 'prytula', group: 'tv', fun: 'KsfpyUjVYic/default 616 240 457', name: 'Сергій Притула', role: 'Вар\'яти', tmdb: 1261201, shows: ['novyi:Вар\'яти', { t: 'Сергій Притула у «Вар\'яти-шоу»', p: 'PLtaCSRdfmTUjndJUpiKjRnyR7sY8R8DNx' }, 'novyi:Хто зверху?'] },
        { id: 'danylko', group: 'tv', fun: 'I8LCNEQQjI8/default 698 288 505', name: 'Андрій Данилко', role: 'Вєрка Сердючка', tmdb: 813882, shows: [] },
        { id: 'krutoholov', group: 'diesel', fun: '2Bu8924AO6Q/default 769 246 372', name: 'Єгор Крутоголов', role: 'Дизель Шоу', tmdb: 4335388, shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох', 'diesel:Папаньки'] },
        { id: 'soponaru', group: 'tv', fun: '1RX7MjKesio/2 730 264 433', name: 'Ірина Сопонару', role: 'Країна У', tmdb: 1688972, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Готель Галіція', 'standup:Країна У'] },
        { id: 'hevko', group: 'tv', fun: 'ZjKHHBusnxE/default 308 298 481', name: 'Віктор Гевко', role: 'Країна У', tmdb: 1688974, shows: ['kvartal:Одного разу під Полтавою', 'kvartal:Танька і Володька', 'kvartal:Готель Галіція', 'standup:Країна У'] },
        { id: 'stadnytskyi', group: 'tv', fun: '3llC9TDNHok/default 962 297 442', name: 'Тарас Стадницький', role: 'Країна У', tmdb: 2977484, shows: ['standup:Країна У', 'kvartal:Готель Галіція'] },
        { id: 'ivanytsia', group: 'diesel', fun: 'zH5lhJgBJks/default 552 220 423', name: 'Олег Іваниця', role: 'Дизель Шоу', tmdb: 1314502, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { id: 'hlushchenko', group: 'diesel', fun: 'R4Q2_2QxPvc/default 702 240 423', name: 'Яна Глущенко', role: 'Дизель Шоу', tmdb: 2379515, shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { id: 'zadniprovskyi', group: 'tv', fun: 'BX_EhXUgQYM/1 602 264 457', name: 'Назар Задніпровський', role: 'Комедійний актор', tmdb: 2143247, shows: [] },
        { id: 'zhohlo', group: 'tv', fun: 'IYtWYBDX71Y/default 327 249 442', name: 'Володимир Жогло', role: 'Вар\'яти', tmdb: 6603811, shows: ['novyi:Вар\'яти', { t: 'Володимир Жогло у «Вар\'яти-шоу»', p: 'PLtaCSRdfmTUhOy22a4vVY5-hK906RIau9' }] },
        { id: 'velykyi', group: 'kvartal', fun: 'aJFV2imKNQY/default 620 336 529', name: 'Юрій Великий', role: 'Пародист', tmdb: 5846777, channel: 'UCwDF_86MbmsQp7cBtgIflJg', shows: [{ t: 'Сміємось — отже, не здаємось', p: 'PLxo5kyp72KUST4KsYrdGJyHEC_1HA9HNX' }, { t: 'Легендарні пародії', p: 'PLxo5kyp72KUQs6-HZcVsJn9rDX__-EqoP' }] },
        { id: 'kazanin', group: 'kvartal', fun: 'W8vLzukNhQU/1 528 264 481', name: 'Степан Казанін', role: 'Квартал 95', tmdb: 5125545, photo: 'Міністерство оборони України, CC BY 4.0', shows: ['kvartal:Вечірній Квартал — повні випуски', 'standup:Improv Live Show'] },
        { id: 'smoryhin', group: 'diesel', fun: 'nRU5GLjzoK0/default 846 274 334', name: 'Євген Сморигін', role: 'Дизель Шоу', tmdb: 6676459, photo: 'Цветікова, CC BY-SA 4.0', shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох'] },
        { id: 'berezhok', group: 'diesel', fun: 'OOfxnMWCOWE/default 510 298 471', name: 'Олександр Бережок', role: 'Дизель Шоу', tmdb: 6679846, photo: 'Максим Стоялов, CC BY-SA 4.0', shows: ['diesel:Дизель Шоу — найкращі номери', 'diesel:На трьох'] },
        { id: 'hashenko', group: 'diesel', fun: 'uvrPiPu4J08/default 457 307 442', name: 'Євген Гашенко', role: 'Дизель Шоу', tmdb: 6679958, photo: 'Максим Стоялов, CC BY-SA 4.0', shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { id: 'poplavska', group: 'diesel', late: true, name: 'Марина Поплавська', role: 'Дизель Шоу, 1970–2018', tmdb: 6680767, photo: 'Максим Стоялов, CC BY-SA 4.0', shows: ['diesel:Дизель Шоу — найкращі номери'] },
        { id: 'zelenskyi', group: 'kvartal', fun: 'gJ47k5a1Pew/default 519 240 442', name: 'Володимир Зеленський', role: 'Квартал 95 до 2019 року', tmdb: 139459, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Слуга народу'] },
        { id: 'zukhvala', group: 'stand', fun: '6NgieRAEDa0/default 887 235 400', calm: 'gqQbaZsBOK0/default 864 196 330', name: 'Настя Зухвала', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:6NgieRAEDa0,bV4Escr0xLU,gqQbaZsBOK0,iSOg6A4ILqU,GFrPMVAgSSQ,jd2nkMD1gpE,Jvi2WLOOWLs,fsllp-PSaFU,tRIZfMYNalY,VDzJxMm3KoM,pXLREp0sem4,9pQrk78hzjo' }, { t: 'У шоу та з друзями', p: 'ids:jRuxSNxgTgU,2azTImK1cZk,E2duVG5LGf4,OdjW7UprPts,OQ3Rvd_ZyNE,-el-LCOw3jk,5UIHYMZ2E0M,KXbBPbr2-_0,kfAs2RTsbKo,gpIxTa_L7yc,2HYpLhr8pug,kSdq-a92RMo,7LzPkxXW8aQ,wa287RwjtzA,7eqrAO8AM90,KvYCVYSgds0,uoKV162Lyi0,i4WxkODBY9Q,chfiZvVdxK8,iGfwI9eZexY' }] },
        { id: 'redka', group: 'stand', fun: 'JWBP8ieK3Kg/default 1037 235 430', calm: '_m0qROQI1Z4/default 448 352 400', name: 'Фелікс Редька', role: 'Стендап', channel: 'UCtEUcBcesW-AO0Vd5jzyXzg', shows: [{ t: 'Стендап і концерти', p: 'ids:lpW_QsbitSw,JWBP8ieK3Kg,VfUZGM3AKfw,_m0qROQI1Z4,G5_6r-ea1_U,crY3VfJiims,fs1iqgIFUzI,pDn4WbKTZU8,J9tZrKCfaTg' }, { t: 'У шоу та з друзями', p: 'ids:E9JtWYR2rgU,tVBwNAdze8Q,oxNUou9ctWQ,r-rj_GH9Dzo,lwurOfBn6o4,U3HyF4GD8u8,tbMVps3tkTE,2HACodps0SI,Slbcw8QRzok,8rNtJ9bHh7w,QZuC-lB9Oik,rKGLiUzbT2c,CV5QvbyGzn8,FeRbezNLMrc,E1l3iDf4diU' }] },
        { id: 'lipko', group: 'stand', fun: 'U01EVKdfn54/default 793 211 360', calm: 'kxP19buyKKA/default 840 188 340', name: 'Сергій Ліпко', role: 'Стендап', tmdb: 5902807, shows: [{ t: 'Стендап і концерти', p: 'ids:zwFiLLqn9gs,eBczbbw84-w,uguGXIe0rzE,O5mifB9gv9o,LNa6KeKJT7o,SwdyJp4e2bs,xHlAWV0ihB0,UQGgar2Tfxs,kxP19buyKKA,JsQ80f_llh8,Uv07N8jDuoU,iHebhr59Kag,McEqmfw57bU,gnvou9kYBG0,EmcZsIfMc60,599c4R-4Vhc,Lqhqaw2Hbrk,U01EVKdfn54,DYMnJAaaUXY,ezsiuCsHjT4' }, { t: 'У шоу та з друзями', p: 'ids:qzyjwat23Qg,W-UvDBqqixs,b98cnOwi3Jw,onBdsluBcvk,HM6xHkLCz0s,13ImvwJ9J_0,csOS01jB0go,jgm9xbNnH-0,nHGpIc9lk3E,1MGgBiwgPMU,F28eskZdGas,mnLUepHH3t8,qiRUaHid4zU,ylXHVomjdKs,90o7N9yjak4' }] },
        { id: 'zahaikevych', group: 'stand', fun: 'vWr1yLFWVm0/default 589 188 380', calm: 'pwDWSTnkgKk/default 1021 235 470', name: 'Свят Загайкевич', role: 'Засновник «Підпільного стендапу»', tmdb: 6684463, channel: 'UCCPu3hEkrZRLdbQbWuPhfXg', shows: [{ t: 'Стендап і концерти', p: 'ids:KDtBolzULpE,_QlmSZeYkpE,U6JWTpTzr-E,-sTyHa9ML6o,iwoRCgBTdPM,ztRMFeDhKpc,TpbimIw-aJk,qyKc5jVrN5Q,w-kLSlIvKeA,pwDWSTnkgKk,vWr1yLFWVm0,K3dgpVBNQDA,GmiWw681dlQ,3foUbiTRTBc,7zt41odA1io,cglK6NgmHFQ,Xjn-Iy5AkdE,oFXjZniLBPY,3glOTiuBrRo,44izaLC_jF0' }, { t: 'У шоу та з друзями', p: 'ids:_Lzvf0Z108M,6vv9s4aRshU,i1BtSH1w0Fw,8hjsfFZ9T0k,6yGLhWzuKJc,swx7rgJtZ3k,tG0M5pP3FVA,pzN3dYc27dA,xoMs411X51E,rgoOFq66trE,PCXA8RNq148,G_1G5SyIYwo,GuiTPAgwh_w,55_6TyEAQ74,S29-oOONkS0,-el-LCOw3jk,W6UP_yPokO4,5UIHYMZ2E0M,rLbVfnlbGCI,ijQPMjQOFDM' }] },
        { id: 'shatailo', group: 'stand', fun: 'v2ySJscUFtU/default 825 297 480', calm: 'KmSh_zFdLAI/default 982 203 400', name: 'Єгор Шатайло', role: 'Стендап', tmdb: 6287822, shows: [{ t: 'Стендап і концерти', p: 'ids:j3hv67-ptXg,qaG_LTXGEhk,KmSh_zFdLAI,G8nOmNe1TBs,lYx-0zywj8E,h5b3UE8VI-s,FySGlUpfCfM,i3n_voVrW9k,unc0FQFMoFM,Wl_mZyd1UgU,v2ySJscUFtU,ZfI39iafnZc' }, { t: 'У шоу та з друзями', p: 'ids:keBrhjFdN5E,8flMoHegMr8,NRNhR5U6sPk,2azTImK1cZk,G_1G5SyIYwo,u8yenM_6H4c,gpIxTa_L7yc,L1KVnMkiouA,biCrt-0LSNc,iGfwI9eZexY,JKDwnTaoMfA,n_dCOiIIDlA,kxhcBY_TpQc,onBdsluBcvk,HM6xHkLCz0s,MZqLzXbP6Ag,taVoG3dU1iE,Oy3MWMRvoas,lUZEfsxfo-E,2YeHC5sxQBs' }] },
        { id: 'chyrkov', group: 'stand', fun: 'kOh-J-psvr4/default 620 282 400', calm: 'bIhwgQ4BXLM/default 927 235 440', name: 'Сергій Чирков', role: 'Стендап', channel: 'UCQeXHtamMoAAQ5almgti9Tg', shows: [{ t: 'Стендап і концерти', p: 'ids:bIhwgQ4BXLM,MoSRad9958k,kOh-J-psvr4,SLgzcZpT170,lLraXpT9_qA,regIQxhCU7Q,bVQ4qTDwyCk,fEFZk5Z5pLo,XSR3qxxajEk,YyG1t79T2iE,sDmbM7K7jQ8,inF1QkI9p34,MGN3MyLU-xY,G4f7YaymMsk,n64It6zeX-0,PlPoahmd4Z0,L6pKKB_7Iy0,GQiSL1QnUUY,m-GO73PxDfY,Wlw4yy8AtM8' }, { t: 'У шоу та з друзями', p: 'ids:xoMs411X51E,G_1G5SyIYwo,3e1ASO-6EDI,55_6TyEAQ74,S29-oOONkS0,XebA1p6PvDE,vWEIY7-UnMk,biCrt-0LSNc,OFzKy5sv_G8,IwTd8wRsYvQ,taVoG3dU1iE,qYcSndFaX3Q,Ue2DqOw5U-I,fyv70qnYIrw,MBfpg1UJ9UQ,BbudbtwI6KE,G4rwB9oFWS0,gfj00X5fseM,YKpDHXeFHa8' }] },
        { id: 'nikitiuk', group: 'tv', fun: 'SyStqt1-msI/default 613 250 360', name: 'Леся Нікітюк', role: 'Ведуча, комедійні шоу', tmdb: 3055031, channel: 'UCLu7BzikbXmIaAvfAkzGikg', shows: [{ t: 'Відео та виступи', p: 'ids:x8DOfGW86sQ,mrVZbucmrCk,b_XrHbP4y28,g0tBLXezynI,V7dPKFeZ0Zs,4CU3WWxdjpE,uIOiI6il-KA,wD8jDHXZEAk,n6kOQ8RlZIE,0sRCe1YQP3Y,3OLa44JZ-og,uHian8DIqQI,BJ4Z-3pQ2R4,lB60dhpRb0Q,_xTjjZeTNzY,I_VdMqSGNa8,TDMUAb8yYjk,qr0o8FC267Q,ivztQWgEff0,RohF51nflUg' }, { t: 'У шоу та з друзями', p: 'ids:dGzcC_6eKhU,33Yy6R3RtMY,o2XQJ5t67Yg,sszacUBHiiE,SmCmngERhiI,2abFQWQC0cI' }] },
        { id: 'pedan', group: 'tv', fun: 'BPppvVfrjjA/default 644 227 400', name: 'Олександр Педан', role: 'Ведучий, комедійні шоу', tmdb: 3822426, channel: 'UCzKMx2J12XtHOCZiEbUpIYw', shows: [{ t: 'Відео та виступи', p: 'ids:BIahuw6mPrc,DJU4yucGRlQ,GnOuWUQ5XN0,xqa16AxsUoo,aLKSWy96XGA,WEm4hH8v2WQ,qt69FmgEGO0,6OpazQXxDIA,7ifiXTozR6c,VHF4I_Qj56o,POuDh-5E1Rw,oSxPo9oKzA0,gvXigggGDfk,0JXSCBRzlyM,3XtZ4e0rXGA,tWSwSxpT8Dg,0_CFWoa8FCQ,pY_Vi8kqyDI,VKgi7lp-1Jw,fc4EJZ_EhD8' }, { t: 'У шоу та з друзями', p: 'ids:W_jvt1aKkVA,ixEdR2u30XY,33xqkQVqrwA,qt6t7LhSyJ4,qZgMsYN-T7g,ng-Kw2CSHjM,_Oy4Tf198vY,CSaVhEa6-_U,o2XQJ5t67Yg,nqp9iphL0mU,6yGLhWzuKJc,scYpIlZiVqE,vg7_pJnG8Kc,TorHeJtoW3w,NAFxyew6ueE,mjzo5Mx_TQo,JJI7LAvKCSI,k73_guSLRk0,s4xZps5UN58,eBqR2zSe-6U' }] },
        { id: 'yanovych', group: 'mama', fun: 'CHfEoa-KZ3g/default 644 282 560', name: 'Євген Янович', role: 'Мамахохотала, Контрлве', tmdb: 1769832, channel: 'UCXLDwSbmLTTsbydkaoXMOpA', shows: [{ t: 'Відео та виступи', p: 'ids:qIyM7E1h8Eg,bHNtK3MncsM,ynl04SYz0XE,Xj-XkXRpKSQ,JwlFyKF1z78,lZ-HbRtOLQY,W54GHqNqHG0,qbzHB7-Oi2w' }, { t: 'У шоу та з друзями', p: 'ids:y1j6y0d6lfc,C_pIO2f-66Y,CHfEoa-KZ3g,Id7jILDos0g,hdvV7JE91PA,w-xJHZGmTp0,i-CjkRPllcQ,W_jvt1aKkVA,BNfgwSrM9-U,7CBfk4gMpgA,WA4fa0CafYc,mtehMhznbpI,56dBNNMReZE,Hvs3L7KEwWc,FwhZ_GgMGIo,PufLAhvRXXc,IYs8AevHdkw,LlBVKZyEQk8,A9HiQ-RJBJ0,kSdq-a92RMo' }, 'mama:Мамахохотала Шоу'] },
        { id: 'volkova', group: 'stand', fun: 'A1VTN02PiIo/default 825 243 380', calm: '4140kXTRnzQ/default 534 219 400', name: 'Алла Волкова', role: 'Стендап', tmdb: 6743165, channel: 'UCz3Wl9v_s890LOIxhDYrRww', shows: [{ t: 'Стендап і концерти', p: 'ids:PvvP5JnuV1o,jtPeCYR0JyE,4140kXTRnzQ,1oS6M2rQ0M4,xOHt8q7nbrU,yvfWhqgnNuU,TY284bi-MWs,sycMvbpfUhw,GmoNKTXyAdk,jRO7XV1PDLk,EnCG8-aJNjo,HtWE2KhNgUk,nhUpmtxWTsk,QDvBmseevVU,_VeSWU9Gs3s,A1VTN02PiIo,10Hq6-scNzo,GBhXUjUVYkY,EXIi0PGhJ6A' }, { t: 'У шоу та з друзями', p: 'ids:U-oq0YCbBOQ,ZgRjV8BYPfg,z3-RO3zP0vA,h0HEl7x0mZo,4wcFpHNiumY,xyYrd7ACdWI,VzTum4-dle4,gaVKYbSZHgk,l6q0H7mBif8,fJOvg2yTKLI,g9HTNz-r12k,aviqvE0cuiI,Usbnqoaiw50,4_CSkxdrsIg,wWa0kBxM7-c,lxS558ZqXyA,2Hgrwoq28CM,NP9KeupQKIA,QYp8WoDJgrM,_I6idLf617k' }] },
        { id: 'pilat', group: 'stand', fun: 'evtSw3AYlCE/default 1021 188 400', calm: 'xOj8w3FrNzc/default 652 172 330', name: 'Андрій Пілат', role: 'Стендап', channel: 'UCNc18WXIqx0u23JcJy3hnAA', shows: [{ t: 'Стендап і концерти', p: 'ids:P8vJsz84MI4,Zy6-lBe2PzM,evtSw3AYlCE,Ww-2JWBI20I,rP9MQxQjGdA,ErnsKvTZdqE,6MuYgDM0qpY,LJPOUM7VpGs,Qv_uwx9UJoM,_16gIwASkNc,nGZwoNHhiYE,xOj8w3FrNzc,JMZYcPH-H7E,6keYM_xniPU' }, { t: 'У шоу та з друзями', p: 'ids:tG0M5pP3FVA,Eo3pHdrQvnE,_MMep6C11AQ,GoT3UoXuq1w,Ta5-hL0pW4o,UmdYCc6zzkU,mqZMQPGlxco,vq_QCzsoKHE,wE0K2B3mZ3c,mzf5GVruAY0,weAQ4AKChbg,o3NMFuheUus,Boj1cz0PvYw,d8TT1vrqapg,DyMwB5m6-ts,djZ9ZEin1j8,oAJGvoZAuOs,XpsmXtvJsi4' }] },
        { id: 'kutsevalov', group: 'stand', fun: 'iErhH5Wu8hs/default 369 203 400', name: 'Марк Куцевалов', role: 'Стендап', tmdb: 6577091, channel: 'UCyrE-yS7Ta59K7psONTin3A', shows: [{ t: 'Стендап і концерти', p: 'ids:w7iAfnOpjkI,OIkNByUXbsE,rH2A5w1rdsY,IvTDGIpVB7k,2GQNcGJLF5A,Lm22zFu3-DU' }, { t: 'У шоу та з друзями', p: 'ids:1B8Lur_YpAM,o_Eyym7xXQ0,l3F4Mv_fCBw,VV_Ywv7ug9Q,sPAgx2Rt1m8,e3u6TsJXjM8,2GjpkQ2jFek,v6qxLvABr-0,bejHp2k-GSU,esVc45wrN1k,pCdtHMyptk0,NJdfZlhUhdU,VSL4dt7rPIw,QTCx2oIQIQ8,Hvs3L7KEwWc,sy-os5u0Rq4,OdjW7UprPts,9wuKmz7XTgI,j-qq0XVDFUM,WgCILYQ3sns' }] },
        { id: 'mishcheriakov', group: 'show', fun: 'maCnhWmmdnM/default 927 243 480', name: 'Роман Міщеряков', role: 'Точка Збору, імпровізація', tmdb: 4361406, channel: 'UCjF8lh-WIVag96haloFq2YQ', shows: [{ t: 'Відео та виступи', p: 'ids:F6_naxXu7t0,w8-sgGkIFQw,QMWb4i6Y_Pc,9zViLoHtWy4,XjjHbWdodKw,LvECsS9k6yk,xZ8le5hTtCM,uPcv7GJ6kzU' }, { t: 'У шоу та з друзями', p: 'ids:l3F4Mv_fCBw,gDzqg3HtfZU,ILCZ7vY49X8,ixEdR2u30XY,iDonpEuWE6s,_Lzvf0Z108M,1FUF2o9oIxc,W0TtcYKekEA,IVRHLBtys6k,k0_vLgOjgb8,3ru1s6e8TpQ,qZgMsYN-T7g,nHoUBf-6-Uk,mtehMhznbpI,lidrP-qeFtc,maCnhWmmdnM,O5eSviXCWT0,E9OsiSpJ7wU,iUSeoW1HNv8,059wxl1ViWI' }] },
        { id: 'shcherban', group: 'stand', more: true, fun: 'GUkOxzwH3iY/default 738 274 460', calm: '7mqC4x7Zerg/default 644 290 440', name: 'Роман Щербан', role: 'Стендап', tmdb: 6657320, shows: [{ t: 'Стендап і концерти', p: 'ids:vmzZS1QkVj4,qVKARuf7g_s,V8Mk1VeJXfs,mrvDLkyWHLQ,VkCQGazQHN0,zJ5pBoB9iQE,Pg0lqrsKlUE,WFE49rq2X1M,Sm7P8CRSp5A,zsVtWYv_FCQ,s1o6DnHbmYI,GUkOxzwH3iY,79o3LFLvbjM,cfqDQgdyzTo,hoMlwYE5yWU,S9rNvtgsQYc,zKZTFhHO-xE,dE0vUpsW3T4,mCyeyPta7mo,4SWZ5Zi9Nq4' }, { t: 'У шоу та з друзями', p: 'ids:8i_MNdwCM5c,JVJmoY2_txM,BCWRltj2hlg,IppwNLuVKgs,G4Vlf97fTl0,bo0juUIbbRU,P-nkqkVYkrc,vPFCSIcu0dQ,vxpzbEcq6-M,mfWRiB76qB8,vv1_KPBUUvU,QTCx2oIQIQ8,MTKuBlK0ng4,QEr3Y7_jAsw,vKty-lM0coY,YIm3CqtwLb8,ZyRPIzQOrEE,Yc1p7U-yf_s,pcV_zmUh_T4,NCyyc7O1Bwg' }] },
        { id: 'korotkov', group: 'stand', more: true, fun: 'CEfGBuLT7jc/default 298 250 460', calm: 'BizkdE9ALQQ/default 942 250 400', name: 'Женя Коротков', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:CEfGBuLT7jc,LK8yeGt0s6s,BizkdE9ALQQ,rLW6XgOCS7Y,hli8957eiM8,Nfp6KdZSkGI,w-sxNNADImk,HTq0YHVP7DA' }, { t: 'У шоу та з друзями', p: 'ids:6vv9s4aRshU,8flMoHegMr8,oOo34ItBWxU,NRNhR5U6sPk,2azTImK1cZk,5UIHYMZ2E0M,LU4giQ_F_UA,yHD546PYP34,rkv38rrEXh8,9SxD8lA2s2I,7eqrAO8AM90,i4WxkODBY9Q,WEAp1LDK5G4,w7zPzgeXYCY,tDhuLq8B8ZQ,K7itYSlMbG8,NrZG-Hkp34o,szGjTI9yqqg,hKZ7YYIm63I,onBdsluBcvk' }] },
        { id: 'tiutiun', group: 'stand', more: true, fun: 'WshYabru6So/default 1005 141 330', calm: 'qoPC6VxPhW4/default 942 188 400', name: 'Дмитро Тютюн', role: 'Стендап', channel: 'UCrfp9fGVGvTrfnTkmvMCiGw', shows: [{ t: 'Стендап і концерти', p: 'ids:ynDUGrNyiT8,PqFRYIEBjdI,2T9OztQtES0,tUqnDrdnRyI,iYNCxfRhzgE,pPndsVAPCz0,7yRWoWI1OBE,5HvfQqJ3cRY,TaCHzvKg6Is,e97UDmF-5io,m3ndXqjfeaA,qoPC6VxPhW4,QvW-IAPA3JA,WshYabru6So,j878NPwA5xE,1sEo6kH_h5c,6vhLEcHLuyk,cTasyjE-0rk' }, { t: 'У шоу та з друзями', p: 'ids:XzSflo2_Hhs,-vbYa5rSuCg,ZgRjV8BYPfg,LiLz1NzZHN4,EXgvT40y5p0,Ss-yNpzijW8,oWAaB_EYgp4,4QZ926n-kAs,lDV6sJdtOcg,BEmFq4aWNTQ,Xjz54MQ90dA' }] },
        { id: 'riznychok', group: 'stand', more: true, fun: 'yR7TKDHHwSQ/default 393 219 420', calm: '_pgyE1A1_Oo/default 236 219 400', name: 'Юля Різничок', role: 'Стендап', channel: 'UCrPS34LyqNNLoA87PPDQFJA', shows: [{ t: 'Стендап і концерти', p: 'ids:Cp7yGj4t1fM,LU87YvBxltc,_pgyE1A1_Oo,yR7TKDHHwSQ,5gK6BgbjLWU,KDQF6pur-Ys,LIE56WExMkM,nZqbDllBgfU,qcu27Zq0JKY' }, { t: 'У шоу та з друзями', p: 'ids:f4YEV1O9ucA,0zsyPoOkAm0,-AoI2BJtbVM,CGEOKo3PKgQ,ohJVinKnGK4' }] },
        { id: 'senin', group: 'stand', more: true, fun: 'TXLXPv9jx-I/default 644 235 300', calm: 'fvMrkCTwua4/default 640 300 405', name: 'Антон Сенін', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:TXLXPv9jx-I,4hvA4mXBwO4' }, { t: 'У шоу та з друзями', p: 'ids:keBrhjFdN5E,G_1G5SyIYwo,3e1ASO-6EDI,-el-LCOw3jk,5CGuE2tVib4,yAnv8S1G-QU,IzggbGcAri4,V_otMca8l8U,uoKV162Lyi0,1JhsQC4h9_4,n_dCOiIIDlA,hKZ7YYIm63I,IjwbatwUZkw,hQOqdFcxhy4,hrqp0bH3Nig,gO_txBB-B0Y,peq5JC1RbPg,aryLUZziGIY,pEiT4fz96YI,RHiv6sVXVzE' }] },
        { id: 'trandafilov', group: 'stand', more: true, fun: 'wqi_uRjM-IY/default 903 188 370', calm: 'E4XF47VcTxc/default 652 188 380', name: 'Нікіта Трандафілов', role: 'Стендап', channel: 'UCprZY7Cx0n1YhXaOyiHj1Dg', shows: [{ t: 'Стендап і концерти', p: 'ids:_5V96ikNT18,wqi_uRjM-IY,E4XF47VcTxc,0OlIR6HQOdA,qtViMgyjaMI,lU5yRtRPrss,yPLMihXdOtE,b5-H8utX3Mg' }, { t: 'У шоу та з друзями', p: 'ids:U5OyW_7tb7c,uISfXNnosp4,gW__l-82nfI,rkv38rrEXh8,gH5LGsel6AU,sHzKSyIUmUQ,dintB3kRcRQ,myo4TtSbfK0,1rzEgGmmZhs,08bLS4sggMg,taVoG3dU1iE,-2rEsDGyvNQ,5x5pyUZqJNE,5LcUDcDq0EM,3UIl7fHNwEo,QdBcriwdJvs,A8HVwpZIxf0,WxKlK4lcjRc,hCB-S9RXE9U,z48zzhYkWPE' }] },
        { id: 'kochehura', group: 'stand', more: true, fun: 'ZZ42yX31guk/default 848 149 330', calm: '0TSQPReE694/default 825 203 350', name: 'Ганна Кочегура', role: 'Стендап', tmdb: 6195838, shows: [{ t: 'Стендап і концерти', p: 'ids:eh3MZF4p7Mw,UHcl5rl-fBU,7aGf2bL9AIQ,JJeBQy8F2bQ,Uzib6HJiMM4,0TSQPReE694,TIUfmLQJq-4,ZZ42yX31guk' }, { t: 'У шоу та з друзями', p: 'ids:i1BtSH1w0Fw,U5OyW_7tb7c,Eo3pHdrQvnE,ZWdPZte3zXM,NonrO5n4MLM,b98cnOwi3Jw,GuiTPAgwh_w,TpKvWI3Z8xM,55_6TyEAQ74,u8yenM_6H4c,X_Uo4oqR_F0,kfAs2RTsbKo,OOl2J9a_OF4,yAnv8S1G-QU,h4vhxQ2WMDI,L1KVnMkiouA,IzggbGcAri4,yHD546PYP34,1_Sy85gu-K8,lmxCNmy8sQo' }] },
        { id: 'kachura', group: 'stand', more: true, fun: '7qqB72VXD_g/default 942 274 500', calm: 'aBuHpS7IKv8/default 942 235 420', name: 'Олександр Качура', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:aBuHpS7IKv8,Y8JiSwqcVgc,I35BKGNUvkA,7qqB72VXD_g,uN3KJee0r98,pamg2DrFNlE,pCTPuF7i8eA' }, { t: 'У шоу та з друзями', p: 'ids:6vv9s4aRshU,swx7rgJtZ3k,pzN3dYc27dA,xoMs411X51E,E2duVG5LGf4,NonrO5n4MLM,yM29F-Peawo,S29-oOONkS0,W6UP_yPokO4,ijQPMjQOFDM,u8yenM_6H4c,kfAs2RTsbKo,zKBHMk60sT4,OOl2J9a_OF4,4Rp0d9jtFQk,1fwh58GBNVI,7eqrAO8AM90,uoKV162Lyi0,chfiZvVdxK8,w7zPzgeXYCY' }] },
        { id: 'zhypetskyi', group: 'stand', more: true, fun: '2GzAHgPOPwc/default 864 250 420', calm: 'YDg4zeBjSFY/default 707 250 360', name: 'Олександр Жипецький', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:YDg4zeBjSFY,2GzAHgPOPwc,qFywmWHpYN4,4Tt0eDyYIvk' }, { t: 'У шоу та з друзями', p: 'ids:i1BtSH1w0Fw,6yGLhWzuKJc,jRuxSNxgTgU,OQ3Rvd_ZyNE,OOl2J9a_OF4,XebA1p6PvDE,LeFvPy-UjgU,yAnv8S1G-QU,h6oEKEt91Eg,1_Sy85gu-K8,1fwh58GBNVI,KvYCVYSgds0,WEAp1LDK5G4,n_dCOiIIDlA,4nd5RySTIzo,IjwbatwUZkw,iByKZw0U6cQ,D821iiJYYZA,BSNi7WoG57s,aryLUZziGIY' }] },
        { id: 'yanhulov', group: 'stand', more: true, fun: 'Sgh1kPW--gE/default 927 172 360', calm: 'gES2tqO803o/default 1005 188 370', name: 'Раміль Янгулов', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:0bXQHOxOGs4,pSzVsBMCiqQ,d5CO8FDBteg,gES2tqO803o,Sgh1kPW--gE,n043X4nXzuQ' }, { t: 'У шоу та з друзями', p: 'ids:ATMrfSJ3cbs,vHd2LLQzA3A,Ss-yNpzijW8,0rxp5h_PtbA,OrngqLvyqtY,GFhDDjQDzkc,kUbaET8ndIU,1mAmzTBT4Rw,ql8iUNjVRO0,fGbGNKeiV_I' }] },
        { id: 'ozarkiv', group: 'stand', more: true, fun: 'ySx556yimJY/default 903 243 420', calm: 'OAF3KJXjxAo/default 903 243 420', name: 'Андрій Озарків', role: 'Стендап', tmdb: 6582765, shows: [{ t: 'Стендап і концерти', p: 'ids:JLxKryjxneU,VjKSnKuHJvA,Xb10FloFF-0,XqVi7Q-0uu0,xX5TKhmzbpc,oGlTRDyCIys,1e5SeYP6Qes,lmWMwekOjgI,bAStRbpNklM,_kqgEzab2Pw,uCbuwnecjXM,EjnQe_XZV2M,ySx556yimJY,KhSlRIL92FQ,l0-9-dwjlp0,OAF3KJXjxAo,DHnuswGHqFs,6S0NksmJK1Q,A207K60nP_I,bu5fwz47wYg' }, { t: 'У шоу та з друзями', p: 'ids:M5damh-QPh0,l59Ks3DKtcY,HBanqCt3Avs,lFhiNtmHbcA,YrQqsMtUubk,BPjuuC_rZbw,AuOmELScwTw' }] },
        { id: 'stepanysko', group: 'stand', more: true, fun: 'feSUqD8opic/default 314 258 430', calm: 'vGVXKLUhptU/default 864 172 360', name: 'Сергій Степанисько', role: 'Стендап', channel: 'UCyGScelFvQwHV-dLKdj77MQ', shows: [{ t: 'Стендап і концерти', p: 'ids:GkIBNnUIxVQ,NQy6y2q0F5s,oS9ls1L0edA,IpFLqKzqyyA,tXhb4Io3I5c,kPuuC0avXUw,feSUqD8opic,cnRRILoLCVs,rl3vezyxoB4' }, { t: 'У шоу та з друзями', p: 'ids:2lzybGzvaXE,_5O65YfERuY,LNeOX3QkHiA,jWBW1MMi8O8,EjJqFm5HN7E,i4qTY_8Xpmc,-az_xT5BU5Y,OOl2J9a_OF4,XebA1p6PvDE,LeFvPy-UjgU,OQR68kWol64,h6oEKEt91Eg,9SxD8lA2s2I,WEAp1LDK5G4,w7zPzgeXYCY,qjvfOkmacQE,G1IP4v1hGuU,gljo7pvh47I,n_dCOiIIDlA,dezUt32qyJE' }] },
        { id: 'kolomiiets', group: 'stand', more: true, fun: 'US9lr_k9M50/default 958 219 400', calm: '_hPAuipC8dQ/default 746 219 370', name: 'Юра Коломієць', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:fRSz4PXUVSs,wx8mSkh8PeQ,US9lr_k9M50,_hPAuipC8dQ,h-QXb7mlJYE' }, { t: 'У шоу та з друзями', p: 'ids:8hjsfFZ9T0k' }] },
        { id: 'petrov', group: 'stand', more: true, late: true, calm: 'kI_SXr27XsI/default 825 211 420', name: 'Артур Петров', role: 'Стендап, загинув у 2026', shows: [{ t: 'Стендап і концерти', p: 'ids:9zRYOZW5ipI,vVi8tbkVWnE,pjYaZASJ0rc,kI_SXr27XsI,oV7HZ9WLj04,2ZxQ887hAgs,EGnoV0Mide4' }, { t: 'У шоу та з друзями', p: 'ids:6I8l4j56Sk0,CLoDBSaBIWs,mq1cCT7vq60' }] },
        { id: 'nemonezhyna', group: 'stand', more: true, fun: 'sxQ-cGz7WKU/default 393 203 400', calm: 'zIBZwuG6SBw/default 942 172 360', name: 'Світлана Немонежина', role: 'Стендап', channel: 'UCyVd-xp3Oc0QlBVyzwN0ZCQ', shows: [{ t: 'Стендап і концерти', p: 'ids:0R23GRz2HMk,3LszlY3Qvt0,7W_ov9p8VM4,UvkjiOmK9Y8,zIBZwuG6SBw,sxQ-cGz7WKU,Gu9G29gNrSE,G0rHoyj-7Qw,AbhpB-VB-Xk,vMrUBBGJgxI,ImSQ6v7XXmc,8ruMQsq-bz8,6mSeBcyRHQ0' }, { t: 'У шоу та з друзями', p: 'ids:NRNhR5U6sPk,OQ3Rvd_ZyNE,yM29F-Peawo,b98cnOwi3Jw,3e1ASO-6EDI,-el-LCOw3jk,ijQPMjQOFDM,LU4giQ_F_UA,OQR68kWol64,b5fM1GATmTg,gH5LGsel6AU,lmxCNmy8sQo,9SxD8lA2s2I,Q6iXq7Rg2MU,WEAp1LDK5G4,GLybUSzuhzQ,IwTd8wRsYvQ,0PClbk7UsdY,XaRApddwQeA,TgQPZt4Hkf4' }] },
        { id: 'steniuk', group: 'stand', more: true, fun: 'gqqKqmUYwes/default 369 235 400', calm: 'c0xTgLIz3OU/default 935 227 350', name: 'Антон Стенюк', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:c0xTgLIz3OU,TidbWEH9yec,gqqKqmUYwes' }, { t: 'У шоу та з друзями', p: 'ids:TpKvWI3Z8xM,5CGuE2tVib4,vWEIY7-UnMk,b5fM1GATmTg,gH5LGsel6AU,Q6iXq7Rg2MU,rChBuKuykLg,KvYCVYSgds0,ptTx_tDSAKk,V_otMca8l8U,w7zPzgeXYCY,JKDwnTaoMfA,IwTd8wRsYvQ,XaRApddwQeA,MUCtDSGQg1Q,8QUR7mCxGRI,Z0hQinliZ0Y,ceK4JDu-QjI,q2Nz5IgjjcI,c0R3ud6lVGc' }] },
        { id: 'yevchuk', group: 'stand', more: true, fun: 'MRdNjgsCMAY/default 1044 290 500', calm: 'uSOB1etLak8/default 966 211 420', name: 'Вова Євчук', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:uSOB1etLak8,MRdNjgsCMAY,NQeAEMA31Hs,_zsaeM7xiY4,002MFR_ihB8,b6ohlGPkg7w,_gFAarfPteM,bfqLf5G2Z6U,MF_40xWTxyo,s93JRlATQR0,44-fA-oXA5I,4jeXDRjOEss,u-d7NKWxV8M' }, { t: 'У шоу та з друзями', p: 'ids:fCb-5oIAY4o' }] },
        { id: 'dziunko', group: 'stand', more: true, fun: 'I_UeJ4D_nmk/default 314 266 440', calm: 'iNYJWZo-_30/default 353 360 420', name: 'Вадим Дзюнько', role: 'Стендап', tmdb: 6743465, channel: 'UCE1E7R5_6iLah-P71qMAEzg', shows: [{ t: 'Стендап і концерти', p: 'ids:FIwYbcZDR0A,i7Dh2DShU-E,9nb2mUwG5JU,ikdVq1eE_Hc,wfcroIKicU4,gD6z8HKnN58,ek2jl1kcOx8,L6JOM8m5b9k,rWkinxSM9z4,2Y3M0wITjUw,u2WvvdJ_FMg,OwraUlIGuXg,y-9vdBcZQ-4,aOKI8N3sscE,Ve0mKV8PNeA,APwlI1V0cQU,q0jjjcvP14A,I_UeJ4D_nmk,itLM-JVzBI4,jyRrTsRcxC4' }, { t: 'У шоу та з друзями', p: 'ids:fPTuajJi0G4,7hvypCXPwjc,7Aj870yEeCE,qt6t7LhSyJ4,L1OsO5SbaRQ,ng-Kw2CSHjM,kiplhg8NcPU,ImQ-0KD3Kpc,CSaVhEa6-_U,FZvTk5MZzfo,2lzybGzvaXE,BlSixbKG0To,LNeOX3QkHiA,Br3dTtz3DvI,vPFCSIcu0dQ,jWBW1MMi8O8,tndG7AKCT9Q,jRuxSNxgTgU,EjJqFm5HN7E,tG0M5pP3FVA' }] },
        { id: 'fedorkova', group: 'stand', more: true, fun: 'K3cepSt4wqc/default 628 297 470', calm: '--pDqWPwVEQ/default 314 243 420', name: 'Катерина Федоркова', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:--pDqWPwVEQ' }, { t: 'У шоу та з друзями', p: 'ids:hQOqdFcxhy4,JVp4gLJ51vs,JfS5lmZmZ1s,x7hvdeMpY6Y,I1dXNm_YDdA,K3cepSt4wqc,TRGMcGV9A5o,PojW3xQBe7U,60-4PKcVUso,hQbkzvLpjY8,xnsMmQYJz7U' }] },
        { id: 'danil', group: 'stand', more: true, fun: 'UwaNx1QEcfc/default 628 258 420', calm: 'B-xkmZpDi58/default 613 258 440', name: 'Повар Даніл', role: 'Стендап', tmdb: 5188281, channel: 'UCgyzOK55KadHKC_TbUkqxVw', shows: [{ t: 'Стендап і концерти', p: 'ids:Y3A78kSc-Hg,mzkn8_YlxNQ,XoBLl64R-3o,50zOpuIDltU,YA5-wuoOOlw,08RMBI2_1YY,B-xkmZpDi58,87iIE1gnGTg,KsJJFx-mUI0' }, { t: 'У шоу та з друзями', p: 'ids:XagP0R2-ipQ,mK3QBd22Vzc,mWh1yUM6mEs,72yEashM9RQ,9ySyh5bEVzo,Yc1p7U-yf_s,4WcPSmy8OtE,UwaNx1QEcfc,5R5YTtv-CdA,qAzOhGgtzlM,WcjeHjh1xk4' }] },
        { id: 'luzanov', group: 'stand', more: true, fun: 'Bue14N22ego/default 668 235 400', calm: 'GNKTVq6L_ro/default 298 219 420', name: 'Олег Лузанов', role: 'Стендап', channel: 'UCjWVSsRxPYPPw22LgzoJKjw', shows: [{ t: 'Стендап і концерти', p: 'ids:tf3Mie125D4,Bue14N22ego,dHcnN-tTydU,3x7Ifo8u-FA,c2j2xztjdAY,glSVm7bVTGk,Zpf-lWOT-0g,Mvl5CLWvtVA,V_NcAZn99u4,TlVclKenlTM,luoLUBthZUQ,CicW45qLDGg,3iSZxP0Usnw,CEIBTbCzwuA,xBXFXfiaFO8,RMfCh9eR0Ss,25Fw4OIOp50,qu3fa7DCWH4,LrqkxGJ2Cec,28TdaJxs2O8' }, { t: 'У шоу та з друзями', p: 'ids:K9D2zYXTfMY,DJnHducN_2M,GoT3UoXuq1w,-az_xT5BU5Y,cOXkFqS4kpM,MS7cQ848sos,rKTgUaViJ0M,Vl0nDvZXDZA,Yy2-y3vzPg4,Ns1xWpGvvKg,FP94ILjmfDQ,sE5d5ULFEW8,OzB99-G8sw8,45GIW2Rgu0Y,ni30W616820,3bcIdZAEYKA,myo4TtSbfK0,1rzEgGmmZhs,rvJmQzI0lRk,ztE--GuVNIc' }] },
        { id: 'vakhnych', group: 'stand', more: true, fun: 'WEiSlYG69jU/default 251 258 380', calm: 'tTfCQcyEfj8/default 275 250 420', name: 'Богдан Вахнич', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:tTfCQcyEfj8,A_CgIQ92z28,_u5j6xkiNoc,PHg7YeDh1pI,GN6t4lsvqKE,zQwzOHRpaD0,-cnf1XsKqGc,xORZsuKA9Mo,ofYvrFInylM,zEluJzKDUIg,YYg2HuPc8h8,aPeMKCE_LWg,8-4duhjBJ00,JoX_OZCy6Bk,Oq7Gm_zArlI,YAFiT0suY14,NSPnBFvw_0E,S2cfoW4eU9k,936Ip2Utt_4,krZ547nidxQ' }, { t: 'У шоу та з друзями', p: 'ids:7hvypCXPwjc,L1OsO5SbaRQ,FZvTk5MZzfo,MplJFpeuIJA,LNeOX3QkHiA,Br3dTtz3DvI,LxiK_Zflmqk,-vbYa5rSuCg,mRFEG7EiJzk,z9U9DTt0jBQ,Yi35Gey1A-U,vczr1rFbugI,vbN7GxlSXLA,862aMJ2KwO0,jDka9wBrXBc,0U10_EYLago,Gi-FTn46OII,YJywqwpyymo,YlPtsES2uzU,KD_55JEX_Kw' }] },
        { id: 'nosov', group: 'stand', more: true, fun: 'Tk6Eq7lRNO8/default 605 203 420', calm: '3fCTaIKoQ_E/default 393 203 380', name: 'Діма Носов', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:Tk6Eq7lRNO8,B3n0EvI7xFE,3fCTaIKoQ_E,_e2FTCO0BX8' }, { t: 'У шоу та з друзями', p: 'ids:vxpzbEcq6-M,oOo34ItBWxU,_MMep6C11AQ,r-rj_GH9Dzo,rhV2noZ7y_U,Vl0nDvZXDZA,x3X1AXh1Bus,tbMVps3tkTE,3mUDfld3S8c,9p58TXhZHco,WOKU2fhhna4,a1ekSrOZzI0,45GIW2Rgu0Y,WpmvDZ3vMe8,vq_QCzsoKHE,p4hoIDTOWaA,FBmvXMPRuv8,K_8-dgVnENE,8Gl73X4mE3w,o3NMFuheUus' }] },
        { id: 'pysmenko', group: 'stand', more: true, fun: '3cj_7kNiRFU/default 298 203 400', calm: 'e90XApAz4iY/default 259 235 420', name: 'Богдан Письменко', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:e90XApAz4iY,3cj_7kNiRFU,sBhbXXvo8UY' }, { t: 'У шоу та з друзями', p: 'ids:tNUBMxudnFI,SBE2r3J743Q,FAXu0Y01qZc,eHMDb0jEjjA,Lim9wyCyVbM,i-tExhXATFA,s8jUxGshMHY,9vlyX5v0pZk,KCMEOAi_f-U,YnRRB4qUFWQ,461fHOGjSSQ,dCPsKimur80,dJasE699O-k,U3HyF4GD8u8,eZABmMtkQaI,-Kk4a1gZRCM,EfJtYgQtfdI,_DE1kFG5e6s,jqYvj0FS-Yc,tbMVps3tkTE' }] },
        { id: 'zakharchenko', group: 'stand', more: true, fun: 'ZLE2KGevnd0/default 1021 290 460', calm: 'yMvbkeb9azQ/default 353 250 440', name: 'Дмитро Захарченко', role: 'Стендап', channel: 'UChwggAKDRFtpY05npQSGvzg', shows: [{ t: 'Стендап і концерти', p: 'ids:cR0m8JiYKcs,SY0rLqhfH-U,yMvbkeb9azQ,LATspGmgcO8,ZLE2KGevnd0,VeeAH7whFvU,KvumsmEMOrc,sZzOITybk0w,IBTjuhdBwkk,4R4yzMqyHJo' }, { t: 'У шоу та з друзями', p: 'ids:_DE1kFG5e6s,vxGjeEcASt0' }] },
        { id: 'leshchenko', group: 'stand', more: true, fun: 'b4v2mwMOZJk/default 291 250 440', calm: 'Ho6amw8M1J0/default 314 250 420', name: 'Євген Лещенко', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:b4v2mwMOZJk,SMq1ETOu_88' }, { t: 'У шоу та з друзями', p: 'ids:_DE1kFG5e6s,XVCGJxlomYs,DeKkJLiVIpQ,0SimBmCQqQ8,Ho6amw8M1J0' }] },
        { id: 'slavabu', group: 'stand', more: true, fun: 'G4XI1lC3shk/default 982 243 400', calm: 'fY5NHpqX7BQ/default 1021 211 400', name: 'Слава Бу', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:mYWF-LS4aLI,G4XI1lC3shk,fY5NHpqX7BQ,KSYKMCHkL54,tLCx7DBXjLY' }, { t: 'У шоу та з друзями', p: 'ids:FwhZ_GgMGIo,KhyLlfIShCw,1mAmzTBT4Rw,9HUFf8s1d-g' }] },
        { id: 'hil', group: 'stand', more: true, calm: 'NBvJz9SZjKk/default 330 219 380', name: 'Ірина Гіль', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:NBvJz9SZjKk' }, { t: 'У шоу та з друзями', p: 'ids:Kq_j1R6bfgs' }] },
        { id: 'pyevchuk', group: 'stand', more: true, fun: 'FkQJecvNGco/default 236 250 420', calm: '72C6zzBBQQ0/default 393 250 380', name: 'Паша Євчук', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:72C6zzBBQQ0,UqgaMxJC7Cg,FkQJecvNGco' }, { t: 'У шоу та з друзями', p: 'ids:oRKZBk3qzdI,ql8iUNjVRO0' }] },
        { id: 'morozov', group: 'stand', more: true, fun: 'vCoS1cw35PM/default 275 282 400', calm: 'o_aN_XxKZ2U/default 628 290 380', name: 'Влад Морозов', role: 'Стендап', shows: [{ t: 'Стендап і концерти', p: 'ids:t98JucVosgI,vCoS1cw35PM,L29leahM2ls,o_aN_XxKZ2U,GAjZQ4O7IB4,cisZhF4AtAQ' }, { t: 'У шоу та з друзями', p: 'ids:pcV_zmUh_T4,bqCA60UW76Q,oYSw-w-NHAE,NI86BdWZCNk,CGEOKo3PKgQ' }] },
        { id: 'hatun', group: 'kvartal', more: true, fun: 'CQY8gXIhkjc/default 893 242 330', calm: 'bpBc-ISuiwY/default 903 305 480', name: 'Ірина Гатун', role: 'Єдиний Квартал, імпровізація', tmdb: 3355570, shows: [{ t: 'Відео та виступи', p: 'ids:a9MOJRsaxu0,YnR9XjkjDCg,5-_zw154A7k,1g20przX7f0,n2l-6oC71KA,EAzC2sUrUjk' }, { t: 'У шоу та з друзями', p: 'ids:77XVdm1wO-g,CQY8gXIhkjc,bpBc-ISuiwY,2abFQWQC0cI,H2Js4r21jdE' }, 'kvartal:Вечірній Квартал — повні випуски'] },
        { id: 'tsvilovskyi', group: 'kvartal', more: true, fun: 'eP4UcHfq3Bw/default 667 201 440', calm: 'FEoQQLvcY7Y/default 762 258 380', name: 'Сергій Цвіловський', role: '«Брати Шумахери», Квартал 95', tmdb: 5129963, shows: [{ t: 'Відео та виступи', p: 'ids:AoIiM2SrkEI,zZ3DA9Kl1Cw,uNIIN8VZD60,eP4UcHfq3Bw,NIpXePy-Mkw,Zdn03Q5x8mQ,FEoQQLvcY7Y,P3vqTagDsMU,9BmyJ6W15aI,zK39vasyOh0,tf1BOm4QxY8' }, 'kvartal:Вечірній Квартал — повні випуски'] },
        { id: 'tankovych', group: 'diesel', more: true, fun: 'tuoODAjxHzY/default 864 250 420', calm: 'ijGJOurhO8I/default 832 258 360', name: 'Дмитро Танкович', role: 'Дизель Шоу', tmdb: 3822423, channel: 'UC6rJe3ri2VngTlxfhcS_GvQ', shows: [{ t: 'Відео та виступи', p: 'ids:eAYlaIvR4X8,edUb-Nub0UE,tuoODAjxHzY,Lb40logdopY,qmECVo6upJ0,PVVI69IpoXc,-Zs3_nK9Tm0,OWqbX50a4AQ,xA2mE-1SQAg,7u1Pd6Nv5GQ,Muc57P_2efo,fGM37n-JzaI,B3yehMYOqQQ,g-cfgXfxINw,ILqxLW6ug-c,k8qMYExkdsk' }, { t: 'У шоу та з друзями', p: 'ids:CdO7c0ju6dk,ogBuFTH38eY,eBqR2zSe-6U' }, 'diesel:Дизель Шоу — найкращі номери'] },
        { id: 'motruk', group: 'diesel', more: true, fun: 'wH-90rO91xs/default 628 203 360', name: 'Юлія Мотрук', role: 'Дизель Шоу', tmdb: 4350638, shows: [{ t: 'У шоу та з друзями', p: 'ids:wH-90rO91xs' }, 'diesel:Дизель Шоу — найкращі номери'] },
        { id: 'vikobroda', group: 'show', more: true, fun: 'FK0684qcs4Q/default 1053 285 400', calm: 'yNWL_L7evMY/default 219 255 320', name: 'Степан Вікоброда', role: 'Гість «Ветеранів», імпровізація', tmdb: 6582612, shows: [{ t: 'У шоу та з друзями', p: 'ids:P-nkqkVYkrc,QHkV-Q4uHSQ,O_lGIiLQMps,4ReB2Jlaoqo,ivjPzDLbfec,_Oy4Tf198vY,Y8qLy4jWaBk,bEtq5qgZtZU,zJUFuf2MMMM,8lu6T3H7Kd4,eT37_Fid5ZA,TKggpkJ2wI0,-6IdnGT4mHg,6qUyrbeJNZw,yNWL_L7evMY,C_qodKFjUJU,AxyzP2CZUy8,FK0684qcs4Q,LnKkGDcxVgE' }] },
        { id: 'trembovetskyi', group: 'show', more: true, fun: 'KHGd0ap15Sk/default 275 235 440', calm: 'sU4S1kd12bw/default 432 313 480', name: 'Костя Трембовецький', role: 'Імпровізація, подкасти', shows: [{ t: 'Відео та виступи', p: 'ids:sU4S1kd12bw,XbkDn0nFyBc,14ILx8dQers,jw30FvqIJLM,wY_8E2dJ2aU,pla4JnkN_Oc,fdtI-LcJ0bo' }, { t: 'У шоу та з друзями', p: 'ids:six0nxSPyyM,0S3Bzw-n2e4,scTqec5iw_I,QrXbXUeKBN8,WRSv4E6bDUQ,G4Vlf97fTl0,LU1s4KYDWuw,rzrPDSXCuvM,cA7Wh1AJBsk,yNLegHMitGQ,UwsdAzshnS8,MJ4FbQNBjMM,GYOX4Z2djlU,keBrhjFdN5E,Oi0d_-BHdKQ,9bCpqjaRUNs,aFj1i8tJT1s,Hpq5jJu2qT0,LNeOX3QkHiA,EjJqFm5HN7E' }] },
        { id: 'mashliatina', group: 'show', more: true, fun: '4Wae8roACao/default 628 290 440', name: 'Саша Машлятіна', role: 'Тріо «Різні»', tmdb: 4493040, shows: [{ t: 'У шоу та з друзями', p: 'ids:NaObQrQ8knU,ZtwUe1Gr4xc,xWc-iJHYwNE,pvOla_h7I5A,CxlYwkPvIqI,PPC2daNt1ac,1naNgTeqB50,U5OyW_7tb7c,LJAnEU57qGg,iUSeoW1HNv8,8lu6T3H7Kd4,lkELW-aN98c,Hv5wpkVc8PA,QMFquQViX84,VgVVZqfADSo,_GmZcGXK8Ak,ZWdPZte3zXM,TorHeJtoW3w,kDfiuPCSedo,Po4Vu2KBTCs' }] },
        { id: 'myhal', group: 'show', more: true, fun: 'FwhZ_GgMGIo/default 628 250 440', calm: 'YINCWVRUBz4/default 628 188 380', name: 'Антон Мигаль', role: 'Ведучий «Контрлве»', channel: 'UCXLDwSbmLTTsbydkaoXMOpA', shows: [{ t: 'У шоу та з друзями', p: 'ids:J9UklU3J8J8,xKpVjtjEtAw,3-5ZLGSEQb8,FwhZ_GgMGIo,d8_t25wh3Is' }] },
        { id: 'bircha', group: 'tv', more: true, fun: 'OfmbyUowiXw/default 942 274 460', name: 'Гарік Бірча', role: 'Віталька', tmdb: 3017211, channel: 'UC-naRvQYqgbfoB_2yL84_jA', shows: [{ t: 'Відео та виступи', p: 'ids:9ZrmffyagVo,QWnSobebRcU,LBaw53pepKk,Pi7dergMY10,6gxGXqw9iNM,g36C3n76nVA,kRg73BceB0Y,qa4ZAzihk9k,kaWkuNnfvmg,0YxYXWJ0gMs,9A1JlSr1CLg,R87zfHmlPb0,oeACDSzcFYY,HKjg3DbssVQ,_OtSopEHlGQ,zqmzwTmiYIM,Pnmyf3r8ZqM,eMAj7JKbhdM,qT6fVFBUqPQ,Mpu_5uNZKI4' }, { t: 'У шоу та з друзями', p: 'ids:pQD_TDwvgmE,OfmbyUowiXw,Y82Nc6kJyrQ,CKW-dZDFAS0' }] },
        { id: 'liulenov', group: 'show', more: true, fun: 'JIizptREPDc/default 236 250 440', calm: 'stK8DsND8Fo/default 628 211 400', name: 'Іван Люлєнов', role: 'Ліга Сміху, пісні', channel: 'UCi5e6IGtZuEIHQ89IY5WiGA', shows: [{ t: 'Відео та виступи', p: 'ids:hsXByguNkDU,m8ScgICMv9U,otMbwri30Ow,KZXlJrT9Zgo,boJRptB1CVM' }, { t: 'У шоу та з друзями', p: 'ids:LU1s4KYDWuw,Z-xPjVP7Gz4,I7Js8sWVBrw,-Uicy84hkTg,vlgkr1TAoBg,aFj1i8tJT1s,qLXQNkemwWE,lF0claY9HM4,8XyMtKJDnzY,0oU1_iP_pOg,IP_acErugiM,JIizptREPDc,M4P-U285yxM,AHIxKh-9-DU,oNkwOwYUQis,voBSvDniZHQ,xEmbU9eC2lI,U54ClN6Vtio,GG1a0F-tWDI' }, 'kvartal:Ліга Сміху'] },
        { id: 'orudzhova', group: 'show', more: true, fun: 'SpCrskbEuok/default 660 282 440', name: 'Настя Оруджова', role: 'Тріо «Різні»', tmdb: 4181825, shows: [{ t: 'Відео та виступи', p: 'ids:wEa4_iimqTg,hiRbHkzRnCk,JEKkboFwFjs,SpCrskbEuok,yNB-C0Q5wkc,x0PS6ytGNtI' }, { t: 'У шоу та з друзями', p: 'ids:FndtLWSbSHA,NaObQrQ8knU,xWc-iJHYwNE,ydUFc2qYdJo,pvOla_h7I5A,bejHp2k-GSU,5umCvLOFBZc,iMXUcB75IXI,LWfbqRt4UW8,kDfiuPCSedo,Qjh4Khi5U9Y,3mUDfld3S8c,BSNi7WoG57s,A8SA1dIbg7M' }, 'kvartal:Ліга Сміху'] },
        { id: 'luzan', group: 'show', more: true, fun: 'sVuR5VnHCBk/default 644 313 420', name: 'Андрій Лузан', role: 'Ліга Сміху, імпровізація', tmdb: 6579138, shows: [{ t: 'Відео та виступи', p: 'ids:EXRuiJf9x4Q,L7nvUja-Hd4,nx9x9YPOVpE,oBBLx9aYByY,kieIh1KhIbI' }, { t: 'У шоу та з друзями', p: 'ids:8i_MNdwCM5c,UG_BTWO7mpI,m7ZnSp6CeMg' }, 'kvartal:Ліга Сміху'] },
        { id: 'kukharchuk', group: 'show', more: true, fun: 'rvQV9K3oLjA/default 644 258 480', name: 'Іван Кухарчук', role: 'Ліга Сміху', tmdb: 3348899, shows: [{ t: 'Відео та виступи', p: 'ids:71fZo7tnDMk,3PmwwJ1hKxs,-YpGsGRGTP4' }, { t: 'У шоу та з друзями', p: 'ids:rvQV9K3oLjA,F7J_pd84pUg,loVvDa3M9dQ,kiplhg8NcPU,BlSixbKG0To,bEtq5qgZtZU,5vcoh8GjO84,8lu6T3H7Kd4,FAXu0Y01qZc,lwurOfBn6o4,PSeM5zd6kS4,w792RPDfYAQ,DSThANzyxWQ,Ie_iFTb4BMw,SJRSOxEVbpg' }, 'kvartal:Ліга Сміху'] },
        { id: 'hanin', group: 'show', more: true, fun: 'gaB1I7Ynw30/default 1139 235 370', name: 'Кирило Ганін', role: 'Ліга Сміху, імпровізація', tmdb: 5188279, shows: [{ t: 'Відео та виступи', p: 'ids:KOyGDroG578,CXyHJJM943s' }, { t: 'У шоу та з друзями', p: 'ids:9r8c_v5WGaw,sJR4uHLt_44,W_jvt1aKkVA,gaB1I7Ynw30,TcdBLB0r_OE,5xE6kwTz7xU,e3u6TsJXjM8,nwhkePPY-bo,56dBNNMReZE,ksyfynWQmxs,01zALn24OsU,VgVVZqfADSo,KCMEOAi_f-U' }, 'kvartal:Ліга Сміху'] },
        { id: 'shevchenko', group: 'show', more: true, fun: '7mCfMy7EWlk/default 550 250 420', name: 'Влад Шевченко', role: 'Ліга Сміху', tmdb: 4151701, channel: 'UC7vGcu3Q1Q9VNmQIfpTY0Fg', shows: [{ t: 'Відео та виступи', p: 'ids:7hn4dLTTdfM,7mCfMy7EWlk' }, { t: 'У шоу та з друзями', p: 'ids:RYGmTLkRY4c,ubTaQ_pF924,BNfgwSrM9-U,7CBfk4gMpgA,75IuMfHdTfc,nRLXSyLyHsc,fdsSE45Gm_4,9ViMNowL39Q,AoWcny6D200,Qk7HNkUfWwE,-6IdnGT4mHg,MTKuBlK0ng4,scUEwXZcsH4,eh_wv4BqaOg' }, 'kvartal:Ліга Сміху'] },
        { id: 'fima', group: 'show', more: true, fun: '1QNuDfvMs_Y/default 408 227 440', calm: 'd-IIocYY-vk/default 903 282 460', name: 'Фіма Константиновський', role: 'Ліга Сміху, Точка Збору', tmdb: 5080084, shows: [{ t: 'Відео та виступи', p: 'ids:GFAJc_Uceyg,d-IIocYY-vk,UQOqro7v5cU,qOjLA-69MbY' }, { t: 'У шоу та з друзями', p: 'ids:8_kr1rYvocs,J5N2skwr4lk,uUnBRHgDcWU,efO07RQEPKA,fNPbYCRZb18,BiAbSnioLso,Aeo6H7x_Bi8,i1BtSH1w0Fw,b6zvKhwWlMg,jUblcWt2koU,tNUBMxudnFI,1QNuDfvMs_Y,VSL4dt7rPIw,yM29F-Peawo,MJWjWhsLpS8,3rB89C1YjTg,lza9DdK-8_A,voBSvDniZHQ,ANh2e1lhCxQ,sHzKSyIUmUQ' }, 'kvartal:Ліга Сміху'] },
        { id: 'lykhovyda', group: 'show', more: true, fun: 'yKerd68EfuA/default 644 313 420', calm: 'RltF1ZC0mUs/default 471 274 380', name: 'Сергій Лиховида', role: 'Шоу «Розмова»', tmdb: 6603950, channel: 'UCUwko1DZjQ1vgdPXZYZPgUw', shows: [{ t: 'Відео та виступи', p: 'ids:WrwUtCY0-KI,yKerd68EfuA,t_DlCkxnEt8,RltF1ZC0mUs' }, { t: 'У шоу та з друзями', p: 'ids:tgLq-oZnT-M,uC-UzgAXC1o,w2mKOMaE-Eo,qSQHmXoZTS0,_JYNcoH-eyY,OJI0UBuWJOQ,mCl6wAtLmBY,PunO6sLd0is,EXgvT40y5p0,F5Q9WhR92ns' }] },
        { id: 'masliuk', group: 'mama', more: true, fun: 'yE937xdHFxg/default 236 219 420', name: 'Олег Маслюк', role: 'Мамахохотала', tmdb: 1769833, shows: [{ t: 'У шоу та з друзями', p: 'ids:cA7Wh1AJBsk,3ru1s6e8TpQ,56dBNNMReZE,fFwL2VN5BMQ,fLyI4_Svy6s,GtTr5IsmCtg,qBx6oiXcUQ4,yE937xdHFxg' }, 'mama:Мамахохотала Шоу', 'mama:Небезпечна передача'] },
        { id: 'melashenko', group: 'mama', more: true, fun: 'qBx6oiXcUQ4/default 1084 235 330', name: 'Іван Мелашенко', role: 'Мамахохотала', tmdb: 3232222, shows: [{ t: 'Відео та виступи', p: 'ids:iz7GANGC7OE' }, { t: 'У шоу та з друзями', p: 'ids:qBx6oiXcUQ4,lep1c5I5528' }, 'mama:Мамахохотала Шоу', 'mama:Небезпечна передача'] },
        { id: 'andriienko', group: 'mama', more: true, fun: '-RBKfevMb8E/default 628 243 300', name: 'Дмитро Андрієнко', role: 'Мамахохотала', tmdb: 5195864, shows: [{ t: 'Відео та виступи', p: 'ids:CGcvxH1v0C8' }, { t: 'У шоу та з друзями', p: 'ids:xKpVjtjEtAw,3-5ZLGSEQb8' }, 'mama:Мамахохотала Шоу'] },
        { id: 'krapov', group: 'kvartal', more: true, name: 'Юрій Крапов', role: 'Квартал 95', tmdb: 1722873, shows: ['kvartal:Вечірній Квартал — повні випуски', 'kvartal:Слуга народу'] },
        { id: 'pesyk', group: 'tv', more: true, name: 'Тетяна Песик', role: 'Країна У', tmdb: 2977485, shows: ['standup:Країна У'] },
        { id: 'tunkevych', group: 'mama', more: true, name: 'Аліса Тункевич', role: 'Мамахохотала', tmdb: 4911444, shows: ['mama:Мамахохотала Шоу'] },
        { id: 'kravchuk', group: 'mama', more: true, name: 'Володимир Кравчук', role: 'Мамахохотала, кіно', tmdb: 4470093, shows: ['mama:Мамахохотала Шоу'] },
        { id: 'rozovyi', group: 'show', more: true, name: 'Віктор Розовий', role: 'Ліга Сміху', tmdb: 6579134, shows: ['kvartal:Ліга Сміху'] },
        { id: 'molochnyi', group: 'tv', more: true, name: 'Андрій Молочний', role: 'Файна Юкрайна', tmdb: 2128578, shows: [] },
        { id: 'nelipa', group: 'diesel', more: true, late: true, name: 'Максим Неліпа', role: 'Дизель Шоу, загинув у 2025', tmdb: 6680826, shows: [{ t: 'Пам\'яті Максима Неліпи', p: 'ids:DqS6HRV8-oE,uJ_dxs-zs_g' }, 'diesel:Дизель Шоу — найкращі номери'] },
        { id: 'syvokho', group: 'show', more: true, late: true, name: 'Сергій Сивохо', role: 'Комік і продюсер, 1969–2023', tmdb: 1687544, shows: [{ t: 'Виступи в Лізі Сміху та Кварталі', p: 'ids:4LgzQX5gEqc,LafYmLagLMo,sy45I4T2seI,afdFvaT3oFM,1DxzPPwBQrI,Gh_3zh9ZMRg,7QXK37ias6Y' }] },
        { id: 'andriienkov', group: 'legend', more: true, name: 'Віктор Андрієнко', role: 'Комедійний актор і режисер', tmdb: 142229, shows: [] },
        { id: 'deliiev', group: 'legend', more: true, name: 'Георгій Делієв', role: 'Маски-шоу', tmdb: 233026, shows: [] },
        { id: 'barskyi', group: 'legend', more: true, name: 'Борис Барський', role: 'Маски-шоу', tmdb: 1429700, shows: [] },
        { id: 'buzko', group: 'legend', more: true, name: 'Наталія Бузько', role: 'Маски-шоу', tmdb: 1163607, shows: [] },
        { id: 'postolenko', group: 'legend', more: true, name: 'Олександр Постоленко', role: 'Маски-шоу', tmdb: 1429702, shows: [] },
        { id: 'nabokov', group: 'legend', more: true, name: 'Вадим Набоков', role: 'Каламбур', tmdb: 1257252, shows: [] }
    ];

    /* Розділи вкладки «Коміки» (порядок = порядок на екрані) */
    var COMIC_GROUPS = [
        ['stand', 'Стендап'], ['show', 'Ліга Сміху та імпровізація'], ['kvartal', 'Квартал 95'], ['diesel', 'Дизель Шоу'],
        ['mama', 'Мамахохотала'], ['tv', 'Країна У, Вар\'яти та ТБ'], ['legend', 'Маски-шоу та Каламбур']
    ];

    /* Ряд «Топ шоу» на початку сторінки */
    var TOP_SHOWS = ['kvartal:Ігри Приколів', 'kvartal:Вечірній Квартал — повні випуски', 'diesel:Дизель Шоу — найкращі номери', 'mama:Мамахохотала Шоу', 'standup:Країна У', 'novyi:Вар\'яти', 'kvartal:Ліга Сміху', 'novyi:VIP Тернопіль 2025', 'diesel:На трьох', 'kvartal:Чисто News', 'standup:Improv Live Show'];

    /* Ряд «Український стендап» на головній */
    var STANDUP = ['standup:Підпільний Стендап', 'standup:Бродячий Стендап', 'standup:STAND UP Battle Club — концерти', 'standup:Андрій Бережко', 'standup:Славік Мартинюк', 'standup:Стендап в укритті', 'standup:Паша Пінчук', 'standup:Вєста Гунченко', 'standup:Розгони', 'standup:Standup UA', 'standup:Джейхун Сафаров', 'standup:Бодя Богаченко', 'standup:Ольга Кропива', 'standup:Тарас Яремій'];

    /* Ряд студій одразу після «Коміка дня»: студія цілком або її шоу; name — підпис на картці */
    var HOME_STUDIOS = [
        { st: 'diesel', name: 'Дизель Шоу' }, { st: 'kvartal' }, { st: 'mama' }, { item: 'kvartal:Ігри Приколів' },
        { item: 'kvartal:Ліга Сміху' }, { st: 'standup', name: 'Стендап' }
    ];

    /* Переможці Ліги Сміху: спершу чемпіони сезонів, далі володарі кубків, від нових до старих.
     * p — плейлист команди з каналу «Ліга Сміху»; 'ids:…' — перелік відео, якщо плейлиста немає */
    var WINNERS = [
        { t: 'Ледве', year: '2025', won: 'Чемпіони 2025', coach: 'Тренерка: Маша Єфросиніна', p: 'ids:a3TvUNP9v6o,tJ8xvh3_3LM,RSYLmNqo4Vw,RTIl95fyysc,wfR2zkmJaeI,tEFCwbzQPWM,uDvJJ6rKWzQ,5nstSCE_d2o,VgJnpHoRHPA' },
        { t: 'Дніпро', year: '2022', won: 'Чемпіони спецсезону 2022', p: 'PLP8qlV2aurYrhpRsbYz6UnxZMdLBtSmp5' },
        { t: 'В активному пошуку', year: '2021', won: 'Чемпіони 2021, 8 сезон', coach: 'Тренер: Володимир Дантес', p: 'PLP8qlV2aurYpZo6lGtHWmz19qDtJiULo8' },
        { t: 'Горобчик', year: '2021', won: 'Чемпіони 2021, «Битва титанів». Зимовий кубок 2020', coach: 'Тренер 2021: Володимир Дантес', p: 'PLP8qlV2aurYpudqZ08C4d8Zy5vLXhf0AZ' },
        { t: 'СМТ', year: '2020', won: 'Чемпіони 2020', coach: 'Тренер: Юрій Ткач', p: 'PLP8qlV2aurYqOQ6QAe-XPzFW4TBCCzFRm' },
        { t: 'Ветерани Космічних Військ', year: '2019', won: 'Чемпіони 2019', coach: 'Тренер: Станіслав Боклан', p: 'PLP8qlV2aurYr_GVgaYwSfjZAUvmYyECuI' },
        { t: 'Стоянівка', year: '2017, 2018', won: 'Чемпіони 2017 і 2018', coach: 'Тренери: Ігор Ласточкін, Оля Полякова', p: 'PLP8qlV2aurYpUVtVy1K0wpIcBET0vHbLy' },
        { t: 'Загорецька Людмила Степанівна', year: '2017', won: 'Чемпіони 2017. Літній кубок 2018', coach: 'Тренери: Юрій Горбунов, Станіслав Боклан', p: 'PLP8qlV2aurYolP_webjmuiooTa2EYgBPy' },
        { t: 'Прозорий Гонщик', year: '2016', won: 'Чемпіони 2016. Кубок чемпіонів 2019', coach: 'Тренер: Ігор Ласточкін', p: 'PLP8qlV2aurYrM_rYTm7IFlOlC3CXnhNqM' },
        { t: 'Два Капітани 1955', year: '2015', won: 'Чемпіони 2015, перший сезон', coach: 'Тренер: Сергій Сивохо', p: 'PLP8qlV2aurYrmwzzbxyKEPxsiRBO2BfYi' },
        { t: 'Тріо різні і ведучі', year: '2015, 2019', won: 'Зимовий кубок 2015, Літній кубок 2019', coach: 'Тренер 2015: Антон Лірник', p: 'PLP8qlV2aurYrdqqOBNaeqSTJv5rEKfs3T' },
        { t: 'Стадіон Діброва', year: '2018', won: 'Зимовий кубок 2018', coach: 'Тренер: Юрій Ткач', p: 'PLP8qlV2aurYo2tFMZxW6iNDzsWwE9gEuM' },
        { t: 'Ніколь Кідман', year: '2017', won: 'Зимовий кубок 2017', coach: 'Тренер: Антон Лірник', p: 'PLP8qlV2aurYoEiFNKqR7QBfJjFo3OU3Z7' },
        { t: 'Відпочиваємо разом', year: '2017', won: 'Літній кубок 2017', coach: 'Тренерка: Олена Кравець', p: 'PLP8qlV2aurYqLuuEHB3r3BjBBIUgNKzkF' },
        { t: 'Луганська збірна', year: '2017', won: 'Літній кубок 2017', coach: 'Тренерка: Олена Кравець', p: 'PLP8qlV2aurYpa0FGWOXIy3pYBl1Jd9E8j' },
        { t: 'Улюблене місто', year: '2016', won: 'Зимовий кубок 2016', coach: 'Тренер: Юрій Горбунов', p: 'PLP8qlV2aurYoM9K89ItDMbbx0-M3aLPUl' },
        { t: 'VIP Тернопіль', year: '2016', won: 'Літній кубок 2016', coach: 'Тренерка: Оля Полякова', p: 'PLP8qlV2aurYp8aysv0UVpWXDK2VntfDoV' }
    ];

    /* 'студія:Назва' → { it, st } */
    function resolveItem(ref) {
        if (typeof ref !== 'string') return { it: ref, st: null };
        var pos = ref.indexOf(':'), st = findStudio(ref.slice(0, pos)), title = ref.slice(pos + 1), found = null;
        st.collections.forEach(function (c) { c.items.forEach(function (it) { if (it.t === title) found = it; }); });
        return found ? { it: found, st: st } : null;
    }

    /* ------------------------------ стилі ------------------------------
     * Альбом наліпок: рожеве тло, фіолетова афіша, фото з білим краєм різної форми, квіти.
     * Салатовий — головна дія та рейтинг. Елемент у фокусі має темний обідок.
     */
    /* SMARTTUBE: фото й шрифти лишаються на сайті автора */
    var BASE = 'https://fikus-sup4ik.github.io/lampa-studio-shows/';

    var EASE = 'cubic-bezier(0.23,1,0.32,1)';
    var INK = '#2a1452', PINK = '#ff9ed2', VIOLET = '#8a5cff', LIME = '#c8f031', ORANGE = '#ff6a2b', TONGUE = '#ff5a6e';
    var FONT = 'font-family:"Unbounded","Rubik",sans-serif;font-weight:800;';
    var RING = 'box-shadow:0 0 0 .2em #fff,0 0 0 .5em ' + INK + ';';

    /* Контур літер тінями: працює і на старих телевізорах */
    function outline(em) {
        var out = [];
        for (var i = 0; i < 16; i++) out.push((em * Math.cos(i * Math.PI / 8)).toFixed(3) + 'em ' + (em * Math.sin(i * Math.PI / 8)).toFixed(3) + 'em 0 ' + INK);
        return 'text-shadow:' + out.join(',') + ';';
    }

    function flower(cls, color) {
        var c = '';
        for (var i = 0; i < 6; i++) c += '<circle cx="' + (50 + 27 * Math.cos(i * Math.PI / 3)).toFixed(1) + '" cy="' + (50 + 27 * Math.sin(i * Math.PI / 3)).toFixed(1) + '" r="20"/>';
        return '<svg class="ss-flower ' + cls + '" viewBox="0 0 100 100"><g fill="' + color + '"><circle cx="50" cy="50" r="27"/>' + c + '</g><circle cx="50" cy="50" r="17" fill="#fff"/></svg>';
    }

    function fontFace(name, file, weight) {
        return ['cyrillic', 'latin'].map(function (part) {
            return '@font-face{font-family:"' + name + '";font-weight:' + weight + ';font-display:swap;src:url(' + BASE + 'fonts/' + file + '-' + part + '.woff2) format("woff2");unicode-range:' +
                (part === 'latin' ? 'U+0000-00FF,U+02BC,U+2000-206F' : 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116') + '}';
        }).join('\n');
    }

    var CSS = [
        fontFace('Unbounded', 'unbounded', '800'),
        fontFace('Rubik', 'rubik', '500 700'),

        '.ss-root{position:relative;min-height:100vh;overflow:hidden;background:' + PINK + ';color:' + INK + ';font-family:"Rubik",sans-serif;font-weight:500}',
        '.ss-root .empty{color:' + INK + '}',
        '.ss-flower{position:absolute;pointer-events:none}',
        '.ss-flower--sky{right:2.6em;top:-.6em;width:5.6em;height:5.6em}',
        /* шапка й нижня панель Lampa в кольорах сторінки */
        'body.ss-open .wrap__content{background:' + PINK + '}',
        'body.ss-open .head{background:' + PINK + ';color:' + INK + '}',
        'body.ss-open .navigation-bar__body{background:' + INK + ' !important}',

        /* вкладки */
        '.ss-tabs{position:relative;z-index:3;display:flex;padding:.7em 1.6em .5em;overflow-x:auto;scrollbar-width:none}',
        '.ss-tabs::-webkit-scrollbar{display:none}',
        '.ss-tab{flex-shrink:0;padding:.5em .95em;margin:.3em .5em .3em 0;background:#fff;border-radius:2em;font-size:1.2em;font-weight:700;line-height:1.3}',
        '.ss-tab--on{background:' + INK + ';color:#fff}',
        '.ss-tab.focus{background:' + LIME + ';color:' + INK + ';box-shadow:0 0 0 .2em ' + INK + '}',

        '.ss-page{padding:0 0 5em}',
        '.ss-root > .scroll > .scroll__content{padding:1.6em 0 0}',
        '.ss-pane{animation:ss-fade 160ms ease both}',

        /* афіша коміка */
        '.ss-hero{position:relative;height:21em;margin:0 2em 2em;border-radius:2.9em;background:' + VIOLET + ';color:#fff}',
        '.ss-hero__photo{position:absolute;right:8em;top:-1.2em;width:23.2em;height:23.2em;box-sizing:border-box;overflow:hidden;border:.8em solid #fff;border-radius:46% 54% 42% 58%/55% 45% 57% 43%;box-shadow:0 .65em 0 rgba(42,20,82,.25);background:#fff;transform:rotate(4deg)}',
        '.ss-hero__photo img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;display:block}',
        '.ss-hero__initials{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:' + INK + ';' + FONT + 'font-size:4.5em}',
        '.ss-hero__body{position:relative;z-index:2;width:58%;padding:1.6em 0 0 2.9em}',
        '.ss-hero__label{display:inline-block;padding:.25em .8em;margin-right:.7em;border-radius:2em;background:' + LIME + ';color:' + INK + ';font-size:1.25em;font-weight:700;line-height:1.35;transform:rotate(-3deg)}',
        '.ss-hero__role{display:inline-block;font-size:1.2em;font-weight:700}',
        '.ss-hero__name{' + FONT + 'font-size:3.4em;line-height:1.08;margin:.14em 0 .1em}',
        '.ss-bub{position:absolute;z-index:3;right:1.4em;top:1.7em;padding:.65em .85em;border:.25em solid #fff;border-radius:1.1em 1.1em 1.1em .2em;background:' + ORANGE + ';color:#fff;' + FONT + 'font-size:1.55em;line-height:1.2;transform:rotate(8deg)}',
        '.ss-flower--lime{right:-1.4em;bottom:.6em;width:8.4em;height:8.4em;z-index:3}',
        '.ss-flower--orange{left:-4.6em;bottom:-8.6em;width:9.8em;height:9.8em}',
        '.ss-smile{position:absolute;z-index:3;left:50%;bottom:-1.3em;width:8.4em;margin-left:-4.2em;border-radius:1.6em}',
        '.ss-smile .ss-face{width:8em;height:8em;margin:0 auto;transform:rotate(-12deg);transition:transform 160ms ' + EASE + '}',
        '.ss-smile span{display:block;position:relative;margin:-.35em -.6em 0;padding:.3em .3em;border-radius:2em;background:#fff;color:' + INK + ';font-size:1.05em;font-weight:700;line-height:1.3;text-align:center;white-space:nowrap}',
        '.ss-smile.focus .ss-face{transform:rotate(8deg) scale(1.14)}',
        '.ss-smile.focus span{background:' + LIME + ';box-shadow:0 0 0 .2em #fff,0 0 0 .45em ' + INK + '}',

        '.ss-credit{padding:1em 2.4em 0;font-size:.95em;font-weight:500}',
        /* анекдот */
        '.ss-joke{position:relative;display:flex;align-items:center;min-height:9.4em;box-sizing:border-box;margin:.4em 2em 2.2em;padding:1.1em 1.8em;border-radius:2.4em;background:#fff;box-shadow:0 .45em 0 rgba(42,20,82,.2)}',
        '.ss-joke__face{position:relative;flex-shrink:0;width:6.4em;height:6.4em;margin-right:1.6em}',
        '.ss-joke__face .ss-face{width:100%;height:100%;transform:rotate(-8deg)}',
        '.ss-joke__text{flex:1;min-width:0}',
        '.ss-joke__start{font-size:1.45em;font-weight:700;line-height:1.3}',
        '.ss-joke__end{' + FONT + 'visibility:hidden;opacity:0;transform:translateY(.4em);margin-top:.3em;color:#6a35e0;font-size:1.45em;line-height:1.3}',
        '.ss-joke--open .ss-joke__end{visibility:visible;opacity:1;transform:none;transition:opacity 200ms ease 420ms,transform 200ms ' + EASE + ' 420ms}',
        '.ss-joke__more{flex-shrink:0;margin-left:1.4em;padding:.55em 1.1em;border-radius:2em;background:' + INK + ';color:#fff;font-size:1.15em;font-weight:700;line-height:1.3;white-space:nowrap}',
        '.ss-joke.focus{box-shadow:0 0 0 .4em ' + INK + '}',
        '.ss-joke.focus .ss-joke__more{background:' + LIME + ';color:' + INK + '}',

        '.ss-score{display:flex;align-items:center;margin:.3em 0 .7em;min-height:2.8em}',
        '.ss-score__face{width:2.8em;height:2.8em;margin-right:.6em;flex-shrink:0}',
        '.ss-face{display:block;width:100%;height:100%}',
        '.ss-score__num{' + FONT + 'font-size:1.8em;margin-right:.45em}',
        '.ss-score__text{font-size:1.1em;line-height:1.3}',

        /* кнопки */
        '.ss-actions{display:flex;flex-wrap:wrap}',
        '.ss-btn{display:inline-flex;align-items:center;min-height:2.7em;padding:.4em 1.25em;margin:0 .8em .7em 0;box-sizing:border-box;border-radius:2em;background:#fff;color:' + INK + ';font-size:1.2em;font-weight:700;line-height:1.2;transition:transform 140ms ' + EASE + '}',
        '.ss-btn svg{width:1.4em;height:1.4em;margin-right:.5em;flex-shrink:0}',
        '.ss-btn--main{background:' + LIME + '}',
        '.ss-btn--on{background:' + INK + ';color:#fff}',
        '.ss-btn.focus{' + RING + 'transform:scale(1.04)}',
        '.ss-btn:active,.ss-tab:active{transform:scale(.97)}',

        /* ряди */
        '.ss-line{position:relative;z-index:1;margin-bottom:.9em}',
        '.ss-line__head{display:flex;align-items:center;padding:0 2em}',
        '.ss-hero + .ss-line .ss-line__head{padding-left:7.8em}',
        '.ss-line__title{' + FONT + 'font-size:1.6em;line-height:1.3}',
        '.ss-line__logo{width:2.8em;height:2.8em;border-radius:50%;border:.2em solid #fff;box-sizing:border-box;object-fit:cover;margin-right:.7em}',
        '.ss-line .scroll__body{white-space:nowrap;padding:1em 0 1.2em .5em}',
        '.ss-line .scroll__body > *{display:inline-block;vertical-align:top;white-space:normal}',

        /* відео, серіали, постери: білі наліпки */
        '.ss-card,.ss-studio{position:relative;box-sizing:border-box;background:#fff;border-radius:1.6em;box-shadow:0 .45em 0 rgba(42,20,82,.2);transition:transform 140ms ' + EASE + '}',
        '.ss-card{width:20em;margin-right:1.4em;padding:.55em}',
        '.ss-card__img{position:relative;width:100%;height:10.8em;overflow:hidden;border-radius:1.15em;background:#efe4ff}',
        '.ss-card__img img{width:100%;height:100%;object-fit:cover;display:block}',
        '.ss-card__progress{position:absolute;left:0;right:0;bottom:0;height:.45em;background:rgba(42,20,82,.55)}',
        '.ss-card__progress i{display:block;height:100%;background:' + ORANGE + '}',
        '.ss-card__badge{position:absolute;right:.5em;bottom:.5em;padding:.2em .65em;border-radius:2em;background:' + LIME + ';color:' + INK + ';font-size:.95em;font-weight:700;font-variant-numeric:tabular-nums}',
        '.ss-card__foot{display:flex;align-items:flex-start;padding:.7em .5em .4em}',
        '.ss-card__text{min-width:0;flex:1}',
        '.ss-card__logo{width:2.4em;height:2.4em;border-radius:50%;object-fit:cover;margin-right:.6em;flex-shrink:0}',
        '.ss-card__noimg{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:1em;font-size:1.2em;font-weight:700}',
        '.ss-card__title{font-size:1.1em;font-weight:700;line-height:1.3;height:2.6em;overflow:hidden;word-wrap:break-word}',
        '.ss-card__meta{font-size:1em;opacity:.75;margin-top:.2em;min-height:1.2em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.ss-card--poster{width:12.5em}',
        '.ss-card--poster .ss-card__img{height:16.5em}',

        /* коміки: фото-наліпки різної форми */
        '.ss-comic{position:relative;width:12.4em;margin-right:1.6em;text-align:center;transition:transform 140ms ' + EASE + '}',
        '.ss-comic__photo{position:relative;height:12.6em;box-sizing:border-box;overflow:hidden;border:.55em solid #fff;border-radius:50%;box-shadow:0 .45em 0 rgba(42,20,82,.2);background:#efe4ff;display:flex;align-items:center;justify-content:center}',
        '.ss-comic:nth-child(6n+1) .ss-comic__photo{transform:rotate(-3deg)}',
        '.ss-comic:nth-child(6n+2) .ss-comic__photo{border-radius:2.7em;transform:rotate(3deg)}',
        '.ss-comic:nth-child(6n+3) .ss-comic__photo{border-radius:58% 42% 55% 45%/45% 58% 42% 55%}',
        '.ss-comic:nth-child(6n+4) .ss-comic__photo{border-radius:6em 6em 2em 2em;transform:rotate(-2deg)}',
        '.ss-comic:nth-child(6n+6) .ss-comic__photo{border-radius:2em 6em 2em 6em}',
        '.ss-comic__photo span{' + FONT + 'font-size:3em}',
        '.ss-comic__photo img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 15%}',
        '.ss-comic__info{margin-top:.75em;padding:.3em .3em .4em;border-radius:1.2em}',
        '.ss-comic__name{font-size:1.15em;font-weight:700;line-height:1.25}',
        '.ss-comic--voted .ss-comic__role{font-weight:700}',
        '.ss-voted{align-self:center;font-size:1.15em;font-weight:700;margin-left:.4em}',
        '.ss-modal__photo{position:relative;width:7em;height:7em;margin:0 auto .6em;border-radius:50%;overflow:hidden;border:.3em solid #fff;background:#efe4ff}',
        '.ss-modal__photo img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 15%}',
        '.ss-comic__role{font-size:.95em;margin-top:.1em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.ss-rate{position:absolute;z-index:1;right:-.3em;top:-.2em;display:flex;align-items:center;padding:.2em .6em .2em .3em;border-radius:2em;background:' + LIME + ';font-size:1.05em;font-weight:700;font-variant-numeric:tabular-nums;transform:rotate(5deg)}',
        '.ss-rate:empty{display:none}',
        '.ss-rate svg{width:1.5em;height:1.5em;margin-right:.3em}',

        '.ss-card.focus,.ss-studio.focus{z-index:2;transform:scale(1.05);box-shadow:0 0 0 .4em ' + INK + '}',
        '.ss-comic.focus{z-index:2;transform:scale(1.07)}',
        '.ss-comic.focus .ss-comic__photo{box-shadow:0 0 0 .4em ' + INK + '}',
        '.ss-comic.focus .ss-comic__info{background:' + INK + ';color:#fff}',

        /* студії */
        '.ss-studio{display:flex;align-items:center;width:calc(33.33% - 1.4em);margin-right:1.4em;padding:1.2em}',
        '.ss-badge{position:relative;overflow:hidden;width:5em;height:5em;border-radius:50%;border:.25em solid #fff;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:' + LIME + ';font-weight:700;margin-right:1em;flex-shrink:0}',
        '.ss-badge img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}',
        '.ss-studio__name{' + FONT + 'font-size:1.15em;line-height:1.25}',
        '.ss-line .ss-studio{display:inline-flex;width:auto;min-width:15em;padding:.8em 1.6em .8em .8em}',
        '.ss-line .ss-studio .ss-badge{width:4.4em;height:4.4em}',
        '.ss-line .ss-studio .ss-studio__name{white-space:nowrap}',
        '.ss-card--won .ss-card__title{height:auto;min-height:1.3em}',
        '.ss-card--won .ss-card__meta{white-space:normal;line-height:1.3;height:auto}',
        '.ss-line--won .scroll__body{display:flex}',
        '.ss-line--won .scroll__body > *{flex:none}',
        '.ss-card__coach{font-size:.95em;font-weight:700;line-height:1.3;margin-top:.35em;white-space:normal}',
        '.ss-card--won .ss-card__badge{display:flex;align-items:center}',
        '.ss-card--won .ss-card__badge svg{width:1.25em;height:1.25em;margin-right:.35em}',
        '.ss-studio__tag{font-size:1em;line-height:1.35;margin-top:.3em}',

        /* сітка та заголовки сторінок */
        '.ss-grid{display:flex;flex-wrap:wrap;padding:.8em 0 2em 2em}',
        '.ss-grid > *{margin-bottom:1.7em}',
        '.ss-group{' + FONT + 'font-size:1.6em;line-height:1.3;padding:.5em 1.25em .45em}',
        '.ss-group span{margin-left:.7em;font-size:.65em;opacity:.75}',
        '.ss-grid .ss-card{width:calc(25% - 1.4em)}',
        '.ss-grid .ss-comic{width:calc(16.66% - 1.6em)}',
        '.ss-head{display:flex;align-items:center;padding:.4em 2em 1.1em}',
        '.ss-head__title{' + FONT + 'font-size:2.2em;line-height:1.15;word-wrap:break-word}',
        '.ss-head__sub{font-size:1.15em;font-weight:700;margin-top:.3em}',
        '.ss-tools{display:flex;flex-wrap:wrap;padding:.3em 2em .5em}',
        '.ss-tools--studios{padding-top:0}',
        '.ss-tools--studios .ss-btn{padding:.35em .95em .35em .4em;margin-right:.45em;font-size:1em}',
        '.ss-btn__logo{width:2em;height:2em;margin-right:.5em;border-radius:50%;object-fit:cover;flex-shrink:0}',
        '.ss-note{margin:1em 2em;padding:1em 1.3em;font-size:1.2em;font-weight:700;line-height:1.45;max-width:32em;background:#fff;border-radius:1.2em}',

        /* вікна: сміхометр і «Розсміши мене» */
        '.ss-modal{position:fixed;left:0;top:0;right:0;bottom:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(42,20,82,.72);color:#fff;font-family:"Rubik",sans-serif;font-weight:500;animation:ss-fade 160ms ease both}',
        '.ss-modal__box{position:relative;width:42em;max-width:calc(100% - 2em);box-sizing:border-box;padding:1.9em 1.6em 1.5em;border:.7em solid #fff;border-radius:3em;background:' + VIOLET + ';text-align:center;animation:ss-rise 240ms ' + EASE + ' both}',
        '.ss-modal__title{' + FONT + 'font-size:1.8em;line-height:1.2}',
        '.ss-modal__sub{font-size:1.15em;font-weight:700;margin-top:.3em}',
        '.ss-faces{display:flex;justify-content:center;margin:1.4em 0 .7em}',
        '.ss-pick{width:6em;height:6em;margin:0 .45em;opacity:.85;transition:transform 140ms ' + EASE + '}',
        '.ss-pick--on{opacity:1;transform:rotate(-6deg) scale(1.24)}',
        '.ss-modal__word{' + FONT + 'font-size:1.4em;line-height:1.3;min-height:1.4em;padding-top:.35em}',
        '.ss-modal__word .ss-modal__sub{font-family:"Rubik",sans-serif;font-weight:500;font-size:.82em;line-height:1.35}',
        '.ss-modal__word--small{font-family:inherit;font-weight:700;font-size:1.2em}',
        '.ss-asks{display:flex;justify-content:center;margin:1.3em 0 .9em}',
        '.ss-ask{width:15em;margin:0 .7em;padding:1em .8em .9em;box-sizing:border-box;border-radius:2em;background:#fff;color:' + INK + ';transition:transform 140ms ' + EASE + '}',
        '.ss-ask.focus{transform:scale(1.05);background:' + LIME + ';box-shadow:0 0 0 .4em ' + INK + '}',
        '.ss-ask .ss-modal__photo{width:10em;height:10em}',
        '.ss-ask__name{' + FONT + 'font-size:1.25em}',
        '.ss-modal__foot{display:flex;flex-wrap:wrap;justify-content:center;margin-top:1.1em}',
        '.ss-modal__foot .ss-btn{margin:0 .45em .6em}',
        '.ss-drum{width:17em;height:17em;margin:1.1em auto .8em;box-sizing:border-box;overflow:hidden;border:.7em solid #fff;border-radius:46% 54% 42% 58%/55% 45% 57% 43%;background:#fff;transform:rotate(-2deg)}',
        '.ss-drum img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 15%}',
        '.ss-qr{width:21em;margin:.9em auto .6em;padding:.7em;box-sizing:border-box;border-radius:1.4em;background:#fff}',
        '.ss-qr svg{display:block;width:100%;height:20.9em}',
        '.ss-link{font-size:1.15em;font-weight:700;word-break:break-all}',
        '.ss-tab--heart svg{width:1.05em;height:1.05em;margin-right:.4em;vertical-align:-.15em;color:' + TONGUE + '}',
        '.ss-drum--win{animation:ss-pop 320ms ' + EASE + ' both}',
        '.ss-ha{position:absolute;left:50%;top:50%;margin:-.6em 0 0 -.9em;' + FONT + 'color:' + LIME + ';' + outline(.07) + 'pointer-events:none;opacity:0}',
        '.ss-ha:nth-child(3n){color:#fff}',
        '.ss-ha:nth-child(3n+1){color:#ffd91a}',

        '@keyframes ss-fade{from{opacity:0}}',
        '@keyframes ss-rise{from{opacity:0;transform:translateY(1em) scale(.95)}}',
        '@keyframes ss-pop{from{transform:rotate(5deg) scale(.86)}60%{transform:rotate(-4deg) scale(1.06)}to{transform:rotate(-2deg)}}',
        '@keyframes ss-slam{from{opacity:0;transform:rotate(-6deg) scale(.92)}to{opacity:1;transform:rotate(4deg)}}',
        '@keyframes ss-say{from{opacity:0;transform:rotate(-4deg) scale(.7)}65%{opacity:1;transform:rotate(11deg) scale(1.07)}to{transform:rotate(8deg)}}',
        /* наклеюється фото, і одразу за ним — вигук */
        '.ss-hero__photo{animation:ss-slam 260ms ' + EASE + ' both}',
        '.ss-bub{transform-origin:0 100%;animation:ss-say 280ms ' + EASE + ' 160ms both}',

        '@media (max-width:767px){',
        '.ss-tabs{padding:.4em 1.2em .3em}',
        '.ss-hero{height:auto;margin:.4em 1.3em 2em;border-radius:2.4em}',
        '.ss-hero__photo{position:relative;right:auto;top:-1em;width:17em;height:17em;margin:0 auto -.6em}',
        '.ss-hero__body{width:100%;box-sizing:border-box;padding:0 1.4em 1em}',
        '.ss-hero__name{font-size:2.5em}',
        '.ss-bub{right:.5em;top:.7em;font-size:1.1em}',
        '.ss-flower--lime{right:-1em;bottom:auto;top:11.5em;width:5.6em;height:5.6em}',
        '.ss-flower--orange{left:-3em;bottom:-6.2em;width:7em;height:7em}',
        '.ss-flower--sky{display:none}',
        '.ss-smile{left:auto;right:1.6em;bottom:auto;top:18em;margin:0;width:7.4em}',
        '.ss-smile .ss-face{width:5.4em;height:5.4em}',
        '.ss-joke{flex-wrap:wrap;align-content:center;min-height:17em;margin:.4em 1.3em 2em;padding:1.2em 1.3em}',
        '.ss-joke__text{flex:0 0 calc(100% - 5.2em)}',
        '.ss-joke__start,.ss-joke__end{font-size:1.25em}',
        '.ss-joke__face{width:4.2em;height:4.2em;margin-right:1em}',
        '.ss-joke__more{margin:.8em 0 0 4.6em}',
        '.ss-line__head{padding:0 1.3em}',
        '.ss-hero + .ss-line .ss-line__head{padding-left:5em}',
        '.ss-line .scroll__body{padding-left:0}',
        '.ss-line__title{font-size:1.4em}',
        '.ss-grid{padding-left:1.3em}',
        '.ss-group{font-size:1.4em;padding-left:.93em}',
        '.ss-grid .ss-card{width:calc(50% - 1.4em)}',
        '.ss-grid .ss-comic{width:calc(50% - 1.6em)}',
        '.ss-grid .ss-comic__photo{height:14em}',
        '.ss-grid .ss-card__img{height:7.6em}',
        '.ss-grid .ss-card--poster .ss-card__img{height:15em}',
        '.ss-studio{width:calc(100% - 1.4em)}',
        '.ss-head{padding:.4em 1.3em 1em}',
        '.ss-head__title{font-size:1.6em}',
        '.ss-tools{padding:.3em 1.3em .4em}',
        '.ss-tools--studios{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-top:.5em}',
        '.ss-tools--studios::-webkit-scrollbar{display:none}',
        '.ss-tools--studios .ss-btn{flex-shrink:0;white-space:nowrap}',
        '.ss-modal__box{padding:1.4em .6em 1em;border-radius:2.4em}',
        '.ss-modal__title{font-size:1.5em}',
        '.ss-ask{width:46%;margin:0 2%;padding:.8em .3em}',
        '.ss-ask .ss-modal__photo{width:7.4em;height:7.4em}',
        '.ss-ask__name{font-size:1.05em}',
        '.ss-pick{width:4.1em;height:4.1em;margin:0 .3em}',
        '.ss-drum{width:14em;height:14em}',
        '}',

        'body.no--animation .ss-pane,body.no--animation .ss-modal,body.no--animation .ss-modal__box,body.no--animation .ss-hero__photo,body.no--animation .ss-bub,body.no--animation .ss-drum--win{animation:none}',
        'body.no--animation .ss-joke--open .ss-joke__end{transition:none}',
        '@media (prefers-reduced-motion:reduce){.ss-modal__box,.ss-hero__photo,.ss-bub{animation-name:ss-fade;animation-delay:0ms}.ss-drum--win{animation:none}.ss-card,.ss-comic,.ss-studio,.ss-pick,.ss-btn,.ss-smile .ss-face,.ss-joke--open .ss-joke__end{transition:none}}'
    ].join('\n');

    /* Обличчя сміхометра: 1 — не смішно, 5 — до сліз */
    function face(n, color) {
        n = Math.max(1, Math.min(5, Math.round(n)));
        var line = ' fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';
        var laugh = '<path d="M20 54h60a30 30 0 0 1-60 0Z" fill="' + INK + '"/><path d="M34 77a19 13 0 0 1 32 0 30 30 0 0 1-32 0Z" fill="' + TONGUE + '"/>';
        var inner = [
            '<path d="M25 42h16M59 42h16M34 68h32"' + line + '/>',
            '<circle cx="33" cy="42" r="6" fill="' + INK + '"/><circle cx="67" cy="42" r="6" fill="' + INK + '"/><path d="M34 69q14 2 30-7"' + line + '/>',
            '<circle cx="33" cy="42" r="6" fill="' + INK + '"/><circle cx="67" cy="42" r="6" fill="' + INK + '"/><path d="M29 60q21 21 42 0"' + line + '/>',
            '<path d="M23 42q9-12 18 0M59 42q9-12 18 0"' + line + '/>' + laugh,
            '<path d="M22 32l17 8-17 7M78 32l-17 8 17 7"' + line + '/>' + laugh + '<path d="M13 50q-12 16-3 22 10 2 11-9ZM87 50q12 16 3 22-10 2-11-9Z" fill="#4cc9ff" stroke="' + INK + '" stroke-width="4"/>'
        ][n - 1];
        return '<svg class="ss-face" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="' + (color || ['#a9d8ff', '#d5ec7d', '#ffd91a', '#ffc21f', '#ffa53c'][n - 1]) + '" stroke="' + INK + '" stroke-width="6"/>' + inner + '</svg>';
    }

    var ICONS = {
        cup: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.4A5 5 0 0 1 13 14.900V18h4v3H7v-3h4v-3.100A5 5 0 0 1 7.400 12H7a4 4 0 0 1-4-4V5h3V3Zm0 4H5v1a2 2 0 0 0 1 1.700V7Zm12 0v2.700A2 2 0 0 0 19 8V7h-1Z"/></svg>',
        heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.500S3 15 3 8.800A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9 2.300c0 6.200-9 11.700-9 11.700Z"/></svg>',
        open: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5L7 4.5Z"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2Zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"/></svg>',
        youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm6 4v6l5.2-3L10 9Z"/></svg>'
    };

    /* ------------------------------ helpers ------------------------------ */

    function apiKey() {
        return (Lampa.Storage.get(PLUGIN + '_yt_key', '') + '').trim();
    }

    /* Підказка, якщо ключа немає; не частіше ніж раз на 30 секунд, бо запитів на сторінці кілька */
    var keyHint = 0;
    function hintKey() {
        if (Date.now() - keyHint < 30000) return;
        keyHint = Date.now();
        Lampa.Noty.show(NO_KEY);
    }

    function readStore() {
        var s = Lampa.Storage.get(PLUGIN + '_cache', '{}');
        if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { s = {}; } }
        return s || {};
    }

    function cacheGet(key, maxAge) {
        var v = readStore()[key];
        if (!v) return null;
        if (maxAge && (!v.time || Date.now() - v.time > maxAge)) return null;
        return v.data;
    }

    function cacheSet(key, data) {
        var s = readStore();
        s[key] = { time: Date.now(), data: data };
        Lampa.Storage.set(PLUGIN + '_cache', s);
    }

    function ytUrl(method, params) {
        params.key = apiKey();
        if (!params.key) hintKey();
        var q = [];
        for (var k in params) q.push(k + '=' + encodeURIComponent(params[k]));
        return YT_API + method + '?' + q.join('&');
    }

    function tmdbUrl(path) {
        var url = path + (path.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + Lampa.TMDB.key() + '&language=' + Lampa.Storage.get('language', 'uk');
        return Lampa.TMDB.api(url);
    }

    /* Фото коміка: TMDB, потім власне з теки photos (поле photo — автор і ліцензія), потім аватар каналу */
    function comicPhoto(c, people, size) {
        return tmdbImg(people[c.tmdb], size) || (c.photo ? BASE + 'photos/' + c.id + '.jpg' : '') || logo(c.channel);
    }

    function tmdbImg(path, size) {
        if (!path) return '';
        size = size || 'w300';
        if (Lampa.TMDB.image) return Lampa.TMDB.image('t/p/' + size + path);
        return 'https://image.tmdb.org/t/p/' + size + path;
    }

    function esc(s) {
        return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    }

    function decode(s) {
        var t = document.createElement('textarea');
        t.innerHTML = s;
        return t.value;
    }

    function plural(n, one, few, many) {
        var m10 = n % 10, m100 = n % 100;
        if (m10 === 1 && m100 !== 11) return n + ' ' + one;
        if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return n + ' ' + few;
        return n + ' ' + many;
    }

    /* ------------------------------ рейтинг коміків ------------------------------
     * Спільні оцінки глядачів зберігає маленький сервер (папка server у репозиторії).
     * Надсилається лише комік, оцінка 1–5 і випадковий код пристрою.
     */
    var RATE_API = 'https://lampa-comic-rating.historylampic.workers.dev';
    var RATE_WORDS = ['Оберіть оцінку', 'Не моє', 'Слабко', 'Нормально', 'Смішно', 'До сліз'];
    var ratings = {}, ratingsTime = 0;

    function rateRequest(method, path, body, done, fail) {
        var x = new XMLHttpRequest();
        x.open(method, RATE_API + path, true);
        x.timeout = 8000;
        x.onload = function () {
            var data = null;
            try { data = JSON.parse(x.responseText); } catch (e) {}
            if (x.status === 200 && data) done(data);
            else fail(x.status);
        };
        x.onerror = x.ontimeout = function () { fail(0); };
        x.send(body ? JSON.stringify(body) : null);
    }

    function deviceId() {
        var id = Lampa.Storage.get(PLUGIN + '_device', '') + '';
        if (!/^[a-z0-9]{16,40}$/.test(id)) {
            id = '';
            while (id.length < 24) id += Math.random().toString(36).slice(2);
            id = id.slice(0, 24);
            Lampa.Storage.set(PLUGIN + '_device', id);
        }
        return id;
    }

    function myVotes() {
        var v = Lampa.Storage.get(PLUGIN + '_votes', '{}');
        if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = {}; } }
        return v || {};
    }

    function loadRatings(done) {
        if (Date.now() - ratingsTime < 50000) return done && done();
        rateRequest('GET', '/ratings', null, function (data) {
            ratings = data.ratings || {};
            ratingsTime = Date.now();
            paintRatings();
            if (done) done();
        }, function () { if (done) done(); });
    }

    function scoreText(n) { return n.toFixed(1).replace('.', ','); }

    function rateHtml(id) {
        var r = ratings[id];
        return r && r.count ? face(r.avg) + scoreText(r.avg) : '';
    }

    function scoreHtml(id) {
        var r = ratings[id], mine = myVotes()[id];
        var own = mine ? 'Ваша оцінка: ' + mine : '';
        if (!r || !r.count) return '<div class="ss-score__text">' + (own || 'Оцінок ще немає') + '</div>';
        return '<div class="ss-score__face">' + face(r.avg) + '</div><div class="ss-score__num">' + scoreText(r.avg) + '</div>' +
            '<div class="ss-score__text">' + plural(r.count, 'оцінка глядачів', 'оцінки глядачів', 'оцінок глядачів') + (own ? '<br>' + own : '') + '</div>';
    }

    /* Оновити всі видимі оцінки */
    function paintRatings() {
        $('.ss-votes').trigger('ss:paint');
        paintMine();
        $('[data-ss-rate]').each(function () { $(this).html(rateHtml(this.getAttribute('data-ss-rate'))); });
        $('[data-ss-score]').each(function () { $(this).html(scoreHtml(this.getAttribute('data-ss-score'))); });
        var votes = myVotes();
        $('[data-ss-vote]').each(function () { $(this).text(votes[this.getAttribute('data-ss-vote')] ? 'Змінити оцінку' : 'Оцінити коміка'); });
    }

    /* Вкладка «Голосування»: підпис під коміком і скільки вже оцінено */
    function paintMine() {
        var votes = myVotes(), done = COMICS.filter(function (c) { return votes[c.id]; }).length;
        $('[data-ss-mine]').each(function () {
            var n = votes[this.getAttribute('data-ss-mine')];
            $(this).text(n ? 'Ваш голос: ' + RATE_WORDS[n] : 'Натисніть і оцініть').closest('.ss-comic').toggleClass('ss-comic--voted', !!n);
        });
        $('.ss-voted').text(done === COMICS.length ? 'Ви оцінили всіх. Дякуємо!' : done ? 'Ви оцінили ' + done + ' з ' + COMICS.length : 'Оцініть коміків. Голоси видно всім');
    }

    /* Порядок за оцінкою: коміки з кількома голосами не обганяють тих, у кого їх багато */
    function rateWeight(id) {
        var r = ratings[id];
        return r && r.count ? (r.avg * r.count + 3.5 * 5) / (r.count + 5) : 0;
    }

    function still() {
        return $('body').hasClass('no--animation') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
    }

    /* Вікно поверх сторінки з власним керуванням з пульта */
    function openModal(id, html) {
        var from = Lampa.Controller.enabled().name;
        var el = $('<div class="ss-modal"><div class="ss-modal__box">' + html + '</div></div>');
        var m = { el: el, last: null, closed: false };
        m.find = function (s) { return el.find(s); };
        m.close = function () {
            if (m.closed) return;
            m.closed = true;
            el.remove();
            Lampa.Controller.toggle(from);
        };
        m.focus = function (target) {
            if (m.closed) return;
            m.last = target || m.last;
            Lampa.Controller.collectionSet(el);
            Lampa.Controller.collectionFocus(m.last && $.contains(el[0], m.last) ? m.last : false, el);
        };
        function go(dir) {
            return function () {
                if (Navigator.canmove(dir)) return Navigator.move(dir);
                /* Під крайнім обличчям порожньо: перейти до кнопок і назад */
                var inFoot = $(m.last).closest('.ss-modal__foot').length;
                if (dir === 'down' && !inFoot) m.focus(m.find('.ss-modal__foot .selector')[0]);
                if (dir === 'up' && inFoot && m.find('.ss-pick').length) m.focus(m.find('.ss-pick--on')[0] || m.find('.ss-pick')[2]);
            };
        }
        el.on('click', function (e) { if (e.target === el[0]) m.close(); });
        $('body').append(el);
        Lampa.Controller.add(PLUGIN + id, { toggle: function () { m.focus(); }, left: go('left'), right: go('right'), up: go('up'), down: go('down'), back: m.close });
        Lampa.Controller.toggle(PLUGIN + id);
        return m;
    }

    /* «ХА» розлітаються з центру вікна: що смішніше, то більше */
    function throwLaughs(box, count) {
        if (still() || !box[0].animate) return;
        for (var i = 0; i < count; i++) {
            var a = i * 2.4 + Math.random() * .5, r = 15 + Math.random() * 11, turn = Math.round(Math.random() * 70 - 35);
            var ha = $('<div class="ss-ha">ХА</div>').css('font-size', (1.6 + Math.random() * 2).toFixed(1) + 'em');
            box.append(ha);
            var end = 'translate(' + (Math.cos(a) * r * 14).toFixed(0) + 'px,' + (Math.sin(a) * r * 9).toFixed(0) + 'px) rotate(' + turn + 'deg)';
            ha[0].animate([{ opacity: 0, transform: 'scale(.5)', easing: EASE }, { opacity: 1, transform: end, offset: .45 }, { opacity: 1, transform: end, offset: .75 }, { opacity: 0, transform: end + ' scale(1.1)' }], { duration: 900, delay: i * 20 });
        }
    }

    /* opt.photo — портрет у вікні; opt.next — наступний комік у голосуванні підряд */
    function openRate(comic, opt) {
        opt = opt || {};
        var mine = myVotes()[comic.id] || 0, busy = false, opened = false;
        var photo = 'photo' in opt && (opt.photo || comic.calm);
        var m = openModal('_rate', (photo ? '<div class="ss-modal__photo"></div>' : '') + '<div class="ss-modal__title">' + esc(comic.name) + '</div><div class="ss-modal__sub">' + esc(opt.sub || 'Сміхометр') + '</div><div class="ss-faces"></div><div class="ss-modal__word"></div><div class="ss-modal__foot"></div>');

        function say(text, small) { m.find('.ss-modal__word').toggleClass('ss-modal__word--small', !!small).text(text); }

        if (photo) comicPicture(m.find('.ss-modal__photo'), comic, opt.photo);

        function step() {
            var open = !m.closed;
            m.close();
            if (open && opt.next) opt.next();
        }

        function paint(n) {
            m.find('.ss-pick').each(function (i) { $(this).toggleClass('ss-pick--on', i + 1 === n); });
            say(RATE_WORDS[n]);
        }

        function send(score) {
            if (busy) return;
            busy = true;
            paint(score);
            rateRequest('POST', '/rate', { comic: comic.id, device: deviceId(), score: score }, function (r) {
                var votes = myVotes();
                if (score) votes[comic.id] = score; else delete votes[comic.id];
                Lampa.Storage.set(PLUGIN + '_votes', votes);
                ratings[comic.id] = r;
                paintRatings();
                say(score ? 'Оцінку враховано' : 'Оцінку прибрано');
                if (score > 2) throwLaughs(m.find('.ss-modal__box'), [5, 10, 18][score - 3]);
                setTimeout(step, score > 2 && !still() ? 1350 : 900);
            }, function (code) {
                busy = false;
                paint(mine);
                say(code === 429 ? 'Забагато оцінок поспіль. Зачекайте хвилину' : 'Не вдалося надіслати. Перевірте інтернет і спробуйте ще раз', true);
            });
        }

        for (var n = 1; n <= 5; n++) (function (n) {
            m.find('.ss-faces').append($('<div class="ss-pick selector" aria-label="' + RATE_WORDS[n] + '">' + face(n) + '</div>')
                .on('hover:focus hover:hover', function () { m.last = this; if (!busy && opened) paint(n); })
                .on('hover:enter', function () { send(n); }));
        })(n);

        var foot = m.find('.ss-modal__foot');
        if (opt.next) foot.append(button('Пропустити', '', function () { if (!busy) step(); }));
        if (mine) foot.append(button('Прибрати оцінку', '', function () { send(0); }));
        foot.append(button('Закрити', '', m.close));
        foot.find('.selector').on('hover:focus', function () { m.last = this; if (!busy) paint(mine); });

        opened = Lampa.Storage.field('navigation_type') !== 'touch';
        m.focus(m.find('.ss-pick')[(mine || 3) - 1]);
        opened = true;
        if (Lampa.Storage.field('navigation_type') === 'touch') paint(mine); // на дотик нічого не підказуємо
    }

    /* Перший запуск: які фото коміків показувати. Далі це міняється в налаштуваннях */
    function askPhotos(people) {
        if (Lampa.Storage.get(PLUGIN + '_asked', '') || Lampa.Storage.get(PLUGIN + '_funny', '') !== '') return;
        var comic = COMICS.filter(function (c) { return c.id === 'koshovyi'; })[0], src = comicPhoto(comic, people);
        if (!src) return;
        Lampa.Storage.set(PLUGIN + '_asked', '1');
        var m = openModal('_ask', '<div class="ss-modal__title">Які фото коміків показувати?</div><div class="ss-asks"></div><div class="ss-modal__sub">Змінити можна в налаштуваннях: «Студії гумору»</div>');

        function option(title, value) {
            var el = $('<div class="ss-ask selector"><div class="ss-modal__photo"></div><div class="ss-ask__name">' + title + '</div></div>');
            var box = el.find('.ss-modal__photo'), img = $('<img alt="">');
            function plain() { img.attr('style', '').css('object-position', comic.crop || '').attr('src', src); }
            box.append(img);
            if (value) placeFace(img, comic, false, plain, true); else plain();
            m.find('.ss-asks').append(el.on('hover:focus', function () { m.last = el[0]; }).on('hover:enter', function () {
                Lampa.Storage.set(PLUGIN + '_funny', value);
                m.close();
                redrawPhotos();
            }));
        }
        option('Смішні', true);
        option('Звичайні', false);
        m.focus(m.find('.ss-ask')[0]);
    }

    /* «Підтримати автора»: QR-код monobank; на телефоні ще й кнопка, бо власний екран не відскануєш */
    var SUPPORT_URL = 'https://send.monobank.ua/7svuxTzQsS';

    /* Код вбудовано, щоб не залежати від завантаження картинки. Рядки — біти 29×29 у hex.
     * Змінюєте SUPPORT_URL — згенеруйте код наново */
    var SUPPORT_QR = '1fcc337f 104d0041 1750535d 17520a5d 175ae65d 105af541 1fd5557f 1a8200 17cf7e7c 1e293fd1 1a5f3850 53443fa 1d503e0c 13b0d3f1 156f94c 63ea022 ad5780c 1a8133f5 14ed2c74 132a4272 166819f7 13d11f 1fceeb5c 1053b711 175e79f6 1755b30f 175463fe 1047216a 1fd45adc'.split(' ');

    function qrCode(rows, label) {
        var n = rows.length, d = '';
        rows.forEach(function (hex, y) {
            var bits = parseInt(hex, 16).toString(2);
            while (bits.length < n) bits = '0' + bits;
            bits.replace(/1+/g, function (run, x) { d += 'M' + x + ' ' + y + 'h' + run.length + 'v1h-' + run.length + 'z'; return run; });
        });
        var line = ' fill="#fff" stroke="#000" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"';
        return '<svg viewBox="0 0 600 640" role="img" aria-label="' + label + '">' +
            '<g' + line + '><path d="M150 90Q178 8 192 12Q212 20 240 90M192 12L186 90M330 90Q420 34 436 46Q444 56 440 90M436 46L412 90"/>' +
            '<rect x="45" y="85" width="510" height="520" rx="75"/>' +
            '<path d="M58 190Q10 160 24 118Q44 64 92 70Q118 78 108 102Q120 122 98 138Q96 160 68 166Q70 184 58 190ZM108 102Q100 94 90 98M98 138Q92 126 82 128"/>' +
            '<path d="M526 616Q578 606 584 562Q580 520 548 522Q540 526 542 536Q522 526 506 542Q498 554 508 564Q494 582 506 596Q516 604 526 602ZM508 564Q516 574 526 570M526 602Q536 600 538 594"/></g>' +
            '<path transform="translate(110 155) scale(' + (380 / n) + ')" shape-rendering="crispEdges" d="' + d + '"/></svg>';
    }

    /* Вікно з QR-кодом; на телефоні ще й кнопка, бо власний екран не відскануєш */
    function openQr(o) {
        var touch = Lampa.Storage.field('navigation_type') === 'touch' || Lampa.Platform.screen('mobile');
        var m = openModal(o.id, '<div class="ss-modal__title">' + o.title + '</div><div class="ss-modal__sub">' + (touch ? o.touch : o.tv) +
            '</div><div class="ss-qr">' + qrCode(o.qr, 'QR-код: ' + o.title) + '</div><div class="ss-link">' + o.url.replace('https://', '').replace(/\/$/, '') + '</div><div class="ss-modal__foot"></div>');
        var foot = m.find('.ss-modal__foot');
        if (touch) foot.append(button(o.open, '', function () {
            if (Lampa.Platform.is('android') && Lampa.Android && Lampa.Android.openBrowser) Lampa.Android.openBrowser(o.url);
            else window.open(o.url, '_blank');
        }).addClass('ss-btn--main'));
        foot.append(button('Закрити', '', m.close));
        m.find('.ss-btn').on('hover:focus', function () { m.last = this; });
        m.focus(m.find('.ss-btn')[0]);
    }

    function openSupport() {
        openQr({ id: '_support', title: 'Підтримати автора', url: SUPPORT_URL, qr: SUPPORT_QR, open: 'Відкрити monobank',
            tv: 'Подобається плагін? Наведіть камеру телефона на код', touch: 'Подобається плагін? Можна віддячити через monobank' });
    }

    /* Чого барабан не пропонує: випуски пам'яті, збори, трагічні новини */
    var SAD = /пам.?ят|памят|загин|загиб|помер|умер|жалоб|скорбот|похорон|траг[іе]д|некролог/i;

    /* Анекдоти для головної: [початок, кінцівка] */
    var JOKES = [
        ['Чому кіт дивиться футбол стоячи на телевізорі?', 'Бо звідти найкраще видно, як ви нервуєте.'],
        ['Купив розумний годинник.', 'Тепер нас у родині двоє розумних, і обидва сідаємо до обіду.'],
        ['Записався в спортзал на рік.', 'Дорога вийшла екскурсія.'],
        ['Дружина сказала: «Обери: я або рибалка».', 'Сиджу на березі, думаю. Клює.'],
        ['Бабусю, я не голодний!', 'Добре, тоді тільки перше, друге, третє й пиріжки в дорогу.'],
        ['Лікарю, я все забуваю!', 'І давно це у вас? — Що саме?'],
        ['Почав вставати о п\'ятій ранку.', 'Холодильник сам себе не перевірить.'],
        ['Сусід учиться грати на трубі.', 'Увесь під\'їзд теж учиться: терпіння.'],
        ['Мамо, я одружуюся!', 'Добре, синку. Шапку вдягни.'],
        ['Навігатор сказав: «Ви приїхали».', 'Теща з вікна підтвердила.'],
        ['Сів на дієту.', 'Дієта не витримала.'],
        ['Кум обіцяв зайти на п\'ять хвилин.', 'Уже третій день шукає взуття.'],
        ['Чому програміст не любить природу?', 'Там забагато жуків і нема кому їх виправляти.'],
        ['Купив книжку «Як перестати відкладати справи».', 'Почну читати з понеділка.'],
        ['Тату, а що таке лінь?', 'Синку, спитай у мами, мені далеко повертатися.'],
        ['Дитина прибрала в кімнаті без нагадувань.', 'Батьки тихо перевіряють, чи вціліла ваза.'],
        ['Зварив борщ за рецептом з інтернету.', 'Бабуся подивилася й подзвонила в інтернет.'],
        ['Чому бухгалтер спить спокійно?', 'Бо рахує не овець, а чужі гроші.'],
        ['Подарував дружині абонемент у спортзал.', 'Тепер сам там і живу.'],
        ['Кіт приніс мишу й поклав біля ноутбука.', 'Каже: тримай, твоя ж не працює.'],
        ['На співбесіді спитали про мою слабкість.', 'Кажу: чесність. — Це не слабкість. — А мені байдуже, що ви думаєте.'],
        ['Вирішив заощаджувати й перестав пити каву в кав\'ярнях.', 'Тепер п\'ю там чай.'],
        ['Чому рибалка не вміє показувати маленьке?', 'Руки ближче не сходяться.'],
        ['Купили квартиру з видом на море.', 'Море намальоване, зате квартира в кредит справжня.'],
        ['Учителька питає: «Чому запізнився?»', 'Бо ви почали без мене.'],
        ['Робот-пилосос утік з дому.', 'Залишив записку: «Шкарпетки прибирайте самі».'],
        ['Дід уперше поговорив з розумною колонкою.', 'Тепер колонка знає, як було за його часів.'],
        ['Сказав дружині, що вона погано паркується.', 'Тепер ходжу пішки. Паркується чудово.'],
        ['Кум, ти чого такий сумний?', 'Знайшов у зимовій куртці двісті гривень. — То радій! — Куртка дружини.'],
        ['Дочекався тиші в домі.', 'Пішов перевіряти, що діти зламали.'],
        ['Пес пройшов курси слухняності.', 'Тепер я сідаю за першою командою.'],
        ['Чому сир у холодильнику найсміливіший?', 'Уночі залишається з татом сам на сам.'],
        ['Запитав в екстрасенса, що мене чекає.', 'Каже: рахунок.'],
        ['Вивчив англійську за місяць.', 'Англійці поки не знають.'],
        ['Бабуся завела сторінку в інтернеті.', 'Уже нагодувала три тисячі підписників.'],
        ['Збирав шафу за інструкцією.', 'Вийшов чудовий стіл.']
    ];

    var audio = null;

    /* «Ба-дум-тсс»: два удари й тарілка. Звук синтезується, файлів не потрібно */
    function rimshot() {
        try {
            var Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            audio = audio || new Ctx();
            if (audio.resume) audio.resume();
            var t = audio.currentTime + .03;
            [[0, 190], [.17, 130]].forEach(function (d) {
                var o = audio.createOscillator(), g = audio.createGain();
                o.frequency.setValueAtTime(d[1], t + d[0]);
                o.frequency.exponentialRampToValueAtTime(d[1] / 2.4, t + d[0] + .13);
                g.gain.setValueAtTime(.4, t + d[0]);
                g.gain.exponentialRampToValueAtTime(.001, t + d[0] + .16);
                o.connect(g); g.connect(audio.destination);
                o.start(t + d[0]); o.stop(t + d[0] + .18);
            });
            var len = Math.floor(audio.sampleRate * .7), buf = audio.createBuffer(1, len, audio.sampleRate), data = buf.getChannelData(0);
            for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
            var n = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain();
            n.buffer = buf; f.type = 'highpass'; f.frequency.value = 6000; v.gain.value = .22;
            n.connect(f); f.connect(v); v.connect(audio.destination);
            n.start(t + .42);
        } catch (e) {}
    }

    /* Смуга «Анекдот»: перше натискання відкриває кінцівку, друге дає новий жарт */
    function jokeBand() {
        var order = JOKES.map(function (j) { return { j: j, w: Math.random() }; }).sort(function (a, b) { return a.w - b.w; });
        var at = 0, open = false;
        var el = $('<div class="ss-joke selector"><div class="ss-joke__face"></div><div class="ss-joke__text"><div class="ss-joke__start"></div><div class="ss-joke__end"></div></div><div class="ss-joke__more"></div></div>');

        function paint() {
            var j = order[at].j;
            el.toggleClass('ss-joke--open', open);
            el.find('.ss-joke__face').html(face(open ? 5 : 3, '#ffd91a'));
            el.find('.ss-joke__start').text(j[0]);
            el.find('.ss-joke__end').text(j[1]);
            el.find('.ss-joke__more').text(open ? 'Ще анекдот' : 'І що далі?');
        }
        paint();
        return el.on('hover:enter', function () {
            open = !open;
            if (!open) at = (at + 1) % order.length;
            else rimshot();
            paint();
            if (open) throwLaughs(el.find('.ss-joke__face'), 7);
        });
    }

    /* «Розсміши мене»: барабан коміків зупиняється на випадковому відео */
    function openLaugh(people) {
        var m = openModal('_laugh', '<div class="ss-modal__title">Розсміши мене</div><div class="ss-drum"><img alt=""></div><div class="ss-modal__word"></div><div class="ss-modal__foot"></div>');
        var net = new Lampa.Reguest(), run = 0, prev = null;

        var pool = COMICS.filter(function (c) { return !c.late; }).map(function (c) {
            var ids = c.channel ? ['UU' + c.channel.slice(2)] : [];
            c.shows.map(resolveItem).forEach(function (r) { if (r) ids = ids.concat(itemPlaylists(r.it)); });
            return { c: c, ids: ids, img: comicPhoto(c, people) };
        }).filter(function (x) { return x.ids.length && (x.img || x.c.calm); });

        function any(list) { return list[Math.floor(Math.random() * list.length)]; }
        function foot(buttons) {
            m.find('.ss-modal__foot').empty().append(buttons);
            buttons.forEach(function (b) { b.on('hover:focus', function () { m.last = b[0]; }); });
            m.focus(buttons[0][0]);
        }
        function say(text, small) { m.find('.ss-modal__word').toggleClass('ss-modal__word--small', !!small).text(text); }

        function find(tries, id, done) {
            var x = any(pool);
            if (x.c === prev && pool.length > 1) return find(tries, id, done);
            fetchPlaylist(net, any(x.ids), '', 50, function (videos) {
                videos = videos.filter(function (v) { return !SAD.test(v.title); });
                if (videos.length) return done({ x: x, videos: videos, i: Math.floor(Math.random() * videos.length) });
                if (tries > 1) find(tries - 1, id, done); else done(null);
            }, function () { if (tries > 1) find(tries - 1, id, done); else done(null); });
        }

        function show(img, x) {
            function plain() { img.attr('style', '').attr('src', x.img); }
            placeFace(img, x.c, false, plain);
        }
        function spin() {
            var id = ++run, steps = still() ? [] : [70, 70, 75, 80, 90, 100, 120, 150, 190, 240, 300], k = 0, stopped = false, got;
            var img = m.find('.ss-drum').removeClass('ss-drum--win').find('img');
            say('Шукаю, хто насмішить');
            foot([button('Закрити', '', m.close)]);

            function alive() { return !m.closed && id === run; }
            function finish() {
                if (!alive() || !stopped || got === undefined) return;
                if (!got) {
                    say('Відео не знайшлося. Перевірте інтернет і спробуйте ще раз', true);
                    return foot([button('Крутити ще', '', spin), button('Закрити', '', m.close)]);
                }
                prev = got.x.c;
                show(img, got.x);
                m.find('.ss-drum').addClass('ss-drum--win');
                say(got.x.c.name);
                m.find('.ss-modal__word').append($('<div class="ss-modal__sub"></div>').text(got.videos[got.i].title));
                foot([
                    button('Дивитися', ICONS.open, function () { m.close(); playVideo(got.videos, got.i); }).addClass('ss-btn--main'),
                    button('Крутити ще', '', spin),
                    button('Закрити', '', m.close)
                ]);
            }
            (function tick() {
                if (!alive()) return;
                show(img, pool[(k * 7 + id) % pool.length]);
                if (k >= steps.length) {
                    if (got === undefined && !still()) return setTimeout(tick, 300, k++); // відео ще вантажиться
                    stopped = true;
                    return finish();
                }
                setTimeout(tick, steps[k++]);
            })();
            find(3, id, function (res) { got = res; finish(); });
        }
        if (pool.length) spin(); else m.close();
    }

    /* ------------------------------ відтворення ------------------------------
     * smarttube — застосунок SmartTube на Android (типово); на інших пристроях діє плеєр Lampa
     * lampa   — рідний плеєр Lampa (він сам уміє програвати посилання YouTube)
     * android — застосунок YouTube на Android; на інших пристроях діє плеєр Lampa
     */
    function videoItem(v) {
        var item = {
            title: v.title,
            url: 'https://www.youtube.com/watch?v=' + v.id,
            youtube: true,
            thumbnail: v.img,
            icon: '<img class="size-youtube" src="' + esc(v.img) + '" />',
            template: 'selectbox_icon'
        };
        item.ss_id = v.id;
        var line = progress(v.id);
        if (line) item.timeline = line;
        return item;
    }

    /* Де зупинилися: веде сам плеєр Lampa — percent, time, duration */
    function progress(id) {
        return Lampa.Timeline && Lampa.Utils && Lampa.Utils.hash ? Lampa.Timeline.view(Lampa.Utils.hash(PLUGIN + id)) : null;
    }

    function finished(id) { return ((progress(id) || {}).percent || 0) >= 90; }

    /* Смужка переглянутого на картках відео */
    function paintProgress() {
        $('[data-ss-progress]').each(function () {
            var p = (progress(this.getAttribute('data-ss-progress')) || {}).percent || 0;
            this.style.display = p > 1 ? '' : 'none';
            this.firstChild.style.width = Math.min(p, 100) + '%';
        });
    }

    /* ------------------------------ «Продовжити перегляд» ------------------------------
     * Лише на цьому пристрої. Запис: k — плейлист (один запис на серіал) або саме відео,
     * t — назва серіалу, l — поточне відео та кілька наступних.
     */
    var HISTORY_MAX = 12, HISTORY_NEXT = 15;
    var playing = null;

    function history() {
        var h = Lampa.Storage.get(PLUGIN + '_history', '[]');
        return h && h.length ? h : [];
    }

    function forget(key) {
        Lampa.Storage.set(PLUGIN + '_history', history().filter(function (x) { return x.k !== key; }));
    }

    function remember(id) {
        if (!playing || !id) return;
        var i = playing.videos.map(function (v) { return v.id; }).indexOf(id);
        if (i < 0) return;
        var key = playing.key || id;
        var list = playing.videos.slice(i, playing.key ? i + 1 + HISTORY_NEXT : i + 1).map(function (v) {
            return { id: v.id, title: v.title, img: v.img, date: v.date };
        });
        var rest = history().filter(function (x) { return x.k !== key && x.l[0].id !== id; });
        rest.unshift({ k: key, t: playing.title || '', l: list });
        Lampa.Storage.set(PLUGIN + '_history', rest.slice(0, HISTORY_MAX));
    }

    /* Додивилися серію — пропонуємо наступну; наступної немає — запис зникає з ряду */
    function unfinished() {
        return history().map(function (x) {
            for (var i = 0; i < x.l.length; i++) if (!finished(x.l[i].id)) return { rec: x, i: i };
            return null;
        }).filter(Boolean);
    }

    function followPlayer() {
        if (!Lampa.Player.listener) return;
        var seen = function (data) { if (data && data.ss_id) remember(data.ss_id); };
        Lampa.Player.listener.follow('start', seen);
        Lampa.Player.listener.follow('external', seen);
        /* Плеєр зберігає час під час закриття, тому перемальовуємо трохи згодом */
        Lampa.Player.listener.follow('destroy', function () { setTimeout(paintHistory, 100); });
    }

    function paintHistory() {
        paintProgress();
        $('.ss-history').trigger('ss:paint');
    }

    function askForget(rec) {
        var m = openModal('_forget', '<div class="ss-modal__title">Прибрати з ряду?</div><div class="ss-modal__sub">' + esc(rec.t || rec.l[0].title) + '</div><div class="ss-modal__foot"></div>');
        m.find('.ss-modal__foot').append(
            button('Прибрати', '', function () { forget(rec.k); m.close(); paintHistory(); }).addClass('ss-btn--main'),
            button('Залишити', '', m.close)
        );
        m.find('.ss-btn').on('hover:focus', function () { m.last = this; });
        m.focus(m.find('.ss-btn')[0]);
    }

    /* SMARTTUBE */
    function playerMode() {
        var mode = Lampa.Storage.get(PLUGIN + '_player', 'smarttube');
        return Lampa.Platform.is('android') ? mode : 'lampa';
    }

    /* Застосунок Lampa передає системі посилання intent://, у якому названо пакет, тому вікна вибору
     * немає і YouTube вимикати не треба. Відкриваємо через прихований iframe: якщо версія Lampa
     * таких посилань не знає, помилка лишиться в ньому і не зачепить сторінку */
    function openSmartTube(id) {
        var pkg = Lampa.Storage.get(PLUGIN + '_smarttube', 'stable') === 'beta' ? 'org.smarttube.beta' : 'org.smarttube.stable';
        var back = Lampa.Storage.get(PLUGIN + '_smarttube_back', true);
        var el = document.createElement('iframe'), began = Date.now(), left = false;
        function gone() { if (document.hidden) left = true; }

        el.style.display = 'none';
        document.addEventListener('visibilitychange', gone);
        el.src = 'intent://www.youtube.com/watch?v=' + encodeURIComponent(id) + '#Intent;scheme=https;action=android.intent.action.VIEW;package=' + pkg +
            (back === false || back === 'false' ? '' : ';S.finish_on_ended=true') + ';end';
        document.body.appendChild(el);

        /* Lampa не повідомляє про невдалий запуск. Поки відкрито інший застосунок, таймери стоять,
         * тож якщо спрацювало вчасно і сторінку не ховали — SmartTube не відкрився */
        setTimeout(function () {
            document.removeEventListener('visibilitychange', gone);
            if (el.parentNode) el.parentNode.removeChild(el);
            if (!left && !document.hidden && Date.now() - began < 5000) {
                Lampa.Noty.show('SmartTube не відкрився. Перевірте, чи його встановлено, яку версію вибрано в налаштуваннях плагіна, та оновіть Lampa');
            }
        }, 4000);
    }

    /* from — { key: плейлист, title: назва серіалу }; без нього кожне відео запам'ятовується окремо */
    function playVideo(videos, i, from) {
        playing = { videos: videos, key: from && from.key, title: from && from.title };
        var mode = playerMode();

        if (mode === 'smarttube') {
            remember(videos[i].id);
            paintHistory();
            return openSmartTube(videos[i].id);
        }

        if (mode === 'android' && Lampa.Android && Lampa.Android.openYoutube) {
            remember(videos[i].id);
            paintHistory();
            return Lampa.Android.openYoutube(videos[i].id);
        }

        var list = videos.map(videoItem);
        Lampa.Player.play(list[i]);
        Lampa.Player.playlist(list);
    }

    function videoIds(playlist) {
        return /^ids:/.test(playlist) ? playlist.slice(4).split(',') : null;
    }

    function itemPlaylists(it) {
        if (it.p) return [it.p];
        if (it.s) return it.s.map(function (x) { return x[1]; });
        return [];
    }

    /* ------------------------------ дані ------------------------------ */

    /* Обкладинки й кількість відео для плейлистів (пакетами по 50) */
    var metaMem = null;

    function loadMeta(ids, done) {
        if (!metaMem) metaMem = cacheGet('meta3', CACHE_META) || {};
        ids.forEach(function (id) { // перелік відео: обкладинка першого, запит не потрібен
            var list = videoIds(id);
            if (list) metaMem[id] = { img: 'https://i.ytimg.com/vi/' + list[0] + '/sddefault.jpg', count: list.length };
        });
        var need = ids.filter(function (id) { return !metaMem[id]; });
        if (!need.length) return done(metaMem);

        var chunks = [];
        for (var i = 0; i < need.length; i += 50) chunks.push(need.slice(i, i + 50));
        var left = chunks.length;

        chunks.forEach(function (chunk) {
            new Lampa.Reguest().silent(ytUrl('playlists', { part: 'snippet,contentDetails', id: chunk.join(','), maxResults: 50 }), function (json) {
                (json.items || []).forEach(function (p) {
                    var th = p.snippet.thumbnails || {};
                    metaMem[p.id] = {
                        img: (th.standard || th.high || th.medium || th['default'] || {}).url || '',
                        count: p.contentDetails.itemCount || 0,
                        channel: p.snippet.channelId || '',
                        channelTitle: decode(p.snippet.channelTitle || '')
                    };
                });
                chunk.forEach(function (id) { if (!metaMem[id]) metaMem[id] = { img: '', count: 0 }; });
                if (--left === 0) { cacheSet('meta3', metaMem); done(metaMem); }
            }, function () {
                if (--left === 0) done(metaMem);
            });
        });
    }

    /* Логотипи: аватарки офіційних каналів, вантажаться з YouTube */
    var logoMem = null;

    function studioChannel(st) {
        return st.news ? 'UC' + st.news.slice(2) : '';
    }

    function logo(channel) {
        return (logoMem && logoMem[channel]) || '';
    }

    function loadLogos(meta, done) {
        if (!logoMem) logoMem = cacheGet('logos2', CACHE_META * 7) || {};
        var need = [];
        var want = function (id) { if (id && !logoMem[id] && need.indexOf(id) < 0) need.push(id); };
        STUDIOS.forEach(function (st) { want(studioChannel(st)); });
        for (var k in meta) want(meta[k].channel);
        need = need.filter(function (id) { return !(id in logoMem); });
        if (!need.length) return done();
        var chunk = need.slice(0, 50);

        new Lampa.Reguest().silent(ytUrl('channels', { part: 'snippet', id: chunk.join(','), maxResults: 50 }), function (json) {
            (json.items || []).forEach(function (c) {
                var th = c.snippet.thumbnails || {};
                logoMem[c.id] = (th.high || th.medium || th['default'] || {}).url || '';
            });
            chunk.forEach(function (id) { if (!logoMem[id]) logoMem[id] = ''; });
            cacheSet('logos2', logoMem);
            if (need.length > 50) loadLogos(meta, done);
            else done();
        }, function () { done(); });
    }

    function loadAll(ids, done) {
        loadMeta(ids, function (meta) { loadLogos(meta, function () { done(meta); }); });
    }

    function parseVideos(json) {
        return (json.items || []).map(function (v) {
            var s = v.snippet || {};
            var th = s.thumbnails || {};
            return {
                id: s.resourceId && s.resourceId.videoId,
                title: decode(s.title || ''),
                ts: s.publishedAt || '',
                date: (s.publishedAt || '').slice(0, 10).split('-').reverse().join('.'),
                img: (th.standard || th.high || th.medium || {}).url || ''
            };
        }).filter(function (v) {
            return v.id && v.img && v.title !== 'Private video' && v.title !== 'Deleted video';
        });
    }

    function fetchPlaylist(net, playlist, token, limit, done, fail) {
        var list = videoIds(playlist);
        if (list) return net.silent(ytUrl('videos', { part: 'snippet', id: list.join(','), maxResults: 50 }), function (json) {
            (json.items || []).forEach(function (v) { v.snippet.resourceId = { videoId: v.id }; });
            done(parseVideos(json), '');
        }, function () { fail(apiKey() ? 'Не вдалося завантажити відео' : NO_KEY); });
        var p = { part: 'snippet', playlistId: playlist, maxResults: limit };
        if (token) p.pageToken = token;
        net.silent(ytUrl('playlistItems', p), function (json) {
            var next = json.nextPageToken || '';
            var videos = parseVideos(json).filter(function (v) { return !/#shorts?\b/i.test(v.title); });
            if (!videos.length) return done([], next);
            removeShorts(net, videos, function (clean) { done(clean, next); });
        }, function () { fail(apiKey() ? 'Не вдалося завантажити відео' : NO_KEY); });
    }

    /* Прибрати Shorts: вертикальні відео, ролики до 60 с, позначка #shorts в описі */
    function isoSeconds(iso) {
        var m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || '');
        return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
    }

    function removeShorts(net, videos, done, onlyPlayable) {
        net.silent(ytUrl('videos', { part: 'contentDetails,player,snippet,status', id: videos.map(function (v) { return v.id; }).join(','), maxHeight: 360, maxResults: 50 }), function (json) {
            var info = {};
            (json.items || []).forEach(function (it) { info[it.id] = it; });
            done(videos.filter(function (v) {
                var it = info[v.id];
                if (!it) return false; // приватні / видалені
                var sec = isoSeconds(it.contentDetails && it.contentDetails.duration);
                var pl = it.player || {};
                var vertical = pl.embedWidth && pl.embedHeight && +pl.embedWidth < +pl.embedHeight;
                var tagged = /#shorts?\b/i.test((it.snippet && it.snippet.description) || '');
                if (vertical || tagged) return false;
                if (sec && sec <= 60) return false;
                if (onlyPlayable && it.status && it.status.embeddable === false) return false; // автор заборонив вбудовування
                if (sec) v.duration = sec;
                return true;
            }));
        }, function () { done(videos); });
    }

    function tmdbSearch(it, done) {
        var q = it.q, m = it.m, y = it.y;
        var key = 'tm_' + m + '_' + q + (y || '');
        var c = cacheGet(key, CACHE_META * 7);
        if (c) return done(c);
        new Lampa.Reguest().silent(tmdbUrl('search/' + m + '?query=' + encodeURIComponent(q) + (y ? (m === 'tv' ? '&first_air_date_year=' : '&year=') + y : '')), function (json) {
            var r = json.results && json.results[0];
            if (r) cacheSet(key, r);
            done(r || null);
        }, function () { done(null); });
    }

    /* Фото коміків: одним записом у кеш */
    function loadPeople(done) {
        var mem = cacheGet('people', CACHE_META * 7) || {};
        var need = COMICS.filter(function (c) { return c.tmdb && !(c.tmdb in mem); });
        var left = need.length;
        if (!left) return done(mem);
        var end = function () { if (--left === 0) { cacheSet('people', mem); done(mem); } };
        need.forEach(function (c) {
            new Lampa.Reguest().silent(tmdbUrl('person/' + c.tmdb), function (r) { mem[c.tmdb] = r.profile_path || ''; end(); }, end);
        });
    }

    /* Телешоу, які в TMDB не мають жанру (Ліга Сміху, Хто зверху?, Танці з зірками, Я люблю Україну…) */
    var TV_SHOWS = [329708, 54941, 238169, 238160, 342571, 342679, 342828, 345871];

    /* Фільми та серіали, де знімався комік (без документальних, новин і хроніки) */
    function loadCredits(comic, done) {
        var key = 'cr_' + comic.tmdb, c = cacheGet(key, CACHE_META * 7);
        if (c) return done(c);
        new Lampa.Reguest().silent(tmdbUrl('person/' + comic.tmdb + '/combined_credits'), function (json) {
            var seen = {}, out = { movie: [], tv: [], show: [] };
            (json.cast || []).forEach(function (r) {
                var g = r.genre_ids || [], id = r.media_type + r.id;
                if (seen[id] || g.indexOf(99) >= 0 || g.indexOf(10763) >= 0) return;
                var himself = /self|himself|herself|archive|сам[ау]? себе/i.test(r.character || '');
                if (r.media_type === 'movie' && himself) return;
                seen[id] = 1;
                var show = r.media_type === 'tv' && (himself || TV_SHOWS.indexOf(r.id) >= 0 || g.indexOf(10764) >= 0 || g.indexOf(10767) >= 0);
                var card = { v: r.vote_count || 0 };
                ['id', 'title', 'name', 'original_title', 'original_name', 'original_language', 'poster_path', 'backdrop_path', 'release_date', 'first_air_date', 'vote_average'].forEach(function (k) { if (r[k]) card[k] = r[k]; });
                out[r.media_type === 'movie' ? 'movie' : show ? 'show' : 'tv'].push(card);
            });
            for (var k in out) {
                out[k].sort(function (a, b) { return (b.poster_path ? 1 : 0) - (a.poster_path ? 1 : 0) || b.v - a.v; });
                out[k] = out[k].slice(0, 30);
            }
            cacheSet(key, out);
            done(out);
        }, function () { done({ movie: [], tv: [], show: [] }); });
    }

    /* ------------------------------ пошук по всьому YouTube ------------------------------
     * Один запит search.list коштує 100 одиниць квоти, тому пошук іде лише за командою
     * користувача, а результати зберігаються на добу (останні 12 запитів).
     */
    var KINDS = [
        { id: 'all', title: 'Усе', add: '', types: 'video,playlist,channel' },
        { id: 'series', title: 'Серіали', add: ' серіал всі серії', types: 'video,playlist', min: 600 },
        { id: 'movie', title: 'Фільми', add: ' фільм повністю', types: 'video', min: 2400 },
        { id: 'show', title: 'Шоу та випуски', add: ' шоу повний випуск', types: 'video,playlist', min: 600 }
    ];

    function searchStore() {
        var s = Lampa.Storage.get(PLUGIN + '_search', '[]');
        if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { s = []; } }
        return Array.isArray(s) ? s : [];
    }

    function searchYoutube(net, query, kind, token, done, fail) {
        var key = kind.id + '|' + query.toLowerCase() + '|' + token;
        var hit = searchStore().filter(function (x) { return x.key === key && Date.now() - x.time < CACHE_META; })[0];
        if (hit) return done(hit.data);

        var p = { part: 'snippet', q: query + kind.add, type: kind.types, maxResults: 50, relevanceLanguage: 'uk', regionCode: 'UA' };
        if (kind.types === 'video') { p.videoDuration = 'long'; p.videoEmbeddable = 'true'; }
        if (token) p.pageToken = token;

        net.silent(ytUrl('search', p), function (json) {
            var out = { channels: [], playlists: [], videos: [], next: json.nextPageToken || '' };
            (json.items || []).forEach(function (r) {
                var s = r.snippet || {}, th = s.thumbnails || {}, id = r.id || {};
                var o = {
                    id: id.videoId || id.playlistId || id.channelId,
                    title: decode(s.title || ''),
                    channel: s.channelId || '',
                    channelTitle: decode(s.channelTitle || ''),
                    date: (s.publishedAt || '').slice(0, 10).split('-').reverse().join('.'),
                    img: (th.high || th.medium || th['default'] || {}).url || ''
                };
                if (!o.id) return;
                if (id.videoId) { if (!/#shorts?\b/i.test(o.title)) out.videos.push(o); }
                else if (id.playlistId) out.playlists.push(o);
                else out.channels.push(o);
            });
            var finish = function (videos) {
                out.videos = videos.filter(function (v) { return !kind.min || !v.duration || v.duration >= kind.min; });
                var store = searchStore().filter(function (x) { return x.key !== key; });
                store.unshift({ key: key, time: Date.now(), data: out });
                Lampa.Storage.set(PLUGIN + '_search', store.slice(0, 12));
                done(out);
            };
            if (out.videos.length) removeShorts(net, out.videos, finish, playerMode() === 'lampa');
            else finish([]);
        }, function (xhr) {
            var code = xhr && xhr.status;
            fail(!apiKey() ? NO_KEY : code === 403 || code === 429
                ? 'Денний ліміт пошуку YouTube вичерпано. Спробуйте завтра або вкажіть власний ключ у налаштуваннях плагіна.'
                : 'Не вдалося виконати пошук. Перевірте з\'єднання.');
        });
    }

    function openSearch(query, kind) {
        Lampa.Activity.push({ url: '', title: 'YouTube: ' + query, component: PLUGIN + '_search', query: query, kind: kind || 'all', page: 1 });
    }

    function askSearch() {
        var from = Lampa.Controller.enabled().name;
        Lampa.Input.edit({ title: 'Пошук на YouTube', value: '', free: true, nosave: true, nomic: true, confirmOnly: true, onCancel: function () { Lampa.Controller.toggle(from); } }, function (text) {
            Lampa.Controller.toggle(from);
            text = (text || '').trim();
            if (text) openSearch(text);
        });
    }

    function clock(sec) {
        var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
        return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function companyIds(name, done) {
        var c = cacheGet('co_' + name);
        if (c !== null && c !== undefined) return done(c);
        new Lampa.Reguest().silent(tmdbUrl('search/company?query=' + encodeURIComponent(name)), function (json) {
            var ids = (json.results || []).slice(0, 3).map(function (x) { return x.id; }).join('|');
            cacheSet('co_' + name, ids);
            done(ids);
        }, function () { done(''); });
    }

    function companyDiscoverUrl(ids, t) {
        var u = 'discover/' + t.method + '?with_companies=' + ids + '&sort_by=popularity.desc';
        if (t.genre) u += '&with_genres=' + t.genre;
        if (t.nogenre) u += '&without_genres=' + t.nogenre;
        return u;
    }

    /* ------------------------------ картки ------------------------------ */

    /* Налаштування «Смішні фото коміків» */
    function funny() {
        var v = Lampa.Storage.field(PLUGIN + '_funny');
        return v !== false && v !== 'false';
    }
    /* Смішний кадр із виступу: fun = 'відео/кадр x y сторона' — центр і сторона квадрата
     * навколо обличчя на кадрі 1280x720. Малий розмір має чорні смуги згори й знизу, 4:3 */
    function placeFace(img, comic, big, onError, force) {
        img.off('.face');
        var frames = [(force || funny()) && comic.fun, comic.calm].filter(Boolean);
        if (!frames.length) return onError();
        frame(img, frames[0], big, frames[1] && frames[1] !== frames[0] ? function () { frame(img, frames[1], big, onError); } : onError);
    }
    function frame(img, spec, big, onError) {
        var f = spec.split(' '), id = f[0].split('/'), tall = big ? 720 : 960;
        img.on('error.face', function () {
            img.off('.face');
            if (big) return frame(img, spec, false, onError);
            onError();
        }).on('load.face', function () {
            if (this.naturalWidth === 120) img.triggerHandler('error.face');
        }).css({
            position: 'absolute', left: '50%', top: '50%', width: 'auto', maxWidth: 'none', height: tall / f[3] * 100 + '%',
            transform: 'translate(-' + f[1] / 12.8 + '%,-' + (+f[2] + (tall - 720) / 2) / tall * 100 + '%)'
        }).attr('src', 'https://i.ytimg.com/vi/' + id[0] + '/' + (big ? 'maxres' : 'sd') + id[1] + '.jpg');
    }
    /* Фото коміка в рамку box: смішний кадр, а якщо його вимкнено чи він не відкрився — звичайне фото src */
    function comicPicture(box, comic, src, big, onError) {
        function draw() {
            /* поки кадр вантажиться, видно ініціали, а не половину обличчя */
            var img = $('<img alt="">').css('opacity', 0).on('load', function () { if (this.naturalWidth !== 120) img.css('opacity', ''); });
            box.children('img,.ss-hero__initials').remove();
            box.append(img);
            placeFace(img, comic, big, function () {
                img.remove();
                if (src) box.append(picture(src, '', onError).css('object-position', comic.crop || ''));
                else if (onError) onError();
            });
        }
        box.addClass('ss-photo').data('ssDraw', draw);
        draw();
    }
    function photoCredit(comic, people) {
        var el = $('<div class="ss-credit ss-photo"></div>');
        function draw() {
            var text = funny() && comic.fun || comic.calm ? 'кадр із відео на YouTube' :
                comic.photo && !people[comic.tmdb] ? comic.photo + ', Вікісховище, обрізано' : '';
            el.text(text && 'Фото: ' + text).toggle(!!text);
        }
        el.data('ssDraw', draw);
        draw();
        return el;
    }
    /* Коміків понад сотню: фото вантажимо, коли картка підходить до екрана. На старих ТБ без
     * IntersectionObserver — одразу */
    var seen = window.IntersectionObserver && new IntersectionObserver(function (list) {
        list.forEach(function (x) {
            if (!x.isIntersecting) return;
            seen.unobserve(x.target);
            $(x.target).triggerHandler('ss:seen');
        });
    }, { rootMargin: '600px' });
    function whenSeen(box, draw) {
        if (!seen) return draw();
        box.one('ss:seen', draw);
        seen.observe(box[0]);
    }
    /* Після зміни налаштування перемальовуємо вже відкриті сторінки */
    function redrawPhotos() {
        $('.ss-photo').each(function () { var draw = $(this).data('ssDraw'); if (draw) draw(); });
    }
    function picture(src, cls, onError) {
        var img = $('<img loading="lazy" alt="">');
        if (cls) img.addClass(cls);
        /* Сервер аватарок YouTube відмовляє, коли запитів багато: беремо менший розмір
         * і пробуємо ще чотири рази з дедалі довшою паузою */
        var avatar = /ggpht|googleusercontent/.test(src), tries = 0;
        if (avatar) src = src.replace(/=s\d+/, '=s400');
        img.on('error', function () {
            if (avatar && tries < 4) return void setTimeout(function () { img.attr('src', src + '?' + tries); }, 900 * Math.pow(2.2, tries++) + Math.random() * 900);
            img.remove();
            if (onError) onError();
        });
        /* Замість відсутньої обкладинки YouTube віддає сіру заглушку 120x90 */
        img.on('load', function () {
            if (this.naturalWidth !== 120 || !/ytimg\.com/.test(this.src)) return;
            if (/hqdefault|no_thumbnail/.test(this.src)) img.trigger('error');
            else this.src = this.src.replace(/\/[a-z0-9]+\.jpg.*$/, '/hqdefault.jpg');
        });
        img.attr('src', src);
        return img;
    }

    function button(title, icon, onEnter) {
        return $('<div class="ss-btn selector">' + (icon || '') + '<span>' + esc(title) + '</span></div>').on('hover:enter', onEnter);
    }

    function wideCard(opt) {
        var el = $('<div class="ss-card selector"><div class="ss-card__img"></div>' +
            '<div class="ss-card__foot"><div class="ss-card__text"><div class="ss-card__title"></div><div class="ss-card__meta"></div></div></div></div>');
        el.find('.ss-card__title').text(opt.title);
        el.find('.ss-card__meta').text(opt.meta || '');
        var box = el.find('.ss-card__img');
        var noimg = function () { box.append('<div class="ss-card__noimg">' + esc(opt.title) + '</div>'); };
        if (opt.img) box.append(picture(opt.img, '', noimg));
        else noimg();
        if (opt.logo) el.find('.ss-card__foot').prepend(picture(opt.logo, 'ss-card__logo'));
        if (opt.badge) box.append('<div class="ss-card__badge">' + esc(opt.badge) + '</div>');
        if (opt.progress) {
            var p = (progress(opt.progress) || {}).percent || 0;
            box.append('<div class="ss-card__progress" data-ss-progress="' + opt.progress + '" style="display:' + (p > 1 ? '' : 'none') + '"><i style="width:' + Math.min(p, 100) + '%"></i></div>');
        }
        if (opt.onEnter) el.on('hover:enter', opt.onEnter);
        return el;
    }

    function openCard(card, method) {
        Lampa.Activity.push({ url: '', component: 'full', id: card.id, method: method, card: card, source: 'tmdb', studio_shows: true });
    }

    function posterCard(card, method, fallbackTitle) {
        var year = card ? ((card.release_date || card.first_air_date || '') + '').slice(0, 4) : '';
        return wideCard({
            title: card ? (card.title || card.name) : fallbackTitle,
            meta: year,
            badge: card && card.vote_average ? scoreText(parseFloat(card.vote_average)) : '',
            img: card ? tmdbImg(card.poster_path) : '',
            onEnter: function () { if (card) openCard(card, method); }
        }).addClass('ss-card--poster');
    }

    /* Картка серіалу / шоу (плейлист або сезони) */
    function seriesCard(it, studio, meta) {
        studio = studio || YT_STUDIO;
        var ids = itemPlaylists(it);
        var first = meta[ids[0]] || {};
        var total = 0;
        ids.forEach(function (id) { total += (meta[id] && meta[id].count) || 0; });
        return wideCard({
            title: it.t,
            meta: first.channelTitle || studio.name,
            img: first.img,
            logo: logo(first.channel),
            badge: it.s ? plural(it.n || it.s.length, 'сезон', 'сезони', 'сезонів') : (total ? total + ' відео' : ''),
            onEnter: function () { openItem(it, studio); }
        }).on('hover:long', function () { if (it.tv) openYoutube(it, studio); });
    }

    function videoCard(videos, i, opt) {
        var v = videos[i];
        return wideCard({ title: v.title, meta: opt.meta || v.date, img: v.img, logo: opt.logo, badge: opt.badge, progress: v.id, onEnter: function () { playVideo(videos, i, opt.from); } });
    }

    function badgeEl(st) {
        var el = $('<div class="ss-badge"></div>').text(st.short || st.name.charAt(0));
        var src = logo(studioChannel(st));
        if (src) el.append(picture(src));
        return el;
    }

    function studioCard(st) {
        return $('<div class="ss-studio selector"><div><div class="ss-studio__name">' + esc(st.name) + '</div><div class="ss-studio__tag">' + esc(st.tagline) + '</div></div></div>')
            .prepend(badgeEl(st))
            .on('hover:enter', function () {
                Lampa.Activity.push({ url: '', title: st.name, component: PLUGIN + '_studio', studio: st.id, page: 1 });
            });
    }

    /* Картка в ряду студій на головній */
    function homeStudio(x, meta) {
        if (x.st) {
            var st = findStudio(x.st), card = studioCard(st);
            card.find('.ss-studio__tag').remove();
            card.find('.ss-studio__name').text(x.name || st.name);
            return card;
        }
        var r = resolveItem(x.item), img = (meta[r.it.p] || {}).img;
        var el = $('<div class="ss-studio selector"><div class="ss-badge"></div><div class="ss-studio__name"></div></div>');
        el.find('.ss-studio__name').text(x.name || r.it.t);
        el.find('.ss-badge').text(r.it.t.charAt(0));
        if (img) el.find('.ss-badge').append(picture(img));
        return el.on('hover:enter', function () { openItem(r.it, r.st); });
    }

    /* Команда, що виграла кубок Ліги Сміху */
    function winnerCard(w, meta) {
        var el = wideCard({ title: w.t, meta: w.won, img: (meta[w.p] || {}).img, badge: w.year, onEnter: function () { openItem(w, findStudio('kvartal')); } });
        el.addClass('ss-card--won').find('.ss-card__badge').prepend(ICONS.cup);
        if (w.coach) el.find('.ss-card__text').append($('<div class="ss-card__coach"></div>').text(w.coach.replace(/([^:,]) /g, '$1\u00a0')));
        return el;
    }

    function initials(name) {
        return name.split(' ').map(function (w) { return w.charAt(0); }).join('');
    }

    function comicCard(comic, people, lazy) {
        var el = $('<div class="ss-comic selector"><div class="ss-comic__photo"><span>' + esc(initials(comic.name)) + '</span></div>' +
            '<div class="ss-comic__info"><div class="ss-comic__name">' + esc(comic.name) + '</div><div class="ss-comic__role">' + esc(comic.role) + '</div></div>' +
            '<div class="ss-rate" data-ss-rate="' + comic.id + '">' + rateHtml(comic.id) + '</div></div>');
        var src = comicPhoto(comic, people);
        var box = el.find('.ss-comic__photo');
        if (lazy) whenSeen(box, function () { comicPicture(box, comic, src); }); else comicPicture(box, comic, src);
        return el.on('hover:enter', function () { openComic(comic); }).on('hover:long', function () { openRate(comic); });
    }

    function openComic(comic) {
        Lampa.Activity.push({ url: '', title: comic.name, component: PLUGIN + '_comic', comic: comic.name, page: 1 });
    }

    var LAUGHS = ['Ха-ха-ха!', 'Гі-гі-гі!', 'Бу-га-га!', 'Хі-хі-хі!', 'Ох-хо-хо!'];

    /* Афіша коміка: на головній — «Комік дня», на його сторінці — заголовок */
    function comicHero(comic, people, label, buttons) {
        var photo = comicPhoto(comic, people, 'w500');
        var el = $('<div class="ss-hero">' + flower('ss-flower--orange', ORANGE) + '<div class="ss-hero__photo"></div>' + flower('ss-flower--lime', LIME) +
            (comic.late ? '' : '<div class="ss-bub">' + LAUGHS[COMICS.indexOf(comic) % LAUGHS.length] + '</div>') + '<div class="ss-hero__body">' +
            (label ? '<div class="ss-hero__label">' + esc(label) + '</div>' : '') + '<div class="ss-hero__role">' + esc(comic.role) + '</div>' +
            '<div class="ss-hero__name">' + esc(comic.name).replace(' ', '<br>') + '</div>' +
            '<div class="ss-score" data-ss-score="' + comic.id + '">' + scoreHtml(comic.id) + '</div><div class="ss-actions"></div></div></div>');
        var box = el.find('.ss-hero__photo');
        var letters = function () { box.append('<div class="ss-hero__initials">' + esc(initials(comic.name)) + '</div>'); };
        comicPicture(box, comic, photo, true, letters);
        buttons.forEach(function (b) { el.find('.ss-actions').append(b); });
        return el;
    }

    function rateButton(comic, main) {
        var b = button('Оцінити коміка', face(5), function () { openRate(comic); });
        b.find('span').attr('data-ss-vote', comic.id).text(myVotes()[comic.id] ? 'Змінити оцінку' : 'Оцінити коміка');
        return main ? b.addClass('ss-btn--main') : b;
    }

    function openItem(it, studio) {
        if (it.q) {
            tmdbSearch(it, function (card) {
                if (card) openCard(card, it.m);
                else Lampa.Noty.show('Не знайдено в каталозі');
            });
            return;
        }
        // Серіал є в Lampa — показуємо його картку (на ній буде кнопка YouTube)
        if (it.tv) {
            return openCard({ id: it.tv, name: it.t, original_name: it.t }, 'tv'); // решту Lampa завантажує сама
        }
        openYoutube(it, studio);
    }

    /* Серії на YouTube: вибір сезону або одразу список */
    function openYoutube(it, studio) {
        if (it.s) {
            var ctrl = Lampa.Controller.enabled().name;
            Lampa.Select.show({
                title: it.t,
                items: it.s.map(function (x) { return { title: x[0], pl: x[1] }; }),
                onSelect: function (a) {
                    Lampa.Activity.push({ url: '', title: it.t + ' — ' + a.title, component: PLUGIN + '_videos', playlist: a.pl, studio: studio.id, page: 1 });
                },
                onBack: function () { Lampa.Controller.toggle(ctrl); }
            });
            return;
        }
        Lampa.Activity.push({ url: '', title: it.t, component: PLUGIN + '_videos', playlist: it.p, studio: studio.id, page: 1 });
    }

    /* Умовна «студія» для відео поза каталогом */
    var YT_STUDIO = { id: '', name: 'YouTube', short: 'YT', tagline: '', collections: [] };

    /* Кнопка YouTube на картці Lampa: серіали з каталогу — одразу до серій,
     * інші картки, відкриті з плагіна, — пошук по YouTube */
    function addCardButton(e) {
        if (e.type !== 'complite' || !e.data || !e.data.movie || !e.object) return;
        var movie = e.data.movie, isTv = e.object.method === 'tv' || !!movie.first_air_date, found = [];
        if (isTv) STUDIOS.forEach(function (st) {
            st.collections.forEach(function (c) { c.items.forEach(function (it) { if (it.tv === movie.id) found.push({ title: it.t + ', ' + st.name, it: it, st: st }); }); });
        });
        if (!found.length && !e.object.studio_shows) return;

        var body = e.body || e.object.activity.render();
        var box = body.find('.full-start-new__buttons, .full-start__buttons').eq(0);
        if (!box.length || box.find('.view--' + PLUGIN).length) return;

        var btn = $('<div class="full-start__button selector view--' + PLUGIN + '">' + ICONS.youtube + '<span>YouTube</span></div>');
        btn.on('hover:enter', function () {
            if (!found.length) return openSearch(movie.title || movie.name, isTv ? 'series' : 'movie');
            if (found.length === 1) return openYoutube(found[0].it, found[0].st);
            var ctrl = Lampa.Controller.enabled().name;
            Lampa.Select.show({
                title: 'YouTube', items: found,
                onSelect: function (a) { Lampa.Controller.toggle(ctrl); openYoutube(a.it, a.st); },
                onBack: function () { Lampa.Controller.toggle(ctrl); }
            });
        });
        box.prepend(btn);
    }

    function findStudio(id) {
        if (id === '') return YT_STUDIO;
        for (var i = 0; i < STUDIOS.length; i++) if (STUDIOS[i].id === id) return STUDIOS[i];
        return STUDIOS[0];
    }

    /* ------------------------- базова сторінка ------------------------- */

    /* Поки відкрито сторінку плагіна, нижня панель телефона темна: на яскравому тлі її не видно */
    function markOpen() {
        setTimeout(function () {
            var a = Lampa.Activity.active();
            $('body').toggleClass('ss-open', !!a && (a.component + '').indexOf(PLUGIN) === 0);
        }, 0);
    }

    /* Дві зони керування: вкладки (якщо є) та вміст. Кожна тримає свій фокус. */
    function basePage(self) {
        var scroll = new Lampa.Scroll({ over: true, step: 300, end_ratio: 2 });
        var html = $('<div class="ss-root"></div>');
        var page = $('<div class="ss-page"></div>');
        var rows = [];
        self.last = null;
        self.zone = 'body';
        self.tabs = null;
        self.scroll = scroll;
        self.page = page;
        self.html = html;

        self.mount = function () {
            self.activity.loader(true);
            if (self.tabs) html.append(self.tabs);
            if (self.tabs) scroll.minus(self.tabs); else scroll.minus();
            html.append(scroll.render());
            scroll.append(page);
            return html;
        };

        self.ready = function () {
            if (self.dead) return;
            self.activity.loader(false);
            self.activity.toggle();
        };

        /* Елемент, до якого можна дійти пультом; target — що саме прокрутити у видиму зону */
        self.bind = function (el, target) {
            return el.on('hover:focus', function () {
                self.last = el[0];
                self.zone = 'body';
                scroll.update(target || el, true);
            });
        };

        self.line = function (parent, title, src) {
            var line = $('<div class="ss-line"><div class="ss-line__head"><div class="ss-line__title">' + esc(title) + '</div></div></div>');
            if (src) line.find('.ss-line__head').prepend(picture(src, 'ss-line__logo'));
            var rs = new Lampa.Scroll({ horizontal: true, step: 300 });
            rows.push(rs);
            line.append(rs.render());
            parent.append(line);
            var bind = function (card) {
                return card.on('hover:focus', function () {
                    self.last = card[0];
                    self.zone = 'body';
                    rs.update(card, true);
                    scroll.update(line, true);
                });
            };
            return {
                el: line,
                add: function (card) { rs.append(bind(card)); },
                clear: function () { rs.clear(); rs.reset(); },
                replace: function (old, card) { old.replaceWith(bind(card)); }
            };
        };

        self.focusZone = function (zone) {
            if (zone === 'tabs' && !self.tabs) zone = 'body';
            if (zone === 'body' && !page.find('.selector').length && self.tabs) zone = 'tabs';
            self.zone = zone;
            var box = zone === 'tabs' ? self.tabs : scroll.render();
            var target = zone === 'tabs' ? self.tabs.find('.ss-tab--on')[0] : self.last;
            Lampa.Controller.collectionSet(box);
            Lampa.Controller.collectionFocus(target || false, box);
        };

        /* Коли прямо над чи під елементом порожньо: перейти до сусіднього ряду */
        self.jump = function (dir) {
            var blocks = page.find('.ss-hero,.ss-line,.ss-tools,.ss-grid').filter(function () { return $(this).is(':visible') && $(this).find('.selector').length; });
            var i = blocks.index($(self.last).closest('.ss-hero,.ss-line,.ss-tools,.ss-grid'));
            var next = i < 0 ? null : blocks[i + dir];
            if (!next || i + dir < 0) return false;
            Lampa.Controller.collectionFocus($(next).find('.selector')[0], scroll.render());
            return true;
        };

        /* Після зміни вмісту: оновити список елементів, не гублячи фокус */
        self.refresh = function () {
            if (self.dead) return;
            var a = Lampa.Activity.active();
            if (a && a.activity === self.activity && Lampa.Controller.enabled().name === 'content') self.focusZone(self.zone);
        };

        self.start = function () {
            Lampa.Controller.add('content', {
                toggle: function () { self.focusZone(self.zone); },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                right: function () { if (Navigator.canmove('right')) Navigator.move('right'); },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else if (self.zone === 'body' && self.jump(-1)) return;
                    else if (self.zone === 'body' && self.tabs) self.focusZone('tabs');
                    else Lampa.Controller.toggle('head');
                },
                down: function () {
                    if (self.zone === 'tabs') self.focusZone('body');
                    else if (Navigator.canmove('down')) Navigator.move('down');
                    else self.jump(1);
                },
                back: function () { Lampa.Activity.backward(); }
            });
            Lampa.Controller.toggle('content');
            markOpen();
            paintRatings();
            paintHistory();
        };
        self.pause = markOpen;
        self.stop = self.pause;
        self.render = function () { return html; };
        self.destroy = function () {
            self.dead = true;
            self.pause();
            if (self.net) self.net.clear();
            rows.forEach(function (r) { r.destroy(); });
            scroll.destroy();
            html.remove();
        };
    }

    /* Ряд «Голоси глядачів»: усі коміки, яких уже оцінили; оновлюється разом з оцінками */
    function votesLine(self, pane, people) {
        var line = self.line(pane, 'Голоси глядачів'), shown = null;

        function paint() {
            var list = COMICS.filter(function (c) { return rateWeight(c.id); });
            list.sort(function (a, b) { return rateWeight(b.id) - rateWeight(a.id) || COMICS.indexOf(a) - COMICS.indexOf(b); });
            var sign = list.map(function (c) { return c.id + ratings[c.id].count + ratings[c.id].avg; }).join();
            if (self.dead || sign === shown) return;
            shown = sign;
            var old = line.el.find('.selector'), at = old.index(self.last), id = at < 0 ? '' : self.last.getAttribute('data-id');
            line.clear();
            list.forEach(function (c) {
                var card = comicCard(c, people).attr('data-id', c.id).off('hover:enter hover:long')
                    .on('hover:enter', function () { openRate(c, { photo: comicPhoto(c, people) }); }).on('hover:long', function () { openComic(c); });
                card.find('.ss-comic__role').text(plural(ratings[c.id].count, 'голос', 'голоси', 'голосів'));
                line.add(card);
            });
            line.el.toggle(!!list.length);
            if (at >= 0) self.last = line.el.find('[data-id="' + id + '"]')[0] || line.el.find('.selector')[0] || pane.find('.selector')[0];
            self.refresh();
        }

        line.el.addClass('ss-votes').on('ss:paint', paint);
        paint();
    }

    /* Ряд «Продовжити перегляд»: перемальовується після плеєра, без записів схований */
    function historyLine(self, pane) {
        var line = self.line(pane, 'Продовжити перегляд'), shown = null;

        function paint() {
            var list = unfinished();
            var sign = list.map(function (x) {
                var id = x.rec.l[x.i].id;
                return id + Math.round((progress(id) || {}).percent || 0);
            }).join();
            if (self.dead || sign === shown) return;
            shown = sign;
            var focused = $.contains(line.el[0], self.last);
            line.clear();
            list.forEach(function (x) {
                var v = x.rec.l[x.i], p = progress(v.id) || {}, left = Math.round((p.duration - p.time) / 60);
                line.add(videoCard(x.rec.l, x.i, {
                    meta: x.rec.t || v.date,
                    badge: x.i ? 'Наступна серія' : p.percent > 1 && left > 0 ? 'ще ' + left + ' хв' : '',
                    from: x.rec.k === v.id ? null : { key: x.rec.k, title: x.rec.t }
                }).on('hover:long', function () { askForget(x.rec); }));
            });
            line.el.toggle(!!list.length);
            if (focused) self.last = line.el.find('.selector')[0] || pane.find('.selector')[0];
            self.refresh();
        }

        line.el.addClass('ss-history').on('ss:paint', paint);
        paint();
    }

    /* Ряд карток підбірки: плейлисти, серіали та фільми з каталогу */
    function fillLine(self, line, list, meta) {
        list.forEach(function (x) {
            if (!x.it.q) return line.add(seriesCard(x.it, x.st, meta));
            var ph = posterCard(null, x.it.m, x.it.t);
            line.add(ph);
            tmdbSearch(x.it, function (card) {
                if (!card || self.dead) return;
                line.replace(ph, posterCard(card, x.it.m));
                self.refresh();
            });
        });
    }

    /* Усі елементи каталогу певного виду */
    function pick(test) {
        var out = [];
        STUDIOS.forEach(function (st) {
            st.collections.forEach(function (col) {
                col.items.forEach(function (it) { if (test(it, col, st)) out.push({ it: it, st: st, col: col }); });
            });
        });
        return out;
    }

    function genreOf(x) { return x.it.g || x.col.genre || 'comedy'; }

    /* Нові відео студії */
    function loadNews(st, done) {
        var c = cacheGet('new3_' + st.id, CACHE_NEW);
        if (c) return done(c);
        fetchPlaylist(new Lampa.Reguest(), st.news, '', 50, function (v) {
            v = v.slice(0, 15);
            cacheSet('new3_' + st.id, v);
            done(v);
        }, function () { done([]); });
    }

    /* Фільми студії з каталогу TMDB */
    function companyLine(self, parent, st, t, skip) {
        var line = self.line(parent, 'Фільми: ' + st.name, logo(studioChannel(st)));
        line.el.hide();
        companyIds(t.company, function (ids) {
            if (!ids || self.dead) return line.el.remove();
            new Lampa.Reguest().silent(tmdbUrl(companyDiscoverUrl(ids, t)), function (json) {
                var list = (json.results || []).filter(function (c) { return c.poster_path && !(skip && skip.indexOf(c.title || c.name) > -1); });
                if (!list.length || self.dead) return line.el.remove();
                list.forEach(function (card) { line.add(posterCard(card, t.method)); });
                line.el.show();
                self.refresh();
            }, function () { line.el.remove(); });
        });
    }

    /* ======================= ГОЛОВНА: ВКЛАДКИ ======================= */

    var TABS = [['home', 'Головна'], ['vote', 'Голосування'], ['comics', 'Коміки'], ['shows', 'Шоу'], ['series', 'Серіали'], ['movies', 'Фільми'], ['cartoons', 'Мультфільми'], ['studios', 'Студії']];

    function MainPage(object) {
        var self = this, panes = {}, meta = {}, people = {};
        basePage(self);
        self.tabs = $('<div class="ss-tabs"></div>');
        self.html.append(flower('ss-flower--sky', '#6fe0ff'));

        function addTab(title, onEnter) {
            var el = $('<div class="ss-tab selector"></div>').text(title);
            el.on('hover:focus', function () {
                self.zone = 'tabs';
                var row = self.tabs[0]; // показати вкладку цілком, якщо рядок ширший за екран
                row.scrollLeft = el[0].offsetLeft - (row.clientWidth - el[0].offsetWidth) / 2;
            }).on('hover:enter', onEnter);
            self.tabs.append(el);
            return el;
        }
        TABS.forEach(function (t) { addTab(t[1], function () { self.open(t[0]); self.zone = 'tabs'; self.refresh(); }).attr('data-tab', t[0]); });
        addTab('Пошук', askSearch);
        addTab('Підтримати автора', openSupport).addClass('ss-tab--heart').prepend(ICONS.heart);

        /* Питаємо, лише коли сторінку вже видно й пульт керує нею */
        var start = self.start;
        self.start = function () {
            start();
            setTimeout(function () {
                var now = Lampa.Activity.active();
                if (self.dead || !self.tab || !now || now.activity !== self.activity) return;
                if (Lampa.Controller.enabled().name === 'content' && self.html.is(':visible')) askPhotos(people);
            }, 400);
        };

        this.create = function () {
            var html = self.mount(), ids = [];
            pick(function () { return true; }).forEach(function (x) { ids = ids.concat(itemPlaylists(x.it)); });
            WINNERS.forEach(function (w) { ids.push(w.p); });
            loadAll(ids, function (m) {
                meta = m;
                loadLogos(comicChannels(), function () {
                    loadPeople(function (p) {
                        if (self.dead) return;
                        people = p;
                        self.open(object.tab || 'home');
                        self.ready();
                        loadRatings();
                    });
                });
            });
            return html;
        };

        this.open = function (id) {
            var old = panes[self.tab];
            if (old) { old.last = self.last; old.el.detach(); }
            self.tab = object.tab = id; // повернення назад відкриє ту саму вкладку
            self.tabs.find('.ss-tab').each(function () { $(this).toggleClass('ss-tab--on', this.getAttribute('data-tab') === id); });
            var isNew = !panes[id];
            if (isNew) panes[id] = { el: $('<div class="ss-pane"></div>'), last: null };
            self.last = panes[id].last;
            self.page.append(panes[id].el);
            if (isNew) BUILD[id](panes[id].el);
            self.scroll.reset();
            if (self.last) self.scroll.immediate($(self.last), true);
        };

        var BUILD = {
            home: function (pane) {
                var withPhoto = COMICS.filter(function (c) { return !c.more && (comicPhoto(c, people) || c.calm); });
                var star = withPhoto[Math.floor(Date.now() / 86400000) % (withPhoto.length || 1)] || COMICS[0];
                var hero = comicHero(star, people, 'Комік дня', [
                    button('Дивитися шоу', '', function () { openComic(star); }).addClass('ss-btn--main'),
                    rateButton(star)
                ]);
                hero.append($('<div class="ss-smile selector">' + face(4, '#ffd91a') + '<span>Розсміши мене</span></div>').on('hover:enter', function () { openLaugh(people); }));
                hero.find('.selector').each(function () { self.bind($(this), hero); });
                pane.append(hero);

                var comics = self.line(pane, 'Популярні коміки');
                COMICS.forEach(function (c) { if (!c.more) comics.add(comicCard(c, people)); });

                var studios = self.line(pane, 'Студії та шоу');
                HOME_STUDIOS.forEach(function (x) { studios.add(homeStudio(x, meta)); });

                var winners = self.line(pane, 'Вони виграли кубок Ліги Сміху');
                winners.el.addClass('ss-line--won'); // картки однієї висоти
                WINNERS.forEach(function (w) { winners.add(winnerCard(w, meta)); });

                historyLine(self, pane);

                /* «Розсміши коміка» окремим рядом: кожен сезон своєю карткою */
                var laugh = resolveItem('kvartal:Розсміши коміка'), seasons = self.line(pane, 'Розсміши коміка');
                laugh.it.s.forEach(function (x) { seasons.add(seriesCard({ t: laugh.it.t + ' — ' + x[0], p: x[1] }, laugh.st, meta)); });
                fillLine(self, seasons, [resolveItem('kvartal:Розсміши коміка. Діти')], meta);

                votesLine(self, pane, people);

                pane.append(self.bind(jokeBand()));

                fillLine(self, self.line(pane, 'Топ шоу'), TOP_SHOWS.map(resolveItem).filter(Boolean), meta);

                fillLine(self, self.line(pane, 'Український стендап'), STANDUP.map(resolveItem).filter(Boolean), meta);

                var series = pick(function (it, col) { return col.kind === 'series'; });
                fillLine(self, self.line(pane, 'Комедійні серіали'), series.filter(function (x) { return genreOf(x) === 'comedy'; }).slice(0, 16), meta);

                var news = self.line(pane, 'Нові відео');
                news.el.hide();
                var from = ['kvartal', 'diesel', 'mama', 'standup'].map(findStudio), left = from.length, all = [];
                from.forEach(function (st) {
                    loadNews(st, function (v) {
                        v.forEach(function (x) { all.push({ v: x, st: st }); });
                        if (--left || self.dead) return;
                        if (!all.length) return news.el.remove();
                        all.sort(function (a, b) { return (b.v.ts || '') < (a.v.ts || '') ? -1 : 1; });
                        all = all.slice(0, 20);
                        var videos = all.map(function (x) { return x.v; });
                        all.forEach(function (x, i) { news.add(videoCard(videos, i, { logo: logo(studioChannel(x.st)) })); });
                        news.el.show();
                        self.refresh();
                    });
                });
            },

            /* Голосування просто в плагіні: натиснули коміка, вибрали обличчя */
            vote: function (pane) {
                var tools = $('<div class="ss-tools"></div>'), grid = $('<div class="ss-grid"></div>');

                function rate(c, next, sub) { openRate(c, { photo: comicPhoto(c, people), next: next, sub: sub }); }

                /* Підряд: усі, кого ще не оцінили; пропущені не повертаються */
                function run() {
                    var votes = myVotes(), queue = COMICS.filter(function (c) { return !votes[c.id]; }), total = queue.length;
                    if (!total) return Lampa.Noty.show('Ви оцінили всіх. Щоб змінити оцінку, натисніть на коміка');
                    (function next() {
                        var c = queue.shift();
                        if (c && !self.dead) rate(c, next, 'Комік ' + (total - queue.length) + ' з ' + total);
                    })();
                }

                tools.append(self.bind(button('Голосувати підряд', face(5), run).addClass('ss-btn--main'), tools));
                tools.append('<div class="ss-voted"></div>');
                COMICS.forEach(function (c) {
                    var card = comicCard(c, people, true).off('hover:enter hover:long')
                        .on('hover:enter', function () { rate(c); }).on('hover:long', function () { openComic(c); });
                    card.find('.ss-comic__role').attr('data-ss-mine', c.id);
                    grid.append(self.bind(card));
                });
                pane.append(tools).append(grid);
                paintMine();
                loadRatings();
            },

            /* Кнопки груп; «Усі» — розділами з заголовками, решта — одна група */
            comics: function (pane) {
                var tools = $('<div class="ss-tools"></div>'), box = $('<div></div>'), buttons = [];
                var cards = COMICS.map(function (c, i) { return { c: c, i: i, el: self.bind(comicCard(c, people, true)) }; });

                function add(title, list) {
                    var grid = $('<div class="ss-grid"></div>');
                    if (title) box.append('<div class="ss-group">' + esc(title) + '<span>' + plural(list.length, 'комік', 'коміки', 'коміків') + '</span></div>');
                    list.forEach(function (x) { grid.append(x.el); });
                    box.append(grid);
                }
                function group(id) { return cards.filter(function (x) { return x.c.group === id; }); }
                function mode(title, draw) {
                    var b = button(title, '', function () {
                        buttons.forEach(function (o) { o.toggleClass('ss-btn--on', o === b); });
                        cards.forEach(function (x) { x.el.detach(); });
                        box.empty();
                        draw();
                        self.refresh();
                    });
                    buttons.push(b);
                    tools.append(self.bind(b, tools));
                }
                function all() { COMIC_GROUPS.forEach(function (g) { add(g[1], group(g[0])); }); }

                mode('Усі', all);
                COMIC_GROUPS.forEach(function (g) { mode(g[1], function () { add('', group(g[0])); }); });
                mode('За оцінкою глядачів', function () {
                    add('', cards.slice().sort(function (a, b) { return rateWeight(b.c.id) - rateWeight(a.c.id) || a.i - b.i; }));
                });
                buttons[0].addClass('ss-btn--on');
                pane.append(tools).append(box);
                all();
                loadRatings();
            },

            shows: function (pane) {
                STUDIOS.forEach(function (st) {
                    st.collections.filter(function (col) { return col.kind === 'show'; }).forEach(function (col, n) {
                        var list = col.items.map(function (it) { return { it: it, st: st, col: col }; });
                        fillLine(self, n ? self.line(pane, col.title) : self.line(pane, st.name, logo(studioChannel(st))), list, meta);
                    });
                });
            },

            series: function (pane) {
                var tools = $('<div class="ss-tools"></div>'), grid = $('<div class="ss-grid"></div>');
                var all = pick(function (it, col) { return col.kind === 'series'; });
                var studios = $('<div class="ss-tools ss-tools--studios"></div>'), chips = [];
                function chip(row, title, test) {
                    var b = button(title, '', function () { show(b); self.refresh(); });
                    b.test = test;
                    b.on('hover:focus', function () { row[0].scrollLeft = b[0].offsetLeft - (row[0].clientWidth - b[0].offsetWidth) / 2; });
                    row.append(self.bind(b, row));
                    chips.push(b);
                    return b;
                }
                [['comedy', 'Комедії'], ['drama', 'Драми та мелодрами'], ['detective', 'Детективи'], ['world', 'Світові хіти']].forEach(function (g) {
                    chip(tools, g[1], function (x) { return genreOf(x) === g[0]; });
                });
                /* Другий ряд — студії: усі серіали студії незалежно від жанру */
                STUDIOS.forEach(function (st) {
                    if (!st.news || !all.some(function (x) { return x.st === st; })) return;
                    var b = chip(studios, st.name.replace(/^Серіали |\. Серіали$/, ''), function (x) { return x.st === st; });
                    var src = logo(studioChannel(st));
                    if (src) b.prepend(picture(src, 'ss-btn__logo'));
                });
                function show(on) {
                    chips.forEach(function (b) { b.toggleClass('ss-btn--on', b === on); });
                    grid.empty();
                    var add = function (card) { grid.append(self.bind(card)); return card; };
                    all.filter(on.test).forEach(function (x) {
                        if (!x.it.q) return add(seriesCard(x.it, x.st, meta));
                        var ph = add(posterCard(null, x.it.m, x.it.t).addClass('ss-card--catalog'));
                        tmdbSearch(x.it, function (card) {
                            if (!card || self.dead || !$.contains(grid[0], ph[0])) return;
                            ph.replaceWith(self.bind(posterCard(card, x.it.m)));
                            self.refresh();
                        });
                    });
                }
                pane.append(tools).append(studios).append(grid);
                show(chips[0]);
            },

            movies: function (pane) {
                fillLine(self, self.line(pane, 'Повнометражні на YouTube'), pick(function (it, col) { return col.kind === 'movie' && !it.q; }), meta);
                var kv = pick(function (it, col, st) { return col.kind === 'movie' && it.q; });
                fillLine(self, self.line(pane, 'Кінокомедії Кварталу 95'), kv, meta);
                STUDIOS.forEach(function (st) {
                    st.collections.forEach(function (col) { if (col.tmdb && col.kind === 'movie') companyLine(self, pane, st, col.tmdb, col.items.map(function (it) { return it.t; })); });
                });
            },

            cartoons: function (pane) {
                STUDIOS.forEach(function (st) {
                    var list = pick(function (it, col, s) { return s === st && col.kind === 'cartoon'; });
                    if (list.length) fillLine(self, self.line(pane, st.name, logo(studioChannel(st))), list, meta);
                });
            },

            studios: function (pane) {
                var grid = $('<div class="ss-grid"></div>');
                STUDIOS.forEach(function (st) { if (st.news) grid.append(self.bind(studioCard(st))); });
                pane.append(grid);
            }
        };
    }

    function headEl(title, sub, badge) {
        var head = $('<div class="ss-head"><div style="min-width:0"><div class="ss-head__title"></div><div class="ss-head__sub"></div></div></div>');
        head.find('.ss-head__title').text(title);
        head.find('.ss-head__sub').text(sub || '');
        if (badge) head.prepend(badge);
        return head;
    }

    /* ==================== СТУДІЯ ==================== */

    function StudioPage(object) {
        var self = this, st = findStudio(object.studio);
        basePage(self);

        this.create = function () {
            var html = self.mount(), ids = [];
            pick(function (it, col, s) { return s === st; }).forEach(function (x) { ids = ids.concat(itemPlaylists(x.it)); });
            loadAll(ids, function (meta) {
                if (self.dead) return;
                self.page.append(headEl(st.name, st.tagline, badgeEl(st)));
                var news = self.line(self.page, 'Нові відео');
                news.el.hide();
                loadNews(st, function (videos) {
                    if (self.dead) return;
                    if (!videos.length) return news.el.remove();
                    videos.forEach(function (v, i) { news.add(videoCard(videos, i, {})); });
                    news.el.show();
                    self.refresh();
                });
                st.collections.forEach(function (col) {
                    if (col.items.length) fillLine(self, self.line(self.page, col.title), col.items.map(function (it) { return { it: it, st: st, col: col }; }), meta);
                    if (col.tmdb) companyLine(self, self.page, st, col.tmdb, col.items.map(function (it) { return it.t; }));
                });
                self.ready();
            });
            return html;
        };
    }

    /* ==================== УСІ ВИПУСКИ / СЕРІЇ ==================== */

    function VideoList(object) {
        var self = this, st = findStudio(object.studio);
        var grid = $('<div class="ss-grid"></div>');
        var token = '', loading = false, finished = false, all = [];
        basePage(self);
        self.net = new Lampa.Reguest();

        this.create = function () {
            var html = self.mount();
            var head = headEl(object.title || '', object.channel_title || st.name);
            self.page.append(head).append(grid);
            var ch = object.channel;
            loadLogos(ch ? { x: { channel: ch } } : {}, function () {
                head.prepend(badgeEl(ch ? { name: object.channel_title || 'YouTube', news: 'UU' + ch.slice(2) } : st));
            });
            self.scroll.onEnd = function () { self.next(); };
            self.next(true);
            return html;
        };

        this.next = function (first) {
            if (loading || finished) return;
            loading = true;
            fetchPlaylist(self.net, object.playlist, token, 50, function (videos, next) {
                if (self.dead) return;
                loading = false;
                token = next;
                if (!next) finished = true;
                videos.forEach(function (v) {
                    all.push(v);
                    grid.append(self.bind(videoCard(all, all.length - 1, { badge: v.duration ? clock(v.duration) : '', from: { key: object.playlist, title: object.title } })));
                });
                if (!videos.length && next) return self.next(first); // на сторінці були лише Shorts
                if (first && !all.length) return self.empty('У цьому плейлисті немає відео');
                if (first) self.ready(); else self.refresh();
            }, function (err) {
                loading = false;
                if (first) self.empty(err);
            });
        };

        this.empty = function (text) {
            var empty = new Lampa.Empty({ descr: text });
            self.html.empty().append(empty.render());
            this.start = empty.start;
            self.ready();
        };
    }

    /* ==================== СТОРІНКА КОМІКА ==================== */

    function ComicPage(object) {
        var self = this;
        var comic = COMICS.filter(function (c) { return c.name === object.comic; })[0] || COMICS[0];
        basePage(self);

        this.create = function () {
            var html = self.mount();
            var shows = comic.shows.map(resolveItem).filter(Boolean);
            var ids = [];
            shows.forEach(function (r) { ids = ids.concat(itemPlaylists(r.it)); });

            loadAll(ids, function (meta) {
                loadLogos(comicChannels(), function () {
                    loadPeople(function (people) {
                        loadCredits(comic, function (credits) {
                            if (self.dead) return;
                            var buttons = [rateButton(comic, true)];
                            if (comic.channel) buttons.push(button('Канал на YouTube', ICONS.youtube, function () { openChannel(comic.channel, comic.name); }));
                            buttons.push(button('Усі відео', ICONS.search, function () { openSearch(comic.name); }));
                            var hero = comicHero(comic, people, '', buttons);
                            buttons.forEach(function (b) { self.bind(b, hero); });
                            self.page.append(hero);

                            if (shows.length) fillLine(self, self.line(self.page, 'Шоу та серіали на YouTube'), shows, meta);
                            [['movie', 'Фільми', 'movie'], ['tv', 'Серіали', 'tv'], ['show', 'Участь у телешоу', 'tv']].forEach(function (g) {
                                if (!credits[g[0]].length) return;
                                var line = self.line(self.page, g[1]);
                                credits[g[0]].forEach(function (card) { line.add(posterCard(card, g[2])); });
                            });
                            self.page.append(photoCredit(comic, people));
                            self.ready();
                            loadRatings();
                        });
                    });
                });
            });
            return html;
        };
    }

    function comicChannels() {
        var m = {};
        COMICS.forEach(function (c) { if (c.channel) m[c.channel] = { channel: c.channel }; });
        return m;
    }

    function openChannel(channel, title) {
        Lampa.Activity.push({ url: '', title: title, component: PLUGIN + '_videos', playlist: 'UU' + channel.slice(2), studio: '', channel: channel, channel_title: title, page: 1 });
    }

    /* ==================== ПОШУК ПО YOUTUBE ==================== */

    function SearchPage(object) {
        var self = this;
        var kind = KINDS.filter(function (k) { return k.id === object.kind; })[0] || KINDS[0];
        var all = [], grid = null, more = null, loading = false;
        basePage(self);
        self.net = new Lampa.Reguest();

        this.create = function () {
            var html = self.mount();
            var tools = $('<div class="ss-tools"></div>');
            KINDS.forEach(function (k) {
                var b = button(k.title, '', function () { if (k.id !== kind.id) Lampa.Activity.replace({ kind: k.id }); });
                tools.append(self.bind(b.toggleClass('ss-btn--on', k.id === kind.id), tools));
            });
            tools.append(self.bind(button('Новий пошук', ICONS.search, askSearch), tools));
            self.page.append(headEl(object.query, 'Результати з усього YouTube')).append(tools);

            self.catalog(function () { self.load('', self.ready); });
            return html;
        };

        /* Те саме з каталогу Lampa: фільм або серіал відкриється карткою */
        this.catalog = function (done) {
            self.net.silent(tmdbUrl('search/multi?query=' + encodeURIComponent(object.query)), function (json) {
                var list = (json.results || []).filter(function (r) {
                    return r.poster_path && (r.media_type === 'movie' && kind.id !== 'series' || r.media_type === 'tv' && kind.id !== 'movie');
                }).slice(0, 12);
                if (list.length) {
                    var line = self.line(self.page, 'Є в Lampa');
                    list.forEach(function (r) { line.add(posterCard(r, r.media_type)); });
                }
                done();
            }, function () { done(); });
        };

        this.load = function (token, done) {
            if (loading) return;
            loading = true;
            searchYoutube(self.net, object.query, kind, token, function (res) {
                var meta = {};
                res.channels.concat(res.playlists, res.videos).forEach(function (v) { if (v.channel) meta[v.channel] = { channel: v.channel }; });
                loadLogos(meta, function () {
                    loading = false;
                    if (self.dead) return;
                    self.show(res);
                    done();
                });
            }, function (err) {
                loading = false;
                if (more) { more.find('span').text('Показати ще'); Lampa.Noty.show(err); }
                else self.page.append($('<div class="ss-note"></div>').text(err));
                done();
            });
        };

        this.show = function (res) {
            var added = null, again = !!grid;
            if (more) { more.remove(); more = null; }

            if (!grid) {
                if (res.channels.length) {
                    var ch = self.line(self.page, 'Канали');
                    res.channels.forEach(function (c) {
                        ch.add(wideCard({ title: c.title, meta: 'Канал YouTube', img: c.img, onEnter: function () { openChannel(c.id, c.title); } }));
                    });
                }
                if (res.playlists.length) {
                    var pl = self.line(self.page, 'Серіали та добірки');
                    res.playlists.forEach(function (p) {
                        pl.add(wideCard({
                            title: p.title, meta: p.channelTitle, img: p.img, logo: logo(p.channel), badge: 'Плейлист',
                            onEnter: function () {
                                Lampa.Activity.push({ url: '', title: p.title, component: PLUGIN + '_videos', playlist: p.id, studio: '', channel: p.channel, channel_title: p.channelTitle, page: 1 });
                            }
                        }));
                    });
                }
                if (res.videos.length) self.page.append('<div class="ss-line__head"><div class="ss-line__title">Відео</div></div>');
                grid = $('<div class="ss-grid"></div>');
                self.page.append(grid);
                if (!res.videos.length && !res.playlists.length && !res.channels.length) self.page.append('<div class="ss-note">На YouTube нічого не знайдено. Спробуйте коротший запит</div>');
            }

            res.videos.forEach(function (v) {
                all.push(v);
                var card = self.bind(videoCard(all, all.length - 1, { meta: v.channelTitle, logo: logo(v.channel), badge: v.duration ? clock(v.duration) : '' }));
                if (!added) added = card[0];
                grid.append(card);
            });

            if (res.next) {
                more = self.bind(button('Показати ще', '', function () {
                    if (loading) return;
                    more.find('span').text('Завантаження');
                    self.load(res.next, self.refresh);
                }));
                self.page.append($('<div class="ss-tools"></div>').append(more));
            }
            if (again) self.last = added;
        };
    }

    /* ------------------------------ ініціалізація ------------------------------ */

    var MENU_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-3.5 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM12 18c-2.6 0-4.8-1.6-5.6-4h11.2c-.8 2.4-3 4-5.6 4Z"/></svg>';

    function addMenu() {
        var button = $('<li class="menu__item selector" data-action="' + PLUGIN + '">' +
            '<div class="menu__ico">' + MENU_ICON + '</div><div class="menu__text">Студії гумору</div></li>');
        button.on('hover:enter', function () {
            Lampa.Activity.push({ url: '', title: 'Студії гумору', component: PLUGIN + '_main', page: 1 });
        });
        $('.menu .menu__list').eq(0).append(button);
    }

    function addSettings() {
        if (!Lampa.SettingsApi) return;
        Lampa.SettingsApi.addComponent({ component: PLUGIN, name: 'Студії гумору', icon: MENU_ICON });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_funny', type: 'trigger', 'default': true },
            field: { name: 'Смішні фото коміків', description: 'Так — смішні кадри з виступів. Ні — звичайні фото.' },
            onChange: redrawPhotos
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_yt_key', type: 'input', values: '', 'default': '', placeholder: 'не вказано' },
            field: { name: 'Власний YouTube API ключ', description: 'Обов\'язково: без ключа не завантажуються списки відео, пошук і новинки.' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_player', type: 'select', values: { smarttube: 'SmartTube', lampa: 'Плеєр Lampa', android: 'Android (застосунок YouTube)' }, 'default': 'smarttube' },
            field: { name: 'Плеєр', description: 'Чим відкривати випуски та серії. SmartTube і YouTube працюють лише в застосунку Lampa для Android.' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_smarttube', type: 'select', values: { stable: 'Stable', beta: 'Beta' }, 'default': 'stable' },
            field: { name: 'Версія SmartTube', description: 'Яку версію SmartTube встановлено на пристрої.' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_smarttube_back', type: 'trigger', 'default': true },
            field: { name: 'Повертатися в Lampa', description: 'Закривати SmartTube, коли відео закінчилося.' }
        });
        Lampa.SettingsApi.addParam({
            component: PLUGIN,
            param: { name: PLUGIN + '_clear', type: 'trigger', 'default': false },
            field: { name: 'Оновити дані', description: 'Очистити кеш обкладинок, новинок і пошуку' },
            onChange: function () {
                metaMem = null;
                logoMem = null;
                Lampa.Storage.set(PLUGIN + '_cache', {});
                Lampa.Storage.set(PLUGIN + '_search', []);
                Lampa.Noty.show('Кеш очищено');
            }
        });
    }

    /* Поки сторінка плагіна відкрита, раз на хвилину підтягуємо нові оцінки */
    function watchRatings() {
        setInterval(function () {
            if ($('body').hasClass('ss-open') && !document.hidden && !$('body').hasClass('player--viewing')) loadRatings();
        }, 60000);
    }

    function start() {
        watchRatings();
        $('head').append('<style id="' + PLUGIN + '-css">' + CSS + '</style>');
        followPlayer();
        Lampa.Component.add(PLUGIN + '_main', MainPage);
        Lampa.Component.add(PLUGIN + '_studio', StudioPage);
        Lampa.Component.add(PLUGIN + '_videos', VideoList);
        Lampa.Component.add(PLUGIN + '_comic', ComicPage);
        Lampa.Component.add(PLUGIN + '_search', SearchPage);
        Lampa.Listener.follow('full', addCardButton);
        addSettings();
        addMenu();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();

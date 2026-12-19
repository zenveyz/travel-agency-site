/* Тексты сайта на трёх языках. Меняйте смело: ключи слева, текст справа.
   Название агентства, телефон и Telegram задаются в SITE ниже. */
(function () {
  'use strict';

  window.SITE = {
    brand: 'Safar',
    phone: '+998 90 000 00 00',      // пример, замените
    telegram: 'safar_travel',        // username без @, пример
    instagram: 'safar.travel',       // пример
    home: { lonlat: [69.28, 41.31] },  // Ташкент
  };

  // Направления: порядок здесь = порядок полёта глобуса.
  // iata: код аэропорта прилёта (для табло вылетов и посадочного талона).
  window.DESTINATIONS = [
    { id: 'turkey',   lonlat: [30.71, 36.89], iso: 792, hours: '4,5', iata: 'AYT' },
    { id: 'egypt',    lonlat: [34.33, 27.92], iso: 818, hours: '5',   iata: 'SSH' },
    { id: 'uae',      lonlat: [55.27, 25.20], iso: 784, hours: '3',   iata: 'DXB' },
    { id: 'thailand', lonlat: [98.39, 7.88],  iso: 764, hours: '7',   iata: 'HKT' },
    { id: 'malaysia', lonlat: [101.69, 3.14], iso: 458, hours: '6,5', iata: 'KUL' },
    { id: 'maldives', lonlat: [73.51, 4.18],  iso: 462, hours: '4,5', iata: 'MLE' },
  ];

  var T = {
    ru: {
      'meta.title': 'Safar: туры из Ташкента в Турцию, ОАЭ, Египет, Таиланд, Малайзию и на Мальдивы',
      'nav.dest': 'Направления', 'nav.hot': 'Горящие туры', 'cta': 'Забронировать', 'home': 'Ташкент',
      'hero.title': 'Весь мир начинается в Ташкенте',
      'hero.sub': 'Подберём тур, оформим всё сами, а вы просто соберёте чемодан.',
      'route.from': 'из Ташкента',
      'route.hours': '≈ {h} ч в пути',
      'turkey.name': 'Турция', 'turkey.place': 'Анталья, Каппадокия, Стамбул',
      'turkey.line': 'Тёплое море, всё включено и шары над Каппадокией на рассвете.',
      'turkey.season': 'Сезон: май – октябрь',
      'egypt.name': 'Египет', 'egypt.place': 'Шарм-эль-Шейх, Хургада',
      'egypt.line': 'Красное море, где рифы начинаются прямо у пирса отеля.',
      'egypt.season': 'Сезон: круглый год',
      'uae.name': 'ОАЭ', 'uae.place': 'Дубай, Абу-Даби',
      'uae.line': 'Ближе всего: три часа, и вы на пляже под небоскрёбами.',
      'uae.season': 'Сезон: октябрь – апрель',
      'thailand.name': 'Таиланд', 'thailand.place': 'Пхукет, Паттайя, Краби',
      'thailand.line': 'Лодки у зелёных скал, ночные рынки и лето посреди зимы.',
      'thailand.season': 'Сезон: ноябрь – апрель',
      'malaysia.name': 'Малайзия', 'malaysia.place': 'Куала-Лумпур, Лангкави, Пенанг',
      'malaysia.line': 'Утром небоскрёбы Куала-Лумпура, вечером тропический пляж Лангкави.',
      'malaysia.season': 'Сезон: декабрь – апрель',
      'maldives.name': 'Мальдивы', 'maldives.place': 'Атоллы Мале и Ари',
      'maldives.line': 'Вилла над бирюзовой лагуной. Тот самый отпуск из мечты.',
      'maldives.season': 'Сезон: ноябрь – апрель',
      'photo.slot': 'Место для фото',
      'pick.title': 'Куда полетим?',
      'pick.sub': 'Шесть направлений, проверенные отели, прямые вылеты.',
      'pick.more': 'Хочу сюда',
      'steps.title': 'Как это работает',
      'steps.1.t': 'Оставляете заявку', 'steps.1.p': 'Пара полей на сайте, и менеджер уже видит её в Telegram.',
      'steps.2.t': 'Получаете подборку', 'steps.2.p': 'В течение часа пришлём 2–3 варианта под ваш бюджет и даты.',
      'steps.3.t': 'Летите', 'steps.3.p': 'Билеты, отель, трансфер и страховка в одном месте.',
      'hot.title': 'Горящие туры',
      'hot.sub': 'Цены, которые держатся несколько дней.',
      'hot.all': 'Все горящие туры',
      'hot.until': 'до {d}', 'hot.nights': '{n} ночей', 'hot.from': 'вылет {d}',
      'hot.empty': 'Сейчас горящих туров нет. Оставьте заявку, и мы сообщим первыми.',
      'hot.page.title': 'Горящие туры из Ташкента',
      'hot.page.sub': 'Обновляем каждый день. Успейте забронировать, пока цена держится.',
      'hot.filter.all': 'Все',
      'hot.person': 'за человека',
      'meals.AI': 'всё включено', 'meals.BB': 'завтраки', 'meals.HB': 'полупансион', 'meals.FB': 'полный пансион', 'meals.RO': 'без питания',
      'book.title': 'Куда вас отправить?',
      'book.sub': 'Заявка придёт менеджеру в Telegram. Ответим в течение часа.',
      'f.name': 'Имя', 'f.phone': 'Телефон', 'f.contact': 'Telegram (необязательно)',
      'f.dest': 'Направление', 'f.dest.any': 'Пока не знаю', 'f.date': 'Когда', 'f.people': 'Сколько человек',
      'f.comment': 'Пожелания', 'f.send': 'Забронировать',
      'f.ok': 'Спасибо! Заявка отправлена, скоро свяжемся.',
      'f.demo': 'Демо-версия: на рабочем сайте эта заявка сразу придёт в Telegram.',
      'f.err': 'Не получилось отправить. Позвоните нам или напишите в Telegram.',
      'f.bad': 'Проверьте имя и телефон.',
      'f.tour': 'Тур',
      'stories.label': 'Сторис о направлениях', 'story.open': '{c}: смотреть сторис',
      'story.prev': 'Назад', 'story.next': 'Дальше', 'story.pause': 'Пауза',
      'story.facts': 'Коротко о поездке', 'story.flight': 'Перелёт', 'story.season': 'Когда ехать', 'story.where': 'Куда',
      'story.deal': 'Горящее предложение', 'story.nodeal': 'Подберём тур под вас',
      'story.nodeal.p': 'Скажите даты и бюджет, пришлём варианты за час.',
      'board.title': 'Ближайшие вылеты', 'board.flight': 'Рейс', 'board.date': 'Вылет', 'board.nights': 'Ночей', 'board.price': 'Цена',
      'board.none': 'Под запрос', 'board.ask': 'Нет горящих дат, подберём под вас',
      'pass.title': 'Посадочный талон', 'pass.passenger': 'Пассажир', 'pass.date': 'Дата', 'pass.pax': 'Мест',
      'pass.issued': 'Талон выдан',
      'foot.rights': 'Все права защищены.',
      'close': 'Закрыть',
    },
    uz: {
      'meta.title': 'Safar: Toshkentdan Turkiya, BAA, Misr, Tailand, Malayziya va Maldivga turlar',
      'nav.dest': "Yo'nalishlar", 'nav.hot': 'Qaynoq turlar', 'cta': 'Band qilish', 'home': 'Toshkent',
      'hero.title': 'Butun dunyo Toshkentdan boshlanadi',
      'hero.sub': "Turni tanlaymiz, hammasini o'zimiz rasmiylashtiramiz, siz faqat chamadon yig'asiz.",
      'route.from': 'Toshkentdan',
      'route.hours': "≈ {h} soat yo'lda",
      'turkey.name': 'Turkiya', 'turkey.place': 'Antaliya, Kappadokiya, Istanbul',
      'turkey.line': "Iliq dengiz, hammasi kiritilgan va tongda Kappadokiya uzra havo sharlari.",
      'turkey.season': 'Mavsum: may – oktabr',
      'egypt.name': 'Misr', 'egypt.place': "Sharm-ash-Shayx, Hurg'ada",
      'egypt.line': "Qizil dengiz: marjon riflari mehmonxona pirsidan boshlanadi.",
      'egypt.season': "Mavsum: yil bo'yi",
      'uae.name': 'BAA', 'uae.place': 'Dubay, Abu-Dabi',
      'uae.line': "Eng yaqini: uch soat va siz osmono'par binolar ostidagi plyajdasiz.",
      'uae.season': 'Mavsum: oktabr – aprel',
      'thailand.name': 'Tailand', 'thailand.place': 'Puket, Pattaya, Krabi',
      'thailand.line': "Yashil qoyalar yonida qayiqlar, tungi bozorlar va qish o'rtasida yoz.",
      'thailand.season': 'Mavsum: noyabr – aprel',
      'malaysia.name': 'Malayziya', 'malaysia.place': 'Kuala-Lumpur, Langkavi, Penang',
      'malaysia.line': "Ertalab Kuala-Lumpur osmono'par binolari, kechqurun Langkavining tropik plyaji.",
      'malaysia.season': 'Mavsum: dekabr – aprel',
      'maldives.name': 'Maldiv', 'maldives.place': 'Male va Ari atollari',
      'maldives.line': "Feruza laguna ustidagi villa. Orzudagi o'sha ta'til.",
      'maldives.season': 'Mavsum: noyabr – aprel',
      'photo.slot': 'Rasm uchun joy',
      'pick.title': 'Qayerga uchamiz?',
      'pick.sub': "Oltita yo'nalish, tekshirilgan mehmonxonalar, to'g'ridan-to'g'ri reyslar.",
      'pick.more': 'Shu yerga',
      'steps.title': 'Bu qanday ishlaydi',
      'steps.1.t': 'Ariza qoldirasiz', 'steps.1.p': "Saytda bir nechta maydon, menejer uni darhol Telegramda ko'radi.",
      'steps.2.t': 'Tanlov olasiz', 'steps.2.p': "Bir soat ichida byudjet va sanalaringizga mos 2–3 variant yuboramiz.",
      'steps.3.t': 'Uchasiz', 'steps.3.p': "Chiptalar, mehmonxona, transfer va sug'urta bir joyda.",
      'hot.title': 'Qaynoq turlar',
      'hot.sub': "Bir necha kun amal qiladigan narxlar.",
      'hot.all': 'Barcha qaynoq turlar',
      'hot.until': '{d} gacha', 'hot.nights': '{n} kecha', 'hot.from': 'uchish {d}',
      'hot.empty': "Hozircha qaynoq turlar yo'q. Ariza qoldiring, birinchi bo'lib xabar beramiz.",
      'hot.page.title': 'Toshkentdan qaynoq turlar',
      'hot.page.sub': "Har kuni yangilaymiz. Narx saqlanib turganda band qilib qoling.",
      'hot.filter.all': 'Hammasi',
      'hot.person': 'bir kishi uchun',
      'meals.AI': 'hammasi kiritilgan', 'meals.BB': 'nonushta', 'meals.HB': 'yarim pansion', 'meals.FB': "to'liq pansion", 'meals.RO': 'ovqatsiz',
      'book.title': "Sizni qayerga jo'natamiz?",
      'book.sub': 'Ariza menejerga Telegramda keladi. Bir soat ichida javob beramiz.',
      'f.name': 'Ism', 'f.phone': 'Telefon', 'f.contact': 'Telegram (ixtiyoriy)',
      'f.dest': "Yo'nalish", 'f.dest.any': 'Hali bilmayman', 'f.date': 'Qachon', 'f.people': 'Necha kishi',
      'f.comment': 'Istaklar', 'f.send': 'Band qilish',
      'f.ok': "Rahmat! Ariza yuborildi, tez orada bog'lanamiz.",
      'f.demo': "Demo versiya: ishchi saytda bu ariza darhol Telegramga keladi.",
      'f.err': "Yuborib bo'lmadi. Bizga qo'ng'iroq qiling yoki Telegramda yozing.",
      'f.bad': 'Ism va telefonni tekshiring.',
      'f.tour': 'Tur',
      'stories.label': "Yo'nalishlar haqida storislar", 'story.open': "{c}: storisni ko'rish",
      'story.prev': 'Orqaga', 'story.next': 'Keyingi', 'story.pause': 'Pauza',
      'story.facts': 'Safar haqida qisqacha', 'story.flight': 'Parvoz', 'story.season': 'Qachon borish kerak', 'story.where': 'Qayerga',
      'story.deal': 'Qaynoq taklif', 'story.nodeal': 'Sizga tur tanlab beramiz',
      'story.nodeal.p': "Sanalar va byudjetni ayting, bir soatda variantlar yuboramiz.",
      'board.title': 'Eng yaqin reyslar', 'board.flight': 'Reys', 'board.date': 'Uchish', 'board.nights': 'Kecha', 'board.price': 'Narx',
      'board.none': "So'rov bo'yicha", 'board.ask': "Qaynoq sanalar yo'q, sizga tanlab beramiz",
      'pass.title': 'Bortga chiqish taloni', 'pass.passenger': "Yo'lovchi", 'pass.date': 'Sana', 'pass.pax': "O'rin",
      'pass.issued': 'Talon berildi',
      'foot.rights': 'Barcha huquqlar himoyalangan.',
      'close': 'Yopish',
    },
    en: {
      'meta.title': 'Safar: trips from Tashkent to Turkey, UAE, Egypt, Thailand, Malaysia and the Maldives',
      'nav.dest': 'Destinations', 'nav.hot': 'Hot deals', 'cta': 'Book a trip', 'home': 'Tashkent',
      'hero.title': 'The whole world starts in Tashkent',
      'hero.sub': 'We pick the trip and handle every detail. You just pack.',
      'route.from': 'from Tashkent',
      'route.hours': '≈ {h} h flight',
      'turkey.name': 'Turkey', 'turkey.place': 'Antalya, Cappadocia, Istanbul',
      'turkey.line': 'Warm sea, all inclusive, and balloons over Cappadocia at sunrise.',
      'turkey.season': 'Season: May – October',
      'egypt.name': 'Egypt', 'egypt.place': 'Sharm El Sheikh, Hurghada',
      'egypt.line': 'The Red Sea, where the reef starts right off the hotel pier.',
      'egypt.season': 'Season: all year',
      'uae.name': 'UAE', 'uae.place': 'Dubai, Abu Dhabi',
      'uae.line': 'The closest one: three hours and you are on a beach under the skyline.',
      'uae.season': 'Season: October – April',
      'thailand.name': 'Thailand', 'thailand.place': 'Phuket, Pattaya, Krabi',
      'thailand.line': 'Boats by green cliffs, night markets, and summer in the middle of winter.',
      'thailand.season': 'Season: November – April',
      'malaysia.name': 'Malaysia', 'malaysia.place': 'Kuala Lumpur, Langkawi, Penang',
      'malaysia.line': 'Kuala Lumpur towers in the morning, a tropical Langkawi beach by evening.',
      'malaysia.season': 'Season: December – April',
      'maldives.name': 'Maldives', 'maldives.place': 'Malé and Ari atolls',
      'maldives.line': 'A villa over a turquoise lagoon. That holiday you keep picturing.',
      'maldives.season': 'Season: November – April',
      'photo.slot': 'Photo goes here',
      'pick.title': 'Where to?',
      'pick.sub': 'Six destinations, hotels we have checked, direct flights.',
      'pick.more': 'Take me there',
      'steps.title': 'How it works',
      'steps.1.t': 'Send a request', 'steps.1.p': 'A few fields on the site, and a manager sees it in Telegram right away.',
      'steps.2.t': 'Get options', 'steps.2.p': 'Within an hour we send 2–3 options for your budget and dates.',
      'steps.3.t': 'Fly', 'steps.3.p': 'Tickets, hotel, transfer and insurance in one place.',
      'hot.title': 'Hot deals',
      'hot.sub': 'Prices that only hold for a few days.',
      'hot.all': 'All hot deals',
      'hot.until': 'until {d}', 'hot.nights': '{n} nights', 'hot.from': 'departs {d}',
      'hot.empty': 'No hot deals right now. Leave a request and you will hear first.',
      'hot.page.title': 'Hot deals from Tashkent',
      'hot.page.sub': 'Updated daily. Book while the price holds.',
      'hot.filter.all': 'All',
      'hot.person': 'per person',
      'meals.AI': 'all inclusive', 'meals.BB': 'breakfast', 'meals.HB': 'half board', 'meals.FB': 'full board', 'meals.RO': 'room only',
      'book.title': 'Where shall we send you?',
      'book.sub': 'Your request goes straight to a manager in Telegram. We reply within an hour.',
      'f.name': 'Name', 'f.phone': 'Phone', 'f.contact': 'Telegram (optional)',
      'f.dest': 'Destination', 'f.dest.any': 'Not sure yet', 'f.date': 'When', 'f.people': 'Travellers',
      'f.comment': 'Anything else', 'f.send': 'Book a trip',
      'f.ok': 'Thank you! Request sent, we will be in touch soon.',
      'f.demo': 'Demo version: on the live site this request goes straight to Telegram.',
      'f.err': 'Could not send. Please call us or message us on Telegram.',
      'f.bad': 'Please check your name and phone.',
      'f.tour': 'Trip',
      'stories.label': 'Destination stories', 'story.open': '{c}: watch stories',
      'story.prev': 'Previous', 'story.next': 'Next', 'story.pause': 'Pause',
      'story.facts': 'The trip in short', 'story.flight': 'Flight', 'story.season': 'When to go', 'story.where': 'Where',
      'story.deal': 'Hot deal', 'story.nodeal': "We'll find a trip for you",
      'story.nodeal.p': 'Tell us your dates and budget, options within an hour.',
      'board.title': 'Next departures', 'board.flight': 'Flight', 'board.date': 'Departs', 'board.nights': 'Nights', 'board.price': 'Price',
      'board.none': 'On request', 'board.ask': 'No hot dates, we will pick some for you',
      'pass.title': 'Boarding pass', 'pass.passenger': 'Passenger', 'pass.date': 'Date', 'pass.pax': 'Seats',
      'pass.issued': 'Pass issued',
      'foot.rights': 'All rights reserved.',
      'close': 'Close',
    },
  };

  var LANGS = ['ru', 'uz', 'en'];
  function detect() {
    var q = new URLSearchParams(location.search).get('lang');
    if (LANGS.indexOf(q) > -1) return q;
    try { var s = localStorage.getItem('lang'); if (LANGS.indexOf(s) > -1) return s; } catch (e) {}
    var n = (navigator.language || 'ru').slice(0, 2);
    return LANGS.indexOf(n) > -1 ? n : 'ru';
  }

  var I18N = {
    lang: detect(),
    langs: LANGS,
    t: function (key, vars) {
      var s = (T[I18N.lang] && T[I18N.lang][key]) || T.ru[key] || key;
      if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
      return s;
    },
    pick: function (obj) { return obj ? (obj[I18N.lang] || obj.ru || '') : ''; },
    apply: function (root) {
      root = root || document;
      document.documentElement.lang = I18N.lang;
      root.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = I18N.t(el.getAttribute('data-i18n')); });
      root.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.placeholder = I18N.t(el.getAttribute('data-i18n-ph')); });
      root.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', I18N.t(el.getAttribute('data-i18n-aria'))); });
      var tt = document.querySelector('title[data-i18n-title]');
      if (tt) document.title = I18N.t(tt.getAttribute('data-i18n-title'));
      root.querySelectorAll('[data-brand]').forEach(function (el) { el.textContent = SITE.brand; });
      root.querySelectorAll('.lang button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.lang === I18N.lang));
      });
    },
    set: function (l) {
      if (LANGS.indexOf(l) < 0) return;
      I18N.lang = l;
      try { localStorage.setItem('lang', l); } catch (e) {}
      I18N.apply();
      document.dispatchEvent(new CustomEvent('langchange', { detail: l }));
    },
    date: function (iso) {
      if (!iso) return '';
      var d = new Date(iso + 'T00:00:00');
      var loc = { ru: 'ru-RU', uz: 'uz-Latn-UZ', en: 'en-GB' }[I18N.lang];
      try { return d.toLocaleDateString(loc, { day: 'numeric', month: 'short' }); } catch (e) { return iso; }
    },
  };
  window.I18N = I18N;

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lang button');
    if (b) I18N.set(b.dataset.lang);
  });
  document.addEventListener('DOMContentLoaded', function () { I18N.apply(); });
})();

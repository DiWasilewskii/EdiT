/* =====================================================================
   ОЧІ ТАЙГЕРА — зіниці стежать за курсором (або пальцем на телефоні)
   Працює з усіма Тайгерами на сторінці (клас .tiger-svg з js/tiger-rig.js).
   У кожному оці: білок — перший елемент .t-eye-l / .t-eye-r,
   зіниця з відблиском — група .t-pupil-l / .t-pupil-r, її ми й зсуваємо.
   Голова теж трохи тягнеться за поглядом (змінні --look-x / --look-y, їх читає js/tiger-rig.js).
   Коли курсор довго стоїть або його немає (телефон), Тайгер сам роззирається.
   ===================================================================== */
(function () {
  "use strict";

  var ЗСУВ_X = 6;     // наскільки далеко зіниця може відійти вбік (одиниці SVG)
  var ЗСУВ_Y = 5;     // і вгору-вниз
  var ПЛАВНІСТЬ = 140; // що більше, то повільніше зіниця «доходить» до краю ока

  var СПОКІЙ = 5000;   // мс без руху курсора, після яких Тайгер роззирається

  var меншеРуху = window.matchMedia("(prefers-reduced-motion: reduce)");
  var x = null, y = null;   // де зараз курсор (null — дивимося прямо)
  var чекає = false;
  var погляд = null;        // куди дивиться сам: [x, y] від -1 до 1 (null — стежить за курсором)
  var таймер = null;

  function оновити() {
    чекає = false;
    var тигри = document.querySelectorAll(".tiger-svg");
    for (var i = 0; i < тигри.length; i++) {
      // Тайгер, що йде ліворуч, віддзеркалений — для нього «вправо» і «вліво» міняються
      var дзеркало = тигри[i].closest(".is-facing-left") ? -1 : 1;
      голова(тигри[i], дзеркало);
      ["l", "r"].forEach(function (бік) {
        var око = тигри[i].querySelector(".t-eye-" + бік);
        var зіниця = тигри[i].querySelector(".t-pupil-" + бік);
        if (!око || !зіниця) return;
        if (x === null && !погляд) { зіниця.style.transform = ""; return; }

        var н = напрям(око.firstElementChild);
        if (!н) return;
        var зx = н[0] * дзеркало * ЗСУВ_X;
        var зy = н[1] * ЗСУВ_Y;

        // не випускаємо зіницю за край білка (у різних позах зіниці стоять по-різному)
        var м = місце(око, зіниця);
        var рx = зx > 0 ? м.праворуч : м.ліворуч;
        var рy = зy > 0 ? м.вниз : м.вгору;
        var вихід = (рx > 0 ? (зx * зx) / (рx * рx) : (зx ? Infinity : 0)) +
                    (рy > 0 ? (зy * зy) / (рy * рy) : (зy ? Infinity : 0));
        if (вихід > 1) {
          var к = isFinite(вихід) ? 1 / Math.sqrt(вихід) : 0;
          зx *= к; зy *= к;
        }
        зіниця.style.transform = "translate(" + зx.toFixed(2) + "px," + зy.toFixed(2) + "px)";
      });
    }
  }

  // Куди дивитися від цього елемента: [x, y] від -1 до 1.
  // Чим далі курсор — тим ближче до 1 (зіниця біля краю ока).
  function напрям(елемент) {
    if (погляд) return погляд;
    if (x === null) return [0, 0];
    var р = елемент.getBoundingClientRect();
    if (!р.width) return null;
    var dx = x - (р.left + р.width / 2);
    var dy = y - (р.top + р.height / 2);
    var дільник = Math.sqrt(dx * dx + dy * dy) + ПЛАВНІСТЬ;
    return [dx / дільник, dy / дільник];
  }

  function голова(тигр, дзеркало) {
    if (меншеРуху.matches) return;
    var н = напрям(тигр);
    if (!н) return;
    тигр.style.setProperty("--look-x", (н[0] * дзеркало).toFixed(2));
    тигр.style.setProperty("--look-y", н[1].toFixed(2));
  }

  // Роззирається: глянув кудись — затримався — знову за курсором (або прямо) — і так по колу
  function чекатиСпокою(мс) {
    clearTimeout(таймер);
    if (меншеРуху.matches) return;
    таймер = setTimeout(function () {
      погляд = погляд ? null : [Math.random() * 1.8 - 0.9, Math.random() * 1.2 - 0.7];
      if (!document.hidden) запланувати();
      чекатиСпокою(погляд ? 900 + Math.random() * 1200 : 2000 + Math.random() * 3500);
    }, мс);
  }

  // Скільки місця має зіниця всередині білка в кожен бік (одиниці SVG).
  // Рахуємо один раз для кожного ока і запам'ятовуємо.
  var ЗАПАС = 3.5; // половина обведення білка + трохи повітря
  var кеш = new WeakMap();
  function місце(око, зіниця) {
    var м = кеш.get(зіниця);
    if (м) return м;
    var б = око.firstElementChild.getBBox();
    var з = зіниця.firstElementChild.getBBox();
    м = {
      ліворуч:  Math.max(0, з.x - б.x - ЗАПАС),
      праворуч: Math.max(0, (б.x + б.width) - (з.x + з.width) - ЗАПАС),
      вгору:    Math.max(0, з.y - б.y - ЗАПАС),
      вниз:     Math.max(0, (б.y + б.height) - (з.y + з.height) - ЗАПАС)
    };
    кеш.set(зіниця, м);
    return м;
  }

  function запланувати() {
    if (!чекає) { чекає = true; requestAnimationFrame(оновити); }
  }

  function дивисьНа(новийX, новийY) {
    x = новийX; y = новийY; погляд = null;
    запланувати();
    чекатиСпокою(СПОКІЙ);
  }

  document.addEventListener("mousemove", function (е) { дивисьНа(е.clientX, е.clientY); }, { passive: true });
  document.addEventListener("touchstart", function (е) {
    var т = е.touches[0]; if (т) дивисьНа(т.clientX, т.clientY);
  }, { passive: true });
  document.addEventListener("touchmove", function (е) {
    var т = е.touches[0]; if (т) дивисьНа(т.clientX, т.clientY);
  }, { passive: true });

  // курсор пішов за межі вікна — Тайгер знову дивиться прямо
  document.addEventListener("mouseout", function (е) {
    if (!е.relatedTarget) дивисьНа(null, null);
  });

  // сторінку прокрутили або перемалювали — очі мають дивитися туди ж
  window.addEventListener("scroll", запланувати, { passive: true });
  window.addEventListener("hashchange", function () { setTimeout(запланувати, 50); });

  чекатиСпокою(СПОКІЙ);
})();

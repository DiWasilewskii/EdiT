/* =====================================================================
   EdiT — ЛОГІКА САЙТУ
   ---------------------------------------------------------------------
   Тут НЕ потрібно нічого змінювати, щоб додати тему.
   Теми лежать у файлі js/topics.js.

   Як влаштовано:
   • Сайт — одна сторінка. Адреса після # показує, що відкрито:
       #/                     — головна
       #/klas/5               — 5 клас
       #/klas/5/tema/1        — тема №1 у 5 класі
       #/poza                 — «Корисне поза програмою»
       #/poza/tema/1          — тема №1 «Поза програмою»
       #/veb, #/inzh          — додаткові заняття (список НАПРЯМИ в topics.js)
       #/veb/tema/1           — тема №1 додаткового заняття
   • Прогрес («тема пройдена ✓») зберігається в браузері (localStorage).
   ===================================================================== */

(function () {
  "use strict";

  /* ---------- Налаштування ---------- */
  const КЛАСИ = [2, 3, 4, 5, 6, 7, 8, 9];
  const КЛАСИ_ПО_КРОКАХ = [2, 3, 4, 5, 6, 7, 8, 9];   // у цих класах (і в усіх додаткових заняттях) урок показується по одному кроку на екран (css/steps.css)
  const КЛЮЧ_КРОКІВ = "edit-kroky";   // які кроки уроку вже виконано і на якому зупинились
  const ВІКОВІ_ГРУПИ = [
    { код: "2-4", назва: "2–4 клас" },
    { код: "5-6", назва: "5–6 клас" },
    { код: "7-9", назва: "7–9 клас" }
  ];
  const КЛЮЧ_ПРОГРЕСУ = "edit-progress";
  const КЛЮЧ_ФІЛЬТРІВ = "edit-filters";
  const КЛЮЧ_РОЗДІЛІВ = "edit-open-sections";   // які розділи класів розгорнуто

  const app = document.getElementById("app");
  const menu = document.getElementById("mainMenu");
  const menuBtn = document.getElementById("menuBtn");

  /* =================================================================
     АНІМОВАНИЙ ЛОГОТИП У ШАПЦІ
     Слова по колу, буква за буквою: EdiT → Education → Digital → Innovation → Technology → EdiT …
     Щоб змінити слова чи швидкість — правте значення нижче.
     ================================================================= */
  const СЛОВА_ЛОГО = ["EdiT", "Education", "Digital", "Innovation", "Technology"];
  const ПАУЗА_EDIT = 2600;   // скільки мс показується «EdiT»
  const ПАУЗА_СЛОВА = 1500;  // скільки мс показується кожне інше слово
  const ШВИДКІСТЬ_ДРУКУ = 90;  // мс між появою букв
  const ШВИДКІСТЬ_СТИРАННЯ = 55; // мс між зникненням букв

  (function анімуватиЛого() {
    const лого = document.getElementById("headerLogo");
    if (!лого) return;
    // Якщо людина вимкнула анімацію в системі — лишаємо просто «EdiT»
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let номерСлова = 0;

    function надрукувати(слово, далі) {
      лого.textContent = "";
      лого.classList.toggle("is-word", номерСлова > 0);   // довгі слова вміщаються у вільне місце (css/theme.css)
      let і = 0;
      (function крок() {
        if (і >= слово.length) return далі();
        const буква = document.createElement("span");
        // У словах-розшифруваннях перша буква помаранчева, решта світліші
        буква.className = "ch" + (номерСлова > 0 && і > 0 ? " ch--rest" : "");
        буква.textContent = слово[і];
        лого.appendChild(буква);
        і++;
        setTimeout(крок, ШВИДКІСТЬ_ДРУКУ);
      })();
    }

    function стерти(далі) {
      const букви = Array.prototype.slice.call(лого.children);
      (function крок() {
        const остання = букви.pop();
        if (!остання) return далі();
        остання.classList.add("ch--out");
        setTimeout(function () { остання.remove(); крок(); }, ШВИДКІСТЬ_СТИРАННЯ);
      })();
    }

    function цикл() {
      надрукувати(СЛОВА_ЛОГО[номерСлова], function () {
        setTimeout(function () {
          стерти(function () {
            номерСлова = (номерСлова + 1) % СЛОВА_ЛОГО.length;
            цикл();
          });
        }, номерСлова === 0 ? ПАУЗА_EDIT : ПАУЗА_СЛОВА);
      });
    }

    // Спочатку показуємо готове «EdiT», а потім запускаємо зміну слів
    setTimeout(function () {
      стерти(function () { номерСлова = 1; цикл(); });
    }, ПАУЗА_EDIT);
    // Перетворюємо початковий текст на букви-спани, щоб їх можна було стерти по одній
    лого.innerHTML = "";
    СЛОВА_ЛОГО[0].split("").forEach(function (б) {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = б;
      лого.appendChild(s);
    });
  })();

  /* ---------- Перевірка, що файл з темами завантажився ---------- */
  if (typeof ТЕМИ_КЛАСІВ === "undefined" || typeof ТЕМИ_ПОЗА_ПРОГРАМОЮ === "undefined" || typeof КАТЕГОРІЇ === "undefined" ||
      typeof НАПРЯМИ === "undefined" || typeof ТЕМИ_НАПРЯМІВ === "undefined") {
    app.innerHTML =
      '<div class="block"><h2>Ой! Не вдалося прочитати теми</h2>' +
      "<p>Схоже, у файлі <b>js/topics.js</b> є помилка: пропущена кома, лапка або дужка. " +
      "Перевірте останню додану тему.</p></div>";
    return;
  }

  /* =================================================================
     ДОПОМІЖНІ ФУНКЦІЇ
     ================================================================= */

  // Захищає звичайний текст (назва, опис) від випадкових HTML-тегів
  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Вік за номером класу: 2–4, 5–6 або 7–9
  function вікКласу(клас) {
    if (клас <= 4) return "2-4";
    if (клас <= 6) return "5-6";
    return "7-9";
  }

  // Змінює стиль сторінки під вік (розмір шрифту, кнопок тощо)
  function встановитиВік(вік) {
    document.body.classList.remove("vik-2-4", "vik-5-6", "vik-7-9");
    if (вік) document.body.classList.add("vik-" + вік);
  }

  // Безпечна робота з пам'яттю браузера (у приватному режимі може не працювати)
  function прочитати(ключ, запасне) {
    try {
      const дані = JSON.parse(localStorage.getItem(ключ));
      return дані == null ? запасне : дані;
    } catch (e) { return запасне; }
  }
  function записати(ключ, значення) {
    try { localStorage.setItem(ключ, JSON.stringify(значення)); } catch (e) { /* без збереження */ }
  }

  /* ---------- Прогрес ---------- */
  function ключКласу(тема) { return "k" + тема.клас + "-" + тема.номер; }
  function ключПоза(тема) { return "p-" + тема.номер; }
  function ключНапряму(тема) { return тема.напрям + "-" + тема.номер; }

  function пройдено(ключ) { return !!прочитати(КЛЮЧ_ПРОГРЕСУ, {})[ключ]; }
  function позначити(ключ, значення) {
    const прогрес = прочитати(КЛЮЧ_ПРОГРЕСУ, {});
    if (значення) прогрес[ключ] = true; else delete прогрес[ключ];
    записати(КЛЮЧ_ПРОГРЕСУ, прогрес);
  }

  /* ---------- Пошук тем ---------- */
  function темиКласу(клас) {
    return ТЕМИ_КЛАСІВ
      .filter(function (т) { return т.клас === клас; })
      .sort(function (а, б) { return а.номер - б.номер; });
  }
  function темиНапряму(код) {
    return ТЕМИ_НАПРЯМІВ
      .filter(function (т) { return т.напрям === код; })
      .sort(function (а, б) { return а.номер - б.номер; });
  }
  function іконкаКатегорії(назва) {
    const к = КАТЕГОРІЇ.find(function (к) { return к.назва === назва; });
    return значок(к ? к.іконка : "📌", "ico--sm");
  }

  // Українська множина: 1 вправа, 3 вправи, 5 вправ, 21 вправа
  function множина(n, одна, кілька, багато) {
    const д = n % 10, с = n % 100;
    if (д === 1 && с !== 11) return одна;
    if (д >= 2 && д <= 4 && (с < 12 || с > 14)) return кілька;
    return багато;
  }

  // Іконка: шлях до SVG-файлу (img/icons/…) або емодзі
  function значок(значення, клас) {
    const к = клас ? " " + клас : "";
    if (/\.svg$/i.test(String(значення || ""))) {
      return '<img class="ico' + к + '" src="' + esc(значення) + '" alt="" aria-hidden="true">';
    }
    return '<span class="ico-emoji' + к + '" aria-hidden="true">' + esc(значення || "") + "</span>";
  }
  // Іконка інтерфейсу з img/icons/ui-….svg
  function ui(назва) { return значок("img/icons/ui-" + назва + ".svg", "ico--ui"); }
  function назваВіку(код) {
    const г = ВІКОВІ_ГРУПИ.find(function (г) { return г.код === код; });
    return г ? г.назва : код;
  }

  /* =================================================================
     ТАЙГЕР — маскот (малюнок + бульбашка з підказкою)
     Один персонаж зі скелетом (js/tiger-rig.js), пози:
       hello — вітається      tip   — дає підказку
       happy — радіє          think — думає
       oops  — здивований
     ================================================================= */
  // Малюнок Тайгера вбудовується в сторінку (js/tiger-rig.js), щоб він міг
  // кліпати, махати лапою і стежити очима за курсором (js/tiger-eyes.js).
  // Якщо tiger-rig.js не завантажився — показуємо звичайну картинку.
  function малюнокТайгера(поза, клас, підпис) {
    const svg = window.TIGER_ART && window.TIGER_ART[поза];
    if (!svg) {
      return '<img class="' + клас + '" src="img/tiger/' + поза + '.svg" alt="' + (підпис || "") + '" width="96" height="96">';
    }
    // Випадкова фаза, щоб кілька Тайгерів на сторінці не рухались однаково
    const фаза = " style=\"--t-d:-" + (Math.random() * 7).toFixed(2) + "s\"";
    return '<span class="' + клас + ' tiger-art"' + фаза + (підпис ? ' role="img" aria-label="' + підпис + '"' : "") + ">" + svg + "</span>";
  }

  // Натискання на Тайгера відкриває помічника (див. «ТАЙГЕР-ПОМІЧНИК» внизу файлу)
  function тайгер(текст, поза) {
    return '<aside class="tiger" aria-label="Підказка">' +
      '<button type="button" class="tiger__btn" data-helper title="Натисни — Тайгер допоможе" aria-label="Попросити Тайгера про допомогу">' +
      малюнокТайгера(поза || "tip", "tiger__pic") + "</button>" +
      '<div class="tiger__bubble"><span class="tiger__name">Тайгер</span>' + текст + "</div></aside>";
  }

  /* =================================================================
     ТЕРМІНИ З ПОЯСНЕННЯМ ТАЙГЕРА
     У темі можна задати поле
         терміни: { "command": "пояснення…", "float": "пояснення…" }
     і в будь-якому тексті теми чи її уроку писати {{command}} або
     {{command|<code>command=</code>}} (після | — що показати на сторінці).
     Таке слово підкреслюється пунктиром; натискання відкриває Тайгера
     з поясненням. Усі терміни теми ще й зібрані в «Словничку» вгорі.
     ================================================================= */
  const ШАБЛОН_ТЕРМІНА = /\{\{([^{}|]+)(?:\|([^{}]+))?\}\}/g;

  function кнопкаТерміна(ключ, підпис) {
    return '<span class="term" role="button" tabindex="0" data-term="' + esc(ключ) +
      '" title="Натисни — Тайгер пояснить">' + підпис + "</span>";
  }

  // Копія даних теми/уроку, де {{…}} замінено на клікабельні терміни
  function зТермінами(дані, терміни) {
    if (!терміни || !дані) return дані;
    function рядок(р) {
      return р.replace(ШАБЛОН_ТЕРМІНА, function (_, ключ, підпис) {
        ключ = ключ.trim();
        if (!(ключ in терміни)) { console.warn("Немає терміна:", ключ); return підпис || ключ; }
        return кнопкаТерміна(ключ, підпис || ключ);
      });
    }
    function обійти(з, ключПоля) {
      if (typeof з === "string") return рядок(з);
      if (Array.isArray(з)) return з.map(function (е) { return обійти(е); });
      if (з && typeof з === "object") {
        if (ключПоля === "терміни" || ключПоля === "зразок") return з;
        const н = {};
        Object.keys(з).forEach(function (к) { н[к] = обійти(з[к], к); });
        return н;
      }
      return з;
    }
    return обійти(дані);
  }

  // «Словничок теми»: усі терміни одним рядком
  function словничок(терміни) {
    if (!терміни) return "";
    const ключі = Object.keys(терміни);
    if (!ключі.length) return "";
    return '<div class="glossary"><p class="glossary__hint">' + малюнокТайгера("tip", "glossary__pic") +
      "<span><b>Не знаєш слово?</b> Слова з пунктирним підкресленням можна натискати — Тайгер пояснить, що це. " +
      "Ось усі слова теми:</span></p><div class=\"glossary__list\">" +
      ключі.map(function (к) { return кнопкаТерміна(к, esc(к)); }).join("") + "</div></div>";
  }

  // Готовий код-зразок (ховається, поки учень не натисне)
  function блокЗразка(з) {
    return '<details class="sample"><summary>' + ui("star") + " " + esc(з.підпис || "Подивитися готовий код") + "</summary>" +
      (з.порада ? '<p class="sample__tip">' + з.порада + "</p>" : "") +
      '<div class="sample__box"><button type="button" class="btn btn--ghost sample__copy" data-copy>Скопіювати код</button>' +
      '<pre class="code-block"><code>' + esc(з.код) + "</code></pre></div></details>";
  }
  document.addEventListener("click", function (e) {
    const к = e.target.closest && e.target.closest("[data-copy]");
    if (!к) return;
    const код = к.parentNode.querySelector("pre").textContent;
    function готово(текст) { к.textContent = текст; setTimeout(function () { к.textContent = "Скопіювати код"; }, 2000); }
    if (navigator.clipboard) navigator.clipboard.writeText(код).then(function () { готово("Скопійовано ✓"); }, function () { готово("Не вдалося — виділи код вручну"); });
    else готово("Виділи код і натисни Ctrl + C");
  });

  /* =================================================================
     НАВІГАЦІЯ: меню, хлібні крихти, кнопка «Назад»
     ================================================================= */
  // інше: false, true («Поза програмою») або код додаткового заняття
  function намалюватиМеню(поточнийКлас, інше) {
    let html = '<div class="menu__grid">' +
      '<a href="#/"' + (!поточнийКлас && !інше ? ' class="is-current"' : "") + ">Головна</a>";
    КЛАСИ.forEach(function (к) {
      html += '<a href="#/klas/' + к + '"' + (к === поточнийКлас ? ' class="is-current"' : "") + ">" + к + " клас</a>";
    });
    html += '<div class="menu__tracks">' + НАПРЯМИ.map(function (н) {
      return '<a href="#/' + н.код + '"' + (н.код === інше ? ' class="is-current"' : "") + ">" + esc(н.назва) + "</a>";
    }).join("") + "</div>";
    html += '<a href="#/poza" class="menu__extra">Корисне поза програмою</a></div>';
    menu.innerHTML = html;
  }

  function закритиМеню() {
    menu.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }

  menuBtn.addEventListener("click", function () {
    const відкрите = menu.classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", String(відкрите));
  });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) закритиМеню(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") закритиМеню(); });

  // крихти: масив [{назва, посилання}], останній — поточна сторінка
  // назад: адреса, куди веде кнопка «Назад»
  function навігація(крихти, назад) {
    let html = '<div class="navline">';
    if (назад) html += '<a class="btn btn--ghost back-btn" href="' + назад + '">← Назад</a>';
    html += '<nav aria-label="Ви тут"><ol class="crumbs">';
    крихти.forEach(function (к, і) {
      if (і === крихти.length - 1) html += '<li><span aria-current="page">' + esc(к.назва) + "</span></li>";
      else html += '<li><a href="' + к.посилання + '">' + esc(к.назва) + "</a></li>";
    });
    return html + "</ol></nav></div>";
  }

  /* =================================================================
     СТОРІНКИ
     ================================================================= */

  /* ---------- Головна ---------- */
  function сторінкаГоловна() {
    встановитиВік(null);
    const слова = [["E", "Education"], ["d", "Digital"], ["i", "Innovation"], ["T", "Technology"]];

    let html = '<section class="hero">' +
      '<h1 class="logo" aria-label="EdiT: Education, Digital, Innovation, Technology" lang="en">';
    слова.forEach(function (с) {
      html += '<span class="logo__item" aria-hidden="true"><span class="logo__letter">' + с[0] +
        '</span><span class="logo__word">' + с[1] + "</span></span>";
    });
    html += "</h1></section>";

    html += тайгер("Привіт! Я Тайгер. Обери свій клас, щоб побачити теми.", "hello");

    html += '<h2>Обери клас</h2><div class="grades">';
    КЛАСИ.forEach(function (к) {
      const теми = темиКласу(к);
      const готово = теми.filter(function (т) { return пройдено(ключКласу(т)); }).length;
      const вид = к <= 4 ? " grade-card--young" : (к >= 7 ? " grade-card--older" : "");
      html += '<a class="grade-card' + вид + '" href="#/klas/' + к + '">' +
        (теми.length ? '<span class="grade-card__progress">' + готово + "/" + теми.length + " ✓</span>" : "") +
        '<span class="grade-card__num">' + к + '</span><span class="grade-card__label">клас</span></a>';
    });
    html += "</div>";

    html += '<h2>Додаткові заняття</h2><div class="tracks">';
    НАПРЯМИ.forEach(function (н) {
      const теми = темиНапряму(н.код);
      const готово = теми.filter(function (т) { return пройдено(ключНапряму(т)); }).length;
      html += '<a class="track-card" href="#/' + н.код + '"><span class="track-card__icon">' + значок(н.іконка) + "</span>" +
        '<span class="track-card__body"><span class="track-card__name">' + esc(н.назва) + "</span>" +
        (теми.length ? '<span class="track-card__progress">' + готово + "/" + теми.length + " ✓</span>" : "") + "</span></a>";
    });
    html += "</div>";

    html += '<a class="extra-btn" href="#/poza">' + значок("img/icons/ui-star-light.svg", "ico--lg") + ' Корисне поза програмою</a>';

    app.innerHTML = html;
    намалюватиМеню(null, false);
  }

  /* ---------- Картка теми (спільна для класів і «Поза програмою») ---------- */
  function карткаТеми(тема, посилання, готово, мітка) {
    return '<a class="topic-card' + (готово ? " is-done" : "") + '" href="' + посилання + '">' +
      (готово ? '<span class="topic-card__done">пройдено ✓</span>' : "") +
      '<span class="topic-card__top"><span class="topic-card__icon">' + значок(тема.іконка || "img/icons/ui-book.svg") +
      '</span><span class="topic-card__num">Тема ' + esc(тема.номер) + "</span></span>" +
      (мітка ? '<span class="topic-card__tag">' + мітка + "</span>" : "") +
      '<h3 class="topic-card__title">' + esc(тема.назва) + "</h3>" +
      '<p class="topic-card__desc">' + esc(тема.опис) + "</p></a>";
  }

  function порожньо(текст) {
    return '<div class="empty">' +
      "<h2>" + текст + "</h2>" + тайгер("Загляни сюди трохи згодом — тут з'являться нові завдання.", "think") + "</div>";
  }

  /* ---------- Список тем, зібраних у розділи (спільний для класів і додаткових занять) ---------- */
  // н: { код, адреса, ключПрогресу(тема), ключУроку(тема) }
  function темиЗаРозділами(теми, н) {
    if (!теми.length) return порожньо("Теми скоро з'являться");
    let html = "";
    // Групуємо теми за полем «розділ» (у порядку появи). Теми без розділу — в окремій групі.
    const групи = [];
    теми.forEach(function (т) {
      const назва = т.розділ || "";
      let група = групи.find(function (г) { return г.назва === назва; });
      if (!група) { група = { назва: назва, теми: [] }; групи.push(група); }
      група.теми.push(т);
    });
    // Розділи згорнуті: картки тем з'являються після натискання на назву розділу.
    // Розгорнуті розділи запам'ятовуються, щоб після повернення з теми не відкривати їх знову.
    const відкриті = прочитати(КЛЮЧ_РОЗДІЛІВ, {});
    групи.forEach(function (г, гІ) {
      const картки = г.теми.map(function (т) {
        const мітка = урокДля(н.ключУроку(т)) ? значок("img/icons/ui-play.svg", "ico--sm") + " Інтерактивний урок" : "";
        return карткаТеми(т, н.адреса + "/tema/" + т.номер, пройдено(н.ключПрогресу(т)), мітка);
      }).join("");
      // Теми без розділу показуємо одразу, без кнопки
      if (!г.назва) { html += '<div class="topics">' + картки + "</div>"; return; }

      const ключ = н.код + ":" + г.назва;
      const відкрито = !!відкриті[ключ];
      const готово = г.теми.filter(function (т) { return пройдено(н.ключПрогресу(т)); }).length;
      const idКарток = "rozdil-" + н.код + "-" + гІ;
      html += '<section class="section-group' + (відкрито ? " is-open" : "") + '">' +
        '<h2 class="section-title section-toggle-wrap"><button type="button" class="section-toggle" aria-expanded="' + відкрито +
        '" aria-controls="' + idКарток + '" data-key="' + esc(ключ) + '">' +
        '<span class="section-toggle__name">' + esc(г.назва) + "</span>" +
        '<span class="section-toggle__meta">' + г.теми.length + " " + множина(г.теми.length, "тема", "теми", "тем") +
        " · пройдено " + готово + "</span>" +
        '<span class="section-toggle__arrow" aria-hidden="true">▾</span></button></h2>' +
        '<div class="topics" id="' + idКарток + '"' + (відкрито ? "" : " hidden") + ">" + картки + "</div></section>";
    });
    return html;
  }

  function увімкнутиРозділи() {
    // Розгортання / згортання розділів
    app.querySelectorAll(".section-toggle").forEach(function (к) {
      к.addEventListener("click", function () {
        const відкрито = к.getAttribute("aria-expanded") !== "true";
        к.setAttribute("aria-expanded", String(відкрито));
        к.closest(".section-group").classList.toggle("is-open", відкрито);
        document.getElementById(к.getAttribute("aria-controls")).hidden = !відкрито;
        const стан = прочитати(КЛЮЧ_РОЗДІЛІВ, {});
        if (відкрито) стан[к.dataset.key] = true; else delete стан[к.dataset.key];
        записати(КЛЮЧ_РОЗДІЛІВ, стан);
      });
    });
  }

  /* ---------- Сторінка додаткового заняття: Веброзробка, Інженерія ---------- */
  function сторінкаНапряму(напрям) {
    встановитиВік(null);
    app.innerHTML = навігація([{ назва: "Головна", посилання: "#/" }, { назва: напрям.назва }], "#/") +
      '<div class="page-head"><h1>' + esc(напрям.назва) + "</h1></div><p>" + esc(напрям.опис) + "</p>" +
      темиЗаРозділами(темиНапряму(напрям.код), {
        код: напрям.код, адреса: "#/" + напрям.код, ключПрогресу: ключНапряму, ключУроку: ключНапряму
      });
    намалюватиМеню(null, напрям.код);
    увімкнутиРозділи();
  }

  /* ---------- Сторінка класу ---------- */
  function сторінкаКласу(клас) {
    встановитиВік(вікКласу(клас));
    const теми = темиКласу(клас);

    let html = навігація([{ назва: "Головна", посилання: "#/" }, { назва: клас + " клас" }], "#/") +
      '<div class="page-head"><h1>' + клас + " клас</h1></div>";

    html += темиЗаРозділами(теми, {
      код: клас, адреса: "#/klas/" + клас, ключПрогресу: ключКласу,
      ключУроку: function (т) { return клас + "-" + т.номер; }
    });

    app.innerHTML = html;
    намалюватиМеню(клас, false);

    увімкнутиРозділи();
  }

  /* ---------- «Корисне поза програмою» ---------- */
  function сторінкаПоза() {
    const фільтр = прочитати(КЛЮЧ_ФІЛЬТРІВ, { вік: "", категорія: "" });
    встановитиВік(фільтр.вік || null);

    let html = навігація([{ назва: "Головна", посилання: "#/" }, { назва: "Корисне поза програмою" }], "#/") +
      '<div class="page-head"><h1>Корисне поза програмою</h1></div>' +
      "<p>Цікаві теми, яких немає в підручнику. Обери свій вік і те, що тобі до вподоби.</p>";

    // Фільтр за віком
    html += '<div class="filters"><p class="filters__label">Вік:</p><div class="chips">' +
      кнопкаФільтра("вік", "", "Усі", фільтр.вік);
    ВІКОВІ_ГРУПИ.forEach(function (г) { html += кнопкаФільтра("вік", г.код, г.назва, фільтр.вік); });
    html += '</div><p class="filters__label">Категорія:</p><div class="chips">' +
      кнопкаФільтра("категорія", "", "Усі", фільтр.категорія);
    КАТЕГОРІЇ.forEach(function (к) {
      html += кнопкаФільтра("категорія", к.назва, значок(к.іконка, "ico--sm") + " " + esc(к.назва), фільтр.категорія);
    });
    html += "</div></div>";

    const теми = ТЕМИ_ПОЗА_ПРОГРАМОЮ
      .filter(function (т) {
        return (!фільтр.вік || т.вік === фільтр.вік) && (!фільтр.категорія || т.категорія === фільтр.категорія);
      })
      .sort(function (а, б) { return а.номер - б.номер; });

    if (!теми.length) {
      html += порожньо("Теми скоро з'являться");
    } else {
      html += '<div class="topics">';
      теми.forEach(function (т) {
        const мітка = іконкаКатегорії(т.категорія) + " " + esc(т.категорія) + " · " + esc(назваВіку(т.вік));
        html += карткаТеми(т, "#/poza/tema/" + т.номер, пройдено(ключПоза(т)), мітка);
      });
      html += "</div>";
    }

    app.innerHTML = html;
    намалюватиМеню(null, true);

    // Натискання на фільтри
    app.querySelectorAll(".chip").forEach(function (кнопка) {
      кнопка.addEventListener("click", function () {
        фільтр[кнопка.dataset.pole] = кнопка.dataset.value;
        записати(КЛЮЧ_ФІЛЬТРІВ, фільтр);
        сторінкаПоза();
      });
    });
  }

  function кнопкаФільтра(поле, значення, підпис, поточне) {
    return '<button type="button" class="chip" data-pole="' + поле + '" data-value="' + esc(значення) +
      '" aria-pressed="' + (значення === поточне) + '">' + підпис + "</button>";
  }

  /* ---------- Сторінка теми (Пояснення / Покрокове завдання / Перевір себе) ---------- */
  // урок — список слайдів інтерактивного уроку з js/lessons.js (або null)
  function сторінкаТеми(тема, ключ, крихти, назад, вік, урок) {
    встановитиВік(вік);
    const абзаци = Array.isArray(тема.пояснення) ? тема.пояснення : [тема.пояснення || ""];
    const кроки = тема.кроки || [];
    const питання = тема.питання || [];

    let html = навігація(крихти, назад) +
      '<div class="topic-head"><span class="topic-head__icon">' + значок(тема.іконка || "img/icons/ui-book.svg") + "</span>" +
      '<div><div class="topic-head__meta">Тема ' + esc(тема.номер) + "</div><h1>" + esc(тема.назва) + "</h1></div></div>" +
      "<p>" + esc(тема.опис) + "</p>";

    // Тема на два уроки (поле «практична»): урок 1 — вивчаємо, урок 2 — практична робота
    const практична = тема.практична || null;
    const назваКроків = практична ? "Завдання для вивчення" : "Покрокове завдання";

    // Переходи між розділами сторінки (кнопки прокручують до потрібного блоку)
    const розділи = [["roz-poyasnennia", "book", "Пояснення"]];
    if (урок) {
      розділи.push(["urok", "puzzle", "Вправи"]);
      if (урок.some(function (с) { return с.тип === "практика"; })) розділи.push(["roz-praktyka", "steps", "Практика"]);
    }
    if (кроки.length) розділи.push(["roz-kroky", "steps", назваКроків]);
    if (питання.length) розділи.push(["roz-pytannia", "quiz", "Перевір себе"]);
    if (практична) розділи.push(["roz-praktychna", "star", "Практична робота"]);
    html += '<nav class="topic-nav" aria-label="Розділи теми">' + розділи.map(function (р) {
      return '<button type="button" class="topic-nav__btn" data-to="' + р[0] + '">' + ui(р[1]) + " " + р[2] +
        (р[0] === "urok" ? ' <span class="topic-nav__count" id="navCount"></span>' : "") + "</button>";
    }).join("") + "</nav>";

    // Список кроків, які можна відмічати натисканням
    function списокКроків(список) {
      return '<p class="steps-hint">Натискай на крок, коли виконаєш його.</p><ol class="steps">' +
        список.map(function (к, і) {
          return '<li><button type="button" class="step" aria-pressed="false">' +
            '<span class="step__num">' + (і + 1) + '</span><span class="step__text">' + к + "</span></button></li>";
        }).join("") + "</ol>";
    }
    // Позначка початку уроку (лише для тем на два уроки)
    function мітка(номер, текст) {
      return практична ? '<div class="lesson-mark"><span class="lesson-mark__num">Урок ' + номер + "</span> " + текст + "</div>" : "";
    }

    // Файли-заготовки в Google Документах і Таблицях (поле «файли»).
    // Кнопка «Зробити копію» відкриває /copy — учень отримує власну копію на своєму Диску.
    function блокФайлів(файли) {
      if (!файли || !файли.length) return "";
      return '<div class="files"><h3 class="files__title">Файли для роботи</h3><ul class="files__list">' +
        файли.map(function (ф) {
          const таблиця = ф.тип === "таблиця";
          const адреса = "https://docs.google.com/" + (таблиця ? "spreadsheets" : "document") + "/d/" + encodeURIComponent(ф.id);
          return '<li class="file file--' + (таблиця ? "sheet" : "doc") + '">' +
            '<span class="file__icon">' + ui(таблиця ? "sheet" : "doc") + "</span>" +
            '<span class="file__body"><span class="file__kind">' + (таблиця ? "Google Таблиця" : "Google Документ") + "</span>" +
            '<span class="file__name">' + esc(ф.назва) + "</span></span>" +
            '<span class="file__actions">' +
            '<a class="btn btn--leaf file__btn" href="' + адреса + '/copy" target="_blank" rel="noopener">Зробити копію</a>' +
            '<a class="btn btn--ghost file__btn" href="' + адреса + '/preview" target="_blank" rel="noopener">Переглянути</a>' +
            "</span></li>";
        }).join("") +
        '</ul><p class="files__hint">«Зробити копію» збереже файл на твоєму Google Диску — працюй у своїй копії.</p></div>';
    }

    html += мітка(1, "Вивчаємо тему");

    // 1. Пояснення (абзац, що починається з <pre, <table, <div, <ol або <ul, не загортаємо в <p>)
    html += '<section class="block" id="roz-poyasnennia"><h2>' + ui("book") + ' Пояснення</h2>' +
      словничок(тема.терміни) +
      абзаци.map(function (а) { return /^\s*<(pre|table|div|ol|ul|h3)\b/i.test(а) ? а : "<p>" + а + "</p>"; }).join("") + "</section>";

    // 2. Інтерактивний урок (вправи прямо на сторінці)
    if (урок) html += урокНаСторінці(урок, ключ);

    // 3. Покрокове завдання (у темах на два уроки — «Завдання для вивчення»)
    if (кроки.length) {
      html += '<section class="block" id="roz-kroky"><h2>' + ui("steps") + " " + назваКроків + "</h2>" +
        блокФайлів(тема.файли) + списокКроків(кроки) + "</section>";
    }

    if (тема.підказка) html += тайгер(тема.підказка);

    // 4. Перевір себе
    if (питання.length) {
      html += '<section class="block" id="roz-pytannia"><h2>' + ui("quiz") + ' Перевір себе</h2>';
      питання.forEach(function (п, і) {
        html += '<div class="question" data-q="' + і + '"><p class="question__text">' + (і + 1) + ". " + п.текст + "</p>" +
          '<div class="options">';
        п.варіанти.forEach(function (в, вІ) {
          html += '<button type="button" class="option" data-v="' + вІ + '">' + в + "</button>";
        });
        html += '</div><p class="feedback" aria-live="polite"></p></div>';
      });
      html += "</section>";
    }

    // 5. Урок 2 — практична робота за комп'ютером
    if (практична) {
      html += мітка(2, "Практична робота");
      html += '<section class="block practical" id="roz-praktychna"><h2>' + ui("star") + " Практична робота</h2>" +
        (практична.мета ? '<p class="practical__goal"><b>Мета:</b> ' + практична.мета + "</p>" : "") +
        блокФайлів(практична.файли) + списокКроків(практична.кроки || []);
      if (практична.ускладнення && практична.ускладнення.length) {
        html += '<div class="practical__extra"><h3>Ускладнення — для тих, хто впорався швидше</h3><ul>' +
          практична.ускладнення.map(function (у) { return "<li>" + у + "</li>"; }).join("") + "</ul></div>";
      }
      if (практична.результат) html += '<p class="practical__result"><b>Що має вийти:</b> ' + практична.результат + "</p>";
      if (практична.зразок) html += блокЗразка(практична.зразок);
      html += "</section>";
    }

    // Позначка «пройдено»
    html += '<div class="done-bar" id="doneBar"></div>';

    // Молодші класи: той самий вміст, але по одному кроку на екран
    const поКроках = !!урок && (!!тема.напрям || КЛАСИ_ПО_КРОКАХ.indexOf(тема.клас) !== -1);
    // Практична робота теми (поле «практична») стає ще одним кроком уроку
    if (поКроках && практична) {
      урок = урок.concat([{ тип: "практика", крок: "Практична", завдання: "Практична робота", де: "За комп'ютером",
        мета: практична.мета, кроки: практична.кроки || [], результат: практична.результат }]);
      урокПомічника = урок;
    } else if (поКроках && (тема.кроки || []).length && !урок.some(function (с) { return с.тип === "практика"; })) {
      // Практичної немає — тоді окремим кроком стають завдання «Разом у класі» (поле «кроки»)
      урок = урок.concat([{ тип: "практика", крок: "Разом", разом: true, завдання: "Разом у класі", де: "У класі або в зошиті", кроки: тема.кроки }]);
      урокПомічника = урок;
    }
    if (поКроках) html = версткаПоКроках(тема, назад, урок, { абзаци: абзаци, файли: блокФайлів, кроки: списокКроків });
    document.body.classList.toggle("po-krokah", поКроках);

    app.innerHTML = html;

    // --- Інтерактивний урок ---
    if (урок) запуститиУрок(урок, ключ, поКроках);
    if (поКроках) кроковийУрок = запуститиКроки(урок, ключ);

    // --- Переходи між розділами (панель прикріплена вгорі екрана) ---
    const кнопкиРозділів = Array.prototype.slice.call(app.querySelectorAll(".topic-nav__btn"));
    кнопкиРозділів.forEach(function (к) {
      к.addEventListener("click", function () {
        const ціль = document.getElementById(к.dataset.to);
        if (ціль) ціль.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Підсвічуємо кнопку розділу, який зараз на екрані
    function поточнийРозділ() {
      let поточна = кнопкиРозділів[0];
      кнопкиРозділів.forEach(function (к) {
        const ціль = document.getElementById(к.dataset.to);
        if (ціль && ціль.getBoundingClientRect().top < 240) поточна = к;
      });
      кнопкиРозділів.forEach(function (к) {
        const так = к === поточна;
        к.classList.toggle("is-current", так);
        if (так) к.setAttribute("aria-current", "true"); else к.removeAttribute("aria-current");
      });
      // На вузькому екрані прокручуємо панель, щоб активна кнопка була видна
      const панель = поточна && поточна.parentNode;
      if (панель && панель.scrollWidth > панель.clientWidth) {
        const ліво = поточна.offsetLeft - панель.clientWidth / 2 + поточна.offsetWidth / 2;
        if (Math.abs(панель.scrollLeft - ліво) > 4) панель.scrollLeft = ліво;
      }
    }
    let чекає = false;
    function приПрокручуванні() {
      if (чекає) return;
      чекає = true;
      requestAnimationFrame(function () { чекає = false; поточнийРозділ(); });
    }
    window.addEventListener("scroll", приПрокручуванні, { passive: true });
    доПрибирання.push(function () { window.removeEventListener("scroll", приПрокручуванні); });
    поточнийРозділ();

    // --- Кроки: відмітка виконаного ---
    app.querySelectorAll(".steps:not(.practice__steps) .step").forEach(function (к) {
      к.addEventListener("click", function () {
        к.setAttribute("aria-pressed", String(к.getAttribute("aria-pressed") !== "true"));
      });
    });

    // --- Питання: перевірка відповіді ---
    const правильні = new Set();
    app.querySelectorAll(".question").forEach(function (блок) {
      const п = питання[Number(блок.dataset.q)];
      const відгук = блок.querySelector(".feedback");
      блок.querySelectorAll(".option").forEach(function (кнопка) {
        кнопка.addEventListener("click", function () {
          const вибір = Number(кнопка.dataset.v);
          if (вибір === п.правильна) {
            кнопка.classList.add("is-right");
            блок.querySelectorAll(".option").forEach(function (к) { к.disabled = true; });
            відгук.className = "feedback feedback--right";
            відгук.innerHTML = "Правильно! 🎉" + (п.пояснення ? " " + п.пояснення : "");
            правильні.add(блок.dataset.q);
            if (правильні.size === питання.length) {
              позначити(ключ, true);
              оновитиПанель(true);
            }
          } else {
            кнопка.classList.add("is-wrong");
            кнопка.disabled = true;
            відгук.className = "feedback feedback--wrong";
            відгук.textContent = "Ще ні. Спробуй інший варіант!";
          }
        });
      });
    });

    // --- Панель «Тему пройдено» ---
    const панель = document.getElementById("doneBar");
    function оновитиПанель(щойно) {
      if (кроковийУрок) кроковийУрок.оновити();
      if (пройдено(ключ)) {
        панель.innerHTML = '<span class="done-badge">Тему пройдено ✓</span>' +
          '<button type="button" class="btn btn--ghost" id="undoBtn">Пройти ще раз</button>' +
          '<a class="btn btn--orange" href="' + назад + '">До списку тем</a>';
        if (щойно) панель.insertAdjacentHTML("afterbegin", тайгер("Чудова робота! Усі відповіді правильні.", "happy"));
        document.getElementById("undoBtn").addEventListener("click", function () {
          позначити(ключ, false);
          оновитиПанель(false);
        });
      } else {
        панель.innerHTML = '<button type="button" class="btn btn--orange" id="doneBtn">Позначити тему пройденою ✓</button>' +
          '<a class="btn btn--ghost" href="' + назад + '">До списку тем</a>';
        document.getElementById("doneBtn").addEventListener("click", function () {
          позначити(ключ, true);
          оновитиПанель(false);
        });
      }
    }
    оновитиПанель(false);
  }

  /* =================================================================
     УРОК ПО КРОКАХ (класи зі списку КЛАСИ_ПО_КРОКАХ)
     Помаранчева шапка з малюнком (js/art.js), смужка кроків і один крок
     на екран. Кроки складаються самі: кожен блок уроку — окремий крок,
     останній крок — «Перевір себе». Вигляд — у css/steps.css.
     ================================================================= */
  const НАЗВИ_КРОКІВ = { "пари": "Пари", "сортування": "Розклади", "порядок": "По порядку", "пропуск": "Слово",
    "вибір": "Питання", "правда": "Правда чи ні", "картки": "Картки", "стрілки": "Гра", "практика": "За комп'ютером", "слайд": "Читаємо" };
  // Іконки кроків: img/icons/ui-….svg
  const ІКОНКИ_КРОКІВ = { "пари": "pairs", "сортування": "sort", "порядок": "steps", "пропуск": "word", "вибір": "question",
    "правда": "truth", "картки": "cards", "стрілки": "puzzle", "практика": "star", "слайд": "book" };
  let кроковийУрок = null;   // { відкрити(елемент), оновити() } — поки відкрито урок по кроках

  function версткаПоКроках(тема, назад, урок, ч) {
    const обкладинка = window.АРТ && АРТ.обкладинки[(тема.напрям || тема.клас) + "-" + тема.номер];
    const кроки = тема.кроки || [], питання = тема.питання || [];
    let поясненняБуло = false;
    function дляШвидких(п) {
      return п && п.ускладнення && п.ускладнення.length
        ? '<div class="st-extra"><h3>Хто встиг раніше</h3>' + п.ускладнення.map(function (у) { return "<p>" + у + "</p>"; }).join("") + "</div>" : "";
    }
    function блок(с, і, клас, id) {
      return '<div class="lesson-item' + (ВПРАВИ.indexOf(с.тип) !== -1 ? " lesson-item--ex" : "") + (клас ? " " + клас : "") + '"' +
        (id ? ' id="' + id + '"' : "") + ' data-i="' + і + '"><div class="slide"></div></div>';
    }
    const панелі = урок.map(function (с, і) {
      if (с.тип === "гра") {
        const перша = !поясненняБуло;
        поясненняБуло = true;
        return '<div class="st-grid"><section class="st-learn"' + (перша ? ' id="roz-poyasnennia"' : "") + "><h2>" + с.заголовок + "</h2>" +
          (перша ? словничок(тема.терміни) : "") +
          (перша ? ч.абзаци : с.текст || []).map(function (а) { return /^\s*<pre\b/.test(а) ? а : "<p>" + а + "</p>"; }).join("") +
          (с.тайгер ? '<p class="st-tip">' + малюнокТайгера("tip", "st-tip__pic") + "<span>" + с.тайгер + "</span></p>" : "") +
          "</section>" + блок(с, і, "st-game") + "</div>";
      }
      if (с.тип === "практика") {
        if (с.разом) return блок(с, і, "st-practice", "roz-praktyka");
        return '<div class="st-grid">' + (кроки.length ? '<section class="st-learn" id="roz-kroky"><h2>Разом у класі</h2>' +
          ч.файли(тема.файли) + ч.кроки(кроки) + ч.файли((тема.практична || {}).файли) + дляШвидких(тема.практична) + "</section>" : "") + блок(с, і, "st-practice", "roz-praktyka") + "</div>";
      }
      return блок(с, і, "st-ex");
    });
    if (питання.length) {
      панелі.push('<section id="roz-pytannia"><h2 class="st-h">Перевір себе</h2><div class="st-quiz">' + питання.map(function (п, і) {
        return '<div class="question" data-q="' + і + '"><p class="question__text">' + (і + 1) + ". " + п.текст + '</p><div class="options">' +
          п.варіанти.map(function (в, вІ) { return '<button type="button" class="option" data-v="' + вІ + '">' + в + "</button>"; }).join("") +
          '</div><p class="feedback" aria-live="polite"></p></div>';
      }).join("") + "</div>" + (тема.підказка ? тайгер(тема.підказка) : "") + "</section>");
    }
    const назви = урок.map(function (с) { return с.крок || НАЗВИ_КРОКІВ[с.тип] || "Вправа"; }).concat(питання.length ? ["Тест"] : []);
    let грБуло = false;
    const іконки = урок.map(function (с) {
      if (с.тип === "гра") { const перша = !грБуло; грБуло = true; return перша ? "book" : "puzzle"; }
      return ІКОНКИ_КРОКІВ[с.тип] || "puzzle";
    }).concat("quiz");
    return '<div class="st" id="urok"><header class="st-hero"><div class="st-in st-hero__in"><div>' +
      '<a class="st-back" href="' + назад + '">← ' + (тема.напрям ? esc(НАПРЯМИ.find(function (н) { return н.код === тема.напрям; }).назва) : тема.клас + " клас") + ", усі теми</a>" +
      "<h1>" + esc(тема.назва) + "</h1><p>" + esc(тема.опис) + "</p>" +
      '<div class="lesson__bar" aria-hidden="true"><div class="lesson__bar-fill"></div></div><p class="lesson-inline__count" aria-live="polite"></p></div>' +
      (обкладинка ? '<svg class="st-art" viewBox="0 0 520 310" aria-hidden="true">' + обкладинка + "</svg>" : "") + "</div></header>" +
      '<nav class="st-nav" aria-label="Кроки уроку"><div class="st-steps">' + назви.map(function (н, і) {
        return '<button type="button" data-s="' + і + '">' + ui(іконки[і]) + "<span>" + н + "</span><b></b></button>";
      }).join("") + "</div></nav>" +
      '<div class="st-in st-main">' + панелі.map(function (п, і) { return '<div class="st-step" data-s="' + і + '" tabindex="-1" hidden>' + п + "</div>"; }).join("") +
      '<div class="lesson-inline__done"></div><div class="done-bar" id="doneBar"></div>' +
      '<div class="st-pager"><button type="button" class="btn btn--ghost" id="stPrev">← Назад</button><button type="button" class="btn btn--orange" id="stNext">Далі →</button></div></div></div>';
  }

  function збереженіКроки(ключ) {
    const з = прочитати(КЛЮЧ_КРОКІВ, {})[ключ] || {};
    return { готові: Array.isArray(з.готові) ? з.готові : [], крок: Number(з.крок) || 0 };
  }
  function зберегтиКроки(ключ, дані) {
    const усі = прочитати(КЛЮЧ_КРОКІВ, {});
    усі[ключ] = дані;
    записати(КЛЮЧ_КРОКІВ, усі);
  }

  function запуститиКроки(урок, ключ) {
    const корінь = document.getElementById("urok");
    const кроки = Array.prototype.slice.call(корінь.querySelectorAll(".st-step"));
    const кнопки = Array.prototype.slice.call(корінь.querySelectorAll(".st-steps button"));
    const далі = document.getElementById("stNext"), назадК = document.getElementById("stPrev"), панель = document.getElementById("doneBar");
    const останній = кроки.length - 1;
    let тут = Math.min(збереженіКроки(ключ).крок, останній);
    if (пройдено(ключ)) тут = 0;

    function готовий(і) {
      return і < урок.length ? збереженіКроки(ключ).готові.indexOf(і) !== -1 : пройдено(ключ);
    }
    function оновити() {
      кнопки.forEach(function (к, і) {
        const так = готовий(і);
        к.classList.toggle("is-done", так);
        к.classList.toggle("is-on", і === тут);
        if (і === тут) к.setAttribute("aria-current", "step"); else к.removeAttribute("aria-current");
        к.lastChild.textContent = і === тут ? (і + 1) + "/" + кнопки.length : так ? "✓" : "";
      });
      назадК.disabled = тут === 0;
      далі.hidden = тут === останній;
      далі.classList.toggle("is-ready", готовий(тут));
      панель.hidden = тут !== останній;
    }
    function перейти(і, гортати) {
      тут = Math.max(0, Math.min(останній, і));
      кроки.forEach(function (к, j) { к.hidden = j !== тут; });
      const з = збереженіКроки(ключ);
      з.крок = тут;
      // Пояснення й картки не перевіряються — досить їх відкрити
      if (тут < урок.length && ВПРАВИ.indexOf(урок[тут].тип) === -1 && з.готові.indexOf(тут) === -1) з.готові.push(тут);
      зберегтиКроки(ключ, з);
      оновити();
      document.dispatchEvent(new Event("edit:krok"));
      const стрічка = кнопки[тут].parentNode;
      стрічка.scrollLeft = кнопки[тут].offsetLeft - стрічка.clientWidth / 2 + кнопки[тут].offsetWidth / 2;
      if (гортати) {
        window.scrollTo({ top: корінь.querySelector(".st-hero").getBoundingClientRect().bottom + window.scrollY + 2 });
        кроки[тут].focus({ preventScroll: true });
      }
    }
    кнопки.forEach(function (к, і) { к.addEventListener("click", function () { перейти(і, true); }); });
    далі.addEventListener("click", function () { перейти(тут + 1, true); });
    назадК.addEventListener("click", function () { перейти(тут - 1, true); });
    перейти(тут, false);
    return {
      оновити: оновити,
      // Відкрити крок, у якому лежить елемент (для Тайгера-помічника)
      відкрити: function (ел) {
        const крок = ел && ел.closest(".st-step");
        if (крок && крок.hidden) перейти(Number(крок.dataset.s), false);
        else if (ел && ел.id === "doneBar") перейти(останній, false);
      }
    };
  }

  /* =================================================================
     ІНТЕРАКТИВНИЙ УРОК: пояснення + вправи прямо на сторінці теми
     Дані уроків — у файлі js/lessons.js (об'єкт УРОКИ).
     Тут тільки «двигун», який показує слайди різних типів.
     ================================================================= */

  // Шукає урок за ключем: "5-3" (5 клас, тема 3) або "poza-1"
  function урокДля(ключУроку) {
    return (typeof УРОКИ !== "undefined" && Array.isArray(УРОКИ[ключУроку])) ? УРОКИ[ключУроку] : null;
  }

  // Прибирання таймерів і обробників клавіш, коли слайд або сторінка змінюється
  let доПрибирання = [];
  function прибрати() {
    доПрибирання.forEach(function (ф) { ф(); });
    доПрибирання = [];
  }

  // Перемішує масив (і стежить, щоб порядок справді змінився)
  function перемішати(масив) {
    const а = масив.slice();
    for (let спроба = 0; спроба < 6; спроба++) {
      for (let і = а.length - 1; і > 0; і--) {
        const j = Math.floor(Math.random() * (і + 1));
        const т = а[і]; а[і] = а[j]; а[j] = т;
      }
      if (а.length < 2 || а.some(function (x, і) { return x !== масив[і]; })) break;
    }
    return а;
  }

  // Порівняння відповідей без урахування регістру, пробілів і виду апострофа
  function нормалізувати(текст) {
    return String(текст).trim().toLowerCase()
      .replace(/[’ʼ`]/g, "'").replace(/°/g, "").replace(/\s+/g, " ");
  }

  function заголовокВправи(с) {
    return '<p class="slide__kind">' + ui("puzzle") + ' Вправа</p><h3>' + (с.завдання || "") + "</h3>";
  }

  /* ---------- Типи слайдів ----------
     Кожна функція отримує: с — дані слайда, el — місце на сторінці,
     готово — викликати, коли вправу виконано правильно. */
  // Зелений прапорець, як у Скретчі (для блоку «коли натиснуто» і кнопки запуску)
  const ПРАПОРЕЦЬ = '<svg class="blk-flag" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5v13" stroke="#45993D" stroke-width="1.6" stroke-linecap="round"/><path d="M3.6 2.4c2.6-1.6 4.4 1.2 7.6-.2.4-.2.8.1.8.5v6.2c0 .3-.2.5-.4.6-3.3 1.4-5-1.4-8 .3z" fill="#4CBF56" stroke="#45993D" stroke-width=".9" stroke-linejoin="round"/></svg>';

  const ТИПИ_СЛАЙДІВ = {

    /* Тренажер із js/games.js */
    "гра": function (с, el, готово) {
      if (window.ІГРИ && ІГРИ[с.гра]) ІГРИ[с.гра](el, готово, function (ф) { доПрибирання.push(ф); }, с);
      else el.innerHTML = "<p>Тренажер не завантажився. Онови сторінку.</p>";
    },

    /* Звичайний слайд з поясненням */
    "слайд": function (с, el) {
      const текст = (Array.isArray(с.текст) ? с.текст : [с.текст || ""])
        .map(function (п) { return "<p>" + п + "</p>"; }).join("");
      el.innerHTML = (с.іконка ? '<div class="slide__icon">' + значок(с.іконка) + "</div>" : "") +
        "<h3>" + (с.заголовок || "") + "</h3>" + текст + (с.тайгер ? тайгер(с.тайгер) : "");
    },

    /* Картки, які перевертаються */
    "картки": function (с, el) {
      el.innerHTML = (с.іконка ? '<div class="slide__icon">' + значок(с.іконка) + "</div>" : "") +
        "<h3>" + (с.заголовок || "") + "</h3>" +
        '<p class="slide__hint">Натискай на картки, щоб перевернути їх.</p><div class="flip-grid">' +
        с.картки.map(function (к) {
          return '<button type="button" class="flip" aria-pressed="false"><span class="flip__front">' + к.лице +
            '</span><span class="flip__back">' + к.зворот + "</span></button>";
        }).join("") + "</div>";
      el.querySelectorAll(".flip").forEach(function (б) {
        б.addEventListener("click", function () {
          б.setAttribute("aria-pressed", String(б.getAttribute("aria-pressed") !== "true"));
        });
      });
    },

    /* Вибір однієї правильної відповіді */
    "вибір": function (с, el, готово) {
      el.innerHTML = '<p class="slide__kind">' + ui("question") + ' Запитання</p><h3>' + с.питання + "</h3>" +
        '<div class="options options--col">' + с.варіанти.map(function (в, і) {
          return '<button type="button" class="option" data-v="' + і + '">' + в + "</button>";
        }).join("") + '</div><p class="feedback" aria-live="polite"></p>';
      const відгук = el.querySelector(".feedback");
      el.querySelectorAll(".option").forEach(function (к) {
        к.addEventListener("click", function () {
          if (Number(к.dataset.v) === с.правильна) {
            к.classList.add("is-right");
            el.querySelectorAll(".option").forEach(function (о) { о.disabled = true; });
            відгук.className = "feedback feedback--right";
            відгук.innerHTML = "Правильно! 🎉" + (с.пояснення ? " " + с.пояснення : "");
            готово();
          } else {
            к.classList.add("is-wrong");
            к.disabled = true;
            відгук.className = "feedback feedback--wrong";
            відгук.textContent = "Ще ні. Спробуй інший варіант!";
          }
        });
      });
    },

    /* Розклади картки по групах (натисни картку, потім групу; або перетягни) */
    "сортування": function (с, el, готово) {
      const елементи = перемішати(с.елементи.map(function (е, і) { return { текст: е.текст, група: е.група, і: і }; }));
      el.innerHTML = заголовокВправи(с) +
        '<p class="slide__hint">Натисни на картку, а потім на групу, куди вона належить. На комп\'ютері картки можна перетягувати.</p>' +
        '<div class="sort-pool" data-group="-1">' + елементи.map(function (е) {
          return '<button type="button" class="chip-item" draggable="true" data-g="' + е.група + '">' + е.текст + "</button>";
        }).join("") + "</div>" +
        '<div class="sort-groups">' + с.групи.map(function (г, гі) {
          return '<div class="sort-group" data-group="' + гі + '"><div class="sort-group__title">' + г +
            '</div><div class="sort-group__items"></div></div>';
        }).join("") + "</div>" +
        '<div class="ex-actions"><button type="button" class="btn btn--orange" data-check>Перевірити</button></div>' +
        '<p class="feedback" aria-live="polite"></p>';

      const пул = el.querySelector(".sort-pool");
      const відгук = el.querySelector(".feedback");
      let вибрана = null;

      function вибрати(к) {
        if (вибрана) вибрана.classList.remove("is-selected");
        вибрана = (вибрана === к) ? null : к;
        if (вибрана) вибрана.classList.add("is-selected");
      }
      function перенести(к, зона) {
        const куди = зона.classList.contains("sort-pool") ? зона : зона.querySelector(".sort-group__items");
        куди.appendChild(к);
        к.classList.remove("is-selected", "is-wrong");
        вибрана = null;
      }

      el.querySelectorAll(".chip-item").forEach(function (к) {
        к.addEventListener("click", function (e) { e.stopPropagation(); if (!к.disabled) вибрати(к); });
        к.addEventListener("dragstart", function (e) {
          вибрана = к;
          e.dataTransfer.setData("text/plain", "");
        });
      });
      el.querySelectorAll(".sort-group, .sort-pool").forEach(function (зона) {
        зона.addEventListener("click", function () { if (вибрана) перенести(вибрана, зона); });
        зона.addEventListener("dragover", function (e) { e.preventDefault(); зона.classList.add("is-over"); });
        зона.addEventListener("dragleave", function () { зона.classList.remove("is-over"); });
        зона.addEventListener("drop", function (e) {
          e.preventDefault();
          зона.classList.remove("is-over");
          if (вибрана) перенести(вибрана, зона);
        });
      });

      el.querySelector("[data-check]").addEventListener("click", function () {
        if (пул.children.length) {
          відгук.className = "feedback feedback--wrong";
          відгук.textContent = "Спочатку розклади всі картки по групах.";
          return;
        }
        let помилок = 0;
        el.querySelectorAll(".sort-group").forEach(function (група) {
          група.querySelectorAll(".chip-item").forEach(function (к) {
            if (к.dataset.g === група.dataset.group) {
              к.classList.add("is-right");
            } else {
              помилок++;
              к.classList.add("is-wrong");
            }
          });
        });
        if (!помилок) {
          el.querySelectorAll(".chip-item").forEach(function (к) { к.disabled = true; к.draggable = false; });
          el.querySelector("[data-check]").disabled = true;
          відгук.className = "feedback feedback--right";
          відгук.textContent = "Усе правильно! 🎉";
          готово();
        } else {
          відгук.className = "feedback feedback--wrong";
          відгук.textContent = "Помилок: " + помилок + ". Червоні картки повернуться назад — спробуй ще раз.";
          const таймер = setTimeout(function () {
            el.querySelectorAll(".chip-item.is-wrong").forEach(function (к) { перенести(к, пул); });
          }, 1200);
          доПрибирання.push(function () { clearTimeout(таймер); });
        }
      });
    },

    /* З'єднай пари: ліва картка + права картка */
    "пари": function (с, el, готово) {
      const праві = перемішати(с.пари.map(function (п, і) { return { текст: п[1], і: і }; }));
      el.innerHTML = заголовокВправи(с) +
        '<p class="slide__hint">Натисни картку ліворуч, а потім її пару праворуч.</p>' +
        '<div class="pairs"><div class="pairs__col">' + с.пари.map(function (п, і) {
          return '<button type="button" class="pair-btn" data-side="л" data-i="' + і + '">' + п[0] + "</button>";
        }).join("") + '</div><div class="pairs__col">' + праві.map(function (п) {
          return '<button type="button" class="pair-btn" data-side="п" data-i="' + п.і + '">' + п.текст + "</button>";
        }).join("") + '</div></div><p class="feedback" aria-live="polite"></p>';

      const відгук = el.querySelector(".feedback");
      const вибрані = { "л": null, "п": null };
      let знайдено = 0;

      el.querySelectorAll(".pair-btn").forEach(function (к) {
        к.addEventListener("click", function () {
          const бік = к.dataset.side;
          if (вибрані[бік]) вибрані[бік].classList.remove("is-selected");
          вибрані[бік] = к;
          к.classList.add("is-selected");
          if (!вибрані["л"] || !вибрані["п"]) return;

          const л = вибрані["л"], п = вибрані["п"];
          вибрані["л"] = вибрані["п"] = null;
          л.classList.remove("is-selected"); п.classList.remove("is-selected");
          if (л.dataset.i === п.dataset.i) {
            л.classList.add("is-right"); п.classList.add("is-right");
            л.disabled = п.disabled = true;
            знайдено++;
            if (знайдено === с.пари.length) {
              відгук.className = "feedback feedback--right";
              відгук.textContent = "Усі пари знайдено! 🎉";
              готово();
            } else {
              відгук.className = "feedback feedback--right";
              відгук.textContent = "Так! Залишилось пар: " + (с.пари.length - знайдено);
            }
          } else {
            л.classList.add("is-wrong"); п.classList.add("is-wrong");
            відгук.className = "feedback feedback--wrong";
            відгук.textContent = "Це не пара. Спробуй ще!";
            const таймер = setTimeout(function () { л.classList.remove("is-wrong"); п.classList.remove("is-wrong"); }, 700);
            доПрибирання.push(function () { clearTimeout(таймер); });
          }
        });
      });
    },

    /* Розстав у правильному порядку (кнопки ↑ ↓) */
    "порядок": function (с, el, готово) {
      // Рядки перетягують мишею або пальцем; з клавіатури — стрілками ↑ ↓ на виділеному рядку
      const список = перемішати(с.елементи.map(function (е, і) { return { текст: е, і: і }; }));
      el.innerHTML = заголовокВправи(с) +
        '<p class="slide__hint">Перетягуй рядки мишею або пальцем, щоб поставити їх у правильному порядку, а потім натисни «Перевірити».</p>' +
        '<ol class="order-list">' + список.map(function (е, поз) {
          return '<li class="order-item" tabindex="0" data-i="' + е.і + '">' +
            '<span class="order-item__num">' + (поз + 1) + "</span>" +
            '<span class="order-item__text">' + е.текст + "</span>" +
            '<span class="order-item__grip" aria-hidden="true">⠿</span></li>';
        }).join("") + "</ol>" +
        '<div class="ex-actions"><button type="button" class="btn btn--orange" data-check>Перевірити</button></div>' +
        '<p class="feedback" aria-live="polite"></p>';
      const ol = el.querySelector(".order-list");
      const відгук = el.querySelector(".feedback");
      let завершено = false;

      function пронумерувати() {
        ol.querySelectorAll(".order-item").forEach(function (li, поз) {
          li.querySelector(".order-item__num").textContent = поз + 1;
          li.classList.remove("is-right", "is-wrong");
        });
      }
      function проміжок() { return parseFloat(getComputedStyle(ol).rowGap) || 8; }

      // Перетягування (Pointer Events — однаково для миші й дотику)
      let тягнемо = null;
      ol.addEventListener("pointerdown", function (e) {
        const li = e.target.closest(".order-item");
        if (!li || завершено || (e.pointerType === "mouse" && e.button !== 0)) return;
        e.preventDefault();
        тягнемо = { li: li, початокY: e.clientY, id: e.pointerId };
        try { li.setPointerCapture(e.pointerId); } catch (_) { /* старий браузер — тягнемо без захоплення */ }
        li.classList.add("is-dragging");
        ol.classList.add("is-sorting");
      });
      ol.addEventListener("pointermove", function (e) {
        if (!тягнемо || e.pointerId !== тягнемо.id) return;
        const li = тягнемо.li;
        // Рахуємо за offsetTop (без transform і анімацій): де центр рядка зараз
        // (у циклі — щоб швидкий рух перескакував одразу кілька рядків)
        for (let кроків = 0; кроків < 50; кроків++) {
          const центр = li.offsetTop + (e.clientY - тягнемо.початокY) + li.offsetHeight / 2;
          const наступний = li.nextElementSibling, попередній = li.previousElementSibling;
          if (наступний && центр > наступний.offsetTop + наступний.offsetHeight / 2) {
            тягнемо.початокY += наступний.offsetHeight + проміжок();
            ol.insertBefore(наступний, li);
          } else if (попередній && центр < попередній.offsetTop + попередній.offsetHeight / 2) {
            тягнемо.початокY -= попередній.offsetHeight + проміжок();
            ol.insertBefore(li, попередній);
          } else break;
        }
        li.style.transform = "translateY(" + (e.clientY - тягнемо.початокY) + "px)";
        // Біля краю екрана — прокручуємо сторінку
        const край = 90, верх = 170;
        if (e.clientY > window.innerHeight - край) { window.scrollBy(0, 12); тягнемо.початокY -= 12; }
        else if (e.clientY < верх) { window.scrollBy(0, -12); тягнемо.початокY += 12; }
      });
      function відпустити(e) {
        if (!тягнемо || e.pointerId !== тягнемо.id) return;
        тягнемо.li.style.transform = "";
        тягнемо.li.classList.remove("is-dragging");
        ol.classList.remove("is-sorting");
        тягнемо = null;
        пронумерувати();
      }
      ol.addEventListener("pointerup", відпустити);
      ol.addEventListener("pointercancel", відпустити);

      // Клавіатура: стрілки пересувають виділений рядок
      ol.addEventListener("keydown", function (e) {
        const li = e.target.closest(".order-item");
        if (!li || завершено || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
        e.preventDefault();
        if (e.key === "ArrowUp" && li.previousElementSibling) ol.insertBefore(li, li.previousElementSibling);
        else if (e.key === "ArrowDown" && li.nextElementSibling) ol.insertBefore(li.nextElementSibling, li);
        li.focus();
        пронумерувати();
      });

      el.querySelector("[data-check]").addEventListener("click", function () {
        let помилок = 0;
        ol.querySelectorAll(".order-item").forEach(function (li, поз) {
          const добре = Number(li.dataset.i) === поз;
          li.classList.toggle("is-right", добре);
          li.classList.toggle("is-wrong", !добре);
          if (!добре) помилок++;
        });
        if (!помилок) {
          завершено = true;
          ol.classList.add("is-done");
          ol.querySelectorAll(".order-item").forEach(function (li) { li.classList.add("is-right"); li.removeAttribute("tabindex"); });
          el.querySelector("[data-check]").disabled = true;
          відгук.className = "feedback feedback--right";
          відгук.textContent = "Порядок правильний! 🎉";
          готово();
        } else {
          відгук.className = "feedback feedback--wrong";
          відгук.textContent = "Червоні рядки стоять не на своєму місці. Спробуй ще!";
        }
      });
    },

    /* Заповни пропуски: у тексті ___ замінюються полями для відповіді */
    "пропуск": function (с, el, готово) {
      const частини = с.текст.split("___");
      let html = заголовокВправи(с) + '<p class="blank-text">';
      частини.forEach(function (ч, і) {
        html += ч;
        if (і < частини.length - 1) html += '<input type="text" class="blank-input" data-i="' + і + '" autocomplete="off" aria-label="Пропуск ' + (і + 1) + '">';
      });
      html += "</p>";
      if (с.слова) {
        html += '<p class="slide__hint">Натисни на слово, щоб вставити його в порожнє поле:</p><div class="word-bank">' +
          перемішати(с.слова).map(function (с) { return '<button type="button" class="chip-item">' + с + "</button>"; }).join("") + "</div>";
      }
      html += '<div class="ex-actions"><button type="button" class="btn btn--orange" data-check>Перевірити</button></div>' +
        '<p class="feedback" aria-live="polite"></p>';
      el.innerHTML = html;

      const поля = Array.prototype.slice.call(el.querySelectorAll(".blank-input"));
      const відгук = el.querySelector(".feedback");
      let останнє = null;
      поля.forEach(function (п) { п.addEventListener("focus", function () { останнє = п; }); });
      el.querySelectorAll(".word-bank .chip-item").forEach(function (к) {
        к.addEventListener("click", function () {
          const ціль = (останнє && !останнє.value) ? останнє : (поля.find(function (п) { return !п.value; }) || останнє || поля[0]);
          ціль.value = к.textContent;
          ціль.classList.remove("is-wrong");
          const наступне = поля.find(function (п) { return !п.value; });
          останнє = наступне || null;
        });
      });

      el.querySelector("[data-check]").addEventListener("click", function () {
        let помилок = 0;
        поля.forEach(function (п, і) {
          const правильні = [].concat(с.відповіді[і]).map(нормалізувати);
          const добре = правильні.indexOf(нормалізувати(п.value)) !== -1;
          п.classList.toggle("is-right", добре);
          п.classList.toggle("is-wrong", !добре);
          if (!добре) помилок++;
        });
        if (!помилок) {
          поля.forEach(function (п) { п.readOnly = true; });
          el.querySelector("[data-check]").disabled = true;
          відгук.className = "feedback feedback--right";
          відгук.textContent = "Правильно! 🎉";
          готово();
        } else {
          відгук.className = "feedback feedback--wrong";
          відгук.textContent = "Перевір червоні поля і спробуй ще раз.";
        }
      });
    },

    /* Черепашка: програма з блоків, як у Скретчі, малює на полотні */
    "черепашка": function (с, el, готово) {
      const п = Object.assign({ повторень: 4, кроків: 100, кут: 90 }, с.поля);
      const вкладений = п.зовнішніх !== undefined;
      const змінні = с.змінні || [];

      function поле(назва) {
        return змінні.indexOf(назва) !== -1
          ? '<input type="number" class="blk-input" data-f="' + назва + '" value="' + п[назва] + '" aria-label="' + назва + '">'
          : '<span class="blk-val" data-show="' + назва + '">' + п[назва] + "</span>";
      }
      function пара(перша) {
        return '<div class="blk blk--motion">перемістити на ' + (перша ? поле("кроків") : '<span class="blk-val" data-show="кроків">' + п.кроків + "</span>") + " кроків</div>" +
          '<div class="blk blk--motion">поворот ↻ на ' + (перша ? поле("кут") : '<span class="blk-val" data-show="кут">' + п.кут + "</span>") + " градусів</div>";
      }

      let програма = '<div class="blk blk--event">коли натиснуто ' + ПРАПОРЕЦЬ + '</div>';
      if (с.лінійно) {
        for (let і = 0; і < п.повторень; і++) програма += пара(і === 0);
      } else {
        let внутрішній = '<div class="blk blk--control">повторити ' + поле("повторень") + '<div class="blk-body">' + пара(true) + "</div></div>";
        if (вкладений) {
          внутрішній = '<div class="blk blk--control">повторити ' + поле("зовнішніх") + '<div class="blk-body">' + внутрішній +
            '<div class="blk blk--motion">поворот ↻ на ' + поле("поворот") + " градусів</div></div></div>";
        }
        програма += внутрішній;
      }

      el.innerHTML = заголовокВправи(с) +
        (с.підказкаЗавдання ? '<p class="slide__hint">' + с.підказкаЗавдання + "</p>" : "") +
        '<div class="turtle"><div class="turtle__code"><div class="blk-script">' + програма + '</div>' +
        '<button type="button" class="btn btn--orange turtle__run" data-run>' + ПРАПОРЕЦЬ + ' Запустити</button></div>' +
        '<canvas class="turtle__canvas" width="320" height="320" aria-label="Малюнок черепашки"></canvas></div>' +
        '<p class="feedback" aria-live="polite"></p>';

      const полотно = el.querySelector("canvas");
      const ctx = полотно.getContext("2d");
      const відгук = el.querySelector(".feedback");
      let кадр = null;
      доПрибирання.push(function () { if (кадр) cancelAnimationFrame(кадр); });

      function прочитатиПоля() {
        el.querySelectorAll(".blk-input").forEach(function (і) {
          const ч = Number(і.value);
          п[і.dataset.f] = isFinite(ч) ? ч : 0;
        });
        // Обмеження, щоб малюнок не «зависав»
        п.повторень = Math.max(1, Math.min(60, Math.round(п.повторень)));
        if (вкладений) п.зовнішніх = Math.max(1, Math.min(60, Math.round(п.зовнішніх)));
        п.кроків = Math.max(1, Math.min(400, п.кроків));
        el.querySelectorAll("[data-show]").forEach(function (с) { с.textContent = п[с.dataset.show]; });
      }

      function точки() {
        let x = 0, y = 0, a = 0;
        const т = [[0, 0]];
        const зовн = вкладений ? п.зовнішніх : 1;
        for (let о = 0; о < зовн; о++) {
          for (let і = 0; і < п.повторень; і++) {
            x += п.кроків * Math.cos(a * Math.PI / 180);
            y += п.кроків * Math.sin(a * Math.PI / 180);
            т.push([x, y]);
            a += п.кут;
          }
          if (вкладений) a += п.поворот;
        }
        return т;
      }

      function намалювати(перевірити) {
        if (кадр) cancelAnimationFrame(кадр);
        прочитатиПоля();
        const т = точки();
        const xs = т.map(function (p) { return p[0]; }), ys = т.map(function (p) { return p[1]; });
        const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
        const minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
        const W = полотно.width, H = полотно.height, відступ = 24;
        const масштаб = Math.min((W - 2 * відступ) / Math.max(maxX - minX, 1), (H - 2 * відступ) / Math.max(maxY - minY, 1), 1.6);
        const зсувX = (W - (maxX - minX) * масштаб) / 2 - minX * масштаб;
        const зсувY = (H - (maxY - minY) * масштаб) / 2 - minY * масштаб;
        function X(p) { return p[0] * масштаб + зсувX; }
        function Y(p) { return p[1] * масштаб + зсувY; }

        const початок = performance.now();
        const тривалість = Math.min(2200, 250 + т.length * 40);
        (function крок(зараз) {
          // Math.max(0, …): час першого кадру буває трохи меншим за «початок»
          const скільки = Math.max(0, Math.min(т.length - 1, Math.floor((зараз - початок) / тривалість * (т.length - 1))));
          ctx.clearRect(0, 0, W, H);
          ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.lineCap = "round";
          ctx.strokeStyle = "#E8731C";
          ctx.beginPath(); ctx.moveTo(X(т[0]), Y(т[0]));
          for (let і = 1; і <= скільки; і++) ctx.lineTo(X(т[і]), Y(т[і]));
          ctx.stroke();
          // «Черепашка» — темне коло на кінці лінії
          ctx.fillStyle = "#1F3A2B";
          ctx.beginPath(); ctx.arc(X(т[скільки]), Y(т[скільки]), 6, 0, Math.PI * 2); ctx.fill();
          if (скільки < т.length - 1) { кадр = requestAnimationFrame(крок); return; }
          кадр = null;
          if (перевірити) оцінити();
        })(початок);
      }

      function оцінити() {
        const ціль = с.ціль || {};
        const добре = Object.keys(ціль).every(function (к) { return Number(п[к]) === Number(ціль[к]); });
        if (добре) {
          відгук.className = "feedback feedback--right";
          відгук.innerHTML = с.успіх || "Чудово! Саме так! 🎉";
          готово();
        } else {
          відгук.className = "feedback feedback--wrong";
          відгук.innerHTML = с.підказка || "Ще не зовсім. Зміни числа і запусти знову.";
        }
      }

      el.querySelector("[data-run]").addEventListener("click", function () { намалювати(true); });
      el.querySelectorAll(".blk-input").forEach(function (і) {
        і.addEventListener("keydown", function (e) { if (e.key === "Enter") намалювати(true); });
      });
      намалювати(false);
    },

    /* Міні-гра: керуй стрілками, збирай зірки. Показує, як працює розгалуження */
    /* Правда чи неправда: кілька тверджень, на кожне — «Правда» або «Неправда» */
    "правда": function (с, el, готово) {
      el.innerHTML = заголовокВправи(с) +
        '<p class="slide__hint">Прочитай кожне твердження і натисни «Правда» або «Неправда».</p>' +
        '<ul class="tf-list">' + с.твердження.map(function (т, і) {
          return '<li class="tf-row" data-i="' + і + '"><span class="tf-row__text">' + т.текст + "</span>" +
            '<span class="tf-row__btns"><button type="button" class="tf-btn tf-btn--yes" data-v="1">Правда</button>' +
            '<button type="button" class="tf-btn tf-btn--no" data-v="0">Неправда</button></span></li>';
        }).join("") + '</ul><p class="feedback" aria-live="polite"></p>';
      const відгук = el.querySelector(".feedback");
      let правильно = 0;
      el.querySelectorAll(".tf-row").forEach(function (рядок) {
        const т = с.твердження[Number(рядок.dataset.i)];
        рядок.querySelectorAll(".tf-btn").forEach(function (к) {
          к.addEventListener("click", function () {
            if ((к.dataset.v === "1") === Boolean(т.правда)) {
              рядок.classList.remove("is-wrong");
              рядок.classList.add("is-right");
              к.classList.add("is-chosen");
              рядок.querySelectorAll(".tf-btn").forEach(function (б) { б.disabled = true; });
              if (т.пояснення) рядок.insertAdjacentHTML("beforeend", '<span class="tf-row__why">' + т.пояснення + "</span>");
              правильно++;
              if (правильно === с.твердження.length) {
                відгук.className = "feedback feedback--right";
                відгук.textContent = "Усі відповіді правильні! 🎉";
                готово();
              } else {
                відгук.className = "feedback";
                відгук.textContent = "";
              }
            } else {
              рядок.classList.add("is-wrong");
              к.disabled = true;
              відгук.className = "feedback feedback--wrong";
              відгук.textContent = "Не зовсім. Подумай ще раз над червоним рядком.";
            }
          });
        });
      });
    },

    /* Координати у вікні (8 клас, тема 15): клацни в точку (x, y).
       Точки йдуть по черзі; промах показує, куди треба зсунутись.
       { тип: "координати", завдання: "...", ширина: 260, висота: 380, допуск: 16,
         точки: [{ x: 0, y: 0 }, { x: 200, y: 60 }, ...] } */
    "координати": function (с, el, готово) {
      const W = с.ширина || 260, H = с.висота || 380, Д = с.допуск || 16;
      const точки = с.точки || [];
      let н = 0;
      el.innerHTML = заголовокВправи(с) +
        '<div class="place-sim">' +
          '<div class="place-sim__win">' +
            '<div class="calc-sim__title"><span>🪶 Вікно 260 × 380</span><span class="place-sim__xy">x = …, y = …</span></div>' +
            '<div class="place-sim__area coord-sim__area" style="width:' + W + "px;height:" + H + 'px"></div>' +
          "</div>" +
          '<div class="place-sim__code">' +
            '<p class="calc-sim__label">Завдання</p><p class="coord-sim__task"></p>' +
            '<p class="coord-sim__msg" aria-live="polite"></p>' +
            '<p class="calc-sim__label">Запам\'ятай</p>' +
            "<p>Точка (0, 0) — <b>лівий верхній</b> кут вікна. <b>x</b> росте <b>вправо</b>, <b>y</b> росте <b>вниз</b>. " +
            "Наводь мишу на вікно й дивись на числа вгорі.</p>" +
          "</div>" +
        "</div>" +
        '<p class="feedback" aria-live="polite"></p>';
      const область = el.querySelector(".place-sim__area");
      const xy = el.querySelector(".place-sim__xy");
      const завдання = el.querySelector(".coord-sim__task");
      const повідомлення = el.querySelector(".coord-sim__msg");
      const відгук = el.querySelector(".feedback");
      function показатиЗавдання() {
        завдання.innerHTML = "Точка " + (н + 1) + " з " + точки.length + ": клацни туди, де <b>x = " + точки[н].x + ", y = " + точки[н].y + "</b>";
      }
      function мітка(x, y, клас) {
        область.insertAdjacentHTML("beforeend", '<span class="coord-sim__dot ' + клас + '" style="left:' + x + "px;top:" + y + 'px"></span>');
      }
      function позиція(e) {
        const р = область.getBoundingClientRect();
        return [Math.max(0, Math.round(e.clientX - р.left)), Math.max(0, Math.round(e.clientY - р.top))];
      }
      область.addEventListener("mousemove", function (e) { const п = позиція(e); xy.textContent = "x = " + п[0] + ", y = " + п[1]; });
      область.addEventListener("mouseleave", function () { xy.textContent = "x = …, y = …"; });
      область.addEventListener("click", function (e) {
        if (н >= точки.length) return;
        const п = позиція(e), ц = точки[н];
        область.querySelectorAll(".coord-sim__dot.is-wrong").forEach(function (м) { м.remove(); });
        if (Math.abs(п[0] - ц.x) <= Д && Math.abs(п[1] - ц.y) <= Д) {
          мітка(ц.x, ц.y, "is-right");
          повідомлення.className = "coord-sim__msg is-right";
          повідомлення.innerHTML = "Влучив! (" + ц.x + ", " + ц.y + ") ✓";
          н++;
          відгук.className = "feedback"; відгук.textContent = "";
          if (н === точки.length) {
            завдання.innerHTML = "Усі точки знайдено!";
            відгук.className = "feedback feedback--right";
            відгук.textContent = "Ти розумієш, як влаштовані координати у вікні! 🎯";
            готово();
          } else показатиЗавдання();
        } else {
          мітка(п[0], п[1], "is-wrong");
          const поради = [];
          if (Math.abs(п[0] - ц.x) > Д) поради.push(п[0] < ц.x ? "<b>правіше</b> (x має бути більший)" : "<b>лівіше</b> (x має бути менший)");
          if (Math.abs(п[1] - ц.y) > Д) поради.push(п[1] < ц.y ? "<b>нижче</b> (y має бути більший)" : "<b>вище</b> (y має бути менший)");
          повідомлення.className = "coord-sim__msg is-wrong";
          повідомлення.innerHTML = "Ти клацнув у (" + п[0] + ", " + п[1] + "). Треба " + поради.join(" і ") + ".";
          відгук.className = "feedback feedback--wrong";
          відгук.textContent = "Майже! Подивись на підказку праворуч і клацни ще раз.";
        }
      });
      показатиЗавдання();
    },

    /* Розміщення кнопок у вікні методом place (8 клас, тема 15).
       Учень вписує x і y для кожної кнопки, натискає «Запустити» — і бачить,
       куди вона стала. Пунктиром показано, де кнопка має бути.
       Над вікном видно координати курсора — так легше зрозуміти, як рахують x і y.
       { тип: "розміщення", завдання: "...", ширина: 260, висота: 380,
         готові: [{ імя: "BC", текст: "C", x: 20, y: 80, w: 100, h: 40 }, ...],   ← поле: true — текстове поле
         цілі:   [{ імя: "B8", текст: "8", x: 80, y: 140, w: 40, h: 40 }, ...] } */
    "розміщення": function (с, el, готово) {
      const W = с.ширина || 260, H = с.висота || 380;
      const готові = с.готові || [], цілі = с.цілі || [];
      function рамка(е, клас) {
        return '<span class="place-sim__el ' + клас + (е.поле ? " place-sim__el--entry" : "") + '" style="left:' + е.x + "px;top:" + е.y +
          "px;width:" + е.w + "px;height:" + е.h + 'px">' + esc(е.текст || "") + "</span>";
      }
      function кодPlace(е, поля) {
        return esc(е.імя) + ".place(x=" + (поля ? поля[0] : е.x) + ", y=" + (поля ? поля[1] : е.y) + ", width=" + е.w + ", height=" + е.h + ")";
      }
      el.innerHTML = заголовокВправи(с) +
        '<p class="slide__hint">Пунктиром показано, де мають стояти нові кнопки. Наводь мишу на вікно — угорі видно координати курсора. Впиши x і y та натисни «Запустити».</p>' +
        '<div class="place-sim">' +
          '<div class="place-sim__win">' +
            '<div class="calc-sim__title"><span>🪶 Калькулятор</span><span class="place-sim__xy" aria-live="off">x = …, y = …</span></div>' +
            '<div class="place-sim__area" style="width:' + W + "px;height:" + H + 'px">' +
              готові.map(function (е) { return рамка(е, "place-sim__el--ready"); }).join("") +
              цілі.map(function (е, і) { return рамка(е, "place-sim__el--ghost").replace("<span ", '<span data-ghost="' + і + '" '); }).join("") +
            "</div>" +
          "</div>" +
          '<div class="place-sim__code">' +
            '<p class="calc-sim__label">Уже готово</p>' +
            '<pre class="code-block">' + готові.map(function (е) { return кодPlace(е); }).join("\n") + "</pre>" +
            '<p class="calc-sim__label">Твоя черга</p>' +
            '<div class="code-block place-sim__todo">' + цілі.map(function (е, і) {
              return '<div class="place-sim__row" data-r="' + і + '">' + esc(е.імя) + '.place(x=<input type="number" class="blk-input" data-xy="x" aria-label="x для ' + esc(е.імя) + '">' +
                ', y=<input type="number" class="blk-input" data-xy="y" aria-label="y для ' + esc(е.імя) + '">' +
                ", width=" + е.w + ", height=" + е.h + ")</div>";
            }).join("") + "</div>" +
            '<button type="button" class="btn btn--orange" data-run>▶ Запустити</button>' +
            '<ul class="place-sim__msgs"></ul>' +
          "</div>" +
        "</div>" +
        '<p class="feedback" aria-live="polite"></p>';

      const область = el.querySelector(".place-sim__area");
      const xy = el.querySelector(".place-sim__xy");
      область.addEventListener("mousemove", function (e) {
        const р = область.getBoundingClientRect();
        xy.textContent = "x = " + Math.round(e.clientX - р.left) + ", y = " + Math.round(e.clientY - р.top);
      });
      область.addEventListener("mouseleave", function () { xy.textContent = "x = …, y = …"; });

      const відгук = el.querySelector(".feedback");
      const повідомлення = el.querySelector(".place-sim__msgs");
      el.querySelector("[data-run]").addEventListener("click", function () {
        область.querySelectorAll(".place-sim__el--placed").forEach(function (п) { п.remove(); });
        let добре = 0;
        const пояснення = [];
        цілі.forEach(function (ц, і) {
          const ряд = el.querySelector('[data-r="' + і + '"]');
          const x = parseInt(ряд.querySelector('[data-xy="x"]').value, 10);
          const y = parseInt(ряд.querySelector('[data-xy="y"]').value, 10);
          if (isNaN(x) || isNaN(y)) { пояснення.push("<b>" + esc(ц.імя) + "</b>: впиши обидва числа — x і y."); ряд.className = "place-sim__row is-wrong"; return; }
          const влучив = x === ц.x && y === ц.y;
          область.insertAdjacentHTML("beforeend", рамка({ x: x, y: y, w: ц.w, h: ц.h, текст: ц.текст }, "place-sim__el--placed " + (влучив ? "is-right" : "is-wrong")));
          ряд.className = "place-sim__row " + (влучив ? "is-right" : "is-wrong");
          if (влучив) { добре++; return; }
          const що = [];
          if (x !== ц.x) що.push("x " + (x > ц.x ? "завеликий — кнопка заїхала праворуч" : "замалий — кнопка зсунулась ліворуч"));
          if (y !== ц.y) що.push("y " + (y > ц.y ? "завеликий — кнопка опустилась нижче" : "замалий — кнопка піднялась вище"));
          пояснення.push("<b>" + esc(ц.імя) + "</b>: " + що.join("; ") + ".");
        });
        повідомлення.innerHTML = пояснення.map(function (п) { return "<li>" + п + "</li>"; }).join("");
        if (добре === цілі.length) {
          el.querySelector("[data-run]").disabled = true;
          el.querySelectorAll(".place-sim__row input").forEach(function (і) { і.readOnly = true; });
          відгук.className = "feedback feedback--right";
          відгук.textContent = "Усі кнопки стоять на своїх місцях! 🎯";
          готово();
        } else {
          відгук.className = "feedback feedback--wrong";
          відгук.textContent = "На місці кнопок: " + добре + " з " + цілі.length + ". Виправ червоні рядки й запусти ще раз.";
        }
      });
    },

    /* Калькулятор-тренажер (8 клас, тема 15): справжній калькулятор
       «прозорий» — після кожного натискання видно подію,
       обробник, який спрацював, його код (виконані рядки підсвічено)
       і значення змінних a, b та поля ent.
       { тип: "калькулятор", завдання: "...",
         цілі: [{ текст: "Порахуй 748 + 12", a: 748, b: "+", c: 12 }, ...] }
       Ціль виконано, коли натиснуто «=» саме з такими a, b, c
       (будь-яке з a/b/c можна не вказувати). */
    "калькулятор": function (с, el, готово) {
      const ІМЕНА = { "+": "Plus", "-": "Minus", "*": "Multiply", "/": "Divide" };
      const цілі = с.цілі || [];
      const стан = { a: 0, b: "", ent: "", поч: true };   // поч: a ще ціле 0 з початку програми
      const журнал = [];
      const виконано = new Set();

      // Число так, як його показує Python: 760.0, 2.5, 0.30000000000000004
      function пайтон(х) {
        if (!isFinite(х)) return String(х);
        return Number.isInteger(х) && Math.abs(х) < 1e16 ? х + ".0" : String(х);
      }
      // float(рядок) як у Python: null, якщо рядок не число
      function float(р) {
        const т = р.trim();
        return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(т) ? parseFloat(т) : null;
      }
      function рядокКоду(т) { return esc(т); }

      const КНОПКИ = [["C", "BC", 2], ["=", "Equal", 2],
        ["7"], ["8"], ["9"], ["/"], ["4"], ["5"], ["6"], ["*"], ["1"], ["2"], ["3"], ["-"], ["0", "B0", 2], ["."], ["+"]];

      el.innerHTML = '<p class="slide__kind">' + ui("puzzle") + " Вправа</p><h3>" + (с.завдання || "") + "</h3>" +
        (цілі.length ? '<ul class="calc-goals">' + цілі.map(function (ц, і) {
          return '<li data-g="' + і + '"><span class="calc-goals__box" aria-hidden="true"></span><span class="calc-goals__text">' + ц.текст + "</span></li>";
        }).join("") + "</ul>" : "") +
        '<div class="calc-sim">' +
          '<div class="calc-sim__app" role="group" aria-label="Калькулятор">' +
            '<div class="calc-sim__title"><span>🪶 Калькулятор</span><span aria-hidden="true">— ☐ ✕</span></div>' +
            '<div class="calc-sim__ent" aria-live="polite" title="Текстове поле ent"></div>' +
            '<div class="calc-sim__keys">' + КНОПКИ.map(function (к) {
              const ширина = к[2] === 2 ? " calc-sim__key--wide" : "";
              const дія = "+-*/".indexOf(к[0]) !== -1 ? " calc-sim__key--op" : к[0] === "=" ? " calc-sim__key--eq" : к[0] === "C" ? " calc-sim__key--c" : "";
              return '<button type="button" class="calc-sim__key' + ширина + дія + '" data-k="' + к[0] + '">' + к[0] + "</button>";
            }).join("") + "</div>" +
          "</div>" +
          '<div class="calc-sim__brain">' +
            '<p class="calc-sim__label">Що щойно сталося</p>' +
            '<p class="calc-sim__event" aria-live="polite">Натисни будь-яку кнопку калькулятора — і я покажу, яка <b>подія</b> сталася і який <b>обробник</b> її опрацював.</p>' +
            '<pre class="code-block calc-sim__code" aria-label="Код обробника"></pre>' +
            '<p class="calc-sim__label">Змінні програми зараз</p>' +
            '<table class="mini-table calc-sim__vars"><tbody>' +
              '<tr><th>a</th><td data-v="a"></td><td class="calc-sim__note">перше число (глобальна)</td></tr>' +
              '<tr><th>b</th><td data-v="b"></td><td class="calc-sim__note">знак дії (глобальна)</td></tr>' +
              '<tr><th>ent</th><td data-v="ent"></td><td class="calc-sim__note">текст у полі (завжди рядок)</td></tr>' +
            "</tbody></table>" +
            '<p class="calc-sim__label">Журнал подій</p><ol class="calc-sim__log" reversed></ol>' +
          "</div>" +
        "</div>" +
        '<p class="feedback" aria-live="polite"></p>';

      const поле = el.querySelector(".calc-sim__ent");
      const подія = el.querySelector(".calc-sim__event");
      const код = el.querySelector(".calc-sim__code");
      const лог = el.querySelector(".calc-sim__log");
      const відгук = el.querySelector(".feedback");
      код.hidden = true;

      function показатиСтан() {
        поле.textContent = стан.ent;
        el.querySelector('[data-v="a"]').textContent = стан.поч ? "0" : пайтон(стан.a);
        el.querySelector('[data-v="b"]').textContent = '"' + стан.b + '"';
        el.querySelector('[data-v="ent"]').textContent = '"' + стан.ent + '"';
      }
      // рядки: [текст, "так" (виконано) | "ні" | "помилка"]
      function показатиКод(рядки) {
        if (с.безGlobal) рядки = рядки.filter(function (р) { return р[0] !== "    global a, b"; });
        код.hidden = false;
        код.innerHTML = рядки.map(function (р) {
          return '<span class="code-line code-line--' + (р[1] || "ні") + '">' + рядокКоду(р[0]) + "</span>";
        }).join("\n");
      }
      function записати(текст, помилка) {
        журнал.unshift('<li' + (помилка ? ' class="is-error"' : "") + ">" + текст + "</li>");
        if (журнал.length > 6) журнал.pop();
        лог.innerHTML = журнал.join("");
      }

      function натиснуто(к) {
        // Цифра або крапка
        if (/^[0-9.]$/.test(к)) {
          const імя = к === "." ? "Point" : "B" + к;
          стан.ent += к;
          показатиКод([["def " + імя + "_click():", "так"], ["    ent.insert(tk.END, \"" + к + "\")", "так"]]);
          подія.innerHTML = "Подія: натиснуто кнопку <b>«" + к + "»</b>. Спрацював обробник <code>" + імя + "_click</code>: він дописав символ <code>\"" + к + "\"</code> у кінець поля (<code>tk.END</code>).";
          записати("«" + к + "» → " + імя + "_click()");
        } else if (к === "C") {
          стан.ent = "";
          показатиКод([["def BC_click():", "так"], ["    ent.delete(0, tk.END)", "так"]]);
          подія.innerHTML = "Подія: натиснуто <b>«C»</b>. Обробник <code>BC_click</code> стер усе в полі — від символу 0 до кінця. Змінні <code>a</code> і <code>b</code> він не чіпає!";
          записати("«C» → BC_click()");
        } else if (ІМЕНА[к]) {
          const імя = ІМЕНА[к] + "_click";
          const число = float(стан.ent);
          if (число === null) {
            показатиКод([["def " + імя + "():", "так"], ["    global a, b", "так"], ["    a = float(ent.get())", "помилка"],
              ["    b = \"" + к + "\"", "ні"], ["    ent.delete(0, tk.END)", "ні"]]);
            подія.innerHTML = "Подія: натиснуто <b>«" + к + "»</b>, але в полі " + (стан.ent ? "не число: <code>\"" + esc(стан.ent) + "\"</code>" : "порожньо") +
              ". <code>float()</code> не може перетворити це на число — Python видає помилку <b>ValueError</b>, і обробник зупиняється на червоному рядку. Спершу введи число!";
            записати("«" + к + "» → " + імя + "() — ValueError ✗", true);
          } else if (с.безGlobal) {
            // Без global: a і b створюються всередині функції (локальні) і зникають
            стан.ent = "";
            показатиКод([["def " + імя + "():", "так"], ["    a = float(ent.get())", "так"],
              ["    b = \"" + к + "\"", "так"], ["    ent.delete(0, tk.END)", "так"]]);
            подія.innerHTML = "Подія: натиснуто <b>«" + к + "»</b>. Обробник <code>" + імя + "</code> записав <code>a = " + пайтон(число) +
              "</code> і <code>b = \"" + к + "\"</code>, але без <code>global</code> це його <b>власні, локальні</b> змінні. Функція закінчилась — і вони <b>зникли</b>! " +
              "Подивись у таблицю: спільні <code>a</code> і <code>b</code> не змінились.";
            записати("«" + к + "» → " + імя + "(): локальні a, b зникли ✗", true);
          } else {
            стан.a = число; стан.b = к; стан.ent = ""; стан.поч = false;
            показатиКод([["def " + імя + "():", "так"], ["    global a, b", "так"], ["    a = float(ent.get())", "так"],
              ["    b = \"" + к + "\"", "так"], ["    ent.delete(0, tk.END)", "так"]]);
            подія.innerHTML = "Подія: натиснуто <b>«" + к + "»</b>. Обробник <code>" + імя + "</code> запам'ятав перше число <code>a = " + пайтон(число) +
              "</code> і знак <code>b = \"" + к + "\"</code>, а поле очистив — тепер можна вводити друге число. Рахувати він ще <b>не</b> рахує!";
            записати("«" + к + "» → " + імя + "(): a = " + пайтон(число) + ", b = \"" + к + "\"");
          }
        } else if (к === "=") {
          const c = float(стан.ent);
          const рядки = [["def Equal_click():", "так"], ["    global a, b", "так"], ["    c = float(ent.get())", c === null ? "помилка" : "так"],
            ["    ent.delete(0, tk.END)"], ["    if b == \"+\":"], ["        ent.insert(tk.END, a + c)"], ["    if b == \"-\":"], ["        ent.insert(tk.END, a - c)"],
            ["    if b == \"*\":"], ["        ent.insert(tk.END, a * c)"], ["    if b == \"/\":"], ["        if c != 0:"], ["            ent.insert(tk.END, a / c)"],
            ["        else:"], ["            ent.insert(tk.END, \"помилка\")"]];
          if (c === null) {
            показатиКод(рядки);
            подія.innerHTML = "Подія: натиснуто <b>«=»</b>, але в полі немає другого числа. <code>float()</code> видає помилку <b>ValueError</b>, обробник зупинився. Введи друге число і натисни «=» ще раз.";
            записати("«=» → Equal_click() — ValueError ✗", true);
          } else {
            [3, 4, 6, 8, 10].forEach(function (і) { рядки[і][1] = "так"; });
            let результат = "";
            let пояснення;
            if (стан.b === "+") { рядки[5][1] = "так"; результат = пайтон(стан.a + c); }
            else if (стан.b === "-") { рядки[7][1] = "так"; результат = пайтон(стан.a - c); }
            else if (стан.b === "*") { рядки[9][1] = "так"; результат = пайтон(стан.a * c); }
            else if (стан.b === "/") {
              рядки[11][1] = "так";
              if (c !== 0) { рядки[12][1] = "так"; результат = пайтон(стан.a / c); }
              else { рядки[13][1] = "так"; рядки[14][1] = "так"; результат = "помилка"; }
            }
            показатиКод(рядки);
            if (!стан.b && с.безGlobal) {
              пояснення = "Друге число прочитано, але спільна <code>b</code> досі порожня — знак загубився разом із локальними змінними обробника «+». Жодна перевірка <code>if</code> не спрацювала, тому поле <b>порожнє</b>. Ось навіщо потрібен <code>global a, b</code>!";
            } else if (!стан.b) {
              пояснення = "Але знак дії ще не вибрано (<code>b = \"\"</code>), тож жодна перевірка <code>if</code> не спрацювала — поле просто очистилось. Спершу натисни +, −, * або /.";
            } else if (результат === "помилка") {
              пояснення = "Ділити на нуль не можна! Перевірка <code>if c != 0</code> не пройшла, тому спрацювала гілка <code>else</code> — у поле записано «помилка». Програма не зламалась 💪";
            } else {
              пояснення = "Друге число <code>c = " + пайтон(c) + "</code>. Перевірки <code>if</code> по черзі порівнюють <code>b</code> зі знаками; спрацювала та, де <code>b == \"" + стан.b + "\"</code>. " +
                "Результат: <code>" + пайтон(стан.a) + " " + стан.b + " " + пайтон(c) + " = " + результат + "</code>.";
            }
            подія.innerHTML = "Подія: натиснуто <b>«=»</b>. Спрацював обробник <code>Equal_click</code>. " + пояснення;
            записати("«=» → Equal_click(): " + (стан.b ? пайтон(стан.a) + " " + стан.b + " " + пайтон(c) + " → " + результат : "знак не вибрано"));
            цілі.forEach(function (ц, і) {
              if ((ц.a === undefined || ц.a === стан.a) && (ц.b === undefined || ц.b === стан.b) && (ц.c === undefined || ц.c === c) && !виконано.has(і)) {
                виконано.add(і);
                el.querySelector('[data-g="' + і + '"]').classList.add("is-done");
              }
            });
            стан.ent = результат;
          }
        }
        показатиСтан();
        if (цілі.length && виконано.size === цілі.length && !el.dataset.done) {
          el.dataset.done = "1";
          відгук.className = "feedback feedback--right";
          відгук.textContent = с.успіх || "Усі завдання тренажера виконано! Тепер ти знаєш, як калькулятор опрацьовує кожну подію. 🎉";
          готово();
        } else if (цілі.length && !el.dataset.done) {
          відгук.className = "feedback";
          відгук.textContent = "Виконано завдань: " + виконано.size + " з " + цілі.length;
        }
      }

      el.querySelectorAll(".calc-sim__key").forEach(function (кн) {
        кн.addEventListener("click", function () { натиснуто(кн.dataset.k); });
      });
      показатиСтан();
    },

    /* Практичне завдання: дитина виконує його за комп'ютером, у зошиті чи вдома
       і відмічає кожен крок. Коли всі кроки відмічено — завдання виконано. */
    "практика": function (с, el, готово) {
      el.innerHTML = заголовокВправи(с) +
        (с.де ? '<p class="practice__where">📍 ' + с.де + "</p>" : "") +
        (с.мета ? '<p class="practice__goal"><b>Мета:</b> ' + с.мета + "</p>" : "") +
        '<p class="slide__hint">Виконуй кроки по черзі й натискай на кожен, коли зробиш.</p>' +
        '<ol class="steps practice__steps">' + с.кроки.map(function (к, і) {
          return '<li><button type="button" class="step" aria-pressed="false"><span class="step__num">' + (і + 1) +
            '</span><span class="step__text">' + к + "</span></button></li>";
        }).join("") + "</ol>" +
        (с.результат ? '<p class="practice__result"><b>Що має вийти:</b> ' + с.результат + "</p>" : "") +
        '<p class="feedback" aria-live="polite"></p>';
      const кроки = Array.prototype.slice.call(el.querySelectorAll(".step"));
      const відгук = el.querySelector(".feedback");
      let завершено = false;
      кроки.forEach(function (к) {
        к.addEventListener("click", function () {
          if (завершено) return;
          к.setAttribute("aria-pressed", String(к.getAttribute("aria-pressed") !== "true"));
          const зроблено = кроки.filter(function (б) { return б.getAttribute("aria-pressed") === "true"; }).length;
          if (зроблено === кроки.length) {
            завершено = true;
            відгук.className = "feedback feedback--right";
            відгук.textContent = "Практичне завдання виконано! 💪";
            готово();
          } else {
            відгук.className = "feedback";
            відгук.textContent = "Виконано кроків: " + зроблено + " з " + кроки.length;
          }
        });
      });
    },

    "стрілки": function (с, el, готово) {
      const N = с.розмір || 5;
      const потрібно = с.зірок || 3;
      let гравець = { x: 0, y: 0 }, зірка = null, зібрано = 0;
      const команди = {
        "ArrowRight": { dx: 1, dy: 0, умова: "клавішу стрілка вправо натиснуто?", дія: "змінити x на 1" },
        "ArrowLeft":  { dx: -1, dy: 0, умова: "клавішу стрілка вліво натиснуто?", дія: "змінити x на -1" },
        "ArrowUp":    { dx: 0, dy: 1, умова: "клавішу стрілка вгору натиснуто?", дія: "змінити y на 1" },
        "ArrowDown":  { dx: 0, dy: -1, умова: "клавішу стрілка вниз натиснуто?", дія: "змінити y на -1" }
      };

      el.innerHTML = заголовокВправи(с) +
        '<div class="game"><div class="game__play"><div class="game__board" style="--n:' + N + '"></div>' +
        '<p class="game__info"></p>' +
        '<div class="game__pad"><button type="button" data-key="ArrowUp" aria-label="Вгору">↑</button>' +
        '<button type="button" data-key="ArrowLeft" aria-label="Ліворуч">←</button>' +
        '<button type="button" data-key="ArrowDown" aria-label="Вниз">↓</button>' +
        '<button type="button" data-key="ArrowRight" aria-label="Праворуч">→</button></div></div>' +
        '<div class="game__side"><p class="slide__hint">Клацни по полю, щоб керувати стрілками на клавіатурі. Ось програма цієї гри. Блок, що спрацював, підсвічується:</p>' +
        '<div class="game__code blk-script"><div class="blk blk--event">коли натиснуто ' + ПРАПОРЕЦЬ + '</div>' +
        '<div class="blk blk--control blk--forever">завжди<div class="blk-body">' +
        Object.keys(команди).map(function (к) {
          return '<div class="blk blk--control blk--if" data-key="' + к + '">якщо <span class="blk-cond">' + команди[к].умова +
            '</span> то<div class="blk-body"><div class="blk blk--motion">' + команди[к].дія + "</div></div></div>";
        }).join("") + "</div></div></div></div></div>" +
        '<p class="feedback" aria-live="polite"></p>';

      const дошка = el.querySelector(".game__board");
      const інфо = el.querySelector(".game__info");
      const відгук = el.querySelector(".feedback");

      function новаЗірка() {
        do { зірка = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
        while (зірка.x === гравець.x && зірка.y === гравець.y);
      }
      function намалювати() {
        let html = "";
        for (let ряд = N - 1; ряд >= 0; ряд--) {        // y зростає вгору, як у Скретчі
          for (let x = 0; x < N; x++) {
            const тут = гравець.x === x && гравець.y === ряд;
            const зіркаТут = зірка && зірка.x === x && зірка.y === ряд;
            html += '<div class="game__cell">' + (тут ? малюнокТайгера("hello", "game__tiger", "Тайгер") : зіркаТут ? "⭐" : "") + "</div>";
          }
        }
        дошка.innerHTML = html;
        інфо.innerHTML = "x: <b>" + гравець.x + "</b>, y: <b>" + гравець.y + "</b> · Зірок: <b>" + зібрано + " / " + потрібно + "</b>";
      }
      function натиснуто(клавіша) {
        const к = команди[клавіша];
        if (!к || зібрано >= потрібно) return;
        гравець.x = Math.max(0, Math.min(N - 1, гравець.x + к.dx));
        гравець.y = Math.max(0, Math.min(N - 1, гравець.y + к.dy));
        // Підсвічуємо блок «якщо», який спрацював
        el.querySelectorAll(".blk--if").forEach(function (б) { б.classList.toggle("is-active", б.dataset.key === клавіша); });
        if (гравець.x === зірка.x && гравець.y === зірка.y) {
          зібрано++;
          if (зібрано >= потрібно) {
            зірка = null;
            відгук.className = "feedback feedback--right";
            відгук.textContent = "Усі зірки зібрано! Кожне натискання перевіряли блоки «якщо». 🎉";
            готово();
          } else {
            новаЗірка();
          }
        }
        намалювати();
      }

      el.querySelectorAll(".game__pad button").forEach(function (б) {
        б.addEventListener("click", function () { натиснуто(б.dataset.key); });
      });
      // Стрілки на клавіатурі працюють, коли гра «у фокусі» (після клацання по ній),
      // щоб в інших місцях сторінки стрілки й далі гортали сторінку
      const гра = el.querySelector(".game");
      гра.tabIndex = 0;
      гра.addEventListener("click", function () { гра.focus({ preventScroll: true }); });
      гра.addEventListener("keydown", function (e) {
        if (команди[e.key]) {
          e.preventDefault();
          натиснуто(e.key);
        }
      });

      новаЗірка();
      намалювати();
    }
  };

  // Типи, які є вправами (їх треба виконати; решта — пояснення)
  const ВПРАВИ = ["гра", "вибір", "сортування", "пари", "порядок", "пропуск", "черепашка", "стрілки", "правда", "практика", "калькулятор", "розміщення", "координати"];

  /* ---------- Інтерактивний урок прямо на сторінці теми ----------
     Усі пояснення й вправи уроку йдуть одна за одною (без слайдів).
     Коли всі вправи виконано — урок позначається пройденим. */
  function урокНаСторінці(слайди, ключ) {
    let першаПрактика = true;
    const html = слайди.map(function (с, і) {
      const вправа = ВПРАВИ.indexOf(с.тип) !== -1;
      // Перша практика отримує id — до неї веде кнопка «Практика» вгорі сторінки
      const id = с.тип === "практика" && першаПрактика ? ' id="roz-praktyka"' : "";
      if (id) першаПрактика = false;
      return '<div class="lesson-item' + (вправа ? " lesson-item--ex" : "") + (с.тип === "практика" ? " lesson-item--practice" : "") + '"' + id + ' data-i="' + і + '"><div class="slide"></div></div>';
    }).join("");
    const вправ = слайди.filter(function (с) { return ВПРАВИ.indexOf(с.тип) !== -1; }).length;
    return '<section class="block lesson-inline" id="urok" aria-label="Вправи">' +
      '<div class="lesson-inline__status"><div class="lesson__bar" aria-hidden="true"><div class="lesson__bar-fill"></div></div>' +
      '<p class="lesson-inline__count" aria-live="polite">Виконано вправ: <b>0 з ' + вправ + "</b></p></div>" +
      html + '<div class="lesson-inline__done"></div></section>';
  }

  function запуститиУрок(слайди, ключ, поКроках) {
    const блок = document.getElementById("urok");
    if (!блок) return;
    const ключУроку = "u-" + ключ;
    const вправ = слайди.filter(function (с) { return ВПРАВИ.indexOf(с.тип) !== -1; }).length;
    const виконані = new Set(поКроках ? збереженіКроки(ключ).готові.filter(function (і) { return слайди[і] && ВПРАВИ.indexOf(слайди[і].тип) !== -1; }) : []);
    const лічильник = блок.querySelector(".lesson-inline__count");
    const смуга = блок.querySelector(".lesson__bar-fill");
    const фінал = блок.querySelector(".lesson-inline__done");

    function оновити() {
      лічильник.innerHTML = "Виконано вправ: <b>" + виконані.size + " з " + вправ + "</b>" +
        (пройдено(ключУроку) && виконані.size < вправ ? " · раніше урок уже пройдено ✓" : "");
      смуга.style.width = (вправ ? виконані.size / вправ * 100 : 100) + "%";
      // Лічильник на кнопці «Вправи» вгорі сторінки
      const наКнопці = document.getElementById("navCount");
      // (✓ — якщо всі виконано зараз або урок уже пройдено раніше)
      if (наКнопці) наКнопці.textContent = виконані.size === вправ || пройдено(ключУроку)
        ? "✓" : виконані.size + "/" + вправ;
      if (вправ && виконані.size === вправ) {
        позначити(ключУроку, true);
        фінал.innerHTML = поКроках ? "" : тайгер("Усі вправи уроку виконано! Тепер пройди «Перевір себе» внизу сторінки.", "happy");
      }
    }

    let номерВправи = 0;
    const інструменти = { заголовок: заголовокВправи, перемішати: перемішати, тайгер: малюнокТайгера, прибрати: function (ф) { доПрибирання.push(ф); } };
    блок.querySelectorAll(".lesson-item").forEach(function (пункт) {
      const і = Number(пункт.dataset.i);
      const с = слайди[і];
      // У 2–4 класах вправи з полем «мал» стають іграми з малюнками (js/vpravy.js)
      const малюй = поКроках && window.НАОЧНІ && НАОЧНІ.має(с) ? НАОЧНІ.почати : ТИПИ_СЛАЙДІВ[с.тип] || ТИПИ_СЛАЙДІВ["слайд"];
      малюй(с, пункт.firstChild, function () {
        виконані.add(і);
        пункт.classList.add("is-done");
        const мітка = пункт.querySelector(".slide__kind");
        if (мітка) мітка.insertAdjacentText("beforeend", " ✓");
        if (поКроках) {
          const з = збереженіКроки(ключ);
          if (з.готові.indexOf(і) === -1) з.готові.push(і);
          зберегтиКроки(ключ, з);
          if (кроковийУрок) кроковийУрок.оновити();
        }
        оновити();
      }, інструменти);
      // Мітка «Вправа 2 з 5», щоб було видно, скільки ще залишилось
      if (ВПРАВИ.indexOf(с.тип) !== -1) {
        номерВправи++;
        const мітка = пункт.querySelector(".slide__kind");
        if (мітка) мітка.innerHTML = с.тип === "практика"
          ? ui("steps") + " Практика · " + номерВправи + " з " + вправ
          : ui(с.тип === "вибір" ? "question" : "puzzle") + " Вправа " + номерВправи + " з " + вправ;
      }
    });
    оновити();
  }


  /* ---------- Сторінка «не знайдено» ---------- */
  function сторінкаНемає() {
    встановитиВік(null);
    app.innerHTML = '<div class="empty"><h2>Такої сторінки немає</h2>' +
      тайгер("Здається, ми заблукали в джунглях. Повернімося на головну.", "oops") +
      '<a class="btn btn--orange" href="#/">' + ui("home") + ' На головну</a></div>';
    намалюватиМеню(null, false);
  }

  /* =================================================================
     МАРШРУТИЗАЦІЯ: вибір сторінки за адресою після #
     ================================================================= */
  /* =================================================================
     ТАЙГЕР-ПОМІЧНИК
     Кругла кнопка з Тайгером у правому нижньому куті (і будь-який Тайгер
     на сторінці) відкриває віконце: «Чим допомогти?» і список питань.
     Питання залежать від сторінки (головна / клас / тема / поза програмою).
     Щоб додати питання — допишіть пункт у питанняПомічника() нижче,
     щоб додати пораду — допишіть рядок у ПОРАДИ_ТАЙГЕРА.
     ================================================================= */
  const ПОРАДИ_ТАЙГЕРА = [
    "Ctrl + Z скасовує останню дію. Помилився — не біда!",
    "Ctrl + C копіює, Ctrl + V вставляє. Так швидше, ніж набирати знову.",
    "Ctrl + S зберігає роботу. Натискай частіше — і нічого не загубиться.",
    "Кожні 20 хвилин подивись у вікно на щось далеке — очі відпочинуть.",
    "Сиди рівно, а екран тримай на відстані витягнутої руки.",
    "Пароль — як зубна щітка: тільки твій. Не кажи його навіть друзям.",
    "Не відкривай посилання від незнайомців — це може бути пастка.",
    "Помилки — це нормально. Так вчаться всі програмісти!",
    "Не зрозумів завдання? Прочитай його ще раз повільно, а тоді спитай учителя.",
    "Перш ніж щось видалити, подумай: а чи не знадобиться воно ще?"
  ];
  let контекстПомічника = "немає";  // яка сторінка відкрита — задає маршрут()
  let темаПомічника = null;         // тема, якщо відкрита сторінка теми
  let остання = -1;                 // номер останньої поради, щоб не повторюватись

  // Прокрутити до блоку сторінки (і закрити віконце)
  function показатиБлок(id) {
    return function () {
      const блок = document.getElementById(id);
      if (!блок) return;
      закритиПомічника();
      if (кроковийУрок) кроковийУрок.відкрити(блок);
      блок.scrollIntoView({ behavior: "smooth", block: "start" });
      блок.classList.remove("is-pointed");
      void блок.offsetWidth;            // перезапуск підсвічування
      блок.classList.add("is-pointed");
    };
  }
  function є(id) { return !!document.getElementById(id); }

  // Список питань: { питання, відповідь, поза, кнопка: [підпис, дія] }
  function питанняПомічника() {
    const п = [];
    if (контекстПомічника === "головна") {
      п.push({ питання: "Як знайти свої теми?", поза: "tip",
        відповідь: "Натисни на картку зі своїм класом — там усі теми цього року. А ще класи є в «Меню» вгорі." });
      п.push({ питання: "Що означають цифри на картках?", поза: "tip",
        відповідь: "Це твій прогрес: скільки тем пройдено з усіх. Наприклад, 3/14 ✓ — пройдено 3 теми з 14." });
      п.push({ питання: "Що таке «Додаткові заняття»?", поза: "think",
        відповідь: НАПРЯМИ.map(function (н) { return "<b>" + esc(н.назва) + "</b>: " + esc(н.опис); }).join("<br>") });
      п.push({ питання: "Що таке «Корисне поза програмою»?", поза: "think",
        відповідь: "Цікаві теми, яких немає в підручнику: безпека в інтернеті, корисні програми та інше.",
        кнопка: ["Подивитися", function () { location.hash = "#/poza"; }] });
    } else if (контекстПомічника === "клас") {
      п.push({ питання: "Як знайти тему?", поза: "tip",
        відповідь: "Теми зібрані в розділи. Натисни на назву розділу — і з'являться картки тем. Ще раз натиснеш — розділ згорнеться." });
      п.push({ питання: "Що таке «Інтерактивний урок»?", поза: "happy",
        відповідь: "У таких темах є вправи прямо на сторінці: вибери відповідь, розклади картки, з'єднай пари. Це як гра!" });
      п.push({ питання: "Що означає «пройдено ✓»?", поза: "happy",
        відповідь: "Цю тему ти вже завершив. Я запам'ятовую це на твоєму комп'ютері, тож прогрес не зникне." });
    } else if (контекстПомічника === "поза") {
      п.push({ питання: "Як знайти цікаву тему?", поза: "tip",
        відповідь: "Скористайся фільтрами: обери свій вік і категорію, що тобі до вподоби. «Усі» показує все підряд." });
    } else if (контекстПомічника === "тема") {
      п.push({ питання: "З чого почати?", поза: "tip",
        відповідь: "Спочатку прочитай «Пояснення». Далі виконай вправи й завдання, а наприкінці — «Перевір себе».",
        кнопка: ["До пояснення", показатиБлок("roz-poyasnennia")] });
      if (поточнаВправа()) {
        п.push({ питання: "Підкажи з вправою", дія: function () {
          const блок = поточнаВправа();
          if (кроковийУрок) кроковийУрок.відкрити(блок);
          блок.scrollIntoView({ behavior: "smooth", block: "center" });
          підказати(блок);
        } });
      }
      if (темаПомічника && темаПомічника.підказка) {
        п.push({ питання: "Порада до завдання теми", поза: "think", відповідь: темаПомічника.підказка });
      }
      if (є("urok")) {
        п.push({ питання: "Як виконувати вправи?", поза: "happy",
          відповідь: "Читай завдання і натискай на відповіді. Помилився — спробуй ще раз, я не рахую спроби!",
          кнопка: ["До вправ", показатиБлок("urok")] });
      }
      if (document.querySelector("#app .files")) {
        п.push({ питання: "Де взяти файли для роботи?", поза: "tip",
          відповідь: "Знайди блок «Файли для роботи» і натисни «Зробити копію». Файл відкриється у твоєму Google-акаунті — і його можна змінювати.",
          кнопка: ["Показати файли", function () {
            const ф = document.querySelector("#app .files");
            if (!ф.id) ф.id = "fayly";
            показатиБлок(ф.id)();
          }] });
      }
      if (є("roz-pytannia")) {
        п.push({ питання: "Як перевірити себе?", поза: "think",
          відповідь: "У блоці «Перевір себе» вибери правильну відповідь у кожному питанні. Усі правильні — і тема пройдена!",
          кнопка: ["До питань", показатиБлок("roz-pytannia")] });
      }
      п.push({ питання: "Як позначити тему пройденою?", поза: "happy",
        відповідь: "Унизу сторінки натисни «Позначити тему пройденою ✓». На картці теми з'явиться позначка.",
        кнопка: ["Вниз сторінки", показатиБлок("doneBar")] });
    } else {
      п.push({ питання: "Я заблукав!", поза: "oops",
        відповідь: "Буває! Повернімося на головну — звідти легко знайти потрібний клас.",
        кнопка: ["На головну", function () { location.hash = "#/"; }] });
    }
    п.push({ питання: "Дай корисну пораду", поза: "happy", порада: true });
    return п;
  }

  // Будуємо помічника один раз — він живе поза <main>, тож не зникає між сторінками
  document.body.insertAdjacentHTML("beforeend",
    '<div class="helper" id="helper">' +
      '<div class="helper__panel" id="helperPanel" role="dialog" aria-label="Тайгер-помічник" hidden>' +
        '<button type="button" class="helper__close" id="helperClose" aria-label="Закрити">×</button>' +
        '<div class="helper__head"><span class="helper__face" id="helperFace"></span>' +
          '<div class="helper__say"><span class="tiger__name">Тайгер</span><p id="helperText" aria-live="polite"></p></div></div>' +
        '<div class="helper__options" id="helperOptions"></div>' +
      "</div>" +
      // «Ходок»: Тайгер разом зі своєю реплікою — саме його ми водимо по низу екрана
      '<div class="helper__walker" id="helperWalker">' +
        '<p class="helper__speech" id="helperSpeech" aria-live="polite" hidden></p>' +
        '<button type="button" class="helper__btn" id="helperBtn" aria-expanded="false" aria-controls="helperPanel" aria-label="Тайгер-помічник: попросити допомогу">' +
          '<span class="helper__art" id="helperArt">' + малюнокТайгера("hello", "helper__pic") + "</span>" +
          '<span class="helper__badge" aria-hidden="true">?</span></button>' +
      "</div>" +
    "</div>");

  const помічник = document.getElementById("helper");
  const панельПомічника = document.getElementById("helperPanel");
  const кнопкаПомічника = document.getElementById("helperBtn");

  function сказати(текст, поза) {
    document.getElementById("helperFace").innerHTML = малюнокТайгера(поза, "helper__face-pic");
    document.getElementById("helperText").innerHTML = текст;
  }

  function кнопкаВарианту(підпис, клас, дія) {
    const к = document.createElement("button");
    к.type = "button";
    к.className = "helper__opt" + (клас ? " " + клас : "");
    к.innerHTML = підпис;
    к.addEventListener("click", дія);
    return к;
  }

  // Головний екран віконця: привітання і список питань
  function меню() {
    const привіт = { головна: "Привіт! Я Тайгер-помічник. Чим тобі допомогти?",
      клас: "Шукаєш тему? Я підкажу!", поза: "Хочеш дізнатися щось нове? Питай!",
      тема: "Застряг? Обери питання — я поясню." };
    сказати(привіт[контекстПомічника] || "Чим допомогти?", "hello");
    const варіанти = document.getElementById("helperOptions");
    варіанти.innerHTML = "";
    питанняПомічника().forEach(function (п) {
      варіанти.appendChild(кнопкаВарианту(esc(п.питання), "", function () { п.дія ? п.дія() : відповісти(п); }));
    });
  }

  function відповісти(п) {
    let текст = п.відповідь;
    if (п.порада) {
      let н;
      do { н = Math.floor(Math.random() * ПОРАДИ_ТАЙГЕРА.length); } while (н === остання && ПОРАДИ_ТАЙГЕРА.length > 1);
      остання = н;
      текст = ПОРАДИ_ТАЙГЕРА[н];
    }
    сказати(текст, п.поза || "tip");
    const варіанти = document.getElementById("helperOptions");
    варіанти.innerHTML = "";
    if (п.кнопка) варіанти.appendChild(кнопкаВарианту(esc(п.кнопка[0]), "helper__opt--main", п.кнопка[1]));
    if (п.порада) варіанти.appendChild(кнопкаВарианту("Ще одну пораду", "helper__opt--main", function () { відповісти(п); }));
    варіанти.appendChild(кнопкаВарианту("← Інше питання", "helper__opt--back", меню));
    варіанти.firstChild.focus();
  }

  function відкритиПомічника() {
    // Тайгер щойно запропонував підказку до вправи — одразу показуємо її
    if (вправаЗПідказкою && вправаЗПідказкою.isConnected) { підказати(вправаЗПідказкою); return; }
    закритиМеню();
    тайгерДодому(true);
    меню();
    панельПомічника.hidden = false;
    помічник.classList.add("is-open");
    кнопкаПомічника.setAttribute("aria-expanded", "true");
    const перша = панельПомічника.querySelector(".helper__opt");
    if (перша) перша.focus({ preventScroll: true });
  }
  function закритиПомічника() {
    if (!панельПомічника || панельПомічника.hidden) return;
    панельПомічника.hidden = true;
    помічник.classList.remove("is-open");
    кнопкаПомічника.setAttribute("aria-expanded", "false");
  }

  кнопкаПомічника.addEventListener("click", function () {
    if (панельПомічника.hidden) відкритиПомічника(); else закритиПомічника();
  });
  document.getElementById("helperClose").addEventListener("click", function () {
    закритиПомічника();
    кнопкаПомічника.focus();
  });
  // Тайгер на самій сторінці теж кличе помічника
  app.addEventListener("click", function (e) {
    if (e.target.closest("[data-helper]")) { e.stopPropagation(); відкритиПомічника(); }
  });
  // Натискання на термін (див. «ТЕРМІНИ З ПОЯСНЕННЯМ ТАЙГЕРА») — Тайгер пояснює слово.
  // Слухаємо на window у фазі перехоплення, щоб термін усередині кнопки
  // (крок, картка) не натискав саму кнопку.
  let останнійТермін = null;
  function пояснитиТермін(ел) {
    const ключ = ел.dataset.term;
    const терміни = темаПомічника && темаПомічника.терміни;
    if (!терміни || !(ключ in терміни)) return;
    закритиМеню();
    тайгерДодому(true);
    вправаЗПідказкою = null;
    останнійТермін = ел;
    сказати('<span class="helper__term">' + esc(ключ) + "</span>" + терміни[ключ], "tip");
    const варіанти = document.getElementById("helperOptions");
    варіанти.innerHTML = "";
    варіанти.appendChild(кнопкаВарианту("Зрозуміло 👍", "helper__opt--main", function () {
      закритиПомічника();
      if (останнійТермін && останнійТермін.isConnected) останнійТермін.focus({ preventScroll: true });
    }));
    варіанти.appendChild(кнопкаВарианту("← Інші питання", "helper__opt--back", меню));
    панельПомічника.hidden = false;
    помічник.classList.add("is-open");
    кнопкаПомічника.setAttribute("aria-expanded", "true");
    варіанти.firstChild.focus({ preventScroll: true });
  }
  window.addEventListener("click", function (e) {
    const т = e.target.closest && e.target.closest(".term");
    if (!т) return;
    e.preventDefault();
    e.stopPropagation();
    пояснитиТермін(т);
  }, true);
  window.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("term")) {
      e.preventDefault();
      e.stopPropagation();
      пояснитиТермін(e.target);
    }
  }, true);

  // Клік повз віконце або Esc — закрити
  document.addEventListener("click", function (e) {
    if (!e.target.isConnected) return;   // кнопку щойно замінили новими варіантами
    if (!помічник.contains(e.target) && !e.target.closest("[data-helper]")) закритиПомічника();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !панельПомічника.hidden) { закритиПомічника(); кнопкаПомічника.focus(); }
  });

  /* ---------- Тайгер гуляє по сайту ----------
     Час від часу Тайгер виходить зі свого кутка, йде низом екрана,
     зупиняється, щось каже й повертається додому. А ще радіє правильним
     відповідям і підбадьорює після помилок.
     Не гуляє: у 7–9 класах, на вузьких екранах, при «зменшити рух»,
     коли віконце відкрите або вкладка прихована. */
  const ходок = document.getElementById("helperWalker");
  const малюнокХодока = document.getElementById("helperArt");
  const репліка = document.getElementById("helperSpeech");
  const ШВИДКІСТЬ_ХОДИ = 90;               // пікселів за секунду
  const ПАУЗА_МІЖ_ПРОГУЛЯНКАМИ = [25000, 45000];  // мс: від і до (випадково)
  const меншеРуху = window.matchMedia("(prefers-reduced-motion: reduce)");
  let позиціяХодока = 0;   // зсув від кутка в px (від'ємний — ліворуч)
  let поточнаПоза = "hello";
  let таймерПрогулянки = null, таймерРепліки = null, таймерПози = null, таймерКроку = null;

  function випадкове(список) { return список[Math.floor(Math.random() * список.length)]; }

  function можнаГуляти() {
    return !меншеРуху.matches && !document.body.classList.contains("vik-7-9") &&
      window.innerWidth >= 600 && панельПомічника.hidden && !document.hidden && !спить();
  }

  function позаХодока(поза) {
    if (поза === поточнаПоза) return;
    поточнаПоза = поза;
    малюнокХодока.innerHTML = малюнокТайгера(поза, "helper__pic");
  }

  function показатиРепліку(текст, мс) {
    clearTimeout(таймерРепліки);
    репліка.innerHTML = текст;
    // Біля лівого краю репліка стає праворуч від Тайгера, щоб не вилізти за екран
    ходок.classList.toggle("is-left", ходок.getBoundingClientRect().left < 260);
    репліка.hidden = false;
    таймерРепліки = setTimeout(сховатиРепліку, мс || 3500);
  }
  function сховатиРепліку() { clearTimeout(таймерРепліки); репліка.hidden = true; }

  // Види ходи: рухи в js/tiger-rig.js (хода) і множник швидкості. Звичайна — частіше за інші.
  const ХОДА = [["", 1], ["", 1], ["walk-run", 1.9], ["walk-sneak", 0.55], ["walk-hop", 0.9]];

  // Іти до точки (зсув від кутка); коли дійде — викликати далі()
  function йтиДо(ціль, далі, швидко) {
    const відстань = Math.abs(ціль - позиціяХодока);
    clearTimeout(таймерКроку);
    if (відстань < 2) { ходок.classList.remove("is-walking"); if (далі) далі(); return; }
    позаХодока("hello");
    ходок.classList.toggle("is-facing-left", ціль < позиціяХодока);
    const тигр = тигрХодока();   // не домішуємо незакінчений трюк до ходи
    if (тигр) Object.keys(ТРЮКИ).forEach(function (т) { тигр.classList.remove("act-" + т); });
    const хода = швидко ? ХОДА[0] : випадкове(ХОДА);
    ХОДА.forEach(function (х) { if (х[0]) ходок.classList.remove(х[0]); });
    if (хода[0]) ходок.classList.add(хода[0]);
    ходок.classList.add("is-walking");
    const час = швидко ? 0.35 : відстань / (ШВИДКІСТЬ_ХОДИ * хода[1]);
    ходок.style.transition = "transform " + час + "s linear";
    ходок.style.transform = "translateX(" + ціль + "px)";
    позиціяХодока = ціль;
    таймерКроку = setTimeout(function () {
      ходок.classList.remove("is-walking", "is-facing-left");
      if (далі) далі();
    }, час * 1000);
  }

  function запланувати(через) {
    clearTimeout(таймерПрогулянки);
    const [від, до] = ПАУЗА_МІЖ_ПРОГУЛЯНКАМИ;
    таймерПрогулянки = setTimeout(прогулянка, через || від + Math.random() * (до - від));
  }

  function тайгерДодому(швидко) {
    сховатиРепліку();
    йтиДо(0, null, швидко);
    запланувати();
  }

  function фразаПрогулянки() {
    if (Math.random() < 0.35) return випадкове(ПОРАДИ_ТАЙГЕРА);
    const фрази = {
      головна: ["Обирай свій клас — і вперед!", "Я тут гуляю. Натисни на мене, якщо треба допомога!"],
      клас: ["Натисни на розділ — там ховаються теми.", "Яку тему сьогодні вивчаємо?"],
      поза: ["Тут багато цікавого. Спробуй фільтри!"],
      тема: ["Застряг? Натисни на мене — підкажу!", "Не забудь про «Перевір себе» внизу!", "Ти молодець, що вчишся!"]
    }[контекстПомічника];
    return випадкове(фрази || ["Натисни на мене, якщо заблукав!"]);
  }

  function прогулянка() {
    if (!можнаГуляти()) { запланувати(); return; }
    const найдалі = -(window.innerWidth - ходок.offsetWidth - 60);   // майже до лівого краю
    const ціль = Math.round(найдалі * (0.35 + Math.random() * 0.6));
    йтиДо(ціль, function () {
      позаХодока(Math.random() < 0.5 ? "tip" : "hello");
      показатиРепліку(фразаПрогулянки(), 4200);
      таймерПрогулянки = setTimeout(function () {
        йтиДо(0, function () { позаХодока("hello"); запланувати(); });
      }, 5000);
    });
  }

  // Реакції на відповіді: стежимо за блоками .feedback, які змінюють вправи й «Перевір себе»
  const ПОХВАЛА = ["Правильно!", "Так тримати!", "Супер!", "Молодець!", "Ого, як швидко!"];
  const ПІДТРИМКА = ["Нічого, спробуй ще!", "Помилки допомагають вчитися.", "Майже! Подумай ще трошки."];
  function реакція(поза, фрази, мс) {
    if (!панельПомічника.hidden) return;
    const іде = ходок.classList.contains("is-walking");
    clearTimeout(таймерПози);
    if (!іде) { позаХодока(поза); трюк(тигрХодока()); }
    показатиРепліку(випадкове(фрази), мс || 2600);
    таймерПози = setTimeout(function () {
      if (!ходок.classList.contains("is-walking") && репліка.hidden) позаХодока("hello");
    }, (мс || 2600) + 100);
  }
  new MutationObserver(function (зміни) {
    for (const з of зміни) {
      const блок = з.target;
      if (!блок.classList.contains("feedback")) continue;
      if (блок.classList.contains("feedback--right")) { реакція("happy", ПОХВАЛА); return; }
      if (блок.classList.contains("feedback--wrong")) {
        if (!помилкаУВправі(блок)) реакція("oops", ПІДТРИМКА);
        return;
      }
    }
  }).observe(app, { attributes: true, attributeFilter: ["class"], subtree: true });

  /* ---------- Трюки Тайгера ----------
     Час від часу (і коли навести мишу) Тайгер робить щось випадкове.
     Рухи описані в js/tiger-rig.js (ТРЮКИ), тут — назва і тривалість у мс.
     Якщо довго нічого не відбувається — засинає; будь-який рух його будить.
     У 7–9 класах і при «зменшити рух» трюків немає. */
  const ТРЮКИ = { dance: 3000, spin: 1300, stretch: 2400, sneeze: 1900, wink: 1200, laugh: 1920, hop: 1200, sigh: 2400 };
  const ТРЮКИ_ДЛЯ_ПОЗИ = {
    hello: ["dance", "spin", "stretch", "sneeze", "wink", "laugh", "hop"],
    tip: ["wink", "hop", "laugh"],
    think: ["stretch", "sneeze", "wink"],
    happy: ["", "spin", "dance"],     // "" — звичайний рух пози
    oops: ["", "sigh"]
  };
  const ПАУЗА_МІЖ_ТРЮКАМИ = [7000, 14000];   // мс: від і до (випадково)
  const ЗАСИНАЄ_ЧЕРЕЗ = 90000;               // мс без руху миші, клавіш і прокрутки
  let останняДія = Date.now(), останнійТрюк = "";

  function трюкиДозволено() { return !меншеРуху.matches && !document.body.classList.contains("vik-7-9"); }

  function трюк(тигр, назва) {
    if (!тигр || !трюкиДозволено() || /\bact-/.test(тигр.className)) return;
    if (назва === undefined) {
      const поза = (тигр.innerHTML.match(/t-pose-(\w+)/) || [])[1];
      const список = (ТРЮКИ_ДЛЯ_ПОЗИ[поза] || []).filter(function (т) { return т !== останнійТрюк; });
      if (!список.length) return;
      назва = випадкове(список);
      останнійТрюк = назва;
    }
    if (!назва) return;
    тигр.classList.add("act-" + назва);
    setTimeout(function () { тигр.classList.remove("act-" + назва); }, ТРЮКИ[назва]);
  }

  function тигрХодока() { return малюнокХодока.querySelector(".tiger-art"); }
  function спить() { return !!малюнокХодока.querySelector(".act-sleep"); }
  function іде() { return ходок.classList.contains("is-walking"); }

  function заснути() {
    позаХодока("think");
    const тигр = тигрХодока();
    if (тигр) тигр.classList.add("act-sleep");
  }
  let мишаБула = "";
  function прокинутись(e) {
    // Браузер шле mousemove і тоді, коли миша стоїть, а сторінка під нею змінилась
    if (e.type === "mousemove") {
      const де = e.screenX + "," + e.screenY;
      if (де === мишаБула) return;
      мишаБула = де;
    }
    останняДія = Date.now();
    if (!спить()) return;
    позаХодока("hello");
    трюк(тигрХодока(), "stretch");
    if (панельПомічника.hidden && Math.random() < 0.4) показатиРепліку("Ой, я трохи задрімав!", 2200);
  }
  ["mousemove", "keydown", "scroll", "touchstart", "click"].forEach(function (подія) {
    window.addEventListener(подія, прокинутись, { passive: true, capture: true });
  });

  (function наступнийТрюк() {
    const [від, до] = ПАУЗА_МІЖ_ТРЮКАМИ;
    setTimeout(function () {
      if (!document.hidden && трюкиДозволено() && !спить()) {
        const вільний = !іде() && панельПомічника.hidden && репліка.hidden;
        if (вільний && Date.now() - останняДія > ЗАСИНАЄ_ЧЕРЕЗ) {
          заснути();
        } else {
          // Тайгери, яких зараз видно: у тексті сторінки і помічник у кутку
          const видимі = Array.from(document.querySelectorAll(".tiger__pic.tiger-art")).filter(function (т) {
            const р = т.getBoundingClientRect();
            return р.height && р.bottom > 0 && р.top < window.innerHeight;
          });
          if (вільний) видимі.push(тигрХодока());
          if (видимі.length) трюк(випадкове(видимі));
        }
      }
      наступнийТрюк();
    }, від + Math.random() * (до - від));
  })();

  // Навели мишу на Тайгера — він відповідає трюком
  document.addEventListener("mouseover", function (e) {
    const кнопка = e.target.closest && e.target.closest(".tiger__btn, .helper__btn");
    if (!кнопка || кнопка.contains(e.relatedTarget)) return;
    if (кнопка === кнопкаПомічника && (іде() || !панельПомічника.hidden)) return;
    трюк(кнопка.querySelector(".tiger-art"));
  });

  /* ---------- Підказки Тайгера до вправ ----------
     Тайгер складає підказки сам — з даних вправи (js/lessons.js, «Перевір себе»
     в js/topics.js). Спершу загальна, далі конкретніша: «Ще підказку».
     Якщо у вправи є поле підказка: "…" — вона йде першою.
     Кнопка «Підказка» є в кожній вправі; після двох помилок Тайгер
     сам пропонує допомогу. */
  let урокПомічника = null;       // слайди уроку на сторінці теми (задає маршрут())
  let вправаЗПідказкою = null;    // вправа, до якої Тайгер щойно запропонував підказку
  const помилкиВправ = new WeakMap();
  const рівніПідказок = new WeakMap();   // скільки підказок уже показано до вправи

  function чисто(html) {
    const т = String(html).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    return т.length > 70 ? т.slice(0, 67) + "…" : т;
  }
  function лапки(т) { return "«" + esc(чисто(т)) + "»"; }
  function літер(n) { return n + " " + множина(n, "літера", "літери", "літер"); }

  // Список підказок від загальної до конкретної
  function підказкиДо(с, блок) {
    const п = [];
    if (с.підказка) п.push(с.підказка);
    if (с.тип === "гра") {
      const ел = блок && блок.querySelector("[data-hint]");
      return [(ел && ел.dataset.hint) || "Прочитай завдання на зеленій дошці й спробуй ще раз."];
    }
    if (с.тип === "вибір" || с.тип === "питання") {
      п.push("Прочитай питання ще раз повільно. Відкинь варіанти, які точно не підходять.");
      // Називаємо неправильний варіант, який дитина ще не спробувала
      const кнопки = блок ? блок.querySelectorAll(".option") : [];
      const хибні = с.варіанти.filter(function (в, і) {
        return і !== с.правильна && !(кнопки[і] && кнопки[і].disabled);
      });
      if (хибні.length >= 2 || (хибні.length === 1 && с.варіанти.length > 2 && кнопки.length)) {
        п.push("Точно не " + лапки(хибні[0]) + ".");
      }
      if (с.пояснення) п.push(с.пояснення);
    } else if (с.тип === "пропуск") {
      п.push(с.слова ? "Під текстом є слова — одне з них підходить у пропуск." :
        "Прочитай речення повністю, а тоді подумай, якого слова бракує.");
      const перша = String([].concat(с.відповіді[0])[0]).trim();
      const одне = перша.indexOf(" ") === -1;
      п.push(/^\d/.test(перша) ? "У перший пропуск треба вписати число." :
        "Перша відповідь починається на «" + esc(перша.charAt(0).toUpperCase()) + "»" +
        (одне ? " і має " + літер(перша.length) : "") + ".");
    } else if (с.тип === "порядок") {
      п.push("Подумай, що відбувається найперше, а що — в самому кінці.");
      п.push("Перше — " + лапки(с.елементи[0]) + ".");
      п.push("Останнє — " + лапки(с.елементи[с.елементи.length - 1]) + ".");
    } else if (с.тип === "сортування") {
      п.push("Бери картки по одній і питай себе: до якої групи вона належить?");
      [0, 1].forEach(function (г) {
        const е = с.елементи.find(function (е) { return е.група === г; });
        if (е) п.push(лапки(е.текст) + " — це " + лапки(с.групи[г]) + ".");
      });
    } else if (с.тип === "пари") {
      п.push("Почни з пари, у якій ти впевнений. Решту буде легше знайти.");
      с.пари.slice(0, 2).forEach(function (пара) {
        if (Array.isArray(пара)) п.push(лапки(пара[0]) + " пасує до " + лапки(пара[1]) + ".");
      });
    } else if (с.тип === "правда") {
      п.push("Слова «завжди», «ніколи», «тільки» часто роблять твердження неправдою.");
      const хиба = с.твердження.find(function (т) { return !т.правда; });
      if (хиба) п.push(лапки(хиба.текст) + " — неправда.");
    } else if (с.тип === "черепашка") {
      п.push("Подумай: скільки разів треба повторити і на скільки градусів повернути?");
      if (с.ціль && с.ціль.кут !== undefined) п.push("Щоб фігура замкнулася, черепашка має разом повернутися на 360°. Поділи 360 на кількість кутів.");
    } else if (с.тип === "стрілки") {
      п.push("Збирай зірки по одній: спершу найближчу. Стрілки на клавіатурі теж працюють.");
    } else if (с.тип === "координати") {
      п.push("Точка (0, 0) — це самий лівий верхній кут вікна.");
      п.push("Чим більший x — тим правіше. Чим більший y — тим НИЖЧЕ (а не вище, як у математиці).");
      п.push("Наведи мишу на вікно і рухай її, доки числа вгорі не стануть такими, як у завданні.");
    } else if (с.тип === "розміщення") {
      п.push("x — відстань від лівого краю вікна до лівого краю кнопки, y — від верхнього краю вікна до верху кнопки.");
      п.push("Наступна кнопка в ряду: x попередньої + її ширина + проміжок 20. Наступний ряд: y попереднього ряду + 40 + 20.");
      п.push("Колонки мають x = 20, 80, 140, 200. Ряди кнопок мають y = 80, 140, 200, 260, 320.");
    } else if (с.тип === "калькулятор") {
      п.push("Рахуй так само, як на звичайному калькуляторі: перше число → знак дії → друге число → «=».");
      п.push("Після кожного натискання дивись праворуч: там видно, який обробник спрацював і як змінились a, b та поле ent.");
      п.push("Щоб поділити на нуль: введи будь-яке число, натисни «/», потім «0» і «=».");
    } else if (с.тип === "практика") {
      п.push("Виконуй кроки по черзі й відмічай кожен, щойно зробиш.");
      if (с.результат) п.push("Має вийти так: " + с.результат);
    }
    return п.length ? п : ["Прочитай завдання ще раз уважно — відповідь десь поруч!"];
  }

  // Дані вправи для блоку на сторінці: вправа уроку або питання «Перевір себе»
  function даніВправи(блок) {
    if (блок.classList.contains("lesson-item") && урокПомічника) return урокПомічника[Number(блок.dataset.i)];
    if (блок.classList.contains("question") && темаПомічника && темаПомічника.питання) {
      const п = темаПомічника.питання[Number(блок.dataset.q)];
      return п && { тип: "питання", варіанти: п.варіанти, правильна: п.правильна, пояснення: п.пояснення, підказка: п.підказка };
    }
    return null;
  }

  // Показати у віконці наступну підказку до вправи
  function підказати(блок) {
    const с = даніВправи(блок);
    if (!с) return;
    вправаЗПідказкою = null;
    if (панельПомічника.hidden) відкритиПомічника();
    const усі = підказкиДо(с, блок);
    const рівень = Math.min(рівніПідказок.get(блок) || 0, усі.length - 1);
    рівніПідказок.set(блок, рівень + 1);
    сказати((усі.length > 1 ? "<b>Підказка " + (рівень + 1) + " з " + усі.length + ".</b> " : "") + усі[рівень], "think");
    const варіанти = document.getElementById("helperOptions");
    варіанти.innerHTML = "";
    if (рівень + 1 < усі.length) {
      варіанти.appendChild(кнопкаВарианту("Ще підказку", "helper__opt--main", function () { підказати(блок); }));
    }
    варіанти.appendChild(кнопкаВарианту("Спробую сам!", рівень + 1 < усі.length ? "" : "helper__opt--main", function () {
      закритиПомічника();
      блок.scrollIntoView({ behavior: "smooth", block: "center" });
      const перша = блок.querySelector("button:not(:disabled):not(.hint-btn), input");
      if (перша) перша.focus({ preventScroll: true });
    }));
    варіанти.appendChild(кнопкаВарианту("← Інше питання", "helper__opt--back", меню));
    варіанти.firstChild.focus();
  }

  // Невиконані вправи на сторінці; перша з тих, що видно на екрані
  function вправиНаСторінці() {
    return Array.prototype.slice.call(app.querySelectorAll(".lesson-item--ex, #roz-pytannia .question"));
  }
  function поточнаВправа() {
    const відкриті = вправиНаСторінці().filter(function (б) {
      return !б.classList.contains("is-done") && !б.querySelector(".feedback--right");
    });
    return відкриті.find(function (б) {
      if (!б.offsetParent) return false;   // вправа на іншому кроці уроку
      const р = б.getBoundingClientRect();
      return р.bottom > 80 && р.top < window.innerHeight - 80;
    }) || відкриті[0] || null;
  }

  // Кнопка «Підказка» у кожній вправі (додає маршрут() після малювання теми)
  function додатиКнопкиПідказок() {
    вправиНаСторінці().forEach(function (блок) {
      блок.classList.add("has-hint");
      блок.insertAdjacentHTML("beforeend",
        '<button type="button" class="hint-btn" title="Тайгер підкаже">' +
        '<span aria-hidden="true">💡</span> Підказка</button>');
    });
  }
  app.addEventListener("click", function (e) {
    const к = e.target.closest(".hint-btn");
    if (!к) return;
    e.stopPropagation();
    підказати(к.closest(".has-hint"));
  });

  // Після двох помилок поспіль у вправі Тайгер сам пропонує підказку
  function помилкаУВправі(відгук) {
    const блок = відгук.closest(".has-hint");
    if (!блок) return false;
    const скільки = (помилкиВправ.get(блок) || 0) + 1;
    помилкиВправ.set(блок, скільки);
    if (скільки % 2 !== 0) return false;
    вправаЗПідказкою = блок;
    реакція("think", ["Хочеш підказку? Натисни на мене!"], 6000);
    return true;
  }

  // Натиснули на репліку — теж відкриваємо помічника
  репліка.addEventListener("click", відкритиПомічника);
  // Вікно змінило розмір — Тайгер повертається, щоб не загубитися за краєм
  window.addEventListener("resize", function () { if (позиціяХодока) тайгерДодому(true); });
  запланувати(9000);   // перша прогулянка — невдовзі після відкриття сайту

  function маршрут() {
    const частини = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    закритиМеню();
    закритиПомічника();
    прибрати();
    контекстПомічника = "немає";
    урокПомічника = null;
    вправаЗПідказкою = null;
    кроковийУрок = null;
    document.body.classList.remove("po-krokah");
    // Старі посилання …/urok відкривають тему й прокручують до інтерактивного уроку
    let доУроку = false;

    // Кнопка «Головна» в шапці — на всіх сторінках, крім самої головної
    document.getElementById("homeBtn").hidden = !частини.length;

    if (!частини.length) {
      контекстПомічника = "головна";
      сторінкаГоловна();

    } else if (частини[0] === "klas" && КЛАСИ.includes(Number(частини[1]))) {
      const клас = Number(частини[1]);
      if (частини[2] === "tema") {
        const сира = темиКласу(клас).find(function (т) { return String(т.номер) === частини[3]; });
        if (!сира) return сторінкаНемає();
        const тема = зТермінами(сира, сира.терміни);
        контекстПомічника = "тема";
        темаПомічника = тема;
        урокПомічника = зТермінами(урокДля(клас + "-" + тема.номер), сира.терміни);
        сторінкаТеми(тема, ключКласу(тема),
          [{ назва: "Головна", посилання: "#/" }, { назва: клас + " клас", посилання: "#/klas/" + клас }, { назва: тема.назва }],
          "#/klas/" + клас, вікКласу(клас), урокПомічника);
        доУроку = частини[4] === "urok";
        намалюватиМеню(клас, false);
      } else {
        контекстПомічника = "клас";
        сторінкаКласу(клас);
      }

    } else if (частини[0] === "poza") {
      if (частини[1] === "tema") {
        const сира = ТЕМИ_ПОЗА_ПРОГРАМОЮ.find(function (т) { return String(т.номер) === частини[2]; });
        if (!сира) return сторінкаНемає();
        const тема = зТермінами(сира, сира.терміни);
        контекстПомічника = "тема";
        темаПомічника = тема;
        урокПомічника = зТермінами(урокДля("poza-" + тема.номер), сира.терміни);
        сторінкаТеми(тема, ключПоза(тема),
          [{ назва: "Головна", посилання: "#/" }, { назва: "Поза програмою", посилання: "#/poza" }, { назва: тема.назва }],
          "#/poza", тема.вік, урокПомічника);
        доУроку = частини[3] === "urok";
        намалюватиМеню(null, true);
      } else {
        контекстПомічника = "поза";
        сторінкаПоза();
      }

    } else if (НАПРЯМИ.some(function (н) { return н.код === частини[0]; })) {
      const напрям = НАПРЯМИ.find(function (н) { return н.код === частини[0]; });
      if (частини[1] === "tema") {
        const сира = темиНапряму(напрям.код).find(function (т) { return String(т.номер) === частини[2]; });
        if (!сира) return сторінкаНемає();
        const тема = зТермінами(сира, сира.терміни);
        контекстПомічника = "тема";
        темаПомічника = тема;
        урокПомічника = зТермінами(урокДля(ключНапряму(тема)), сира.терміни);
        сторінкаТеми(тема, ключНапряму(тема),
          [{ назва: "Головна", посилання: "#/" }, { назва: напрям.назва, посилання: "#/" + напрям.код }, { назва: тема.назва }],
          "#/" + напрям.код, тема.вік || null, урокПомічника);
        доУроку = частини[3] === "urok";
        намалюватиМеню(null, напрям.код);
      } else {
        // Поки тем немає, підказки про розділи й картки ні до чого
        контекстПомічника = темиНапряму(напрям.код).length ? "клас" : "немає";
        сторінкаНапряму(напрям);
      }

    } else {
      сторінкаНемає();
    }

    if (контекстПомічника === "тема") додатиКнопкиПідказок();

    const урок = доУроку && document.getElementById("urok");
    if (урок) урок.scrollIntoView(); else window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }

  window.addEventListener("hashchange", маршрут);
  маршрут();
})();

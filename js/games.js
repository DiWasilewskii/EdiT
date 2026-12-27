/* =====================================================================
   EdiT — ТРЕНАЖЕРИ (блок «гра» у js/lessons.js)
   ---------------------------------------------------------------------
   Кожен тренажер — функція ІГРИ["назва"](el, готово, прибрати, с):
     el       — місце на сторінці
     готово   — викликати, коли всі завдання виконано
     прибрати — прибрати(функція): виконається, коли учень піде зі сторінки
     с        — дані блока з js/lessons.js
   Усі тренажери стоять на зеленій «дошці» (функція дошка): вона показує
   завдання по черзі, крапки-рівні, повідомлення і кнопку «Заново».
   Завдання: { т: "текст", п: "підказка Тайгера", о: "похвала" }.
   Коли учень гортає кроки уроку, документ отримує подію "edit:krok".
   ===================================================================== */
(function () {
  "use strict";
  const А = window.АРТ;
  const ІГРИ = window.ІГРИ = {};

  function esc(т) { return String(т).replace(/[&<>"']/g, function (з) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[з]; }); }
  function svg(w, h, вміст, підпис) {
    return '<svg viewBox="0 0 ' + w + " " + h + '" ' + (підпис ? 'role="group" aria-label="' + підпис + '"' : 'aria-hidden="true"') + ">" + вміст + "</svg>";
  }
  function видно(el) { return !!el.offsetParent; }

  /* Enter і пробіл натискають на частини малюнків */
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("svg g[tabindex]")) {
      e.preventDefault();
      e.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
  });

  /* ---------- Дошка ---------- */
  function дошка(el, о, готово) {
    el.innerHTML = '<div class="gb"><div class="gb-top"><p class="gb-goal" aria-live="polite"></p><button type="button" class="gb-re">Заново</button></div>' +
      '<div class="gb-scene"></div></div><div class="gb-low"><div class="gb-pips" aria-hidden="true"></div><p class="gb-msg" aria-live="polite"></p></div>';
    const ціль = el.querySelector(".gb-goal"), крапки = el.querySelector(".gb-pips"), слово = el.querySelector(".gb-msg");
    const д = { сцена: el.querySelector(".gb-scene"), н: 0, кінець: false, el: el };
    д.завдання = function () { return о.цілі[д.н] || {}; };
    д.сказати = function (т, вид) {
      слово.className = "gb-msg" + (вид ? " is-" + вид : "");
      слово.textContent = т;
      if (вид) { void слово.offsetWidth; слово.classList.add("is-new"); }
    };
    д.показати = function () {
      ціль.innerHTML = д.кінець ? "Усе вийшло!" : д.завдання().т;
      el.dataset.hint = д.кінець ? "" : (д.завдання().п || "");
      крапки.innerHTML = о.цілі.map(function (_, і) { return '<b class="' + (і < д.н ? "d" : і === д.н ? "c" : "") + '"></b>'; }).join("");
      el.classList.toggle("is-win", д.кінець);
    };
    д.зроблено = function (похвала) {
      if (д.кінець) return;
      const ок = похвала || д.завдання().о || "Правильно!";
      д.н++;
      д.кінець = д.н >= о.цілі.length;
      д.показати();
      д.сказати(д.кінець ? ок + " " + (о.фінал || "Тренажер пройдено!") : ок, "ok");
      if (д.кінець) готово(); else if (о.далі) о.далі(д);
    };
    function старт() {
      if (д.стоп) д.стоп();
      д.стоп = null; д.н = 0; д.кінець = false;
      д.показати();
      д.сказати(о.початок || "Виконуй завдання із зеленої дошки.");
      о.старт(д);
    }
    el.querySelector(".gb-re").addEventListener("click", старт);
    старт();
    return д;
  }

  /* =================================================================
     1. ЧАСТИНИ КОМП'ЮТЕРА
     ================================================================= */
  ІГРИ["частини"] = function (el, готово) {
    const Ч = {
      монітор: { н: "Монітор", x: 262, y: 34, в: А.монітор(148, 14, 230, 164, А.пейзаж(210, 140)) },
      блок: { н: "Системний блок", x: 470, y: 34, в: А.блок(424, 62, 1.02, true) },
      клавіатура: { н: "Клавіатура", x: 262, y: 312, в: А.клавіатура(156, 226, 214) },
      миша: { н: "Миша", x: 78, y: 312, в: А.миша(48, 206, 1) },
      навушники: { н: "Навушники", x: 72, y: 34, в: '<path d="M26 128V100a46 46 0 0 1 92 0v28" fill="none" stroke="#5d564c" stroke-width="11"/><rect x="14" y="112" width="26" height="48" rx="12" fill="#E8731C"/><rect x="104" y="112" width="26" height="48" rx="12" fill="#E8731C"/><rect x="33" y="116" width="10" height="40" rx="5" fill="#1C1A17"/><rect x="101" y="116" width="10" height="40" rx="5" fill="#1C1A17"/>' }
    };
    const порядок = ["монітор", "клавіатура", "миша", "блок", "навушники"];
    let знайдено = [];
    function малюй(д) {
      д.сцена.innerHTML = svg(540, 340, '<rect x="0" y="286" width="540" height="54" rx="10" fill="#b9793e"/><rect x="0" y="286" width="540" height="8" fill="#d99a5c"/>' +
        Object.keys(Ч).map(function (к) {
          const ч = Ч[к], є = знайдено.indexOf(к) !== -1, ш = ч.н.length * 10 + 26;
          return '<g data-p="' + к + '" tabindex="0" role="button" aria-label="' + (є ? ч.н : "Частина комп'ютера") + '">' + ч.в + "</g>" +
            (є ? '<g class="pop"><rect x="' + (ч.x - ш / 2) + '" y="' + (ч.y - 22) + '" width="' + ш + '" height="32" rx="16" fill="#FAF8F3"/><text x="' + ч.x + '" y="' + ч.y + '" text-anchor="middle" font-size="17" class="k">' + ч.н + "</text></g>" : "");
        }).join(""), "Робоче місце з комп'ютером");
    }
    const д = дошка(el, {
      початок: "Натискай на предмети на малюнку.",
      цілі: [
        { т: "Знайди те, що показує картинки", п: "Це екран, він стоїть посередині.", о: "Так, це монітор — екран комп'ютера." },
        { т: "Знайди те, чим друкують літери", п: "Шукай багато маленьких клавіш.", о: "Так, це клавіатура. Нею друкують." },
        { т: "Знайди те, чим рухають вказівник", п: "Вона лежить на столі ліворуч і має дві кнопки.", о: "Так, це миша. Вона керує вказівником." },
        { т: "Знайди «мозок» комп'ютера", п: "Це висока темна коробка праворуч.", о: "Так, це системний блок. Він «думає» і зберігає." },
        { т: "Знайди те, у чому слухають звук", п: "Їх надягають на голову.", о: "Так, це навушники." }
      ],
      фінал: "Тепер ти знаєш усі частини!",
      старт: function (д) { знайдено = []; малюй(д); }
    }, готово);
    д.сцена.addEventListener("click", function (e) {
      const г = e.target.closest("[data-p]");
      if (!г || д.кінець) return;
      const к = г.dataset.p;
      if (к === порядок[д.н]) { знайдено.push(к); малюй(д); д.зроблено(); }
      else д.сказати("Це " + Ч[к].н.toLowerCase() + ". Шукай далі!", "no");
    });
  };

  /* =================================================================
     1б. ШКОЛА МИШКИ: клацнути, двічі клацнути, перетягнути
     ================================================================= */
  ІГРИ["мишка"] = function (el, готово) {
    const метелик = function (к) { return svg(80, 70, '<path d="M38 34Q10-6 4 20Q2 40 36 40Q10 44 16 58Q26 70 39 42Z" fill="' + к + '"/><path d="M42 34Q70-6 76 20Q78 40 44 40Q70 44 64 58Q54 70 41 42Z" fill="' + к + '"/><g fill="#fff" opacity=".7"><circle cx="19" cy="24" r="5"/><circle cx="61" cy="24" r="5"/></g><rect x="37" y="22" width="6" height="34" rx="3" fill="#1C1A17"/><path d="M39 24Q34 12 28 10M41 24Q46 12 52 10" fill="none" stroke="#1C1A17" stroke-width="2.500"/>'); };
    const скриня = function (в) { return svg(120, 100, в ? '<path d="M8 44L18 8H102L112 44Z" fill="#8f5a2c"/><path d="M14 44L30 16L44 36L60 6L76 36L92 18L106 44Z" fill="#ffd45e"/><rect x="8" y="44" width="104" height="50" rx="8" fill="url(#aWood)"/>' : '<path d="M8 46Q8 12 60 12T112 46Z" fill="#a8713c"/><rect x="8" y="44" width="104" height="50" rx="8" fill="url(#aWood)"/><rect x="8" y="42" width="104" height="8" fill="#ffd45e"/><rect x="50" y="36" width="20" height="24" rx="5" fill="#ffd45e"/><circle cx="60" cy="48" r="4" fill="#1C1A17"/>'); };
    const яблуко = svg(60, 62, '<path d="M30 18Q12 6 5 26Q2 54 24 58L30 56L36 58Q58 54 55 26Q48 6 30 18Z" fill="#d8412a"/><path d="M12 24Q16 16 23 18" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 18Q30 8 36 3" stroke="#6e4220" stroke-width="4" fill="none"/><path d="M34 10Q46 0 54 8Q46 18 34 10Z" fill="#5f9139"/>');
    const кошик = svg(150, 110, '<path d="M24 46a51 44 0 0 1 102 0" fill="none" stroke="#8f5a2c" stroke-width="9"/><path d="M6 46H144L128 106H22Z" fill="url(#aWood)"/><path d="M12 64H138M17 84H133M44 48L52 104M75 48V104M106 48L98 104" stroke="#6e4220" stroke-width="3" opacity=".7"/><rect x="2" y="40" width="146" height="13" rx="6.500" fill="#dba868"/>');
    let лишилось = 0, останній = 0;
    function сцена(д) {
      const с = д.сцена.firstChild;
      if (д.н === 0) {
        лишилось = 3;
        с.innerHTML = [["12%", "14%", "#E8731C"], ["66%", "8%", "#f4a3b8"], ["40%", "54%", "#ffd45e"]].map(function (м) { return '<button type="button" class="ms-fly" data-a="fly" aria-label="Метелик" style="left:' + м[0] + ";top:" + м[1] + '">' + метелик(м[2]) + "</button>"; }).join("");
      } else if (д.н === 1) {
        останній = 0;
        с.innerHTML = '<button type="button" class="ms-box" data-a="box" aria-label="Скриня">' + скриня(false) + "</button>";
      } else {
        лишилось = 3;
        с.innerHTML = '<div class="ms-basket">' + кошик + "</div>" + ["6%", "26%", "46%"].map(function (л, і) { return '<button type="button" class="ms-apple" data-a="apple" aria-label="Яблуко" style="left:' + л + ";top:" + (і % 2 ? 44 : 12) + '%">' + яблуко + "</button>"; }).join("");
      }
    }
    const д = дошка(el, {
      початок: "Тут ти навчишся трьох рухів мишею.",
      цілі: [
        { т: "Клацни один раз по кожному метелику", п: "Наведи вказівник на метелика і натисни ліву кнопку миші один раз.", о: "Метелики полетіли! Це одинарне клацання." },
        { т: "Двічі швидко клацни по скрині", п: "Натисни ліву кнопку двічі поспіль: клац-клац! Миша при цьому не рухається.", о: "Скриня відкрилася! Так відкривають програми." },
        { т: "Перетягни яблука в кошик", п: "Натисни на яблуко, не відпускай кнопку і веди мишу до кошика. Там відпусти.", о: "Усі яблука в кошику! Це перетягування." }
      ],
      фінал: "Миша тебе слухається!",
      старт: function (д) { д.сцена.innerHTML = '<div class="ms"></div>'; сцена(д); },
      далі: function (д) { setTimeout(function () { if (!д.кінець && д.сцена.firstChild) сцена(д); }, 900); }
    }, готово);
    д.сцена.addEventListener("click", function (e) {
      const к = e.target.closest("[data-a]");
      if (!к) return;
      if (к.dataset.a === "fly" && !к.classList.contains("is-gone")) {
        к.classList.add("is-gone");
        if (--лишилось === 0) д.зроблено(); else д.сказати("Є! Ще " + лишилось + ".");
      } else if (к.dataset.a === "box" && д.н === 1) {
        const тепер = Date.now();
        if (тепер - останній < 600) { к.innerHTML = скриня(true); д.зроблено(); }
        else д.сказати("Один раз є. Треба двічі, і швидко: клац-клац!");
        останній = тепер;
      } else if (к.dataset.a === "apple" && e.detail === 0) вКошик(к);   // з клавіатури — одним натисканням
    });
    function вКошик(я) {
      if (я.classList.contains("is-in")) return;
      я.classList.add("is-in");
      я.style.left = 68 + лишилось * 5 + "%"; я.style.top = "46%";
      if (--лишилось === 0) д.зроблено(); else д.сказати("Є! Ще " + лишилось + ".");
    }
    д.сцена.addEventListener("pointerdown", function (e) {
      const я = e.target.closest(".ms-apple");
      if (!я || я.classList.contains("is-in")) return;
      e.preventDefault();
      const поле = д.сцена.firstChild.getBoundingClientRect(), р = я.getBoundingClientRect(), dx = e.clientX - р.left, dy = e.clientY - р.top;
      я.setPointerCapture(e.pointerId);
      function рух(ev) { я.style.left = Math.max(0, Math.min(поле.width - р.width, ev.clientX - поле.left - dx)) + "px"; я.style.top = Math.max(0, Math.min(поле.height - р.height, ev.clientY - поле.top - dy)) + "px"; }
      function кінець() {
        я.removeEventListener("pointermove", рух); я.removeEventListener("pointerup", кінець); я.removeEventListener("pointercancel", кінець);
        const я2 = я.getBoundingClientRect(), к = д.сцена.querySelector(".ms-basket").getBoundingClientRect(), cx = я2.left + я2.width / 2, cy = я2.top + я2.height / 2;
        if (cx > к.left && cx < к.right && cy > к.top - 20 && cy < к.bottom) вКошик(я); else д.сказати("Доведи яблуко до кошика і тільки там відпусти кнопку.");
      }
      я.addEventListener("pointermove", рух); я.addEventListener("pointerup", кінець); я.addEventListener("pointercancel", кінець);
    });
  };

  /* =================================================================
     2. РАХІВНИЦЯ
     ================================================================= */
  ІГРИ["рахівниця"] = function (el, готово) {
    let ч = [0, 0];
    const треба = [3, 8, 9, 12, 25];
    function малюй(д) {
      const ряди = [["десятки", "#4F7A30", "#5f9139"], ["одиниці", "#E8731C", "#f4933f"]];
      if (!д.сцена.firstChild) {
        д.сцена.innerHTML = '<div class="ab-num" aria-live="polite"></div>' + svg(540, 230, '<rect x="6" y="10" width="534" height="216" rx="20" fill="#0e1d15" opacity=".4"/><rect width="534" height="216" rx="20" fill="url(#aWood)"/><rect x="22" y="22" width="490" height="172" rx="8" fill="#FAF8F3"/>' +
          ряди.map(function (р, рі) { const y = 74 + рі * 80; return '<text x="34" y="' + (y - 31) + '" font-size="14" class="k">' + р[0] + '</text><path d="M22 ' + y + 'H512" stroke="#8b9092" stroke-width="5"/>' +
            А.повтор(10, function (і) { return '<g class="bead" data-r="' + рі + '" data-i="' + і + '" tabindex="0" role="button" aria-label="' + р[0] + ", кісточка " + (і + 1) + '"><rect x="' + (28 + і * 31) + '" y="' + (y - 25) + '" width="31" height="50" fill="transparent"/><rect x="' + (30 + і * 31) + '" y="' + (y - 23) + '" width="27" height="46" rx="13" fill="' + (і === 4 || і === 5 ? "#37322b" : р[1]) + '"/><rect x="' + (35 + і * 31) + '" y="' + (y - 17) + '" width="6" height="20" rx="3" fill="#fff" opacity=".45"/></g>'; }); }).join(""), "Рахівниця: два ряди по десять кісточок");
      }
      д.сцена.querySelectorAll(".bead").forEach(function (к) { к.style.transform = "translateX(" + (+к.dataset.i < ч[+к.dataset.r] ? 0 : 168) + "px)"; });
      д.сцена.querySelector(".ab-num").textContent = ч[0] * 10 + ч[1];
    }
    const д = дошка(el, {
      початок: "Натисни на кісточку — вона і всі перед нею поїдуть ліворуч.",
      цілі: [
        { т: "Відклади ліворуч 3 кісточки", п: "Натисни третю кісточку в нижньому ряду.", о: "Три! Так починали рахувати на рахівниці." },
        { т: "Покажи число 8", п: "Нижній ряд, восьма кісточка. Темні кісточки — п'ята і шоста, від них зручно лічити.", о: "Вісім!" },
        { т: "Порахуй: 4 + 5", п: "Відклади 4 кісточки, а потім ще 5.", о: "Правильно: 4 + 5 = 9." },
        { т: "Покажи 12: один десяток і дві одиниці", п: "Верхній ряд — десятки: там потрібна 1 кісточка. У нижньому — 2.", о: "12! Зелена кісточка — це одразу десять." },
        { т: "Покажи число 25", п: "Два десятки вгорі та п'ять одиниць унизу.", о: "25! Ти рахуєш, як справжній купець." }
      ],
      фінал: "Рахівниця підкорилася!",
      старт: function (д) { ч = [0, 0]; малюй(д); }
    }, готово);
    д.сцена.addEventListener("click", function (e) {
      const к = e.target.closest(".bead");
      if (!к || д.кінець) return;
      const р = +к.dataset.r, і = +к.dataset.i;
      ч[р] = і < ч[р] ? і : і + 1;
      малюй(д);
      if (ч[0] * 10 + ч[1] === треба[д.н]) д.зроблено(); else д.сказати("Зараз на рахівниці " + (ч[0] * 10 + ч[1]) + ".");
    });
  };

  /* =================================================================
     3. ОРГАНИ ЧУТТЯ
     ================================================================= */
  ІГРИ["чуття"] = function (el, готово) {
    const П = [["веселка", "очі"], ["дзвоник", "вуха"], ["квітка", "ніс"], ["лимон", "язик"], ["їжак", "руки"]];
    const ІМ = { очі: "очима", вуха: "вухами", ніс: "носом", язик: "язиком", руки: "на дотик" };
    function малюй(д) {
      const п = П[Math.min(д.н, 4)];
      д.сцена.innerHTML = '<div class="se"><div class="se-thing pop">' + svg(120, 110, А.речі[п[0]]) + "</div>" + svg(300, 270, А.дитина(true), "Дитина: очі, вуха, ніс, язик, руки") + "</div>";
    }
    const д = дошка(el, {
      початок: "Натисни на обличчі чи долоні ту частину, яка допоможе.",
      цілі: [
        { т: "Чим дізнатися, які кольори у веселки?", п: "Кольори ми бачимо.", о: "Очима ми бачимо кольори." },
        { т: "Чим дізнатися, що дзвоник дзвенить?", п: "Дзвін ми чуємо.", о: "Вухами ми чуємо звуки." },
        { т: "Чим дізнатися, як пахне квітка?", п: "Запах ми нюхаємо.", о: "Носом ми відчуваємо запах." },
        { т: "Чим дізнатися, що лимон кислий?", п: "Лимон треба лизнути.", о: "Язиком ми відчуваємо смак." },
        { т: "Чим дізнатися, що їжак колючий?", п: "Обережно торкнися його.", о: "Шкірою рук ми відчуваємо дотик." }
      ],
      фінал: "Усі п'ять органів чуття працюють!",
      старт: малюй, далі: малюй
    }, готово);
    д.сцена.addEventListener("click", function (e) {
      const г = e.target.closest("[data-p]");
      if (!г || д.кінець) return;
      if (г.dataset.p === П[д.н][1]) д.зроблено();
      else д.сказати("Спробуй " + ІМ[г.dataset.p] + "… Ні, так не дізнаєшся. Подумай ще.", "no");
    });
  };

  /* =================================================================
     4. КЛАВІАТУРА
     ================================================================= */
  ІГРИ["клавіатура"] = function (el, готово, прибрати) {
    const РЯДИ = ["йцукенгшщзхї", "фівапролджє", "ячсмитьбю"];
    const КОДИ = { KeyQ: "й", KeyW: "ц", KeyE: "у", KeyR: "к", KeyT: "е", KeyY: "н", KeyU: "г", KeyI: "ш", KeyO: "щ", KeyP: "з", BracketLeft: "х", BracketRight: "ї", KeyA: "ф", KeyS: "і", KeyD: "в", KeyF: "а", KeyG: "п", KeyH: "р", KeyJ: "о", KeyK: "л", KeyL: "д", Semicolon: "ж", Quote: "є", KeyZ: "я", KeyX: "ч", KeyC: "с", KeyV: "м", KeyB: "и", KeyN: "т", KeyM: "ь", Comma: "б", Period: "ю" };
    let текст = "", шифт = false;
    const почати = ["", "", "мамаа", "", "Я люблю"], треба = [" ", "кіт", "мама", "Оля", "Я люблю\n"];
    function екран(д) {
      const т = д.сцена.querySelector(".kb-text");
      т.textContent = текст.replace(/ /g, "\u00a0");
      т.insertAdjacentHTML("beforeend", '<i class="kb-cur"></i>');
      д.сцена.querySelectorAll(".kb-l").forEach(function (к) { к.textContent = шифт ? к.dataset.k.toUpperCase() : к.dataset.k; });
      д.сцена.querySelector('[data-k="shift"]').classList.toggle("is-on", шифт);
    }
    function натиснути(д, к, фізичнийШифт) {
      if (д.кінець) return;
      const кн = д.сцена.querySelector('[data-k="' + к + '"]');
      if (кн) { кн.classList.add("is-down"); setTimeout(function () { кн.classList.remove("is-down"); }, 140); }
      if (к === "shift") { шифт = !шифт; екран(д); return; }
      if (к === "back") текст = текст.slice(0, -1);
      else if (к === "enter") текст += "\n";
      else if (к === "space") текст += " ";
      else текст += (шифт || фізичнийШифт) ? к.toUpperCase() : к;
      if (текст.length > 24) текст = текст.slice(0, 24);
      if (к.length === 1) шифт = false;
      екран(д);
      const ц = треба[д.н];
      if (текст === ц) { д.зроблено(); return; }
      if (д.н === 0) { текст = ""; екран(д); д.сказати("Це не пробіл. Шукай найдовшу клавішу внизу.", "no"); }
      else if (ц.indexOf(текст) === 0 || (д.н === 2 && текст.indexOf(ц) === 0)) д.сказати("Так, далі!");
      else if (д.н === 3 && текст === "о") д.сказати("Літера мала. Зітри її (Backspace), натисни Shift і спробуй знову.", "no");
      else д.сказати("Ой, не та клавіша. Зітри зайве клавішею Backspace.", "no");
    }
    function кл(к, підпис, клас) { return '<button type="button" class="kb-k ' + (клас || "") + '" data-k="' + к + '">' + підпис + "</button>"; }
    const д = дошка(el, {
      початок: "Натискай клавіші на малюнку або на справжній клавіатурі.",
      цілі: [
        { т: "Натисни найдовшу клавішу — пробіл", п: "Пробіл — довга клавіша в самому низу.", о: "Пробіл ставить порожнє місце між словами." },
        { т: "Надрукуй слово <b>кіт</b>", п: "К — у верхньому ряду, І — у середньому, Т — у нижньому.", о: "Кіт надруковано!" },
        { т: "Зітри зайву літеру: має бути <b>мама</b>", п: "Клавіша Backspace зі стрілкою стирає останню літеру.", о: "Backspace стер зайве." },
        { т: "Надрукуй ім'я з великої літери: <b>Оля</b>", п: "Спершу натисни Shift, потім О. Далі літери знову будуть малі.", о: "Shift зробив літеру великою." },
        { т: "Перейди на новий рядок", п: "Натисни Enter — велику клавішу праворуч.", о: "Enter почав новий рядок." }
      ],
      фінал: "Ти знаєш найголовніші клавіші!",
      старт: function (д) {
        текст = ""; шифт = false;
        д.сцена.innerHTML = '<div class="kb-text" aria-label="Надрукований текст"></div><div class="kb">' +
          РЯДИ.map(function (р, рі) {
            return '<div class="kb-r">' + (рі === 2 ? кл("shift", "Shift", "kb-w") : "") + р.split("").map(function (л) { return кл(л, л, "kb-l"); }).join("") + (рі === 1 ? кл("enter", "Enter", "kb-w") : рі === 2 ? кл("back", "← Back", "kb-w") : "") + "</div>";
          }).join("") + '<div class="kb-r">' + кл("space", "пробіл", "kb-sp") + "</div></div>";
        д.сцена.querySelector('[data-k="back"]').setAttribute("aria-label", "Backspace");
        екран(д);
      },
      далі: function (д) { const н = д.н; setTimeout(function () { if (д.н !== н) return; текст = почати[н]; шифт = false; екран(д); }, 900); }
    }, готово);
    д.сцена.addEventListener("pointerdown", function (e) { if (e.target.closest(".kb-k")) e.preventDefault(); });
    д.сцена.addEventListener("click", function (e) { const к = e.target.closest(".kb-k"); if (к) натиснути(д, к.dataset.k); });
    function фізична(e) {
      const ф = document.activeElement;
      if (!видно(el) || e.ctrlKey || e.altKey || e.metaKey || д.кінець) return;
      if (ф && ф !== document.body && !el.contains(ф) && /^(BUTTON|INPUT|TEXTAREA|A)$/.test(ф.tagName)) return;
      const к = КОДИ[e.code] || { Space: "space", Enter: "enter", Backspace: "back", ShiftLeft: "shiftф", ShiftRight: "shiftф" }[e.code];
      if (!к) return;
      if (к === "shiftф") { if (!e.repeat) { шифт = true; екран(д); } return; }
      e.preventDefault();
      if (!e.repeat) натиснути(д, к, e.shiftKey);
    }
    function відпустив(e) { if (e.key === "Shift" && видно(el)) { шифт = false; екран(д); } }
    document.addEventListener("keydown", фізична);
    document.addEventListener("keyup", відпустив);
    прибрати(function () { document.removeEventListener("keydown", фізична); document.removeEventListener("keyup", відпустив); });
  };

  /* =================================================================
     5. БИРКА
     ================================================================= */
  ІГРИ["бирка"] = function (el, готово) {
    const Р = [{ в: 4, з: 0 }, { в: 7, з: 0 }, { в: 0, з: 6, овець: true }, { в: 3, з: 0, ще: 2 }];
    let в = 0, з = 0;
    function малюй(д) {
      const р = Р[Math.min(д.н, 3)];
      д.сцена.innerHTML = svg(540, 300, '<rect width="540" height="204" rx="18" fill="#6f9f4a"/><path d="M0 74Q140 44 280 70T540 56V18a18 18 0 0 0-18-18H18A18 18 0 0 0 0 18Z" fill="#bfe3f3"/><circle cx="484" cy="32" r="17" fill="#ffd45e"/>' +
        '<g stroke="#8f5a2c" stroke-width="6" stroke-linecap="round"><path d="M10 94H530M10 114H530"/>' + А.повтор(9, function (і) { return '<path d="M' + (18 + і * 63) + ' 82V126"/>'; }) + "</g>" +
        А.повтор(в, function (і) { return А.вівця(20 + (і % 5) * 102, 88 + Math.floor(і / 5) * 56, .95); }) +
        А.місце(20, 224, 1.08, А.бирка(0, 0, 1, з)), "Вівці та бирка") +
        '<div class="gb-btns"><button type="button" data-a="plus">' + (р.овець ? "Привести вівцю" : "Зробити зарубку") + '</button><button type="button" data-a="minus">' + (р.овець ? "Відпустити вівцю" : "Стерти зарубку") + '</button><button type="button" class="go" data-a="ok">Перевірити</button></div>';
    }
    function рівень(д) { const р = Р[д.н]; в = р.в; з = р.з; малюй(д); }
    const д = дошка(el, {
      початок: "Одна зарубка — одна вівця.",
      цілі: [
        { т: "Познач на бирці, скільки овець у загоні", п: "Порахуй овець: одна, дві, три, чотири.", о: "4 вівці — 4 зарубки." },
        { т: "Овець побільшало. Познач усіх", п: "Рахуй спершу верхній ряд, потім нижній.", о: "7 овець — 7 зарубок." },
        { т: "Прочитай бирку і приведи стільки ж овець", п: "Порахуй зарубки: їх шість.", о: "6 зарубок — 6 овець. Ти прочитав бирку!" },
        { т: "У загоні 3 вівці, прийдуть ще 2. Скільки зарубок треба?", п: "Порахуй: 3 + 2.", о: "3 + 2 = 5 зарубок." }
      ],
      фінал: "Усі вівці пораховані!",
      старт: рівень,
      далі: function (д) { const н = д.н; setTimeout(function () { if (д.н === н) рівень(д); }, 1300); }
    }, готово);
    д.сцена.addEventListener("click", function (e) {
      const к = e.target.closest("[data-a]");
      if (!к || д.кінець) return;
      const р = Р[д.н], а = к.dataset.a;
      if (а === "ok") {
        const так = р.овець ? в === з : з === р.в + (р.ще || 0);
        if (так) { if (р.ще) { в = 5; малюй(д); } д.зроблено(); }
        else д.сказати(р.овець ? "Зарубок " + з + ", а овець " + в + ". Порахуй ще раз." : "Зараз зарубок: " + з + ". Порахуй ще раз.", "no");
        return;
      }
      const зміна = а === "plus" ? 1 : -1;
      if (р.овець) в = Math.max(0, Math.min(10, в + зміна)); else з = Math.max(0, Math.min(10, з + зміна));
      малюй(д);
      const знов = д.сцена.querySelector('[data-a="' + а + '"]');
      if (знов) знов.focus({ preventScroll: true });
    });
  };

  /* =================================================================
     «КОМП'ЮТЕР У КОМП'ЮТЕРІ» — теми 6, 7, 8, 9, 11, 14
     ПК(сцена, налаштування) малює монітор зі справжніми вікнами.
     подія(назва) викликається після кожної дії учня: "відкрито:малювання",
     "згорнуто:малювання", "збережено", "друк:1", "вимкнено" …
     ================================================================= */
  const ПРОГРАМИ = { малювання: "Малювання", калькулятор: "Калькулятор", браузер: "Браузер", папка: "Мої малюнки", флешка: "Флешка" };

  /* Папка, яку учень створив сам, має код "нова:Назва" */
  function назваЗ(з) { return ПРОГРАМИ[з] || esc(з.slice(5)); }
  function значокЗ(з) { return А.значки[з] || А.значки.папка; }

  function ПК(місце, о) {
    const п = { о: о, наФлешці: [], поточна: "", файли: о.файли ? о.файли.slice() : [], увімкнено: !о.вимкнений, монітор: !о.вимкнений, готовий: !о.вимкнений };
    const подія = о.подія;
    let верх = 1, меню = false, таймер = null;
    const вікна = {};
    місце.innerHTML = '<div class="pc' + (о.блок || о.принтер ? " pc--side" : "") + '"><div class="pc-mon"><div class="pc-scr">' +
      '<svg class="pc-wall" viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + А.пейзаж(300, 180) + '</svg><div class="pc-icons"></div><div class="pc-wins"></div><div class="pc-menu" hidden></div><div class="pc-ctx" hidden></div>' +
      '<div class="pc-bar"><button type="button" class="pc-start">' + svg(48, 48, А.значки.пуск) + 'Пуск</button><div class="pc-tasks"></div><button type="button" class="pc-clock" aria-label="Годинник, 10:25">10:25</button></div>' +
      '<div class="pc-dlg" hidden></div><div class="pc-black" hidden></div></div><button type="button" class="pc-mbtn" aria-label="Кнопка монітора"></button></div><div class="pc-stand" aria-hidden="true"></div>' +
      '<div class="pc-extra"></div></div>';
    const $ = function (с) { return місце.querySelector(с); };
    const іконки = $(".pc-icons"), вікнаEl = $(".pc-wins"), задачі = $(".pc-tasks"), менюEl = $(".pc-menu"), діалог = $(".pc-dlg"), чорний = $(".pc-black");

    let значки = о.іконки.slice();
    function малюйЗначки() {
      іконки.innerHTML = значки.map(function (з) { return '<button type="button" class="pc-ico" data-app="' + esc(з) + '">' + svg(48, 48, значокЗ(з)) + "<span>" + назваЗ(з) + "</span></button>"; }).join("");
    }
    малюйЗначки();
    п.додатиЗначок = function (з) { if (значки.indexOf(з) === -1) { значки.push(з); малюйЗначки(); } };

    function малюйЗадачі() {
      задачі.innerHTML = Object.keys(вікна).map(function (з) { return '<button type="button" data-task="' + esc(з) + '" class="' + (вікна[з].hidden ? "" : "is-on") + '" aria-label="' + назваЗ(з) + '">' + svg(48, 48, значокЗ(з)) + "<span>" + назваЗ(з) + "</span></button>"; }).join("");
    }
    function наверх(в) { в.style.zIndex = ++верх; }

    п.відкрити = function (з) {
      if (вікна[з]) { const було = вікна[з].hidden; вікна[з].hidden = false; наверх(вікна[з]); малюйЗадачі(); подія(було ? "повернуто:" + з : "відкрито:" + з); return вікна[з]; }
      const в = document.createElement("section");
      в.className = "pw pw--" + Object.keys(ПРОГРАМИ).indexOf(з);
      в.dataset.app = з;
      в.setAttribute("aria-label", "Вікно " + назваЗ(з));
      в.innerHTML = '<header class="pw-head"><span>' + svg(48, 48, значокЗ(з)) + "<b>" + назваЗ(з) + '</b></span><button type="button" data-w="min" aria-label="Згорнути"><i class="i-min"></i></button><button type="button" data-w="max" aria-label="Розгорнути"><i class="i-max"></i></button><button type="button" data-w="close" aria-label="Закрити"><i class="i-x"></i></button></header><div class="pw-body"></div>';
      вікна[з] = в;
      вікнаEl.appendChild(в);
      наверх(в);
      if (ВМІСТ[з]) ВМІСТ[з](в.querySelector(".pw-body"), п, подія);
      else в.querySelector(".pw-body").innerHTML = '<p class="pf-no">Папка поки порожня.</p>';
      малюйЗадачі();
      подія("відкрито:" + з);
      return в;
    };
    п.діалог = function (html, дії) {
      діалог.innerHTML = '<div class="pd" role="dialog">' + html + "</div>";
      діалог.hidden = false;
      діалог.onclick = function (e) {
        const к = e.target.closest("[data-d]");
        if (!к) return;
        if (к.dataset.d === "скасувати") { діалог.hidden = true; return; }
        if (дії[к.dataset.d]) дії[к.dataset.d](к, діалог);
      };
      const поле = діалог.querySelector("input");
      if (поле) { поле.focus({ preventScroll: true }); поле.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); діалог.querySelector(".go").click(); } }; }
    };
    п.закритиДіалог = function () { діалог.hidden = true; };
    п.освіжитиПапку = function () { const с = вікнаEl.querySelector('[data-app="папка"] .pfs'); if (с) с.innerHTML = мініатюри(п.файли, "o"); const ф = вікнаEl.querySelector('[data-app="флешка"] .pw-body'); if (ф) ВМІСТ["флешка"](ф, п); };
    п.показатиМалюнок = function (ф) {
      const в = п.відкрити("малювання"), c = в.querySelector("canvas"), зобр = new Image();
      зобр.onload = function () { const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(зобр, 0, 0, c.width, c.height); };
      зобр.src = ф.дані;
      п.поточна = ф.назва;
      в.querySelector(".pw-head b").textContent = ф.назва + " — Малювання";
      подія("файл");
    };

    function показатиМеню(так) {
      меню = так;
      менюEl.hidden = !так;
      if (так) менюEl.innerHTML = о.іконки.map(function (з) { return '<button type="button" data-m="' + з + '">' + svg(48, 48, А.значки[з]) + ПРОГРАМИ[з] + "</button>"; }).join("") + '<button type="button" class="pc-off" data-m="вимкнути">Завершення роботи</button>';
    }
    п.вимкнути = function () {
      const відкриті = Object.keys(вікна);
      if (відкриті.length) { подія("рано-вимикати"); return; }
      чорний.hidden = false; чорний.innerHTML = "<p>Завершення роботи…</p>";
      таймер = setTimeout(function () { чорний.innerHTML = ""; п.увімкнено = п.готовий = false; оновити(); подія("вимкнено"); }, 1600);
    };

    /* Контекстне меню: права кнопка миші, а на планшеті — довге натискання */
    const екран = $(".pc-scr"), ктх = $(".pc-ctx");
    let довге = null, відпущено = 0;
    function показатиКонтекст(e) {
      if (!о.контекст || !ктх.hidden || e.target.closest(".pw,.pc-bar,.pc-menu,.pc-dlg,.pc-black")) return;
      if (меню) показатиМеню(false);
      const р = екран.getBoundingClientRect();
      ктх.innerHTML = '<button type="button" data-k="створити">Створити папку</button><button type="button" data-k="тло">Змінити тло</button><button type="button" data-k="оновити">Оновити</button>';
      ктх.hidden = false;
      ктх.style.left = Math.max(4, Math.min(e.clientX - р.left, р.width - ктх.offsetWidth - 4)) + "px";
      ктх.style.top = Math.max(4, Math.min(e.clientY - р.top, р.height - ктх.offsetHeight - 54)) + "px";
      подія("контекст");
    }
    function закритиКонтекст() { if (ктх.hidden) return false; ктх.hidden = true; подія("контекст-закрито"); return true; }
    if (о.контекст) {
      екран.addEventListener("contextmenu", function (e) { e.preventDefault(); показатиКонтекст(e); });
      екран.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") довге = setTimeout(function () { довге = null; показатиКонтекст(e); відпущено = Infinity; }, 550); });
      ["pointerup", "pointercancel"].forEach(function (н) { екран.addEventListener(н, function () { clearTimeout(довге); if (відпущено === Infinity) відпущено = Date.now(); }); });
    }
    function наEsc(e) { if (e.key === "Escape" && видно(місце)) { if (!закритиКонтекст() && меню) { показатиМеню(false); подія("пуск-закрито"); } } }
    document.addEventListener("keydown", наEsc);
    const Т = ["", "hue-rotate(300deg)", "hue-rotate(150deg)", "saturate(.3) brightness(.7)"];
    let тло = 0;
    function зКонтексту(що) {
      ктх.hidden = true;
      if (що === "тло") { тло = (тло + 1) % Т.length; $(".pc-wall").style.filter = Т[тло]; подія("тло"); }
      if (що === "оновити") подія("оновити");
      if (що === "створити") п.діалог("<h4>Нова папка</h4><label>Назва папки<input maxlength=\"16\" autocomplete=\"off\" placeholder=\"Наприклад, Школа\"></label><div><button type=\"button\" class=\"go\" data-d=\"так\">Створити</button><button type=\"button\" data-d=\"скасувати\">Скасувати</button></div>", { так: function (_, д) {
        const н = д.querySelector("input").value.trim();
        if (!н) { подія("без-імені"); return; }
        п.закритиДіалог(); п.додатиЗначок("нова:" + н); подія("нова-папка");
      } });
    }

    let останнійЗначок = "", коли = 0;
    місце.onclick = function (e) {
      const т = e.target;
      let к;
      if (Math.abs(Date.now() - відпущено) < 350) { відпущено = 0; return; }   // це кінець довгого натискання
      if ((к = т.closest("[data-k]"))) { зКонтексту(к.dataset.k); return; }
      if (закритиКонтекст()) return;
      if (меню && !т.closest(".pc-menu,.pc-start")) показатиМеню(false);
      if ((к = т.closest(".pc-ico"))) {
        іконки.querySelectorAll(".pc-ico").forEach(function (з) { з.classList.toggle("is-sel", з === к); });
        const з = к.dataset.app, тепер = Date.now();
        if (e.detail === 0 || (останнійЗначок === з && тепер - коли < 650)) { коли = 0; п.відкрити(з); }
        else { останнійЗначок = з; коли = тепер; подія("значок:" + з); }
      } else if ((к = т.closest("[data-w]"))) {
        const в = к.closest(".pw"), з = в.dataset.app;
        if (к.dataset.w === "min") { в.hidden = true; малюйЗадачі(); подія("згорнуто:" + з); }
        if (к.dataset.w === "max") { const так = в.classList.toggle("is-max"); подія((так ? "розгорнуто:" : "зменшено:") + з); }
        if (к.dataset.w === "close") { в.remove(); delete вікна[з]; малюйЗадачі(); подія("закрито:" + з); }
      } else if ((к = т.closest("[data-task]"))) {
        const з = к.dataset.task, в = вікна[з];
        if (в.hidden) { в.hidden = false; наверх(в); малюйЗадачі(); подія("повернуто:" + з); }
        else if (+в.style.zIndex === верх) { в.hidden = true; малюйЗадачі(); подія("згорнуто:" + з); }
        else наверх(в);
      } else if (т.closest(".pc-start")) { показатиМеню(!меню); подія(меню ? "пуск" : "пуск-закрито"); }
      else if ((к = т.closest("[data-m]"))) { показатиМеню(false); if (к.dataset.m === "вимкнути") п.вимкнути(); else п.відкрити(к.dataset.m); }
      else if (т.closest(".pc-clock")) подія("годинник");
      else if (т.closest(".pc-mbtn")) { п.монітор = !п.монітор; оновити(); подія(п.монітор ? "монітор-увімк" : "монітор-вимк"); }
      else if (т.closest(".pc-black")) подія("чорний");
      else if (т.closest(".pc-bar")) подія("панель");
      else if (т.closest(".pw")) наверх(т.closest(".pw"));
      else if (т.closest(".pc-wall,.pc-icons,.pc-wins")) подія("фон");
      else if ((к = т.closest("[data-x]"))) подія(к.dataset.x);
    };

    function оновити() {
      $(".pc-mbtn").classList.toggle("is-on", п.монітор);
      чорний.hidden = п.монітор && п.готовий;
      if (!чорний.hidden) чорний.innerHTML = п.монітор && п.увімкнено ? '<div class="pc-load"><b>EdiT</b><span><i></i></span><p>Завантаження…</p></div>' : "";
      if (о.блок) $(".pc-extra").innerHTML = svg(110, 210, '<g data-x="живлення" tabindex="0" role="button" aria-label="Кнопка живлення">' + А.блок(10, 6, 1, п.увімкнено) + "</g>" + (п.флешка ? '<g transform="translate(82 104) rotate(180) scale(.4)">' + А.флешка(0, 0, 1) + "</g>" : "")) +
        (п.флешка ? "" : '<button type="button" class="pc-flash" data-x="флешка" aria-label="Флешка">' + svg(90, 44, А.флешка(1, 2, 1)) + "</button>");
      if (о.принтер) $(".pc-extra").innerHTML = '<div class="pc-print">' + svg(200, 116, А.принтер(0, 0, 1)) + (п.аркуш ? '<button type="button" class="pc-paper" data-x="аркуш" aria-label="Надрукований аркуш"><img alt="" src="' + п.аркуш + '"></button>' : "") + "</div>";
    }
    п.оновити = оновити;
    п.завантажити = function () { оновити(); clearTimeout(таймер); таймер = setTimeout(function () { п.готовий = true; оновити(); подія("завантажено"); }, 5000); };
    п.стоп = function () { clearTimeout(таймер); clearTimeout(довге); document.removeEventListener("keydown", наEsc); };
    оновити();
    return п;
  }

  function мініатюри(файли, дія) {
    return файли.length ? файли.map(function (ф, і) { return '<button type="button" class="pf" data-' + дія + '="' + і + '"><img alt="" src="' + ф.дані + '"><span>' + esc(ф.назва) + "</span></button>"; }).join("") : '<p class="pf-no">Тут поки порожньо.</p>';
  }

  const ВМІСТ = {
    "малювання": function (б, п, подія) {
      const К = ["#1C1A17", "#d8412a", "#E8731C", "#ffd45e", "#4F7A30", "#3b83c4"];
      let колір = К[1], малюю = false, було = null, куди = "диск";
      п.поточна = "";
      б.innerHTML = '<div class="pp-top"><button type="button" class="pp-file">Файл</button><div class="pp-menu" hidden><button type="button" data-f="зберегти">Зберегти як</button><button type="button" data-f="відкрити">Відкрити</button><button type="button" data-f="друк">Друк</button></div>' +
        К.map(function (к, і) { return '<button type="button" class="pp-c' + (і === 1 ? " is-on" : "") + '" data-c="' + к + '" style="background:' + к + '" aria-label="Колір ' + ["чорний", "червоний", "помаранчевий", "жовтий", "зелений", "синій"][і] + '"></button>'; }).join("") + '</div><canvas width="480" height="250" aria-label="Полотно для малювання"></canvas>';
      const c = б.querySelector("canvas"), x = c.getContext("2d"), мФайл = б.querySelector(".pp-menu");
      x.fillStyle = "#fff"; x.fillRect(0, 0, 480, 250); x.lineWidth = 11; x.lineCap = x.lineJoin = "round";
      function т(e) { const р = c.getBoundingClientRect(); return [(e.clientX - р.left) * 480 / р.width, (e.clientY - р.top) * 250 / р.height]; }
      c.addEventListener("pointerdown", function (e) { малюю = true; c.setPointerCapture(e.pointerId); було = т(e); x.strokeStyle = колір; x.beginPath(); x.moveTo(було[0], було[1]); x.lineTo(було[0] + .1, було[1]); x.stroke(); });
      c.addEventListener("pointermove", function (e) { if (!малюю) return; const н = т(e); x.beginPath(); x.moveTo(було[0], було[1]); x.lineTo(н[0], н[1]); x.stroke(); було = н; });
      ["pointerup", "pointercancel"].forEach(function (п2) { c.addEventListener(п2, function () { if (малюю) { малюю = false; подія("намальовано"); } }); });
      б.addEventListener("click", function (e) {
        const к = e.target.closest("button");
        if (!к || !к.classList.contains("pp-file")) мФайл.hidden = true;
        if (!к) return;
        if (к.classList.contains("pp-file")) { мФайл.hidden = !мФайл.hidden; if (!мФайл.hidden) подія("меню-файл"); }
        if (к.dataset.c) { колір = к.dataset.c; б.querySelectorAll(".pp-c").forEach(function (з) { з.classList.toggle("is-on", з === к); }); }
        if (к.dataset.f === "зберегти") { куди = "диск"; п.діалог("<h4>Зберегти як</h4>" + (п.о.місця && п.флешка ? '<p class="pd-where"><button type="button" class="is-on" data-d="диск">Диск</button><button type="button" data-d="флешка">Флешка</button></p>' : "<p>Папка: <b>Мої малюнки</b></p>") + "<label>Ім'я файлу<input id=\"pcName\" maxlength=\"20\" autocomplete=\"off\" placeholder=\"Наприклад, сонечко\" value=\"" + esc(п.поточна) + "\"></label><div><button type=\"button\" class=\"go\" data-d=\"так\">Зберегти</button><button type=\"button\" data-d=\"скасувати\">Скасувати</button></div>", { диск: місцеЗбереження, флешка: місцеЗбереження, так: function (_, діалог) {
          const назва = діалог.querySelector("input").value.trim();
          if (!назва) { подія("без-імені"); return; }
          const список = куди === "флешка" ? п.наФлешці : п.файли, старий = список.findIndex(function (ф) { return ф.назва === назва; });
          if (старий !== -1) список.splice(старий, 1);
          список.push({ назва: назва, дані: c.toDataURL() });
          п.поточна = назва;
          б.parentNode.querySelector(".pw-head b").textContent = назва + " — Малювання";
          п.закритиДіалог(); п.освіжитиПапку(); подія(куди === "флешка" ? "збережено-флешка" : "збережено");
        } }); }
        function місцеЗбереження(кн, діалог) { куди = кн.dataset.d; діалог.querySelectorAll(".pd-where button").forEach(function (з) { з.classList.toggle("is-on", з === кн); }); }
        if (к.dataset.f === "відкрити") п.діалог('<h4>Відкрити</h4><div class="pfs">' + мініатюри(п.файли, "d") + '</div><div><button type="button" data-d="скасувати">Скасувати</button></div>', п.файли.reduce(function (д, ф, і) { д[і] = function () { п.закритиДіалог(); п.показатиМалюнок(ф); }; return д; }, {}));
        if (к.dataset.f === "друк") {
          let n = 3;
          п.діалог('<h4>Друк</h4><img class="pd-img" alt="" src="' + c.toDataURL() + '"><p class="pd-n">Копій: <button type="button" data-d="менше" aria-label="Менше">−</button><b>3</b><button type="button" data-d="більше" aria-label="Більше">+</button></p><div><button type="button" class="go" data-d="так">Друк</button><button type="button" data-d="скасувати">Скасувати</button></div>', {
            менше: function (_, д) { n = Math.max(1, n - 1); д.querySelector(".pd-n b").textContent = n; },
            більше: function (_, д) { n = Math.min(9, n + 1); д.querySelector(".pd-n b").textContent = n; },
            так: function () { п.останній = c.toDataURL(); подія("друк:" + n); }
          });
        }
      });
    },
    "калькулятор": function (б, п, подія) {
      let а = null, дія = "", ввід = "0", новий = true;
      б.innerHTML = '<output class="pc-disp">0</output><div class="pc-keys">' + ["7", "8", "9", "−", "4", "5", "6", "+", "1", "2", "3", "=", "0", "C"].map(function (к) { return '<button type="button" data-q="' + к + '">' + к + "</button>"; }).join("") + "</div>";
      б.addEventListener("click", function (e) {
        const к = e.target.closest("[data-q]");
        if (!к) return;
        const q = к.dataset.q;
        if (/\d/.test(q)) { ввід = новий ? q : (ввід + q).slice(0, 7); новий = false; }
        else if (q === "C") { а = null; дія = ""; ввід = "0"; новий = true; }
        else { if (дія && а !== null && !новий) ввід = String(дія === "+" ? а + Number(ввід) : а - Number(ввід)); а = Number(ввід); дія = q === "=" ? "" : q; новий = true; }
        б.querySelector("output").textContent = ввід;
        if (q === "=") подія("рахую:" + ввід);
      });
    },
    "папка": function (б, п, подія) {
      б.innerHTML = '<div class="pfs">' + мініатюри(п.файли, "o") + "</div>";
      let хто = -1, коли = 0;
      б.addEventListener("click", function (e) {
        const к = e.target.closest("[data-o]");
        if (!к) return;
        const і = +к.dataset.o, т = Date.now();
        if (e.detail === 0 || (хто === і && т - коли < 650)) { е(); } else { хто = і; коли = т; к.classList.add("is-sel"); подія("файл-один"); }
        function е() { п.показатиМалюнок(п.файли[і]); }
      });
    },
    "флешка": function (б, п) {
      б.innerHTML = '<div class="pfs">' + ["Казка", "Пісня", "Фото класу"].map(function (н, і) { return '<div class="pf">' + svg(80, 62, і === 2 ? А.малюнок(0, 0, 1) : і === 1 ? '<rect width="80" height="62" rx="4" fill="#E8D9B8"/>' + А.нота(20, 12, 1) : '<rect x="16" width="48" height="62" rx="4" fill="#fff"/><path d="M24 14H56M24 26H56M24 38H56M24 50H44" stroke="#1F3A2B" stroke-width="4"/>') + "<span>" + н + "</span></div>"; }).join("") + (п.наФлешці.length ? мініатюри(п.наФлешці, "f") : "") + "</div>";
    },
    "браузер": function (б, п, подія) {
      if (п.о.сайт) { п.о.сайт(б, п, подія); return; }   // свій сайт тренажера (js/games-3.js)
      const С = [["Казка", "Про тигреня Тайгера", "Жило собі тигреня. Воно дуже любило читати, тому щодня відкривало нову сторінку…", "#E8731C"], ["Гра", "Відгадай загадку", "Без рук, без ніг, а ворота відчиняє. Що це? Вітер!", "#4F7A30"], ["Цікаво", "Факт про тигрів", "У кожного тигра свій малюнок смужок. Двох однакових не буває.", "#3b83c4"]];
      б.innerHTML = '<div class="pb-top"><button type="button" class="pb-back" aria-label="Назад" disabled>←</button><input class="pb-url" id="pcUrl" aria-label="Адресний рядок" placeholder="Впиши адресу сайту" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" class="pb-go">Enter</button></div><div class="pb-page"><p class="pf-no">Впиши адресу сайту в рядок угорі.</p></div>';
      const url = б.querySelector("input"), стор = б.querySelector(".pb-page"), назад = б.querySelector(".pb-back");
      function головна() {
        назад.disabled = true;
        стор.innerHTML = '<h4>Казковий сайт</h4><div class="pb-cards">' + С.map(function (с, і) { return '<button type="button" data-s="' + і + '" style="background:' + с[3] + '"><b>' + с[0] + "</b>" + с[1] + "</button>"; }).join("") + "</div>";
      }
      function перейти() {
        const а = url.value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
        if (!а) { подія("адреса-порожня"); return; }
        if (а === "kazka.test") { головна(); подія("сайт"); }
        else { стор.innerHTML = '<p class="pf-no">Такого сайту немає. Перевір кожну літеру адреси.</p>'; подія("адреса-ні"); }
      }
      url.addEventListener("focus", function () { подія("адреса"); });
      url.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); перейти(); } });
      б.addEventListener("click", function (e) {
        const к = e.target.closest("button");
        if (!к) return;
        if (к.classList.contains("pb-go")) перейти();
        if (к === назад) { головна(); подія("назад"); }
        if (к.dataset.s) { const с = С[+к.dataset.s]; назад.disabled = false; стор.innerHTML = "<h4>" + с[1] + '</h4><p class="pb-text">' + с[2] + "</p>"; подія("сторінка"); }
      });
    }
  };

  /* Тренажер на «комп'ютері»: кожне завдання чекає на свою подію (поле е) */
  function граПК(о) {
    return function (el, готово, прибрати) {
      let п = null;
      const д = дошка(el, {
        початок: о.початок, цілі: о.цілі, фінал: о.фінал,
        старт: function (д) {
          if (п) п.стоп();
          п = ПК(д.сцена, Object.assign({}, о.пк, { подія: function (назва) {
            if (!п || д.кінець) { if (о.завжди && п) о.завжди(назва, п, д); return; }
            if (о.завжди && о.завжди(назва, п, д)) return;
            const ц = д.завдання();
            if ([].concat(ц.е).indexOf(назва) !== -1) { д.зроблено(); return; }
            if (ц.ні && ц.ні[назва]) { д.сказати(ц.ні[назва], "no"); return; }
            if (назва === "вимкнено") { п.увімкнено = п.готовий = true; п.оновити(); д.сказати("Комп'ютер вимкнувся, тож я ввімкнув його знову. Виконуй завдання на дошці."); }
            if (назва === "монітор-вимк") д.сказати("Монітор згас. Натисни його кнопку ще раз.", "no");
            if (/^значок:/.test(назва) && /^відкрито:/.test(ц.е)) д.сказати("Значок виділився. Щоб відкрити, клацни двічі швидко: клац-клац!");
            if (/^закрито:/.test(назва)) д.сказати("Вікно закрилося. Щоб відкрити його знову, двічі клацни значок.", "no");
          } }));
        }
      }, готово);
      прибрати(function () { if (п) п.стоп(); });
      return д;
    };
  }

  /* Спільні деталі для тренажерів інших класів (js/games-3.js) */
  ІГРИ.деталі = { дошка: дошка, svg: svg, esc: esc, видно: видно, граПК: граПК };

  ІГРИ["стіл"] = граПК({
    пк: { іконки: ["малювання", "калькулятор", "папка", "браузер"] },
    початок: "Це іграшковий комп'ютер. Натискай сміливо!",
    фінал: "Робочий стіл тепер знайомий!",
    цілі: [
      { т: "Натисни на годинник", е: "годинник", п: "Годинник — у правому нижньому куті екрана.", о: "10:25. Годинник живе на панелі завдань." },
      { т: "Натисни кнопку «Пуск»", е: "пуск", п: "Вона в лівому нижньому куті.", о: "Відкрилося меню з програмами." },
      { т: "Виділи значок «Калькулятор» одним клацанням", е: "значок:калькулятор", п: "Клацни значок лише один раз.", о: "Значок виділився. Програма ще не відкрилася — для цього треба двічі." },
      { т: "Натисни на фоновий малюнок", е: "фон", п: "Клацни на небо чи пагорби, де немає значків.", о: "Це фон. Його можна змінити на свій." },
      { т: "Відкрий папку «Мої малюнки» подвійним клацанням", е: "відкрито:папка", п: "Два швидкі клацання по жовтій папці.", о: "Папка відкрилася у вікні." },
      { т: "Закрий вікно хрестиком", е: "закрито:папка", п: "Хрестик — у правому верхньому куті вікна.", о: "Знову видно робочий стіл." }
    ]
  });

  ІГРИ["вікна"] = граПК({
    пк: { іконки: ["малювання", "калькулятор", "папка"] },
    початок: "Три кнопки вікна: згорнути, розгорнути, закрити.",
    фінал: "Вікна тебе слухаються!",
    цілі: [
      { т: "Відкрий програму «Малювання»", е: "відкрито:малювання", п: "Двічі швидко клацни її значок.", о: "Програма відкрилася у вікні. Назва — у заголовку." },
      { т: "Згорни вікно кнопкою з рискою", е: "згорнуто:малювання", п: "Перша з трьох кнопок угорі праворуч.", о: "Вікно сховалося, але не зникло!" },
      { т: "Поверни вікно з панелі завдань", е: "повернуто:малювання", п: "Натисни «Малювання» на темній смужці внизу.", о: "Ось воно!" },
      { т: "Розгорни вікно на весь екран", е: "розгорнуто:малювання", п: "Середня кнопка — квадратик.", о: "Тепер більше місця для малювання." },
      { т: "Зроби вікно знову меншим", е: "зменшено:малювання", п: "Та сама кнопка-квадратик.", о: "Квадратик працює в обидва боки." },
      { т: "Закрий вікно хрестиком", е: "закрито:малювання", п: "Остання кнопка — хрестик.", о: "Програму закрито." }
    ]
  });

  ІГРИ["файли"] = граПК({
    пк: { іконки: ["малювання", "папка"] },
    початок: "Намалюй щось і не загуби свій малюнок.",
    фінал: "Малюнок збережено назавжди!",
    цілі: [
      { т: "Відкрий «Малювання»", е: "відкрито:малювання", п: "Двічі клацни значок.", о: "Полотно готове." },
      { т: "Намалюй сонечко", е: "намальовано", п: "Вибери колір угорі, натисни кнопку миші та веди по білому полю.", о: "Гарно! Домалюй ще, якщо хочеш." },
      { т: "Збережи малюнок: Файл → Зберегти як", е: "збережено", п: "Натисни «Файл» над полотном, потім «Зберегти як». Впиши ім'я і натисни «Зберегти».", о: "Файл лежить у папці «Мої малюнки».", ні: { "без-імені": "Файлу потрібне ім'я. Впиши його в рядок." } },
      { т: "Закрий програму", е: "закрито:малювання", п: "Хрестик у куті вікна.", о: "Програма закрита, а малюнок не зник." },
      { т: "Відкрий папку «Мої малюнки»", е: "відкрито:папка", п: "Двічі клацни жовту папку.", о: "Ось твій файл!" },
      { т: "Відкрий свій малюнок із папки", е: "файл", п: "Двічі клацни маленьку картинку.", о: "Малюнок знову на екрані.", ні: { "файл-один": "Файл виділено. Клацни двічі швидко, щоб відкрити." } }
    ]
  });

  ІГРИ["живлення"] = граПК({
    пк: { іконки: ["малювання", "папка"], вимкнений: true, блок: true },
    початок: "Комп'ютер вимкнений. Розбудимо його?",
    фінал: "Комп'ютер готовий до роботи!",
    завжди: function (н, п, д) {
      if (н === "живлення") {
        if (п.увімкнено) { д.сказати("Комп'ютер уже працює. Кнопку не чіпай: його вимикають через «Пуск»."); return true; }
        п.увімкнено = true;
        if (п.монітор) п.завантажити(); else п.оновити();
      }
      if (н === "монітор-увімк" && !п.увімкнено && д.н === 0) { д.сказати("Монітор світиться, але показувати ще нічого. Увімкни системний блок.", "no"); }
      if (н === "монітор-увімк" && п.увімкнено && !п.готовий) п.завантажити();
      if (н === "чорний" && д.н === 2) { д.сказати("Терпіння! Поки йде завантаження, нічого не натискай.", "no"); return true; }
      if (н === "живлення" && д.н === 0 && п.монітор) { setTimeout(function () { if (д.н === 1) д.зроблено("Монітор уже світиться."); }, 700); }
      if (н === "флешка") {
        if (!п.готовий) { д.сказати("Зачекай, доки з'явиться робочий стіл, а тоді вставляй флешку.", "no"); return true; }
        п.флешка = true; п.додатиЗначок("флешка"); п.оновити();
        if (д.н < 3) return true;
      }
      if (н === "монітор-вимк" && !д.кінець && д.н > 1) { д.сказати("Монітор згас. Натисни його кнопку ще раз.", "no"); return true; }
      return false;
    },
    цілі: [
      { т: "Натисни кнопку живлення на системному блоці", е: "живлення", п: "Кругла помаранчева кнопка на темній коробці.", о: "Системний блок загудів!" },
      { т: "Увімкни монітор", е: "монітор-увімк", п: "Маленька кнопка під екраном.", о: "Монітор світиться." },
      { т: "Зачекай, доки комп'ютер завантажиться. Нічого не натискай!", е: "завантажено", п: "Просто дивись на смужку.", о: "З'явився робочий стіл. Терпіння допомогло!" },
      { т: "Встав флешку", е: "флешка", п: "Натисни на помаранчеву флешку біля системного блока.", о: "На робочому столі з'явився новий значок." },
      { т: "Відкрий флешку і подивись файли", е: "відкрито:флешка", п: "Двічі клацни значок «Флешка» на екрані.", о: "На флешці казка, пісня і фото." }
    ]
  });

  ІГРИ["сайт"] = граПК({
    пк: { іконки: ["браузер", "малювання", "папка"] },
    початок: "Цей сайт іграшковий, він живе тільки тут.",
    фінал: "Ти побував на сайті й повернувся!",
    цілі: [
      { т: "Відкрий браузер", е: "відкрито:браузер", п: "Двічі клацни синю кульку.", о: "Браузер — програма, що відкриває сайти." },
      { т: "Впиши адресу <b>kazka.test</b> і натисни Enter", е: "сайт", п: "Клацни рядок угорі. Друкуй англійськими літерами, з крапкою посередині.", о: "Сайт відкрився за адресою!", ні: { "адреса-ні": "Такого сайту немає. Порівняй кожну літеру: kazka.test. Клавіатура має бути англійська.", "адреса-порожня": "Спершу впиши адресу в рядок." } },
      { т: "Відкрий на сайті те, що тобі цікаво", е: "сторінка", п: "Натисни будь-яку кольорову картку.", о: "Цікаво? Прочитай!" },
      { т: "Повернися стрілкою «Назад»", е: "назад", п: "Стрілка ← ліворуч від адреси.", о: "Стрілка повертає на попередню сторінку." },
      { т: "Закрий браузер", е: "закрито:браузер", п: "Хрестик у куті вікна.", о: "Готово." }
    ]
  });

  const ЗРАЗОК = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="250" viewBox="0 0 480 250"><rect width="480" height="250" fill="#bfe3f3"/><rect y="185" width="480" height="65" fill="#6f9f4a"/><circle cx="400" cy="56" r="32" fill="#ffd45e"/><rect x="150" y="116" width="130" height="94" fill="#faf8f3"/><path d="M130 120L215 46L300 120Z" fill="#c8451f"/><rect x="196" y="152" width="38" height="58" fill="#8f5a2c"/></svg>');
  ІГРИ["друк"] = граПК({
    пк: { іконки: ["папка", "малювання"], принтер: true, файли: [{ назва: "будиночок", дані: ЗРАЗОК }] },
    початок: "У папці вже лежить малюнок «будиночок».",
    фінал: "Аркуш у тебе, комп'ютер спить.",
    завжди: function (н, п, д) {
      if (/^друк:/.test(н)) {
        if (н !== "друк:1") { д.сказати("Стільки аркушів не треба. Зменш кількість копій до 1 — бережемо папір.", "no"); return true; }
        п.закритиДіалог(); п.аркуш = п.останній; п.оновити();
      }
      if (н === "аркуш") { п.аркуш = null; п.оновити(); }
      if (н === "рано-вимикати") { д.сказати("Спершу закрий усі вікна хрестиком.", "no"); return true; }
      if (н === "монітор-вимк" && д.н < 5) { п.монітор = true; п.оновити(); д.сказати("Монітор вимикаємо останнім.", "no"); return true; }
      if (н === "вимкнено" && д.н < 4) { п.увімкнено = п.готовий = true; п.оновити(); д.сказати("Ще зарано вимикати: виконай завдання на дошці.", "no"); return true; }
      return false;
    },
    цілі: [
      { т: "Відкрий малюнок із папки «Мої малюнки»", е: "файл", п: "Двічі клацни папку, а в ній двічі клацни «будиночок».", о: "Малюнок відкрито." },
      { т: "Надрукуй одну копію: Файл → Друк", е: "друк:1", п: "Натисни «Файл», «Друк». Кнопкою − зменш кількість копій до 1 і натисни «Друк».", о: "Принтер працює!" },
      { т: "Забери аркуш із принтера", е: "аркуш", п: "Натисни на аркуш, що виїхав із принтера.", о: "Гарний будиночок!" },
      { т: "Закрий вікно «Малювання»", е: "закрито:малювання", п: "Хрестик у куті вікна.", о: "Програму закрито." },
      { т: "Вимкни комп'ютер: Пуск → Завершення роботи", е: "вимкнено", п: "Закрий усі вікна, натисни «Пуск», а в меню — червону кнопку.", о: "Комп'ютер вимкнувся правильно." },
      { т: "Вимкни монітор", е: "монітор-вимк", п: "Маленька кнопка під екраном.", о: "Тепер усе." }
    ]
  });

  /* =================================================================
     10. ПРОГРАВАЧ: звук створює сам браузер (Web Audio)
     ================================================================= */
  ІГРИ["програвач"] = function (el, готово, прибрати) {
    const І = {
      трембіта: { н: "Трембіта", т: 420, м: [147, 220, 294, 294, 220, 294, 370, 294], хв: "sawtooth", ф: 900 },
      бандура: { н: "Бандура", т: 230, м: [294, 370, 440, 587, 440, 370, 330, 294, 247, 294, 370, 440], хв: "triangle", щипок: true },
      сопілка: { н: "Сопілка", т: 260, м: [784, 880, 988, 1175, 988, 880, 784, 880, 988, 784], хв: "sine", трель: 6 },
      соловей: { н: "Соловей", т: 130, м: [2300, 2900, 2300, 0, 3300, 3300, 3300, 3300, 0, 2100, 2600, 3100, 0, 0], хв: "sine", ковзання: true }
    };
    const таємні = ["бандура", "соловей"];
    let ау = null, гучність = null, грає = false, хто = "трембіта", такт = 0, таймер = null, рівень = 80, пауза = false;
    function нота(і) {
      const ч = і.м[такт++ % і.м.length];
      if (!ч) return;
      const т = ау.currentTime, о = ау.createOscillator(), г = ау.createGain(), д = і.т / 1000;
      о.type = і.хв; о.frequency.setValueAtTime(ч, т);
      if (і.ковзання) о.frequency.exponentialRampToValueAtTime(ч * 1.25, т + д * .7);
      if (і.трель) { const л = ау.createOscillator(), лг = ау.createGain(); л.frequency.value = і.трель; лг.gain.value = 9; л.connect(лг); лг.connect(о.frequency); л.start(т); л.stop(т + д); }
      г.gain.setValueAtTime(0.0001, т);
      г.gain.linearRampToValueAtTime(і.хв === "sawtooth" ? .3 : .5, т + (і.щипок ? .006 : .05));
      г.gain.exponentialRampToValueAtTime(.001, т + д * (і.щипок ? 3 : 1.05));
      let вихід = о;
      if (і.ф) { const ф = ау.createBiquadFilter(); ф.type = "lowpass"; ф.frequency.value = і.ф; о.connect(ф); вихід = ф; }
      вихід.connect(г); г.connect(гучність);
      о.start(т); о.stop(т + д * (і.щипок ? 3 : 1.1));
    }
    function увімкнути(ім) {
      зупинити();
      const К = window.AudioContext || window.webkitAudioContext;
      if (К && !ау) { ау = new К(); гучність = ау.createGain(); гучність.connect(ау.destination); }
      if (ау) { ау.resume(); гучність.gain.value = рівень / 100 * .35; нота(І[ім]); таймер = setInterval(function () { нота(І[ім]); }, І[ім].т); }
      грає = true; пауза = false;
    }
    function зупинити() { clearInterval(таймер); грає = false; }
    const вгадуємо = function (д) { return д.н >= 5 && !д.кінець; };
    function малюй(д) {
      const таємно = вгадуємо(д);
      д.сцена.innerHTML = '<div class="pl2"><div class="pl2-scr' + (грає ? " is-on" : "") + '">' + (таємно ? '<b class="pl2-q">?</b>' : svg(120, 92, А[хто])) + '<div class="pl2-eq" aria-hidden="true">' + "<i></i>".repeat(14) + "</div><p>" + (таємно ? "Що це звучить?" : І[хто].н) + (пауза ? " · пауза" : "") + '</p></div><div class="pl2-ctl"><button type="button" data-a="грай" aria-label="Відтворити"><i class="i-play"></i></button><button type="button" data-a="пауза" aria-label="Пауза"><i class="i-pause"></i></button><button type="button" data-a="стоп" aria-label="Стоп"><i class="i-stop"></i></button><label>Гучність<input id="plVol" type="range" min="0" max="100" value="' + рівень + '"></label></div>' +
        '<div class="pl2-list">' + Object.keys(І).map(function (к) { return '<button type="button" data-i="' + к + '" aria-pressed="' + (!таємно && к === хто) + '">' + svg(120, 92, А[к]) + І[к].н + "</button>"; }).join("") + "</div></div>";
    }
    const д = дошка(el, {
      початок: "Звуки створює комп'ютер, вони лише схожі на справжні.",
      цілі: [
        { т: "Вибери трембіту й увімкни звук", п: "Натисни картку «Трембіта», а потім трикутник.", о: "Так сурмить трембіта в Карпатах." },
        { т: "Постав на паузу", п: "Кнопка з двома рисками.", о: "Тиша. Пауза пам'ятає місце, де зупинилася." },
        { т: "Продовж слухати", п: "Знову трикутник.", о: "Музика грає далі." },
        { т: "Зроби звук тихішим", п: "Потягни повзунок гучності ліворуч, нижче середини.", о: "Так вушкам краще." },
        { т: "Зупини музику", п: "Кнопка з квадратом — «Стоп».", о: "Стоп повертає на початок." },
        { т: "Натисни ▶, послухай і відгадай: хто це?", п: "Звук дзвінкий, ніби щипають струни.", о: "Так, це бандура!" },
        { т: "А це хто? Натисни ▶ і відгадай", п: "Це не інструмент, а пташка.", о: "Так, це соловей!" }
      ],
      фінал: "Ти чуєш Україну!",
      старт: function (д) { зупинити(); хто = "трембіта"; рівень = 80; пауза = false; такт = 0; малюй(д); },
      далі: function (д) { if (д.н >= 5) { зупинити(); такт = 0; пауза = false; } малюй(д); }
    }, function () { зупинити(); малюй(д); готово(); });
    д.сцена.addEventListener("click", function (e) {
      const к = e.target.closest("button");
      if (!к) return;
      const а = к.dataset.a, тайна = вгадуємо(д) ? таємні[д.н - 5] : null, н = д.н;
      if (к.dataset.i) {
        if (тайна) { if (к.dataset.i === тайна) { хто = тайна; д.зроблено(); } else д.сказати("Ні, " + І[к.dataset.i].н.toLowerCase() + " звучить інакше. Послухай ще.", "no"); return; }
        хто = к.dataset.i; такт = 0;
        if (грає) увімкнути(хто);
      }
      if (а === "грай") увімкнути(тайна || хто);
      if (а === "пауза") { if (грає) { зупинити(); пауза = true; } else if (!пауза) д.сказати("Спершу увімкни звук трикутником."); }
      if (а === "стоп") { зупинити(); такт = 0; пауза = false; }
      малюй(д);
      if (н === 0 && а === "грай") { if (хто === "трембіта") д.зроблено(); else д.сказати("Гарно! А тепер увімкни трембіту."); }
      if (н === 1 && а === "пауза" && пауза) д.зроблено();
      if (н === 2 && а === "грай") д.зроблено();
      if (н === 4 && а === "стоп") д.зроблено();
    });
    д.сцена.addEventListener("input", function (e) {
      рівень = +e.target.value;
      if (гучність) гучність.gain.value = рівень / 100 * .35;
    });
    д.сцена.addEventListener("change", function () { if (д.н === 3 && рівень <= 45) д.зроблено(); });
    function тихо() { if (грає) { зупинити(); малюй(д); } }
    document.addEventListener("edit:krok", тихо);
    прибрати(function () { зупинити(); document.removeEventListener("edit:krok", тихо); if (ау) ау.close(); });
  };

  /* =================================================================
     12. ПАРОЛЬ: збираємо надійний пароль із частинок
     ================================================================= */
  ІГРИ["пароль"] = function (el, готово) {
    const ЧАСТ = ["1234", "Оля", "Kit", "7", "Sonce", "25", "aaa", "Tygr"];
    const ЛЮДИ = [["мама", "Мама", true], ["друг", "Друг", false], ["тато", "Тато", true], ["чужий", "Незнайомець", false]];
    let п = [], сказав = [];
    function умови() {
      const т = п.join("");
      return [["Довгий: 8 знаків або більше", т.length >= 8], ["Є літери", /[a-zа-яіїєґ]/i.test(т)], ["Є цифри", /\d/.test(т)], ["Без імені, 1234 та aaa", т.length > 0 && !/1234|Оля|aaa/.test(т)]];
    }
    function людина(к, і) {
      const ш = ["#f7cba4", "#e2b783", "#f0b98d", "#b5ab9a"][і], в = ["#8f3f1e", "#d99a5c", "#37322b", "#1C1A17"][і];
      return svg(80, 84, '<path d="M8 84Q10 56 40 56T72 84Z" fill="' + ["#d8412a", "#3b83c4", "#4F7A30", "#37322b"][і] + '"/>' + (і === 0 ? '<path d="M16 60V30a24 24 0 0 1 48 0V60Z" fill="' + в + '"/>' : "") + '<circle cx="40" cy="34" r="20" fill="' + ш + '"/><path d="M20 32Q20 10 40 10T60 32Q50 22 40 22T20 32Z" fill="' + в + '"/>' + (і === 3 ? '<path d="M18 28H62V38H18Z" fill="#1C1A17"/><circle cx="32" cy="33" r="3" fill="#fff"/><circle cx="48" cy="33" r="3" fill="#fff"/>' : '<circle cx="33" cy="34" r="2.600" fill="#1C1A17"/><circle cx="47" cy="34" r="2.600" fill="#1C1A17"/><path d="M33 43Q40 49 47 43" stroke="#1C1A17" stroke-width="2.500" fill="none" stroke-linecap="round"/>'));
    }
    function малюй(д) {
      if (д.н === 0) {
        const у = умови(), n = у.filter(function (в) { return в[1]; }).length;
        д.сцена.innerHTML = '<div class="pw2"><div class="pw2-lock">' + svg(104, 134, А.замок(0, 0, 1, ["#a8432a", "#c8451f", "#E8731C", "#e0a52a", "#5f9139"][п.length ? n : 0])) + '</div><div><div class="pw2-in" aria-live="polite">' + (п.join("") || "<i>збери пароль</i>") + '</div><ul class="pw2-l">' + у.map(function (в) { return '<li class="' + (в[1] ? "d" : "") + '">' + в[0] + "</li>"; }).join("") + "</ul></div></div>" +
          '<div class="gb-btns">' + ЧАСТ.map(function (ч) { return '<button type="button" data-t="' + ч + '" aria-pressed="' + (п.indexOf(ч) !== -1) + '">' + ч + "</button>"; }).join("") + '<button type="button" class="go" data-a="ok">Замкнути</button></div>';
      } else {
        д.сцена.innerHTML = '<div class="pw3">' + ЛЮДИ.map(function (л, і) { return '<button type="button" data-l="' + і + '" class="' + (сказав.indexOf(і) !== -1 ? "d" : "") + '">' + людина(л[0], і) + л[1] + "</button>"; }).join("") + "</div>";
      }
    }
    const д = дошка(el, {
      початок: "Це навчальний пароль. Свій справжній тут не складай і нікому не показуй.",
      цілі: [
        { т: "Збери пароль, щоб замок став зеленим", п: "Візьми кілька слів і числа, але не 1234, не aaa і не ім'я.", о: "Надійний пароль! Його важко вгадати." },
        { т: "Кому можна сказати пароль? Знайди всіх", п: "Тільки найріднішим дорослим. Їх тут двоє.", о: "Тільки мамі й татові." }
      ],
      фінал: "Твій секрет у безпеці!",
      старт: function (д) { п = []; сказав = []; малюй(д); },
      далі: function (д) { setTimeout(function () { if (д.н === 1) малюй(д); }, 1100); }
    }, готово);
    д.сцена.addEventListener("click", function (e) {
      const к = e.target.closest("button");
      if (!к || д.кінець) return;
      if (к.dataset.t) { const і = п.indexOf(к.dataset.t); if (і === -1) п.push(к.dataset.t); else п.splice(і, 1); малюй(д); д.сцена.querySelector('[data-t="' + к.dataset.t + '"]').focus({ preventScroll: true }); }
      if (к.dataset.a) { const погано = умови().find(function (в) { return !в[1]; }); if (погано) д.сказати("Замок ще слабкий. Перевір: «" + погано[0] + "».", "no"); else д.зроблено(); }
      if (к.dataset.l) {
        const л = ЛЮДИ[+к.dataset.l];
        if (!л[2]) { д.сказати(л[1] === "Друг" ? "Навіть найкращому другові пароль не кажемо." : "Незнайомцю — ніколи!", "no"); return; }
        if (сказав.indexOf(+к.dataset.l) === -1) сказав.push(+к.dataset.l);
        малюй(д);
        if (сказав.length === 2) д.зроблено(); else д.сказати("Так, можна. Хто ще?");
      }
    });
  };

  /* =================================================================
     13. БЕЗПЕКА: що робити з повідомленням?
     ================================================================= */
  ІГРИ["щит"] = function (el, готово) {
    const С = [
      { від: "Незнайомець", т: "Привіт! Давай дружити. Надішли своє фото!", в: ["Надіслати фото", "Не відповідати й розповісти дорослим", "Спитати, хто це"], п: 1, ч: "Незнайомцям фото не надсилаємо. Дорослі допоможуть." },
      { від: "Реклама", т: "ТИ ВИГРАВ ТЕЛЕФОН! Натисни тут!", в: ["Натиснути", "Вписати номер телефону", "Закрити й покликати дорослого"], п: 2, ч: "Це пастка. Справжніх призів так не дарують." },
      { від: "Однокласник", т: "Дякую, що допоміг з малюнком!", в: ["Відповісти ввічливо", "Відповісти грубо", "Надіслати пароль"], п: 0, ч: "Ввічливість потрібна і в інтернеті." },
      { від: "Гра", т: "Щоб грати далі, завантаж файл.", в: ["Завантажити", "Спитати дозволу в дорослих", "Завантажити двічі"], п: 1, ч: "Файли завантажуємо тільки з дозволу дорослих." },
      { від: "Невідомо хто", т: "Я знаю, де ти живеш. Нікому не кажи!", в: ["Мовчати й боятися", "Написати свою адресу", "Одразу розповісти батькам або вчителю"], п: 2, ч: "Ти не винен. Про страшне завжди розповідаємо дорослим." }
    ];
    function малюй(д) {
      const с = С[Math.min(д.н, 4)];
      д.сцена.innerHTML = '<div class="sh"><div class="sh-pic">' + svg(120, 144, А.щит(0, 0, 1, д.н)) + "</div>" + (д.кінець ? '<p class="sh-end">Щит цілий. З ним в інтернеті спокійніше.</p>' : '<div class="sh-msg pop"><b>' + с.від + "</b>" + с.т + "</div>") + "</div>" +
        (д.кінець ? "" : '<div class="gb-btns gb-btns--col">' + с.в.map(function (в, і) { return '<button type="button" data-v="' + і + '">' + в + "</button>"; }).join("") + "</div>");
    }
    const д = дошка(el, {
      початок: "За кожну безпечну відповідь щит міцнішає.",
      цілі: С.map(function (с) { return { т: "Прийшло повідомлення. Що зробиш?", п: "Подумай, чи знаєш ти того, хто пише, і що він просить.", о: с.ч }; }),
      фінал: "Щит готовий!",
      старт: малюй, далі: малюй
    }, function () { малюй(д); готово(); });
    д.сцена.addEventListener("click", function (e) {
      const к = e.target.closest("[data-v]");
      if (!к || д.кінець) return;
      if (+к.dataset.v === С[д.н].п) д.зроблено();
      else { к.disabled = true; д.сказати("Так небезпечно. Вибери інше.", "no"); }
    });
  };
})();

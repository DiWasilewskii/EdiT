/* =====================================================================
   EdiT — НАОЧНІ ВПРАВИ ДЛЯ 2–4 КЛАСІВ
   ---------------------------------------------------------------------
   Ті самі дані з js/lessons.js, але кожна вправа — гра з малюнками:
     сортування — картка летить у потяг, ракету або кошик
     пари       — з'єднай дротом або склади пазл
     порядок    — Тайгер стрибає камінцями чи сходами
     правда     — велика картка і дві кнопки
     пропуск    — встав слово-малюнок у речення
     вибір, картки — великі малюнки
   Гра вмикається, якщо у вправи є поле мал (і урок іде по кроках):
     сортування, порядок, правда, пропуск, вибір, картки:
                  мал: "кіт пес риба"     — по малюнку на кожен елемент
                  малГруп: "так ні"       — значки груп (сортування)
     пари:        мал: "око/фарби вухо/звук"  (/- — без малюнка)
     вигляд: 0, 1, 2 — вибрати гру вручну; інакше вона вибирається сама.
   Назви малюнків — у js/malunky.js, стилі — у css/steps.css («Наочні вправи»).
   ===================================================================== */
(function () {
  "use strict";
  const А = window.АРТ, КОЛЬОРИ = ["#E8731C", "#3b83c4", "#5f9139", "#a35bb0", "#d8412a"];
  const ПОХВАЛА = ["Так!", "Саме так!", "Чудово!", "Влучно!", "Молодець!"];
  const тихіше = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Дрібниці ---------- */
  function слова(р) { return String(р || "").trim().split(/\s+/); }
  function випадкове(м) { return м[Math.floor(Math.random() * м.length)]; }
  function безЗначка(т) {   // «🖥️ Монітор» → «Монітор»: значок замінює малюнок
    return String(т).replace(/^(?:[\u2190-\u2BFF\uFE0F\u200D]|[\uD83C-\uD83E][\uDC00-\uDFFF])+\s+(?=\S)/, "");
  }
  function літери(html) { const д = document.createElement("div"); д.innerHTML = html; return д.textContent; }
  function атр(html) { return літери(html).replace(/&/g, "&amp;").replace(/"/g, "&quot;"); }
  // Вміст картки: малюнок і короткий підпис (якщо його немає на самому малюнку)
  function вид(ключ, текст) {
    const підпис = безЗначка(текст), м = window.МАЛ(ключ, літери(підпис));
    if (!м) return { клас: " is-text", html: '<span class="vp-txt">' + підпис + "</span>", міні: '<span class="vp-txt">' + підпис + "</span>", нота: 0 };
    const мал = '<span class="vp-pic">' + м.svg + "</span>", довге = /[^\s-]{11,}/.test(літери(підпис)) ? " is-long" : "";
    // Рядок пошуку на телефоні задрібний — там замість нього лупа й підпис
    if (/^запит:/.test(ключ)) return { клас: " is-wide is-query", html: мал + '<span class="vp-pic vp-alt">' + window.МАЛ("лупа").svg + '</span><span class="vp-txt vp-alt">' + підпис + "</span>", міні: мал, нота: 0 };
    return { клас: (м.широкий ? " is-wide" : "") + довге, html: мал + (м.свій ? "" : '<span class="vp-txt">' + підпис + "</span>"), міні: мал, нота: м.нота };
  }
  // Гру вибираємо за завданням: та сама вправа завжди має той самий вигляд
  function вигляд(с, n) {
    if (с.вигляд !== undefined) return с.вигляд % n;
    let х = 7;
    (с.завдання + (с.мал || "")).split("").forEach(function (з) { х = (х * 31 + з.charCodeAt(0)) % 9973; });
    return х % n;
  }

  let звук = null;
  function заграти(нота) {
    const К = window.AudioContext || window.webkitAudioContext;
    if (!К || !нота) return;
    try {
      звук = звук || new К();
      if (звук.state === "suspended") звук.resume();
      const г = звук.createOscillator(), п = звук.createGain(), ч = звук.currentTime;
      г.type = "triangle"; г.frequency.value = 440 * Math.pow(2, (нота - 69) / 12);
      п.gain.setValueAtTime(.25, ч); п.gain.exponentialRampToValueAtTime(.001, ч + .7);
      г.connect(п); п.connect(звук.destination); г.start(ч); г.stop(ч + .7);
    } catch (_) { /* без звуку теж можна */ }
  }

  /* ---------- Рух ---------- */
  function труснути(ел) {
    ел.classList.remove("is-no"); void ел.offsetWidth; ел.classList.add("is-no");
    setTimeout(function () { ел.classList.remove("is-no"); }, 600);
  }
  // Елемент уже на новому місці — показуємо, як він туди прилетів
  function прилетіти(ел, звідки) {
    if (!ел.animate || !звідки || (тихіше && тихіше.matches)) return;
    const к = ел.getBoundingClientRect();
    if (!к.width) return;
    const x = звідки.left + звідки.width / 2 - к.left - к.width / 2, y = звідки.top + звідки.height / 2 - к.top - к.height / 2;
    const м = Math.min(4, Math.max(.3, звідки.width / к.width));
    ел.animate([{ transform: "translate(" + x + "px," + y + "px) scale(" + м + ")" }, { transform: "translate(" + x * .4 + "px," + (y * .4 - 40) + "px) scale(" + (1 + м) / 2 + ")", offset: .55 }, { transform: "none" }], { duration: 480, easing: "ease-out" });
  }
  function конфеті(поле) {
    if (тихіше && тихіше.matches) return;
    const к = document.createElement("div");
    к.className = "vp-fun"; к.setAttribute("aria-hidden", "true");
    к.innerHTML = А.повтор(36, function (і) {
      return '<i style="left:' + Math.random() * 100 + "%;background:" + КОЛЬОРИ[і % 5] + ";--x:" + (Math.random() * 160 - 80) + "px;--r:" + Math.random() * 900 + "deg;animation-delay:" + Math.random() * .5 + 's"></i>';
    });
    поле.appendChild(к);
    setTimeout(function () { к.remove(); }, 3200);
  }

  /* Велика картка нахиляється за вказівником, як справжня табличка */
  function нахиляти(місце) {
    if (тихіше && тихіше.matches) return;
    function рівно() { const к = місце.querySelector(".vp-card--big"); if (к) к.style.rotate = ""; }
    місце.addEventListener("pointermove", function (e) {
      const к = місце.querySelector(".vp-card--big");
      if (!к || e.pointerType !== "mouse" || e.buttons) { рівно(); return; }
      const р = місце.getBoundingClientRect(), x = (e.clientX - р.left - р.width / 2) / р.width * 2, y = (e.clientY - р.top - р.height / 2) / р.height * 2;
      к.style.rotate = (-y).toFixed(2) + " " + (x + .001).toFixed(3) + " 0 " + (Math.min(1, Math.hypot(x, y)) * 16).toFixed(1) + "deg";
    });
    місце.addEventListener("pointerleave", рівно);
    місце.addEventListener("pointerdown", рівно);
  }

  /* Фільтр «випуклий малюнок»: світлий край згори, темний знизу, тінь під ним */
  function фільтр() {
    if (document.getElementById("vpObj")) return;
    document.body.insertAdjacentHTML("beforeend", '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="vpObj" x="-15%" y="-15%" width="130%" height="140%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>' +
      '<feSpecularLighting in="b" surfaceScale="3.2" specularConstant=".75" specularExponent="22" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting>' +
      '<feComposite in="s" in2="SourceAlpha" operator="in" result="s1"/>' +
      '<feOffset in="b" dx="-2" dy="-3.5" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="e"/><feGaussianBlur in="e" stdDeviation="1.1" result="e1"/><feComposite in="e1" in2="SourceAlpha" operator="in" result="e2"/><feFlood flood-color="#1a1030" flood-opacity=".38"/><feComposite in2="e2" operator="in" result="d"/>' +
      '<feDropShadow in="SourceGraphic" dx="0" dy="4" stdDeviation="2.4" flood-color="#1a1408" flood-opacity=".38" result="g"/>' +
      '<feMerge><feMergeNode in="g"/><feMergeNode in="d"/><feMergeNode in="s1"/></feMerge></filter></svg>');
  }

  /* Перетягування мишею або пальцем. Клацання теж працює: воно йде звичайним click.
     о.цілі — селектор місць, о.кинули(елемент, ціль), о.рух(елемент, x, y) — за потреби */
  function тягати(поле, що, о) {
    let д = null;
    function ціль(e) { const е = document.elementFromPoint(e.clientX, e.clientY), ц = е && е.closest(о.цілі); return ц && поле.contains(ц) && ц !== д.ел ? ц : null; }
    function зняти() { поле.querySelectorAll(".is-over").forEach(function (е) { е.classList.remove("is-over"); }); }
    поле.addEventListener("pointerdown", function (e) {
      const ел = e.target.closest(що);
      if (!ел || ел.disabled || д || (e.pointerType === "mouse" && e.button !== 0)) return;
      д = { ел: ел, x: e.clientX, y: e.clientY, id: e.pointerId, іде: false };
    });
    function рух(e) {
      if (!д || e.pointerId !== д.id) return;
      if (!поле.isConnected || !д.ел.isConnected) { д = null; return; }
      const x = e.clientX - д.x, y = e.clientY - д.y;
      if (!д.іде) {
        if (Math.abs(x) + Math.abs(y) < 8) return;
        д.іде = true; д.ел.classList.add("is-drag");
      }
      if (о.рух) о.рух(д.ел, e.clientX, e.clientY); else д.ел.style.transform = "translate(" + x + "px," + y + "px) rotate(" + Math.max(-7, Math.min(7, x / 30)) + "deg)";
      зняти();
      const ц = ціль(e);
      if (ц) ц.classList.add("is-over");
    }
    function кінець(e) {
      if (!д || e.pointerId !== д.id) return;
      const б = д, ц = д.іде && e.type === "pointerup" ? ціль(e) : null;
      д = null; зняти();
      if (!б.іде) return;
      // Клацання одразу після перетягування не рахуємо
      function стоп(к) { к.stopPropagation(); к.preventDefault(); }
      window.addEventListener("click", стоп, true);
      setTimeout(function () { window.removeEventListener("click", стоп, true); }, 0);
      const де = б.ел.getBoundingClientRect();
      б.ел.classList.remove("is-drag"); б.ел.style.transform = "";
      if (о.рух) о.рух(null);
      if (ц) о.кинули(б.ел, ц, де); else if (!о.рух) прилетіти(б.ел, де);
    }
    window.addEventListener("pointermove", рух);
    window.addEventListener("pointerup", кінець);
    window.addEventListener("pointercancel", кінець);
    return function () { window.removeEventListener("pointermove", рух); window.removeEventListener("pointerup", кінець); window.removeEventListener("pointercancel", кінець); };
  }

  /* ---------- Тло сцен ---------- */
  function тло(h, вміст) { return '<svg class="vp-bg" viewBox="0 0 1000 ' + h + '" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + вміст + "</svg>"; }
  function сосна(x, y, к) { return А.місце(x, y, к, '<rect x="-6" y="-22" width="12" height="26" fill="#6e4220"/><path d="M0-120L30-72H15L40-22H-40L-15-72H-30Z" fill="#3b7a3f"/>'); }
  const ТЛО = {
    потяг: тло(400, '<rect width="1000" height="400" fill="url(#aSky)"/>' + А.хмара(90, 40, .8) + А.хмара(720, 20, 1) + '<path d="M0 250Q180 150 380 230T760 200T1000 240V400H0Z" fill="#9cc27a"/><path d="M0 300Q260 220 520 290T1000 270V400H0Z" fill="#6f9f4a"/>' + сосна(70, 310, 1) + сосна(140, 326, .7) + сосна(900, 304, 1.1) + сосна(826, 316, .7)),
    ракети: тло(400, '<rect width="1000" height="400" fill="#1c2747"/>' + А.повтор(60, function (і) { return '<circle cx="' + (і * 137 % 1000) + '" cy="' + (і * 71 % 300) + '" r="' + (1 + і % 3) + '" fill="#fff" opacity=".8"/>'; }) + '<circle cx="860" cy="80" r="42" fill="#ffe08f"/><circle cx="846" cy="70" r="9" fill="#e9c25c"/><circle cx="874" cy="96" r="6" fill="#e9c25c"/><circle cx="120" cy="110" r="28" fill="#a35bb0"/><path d="M74 122Q120 84 168 96" fill="none" stroke="#f6c9dd" stroke-width="7"/><path d="M0 350Q250 310 500 345T1000 335V400H0Z" fill="#4a5478"/>'),
    кошики: тло(400, '<rect width="1000" height="400" fill="#cfe9c0"/><circle cx="160" cy="70" r="40" fill="#ffd45e"/>' + А.повтор(9, function (і) { return '<circle cx="' + і * 126 + '" cy="' + (190 + і % 2 * 24) + '" r="86" fill="' + (і % 2 ? "#7fb35a" : "#6a9f4b") + '"/>'; }) + '<path d="M0 250Q250 215 500 245T1000 240V400H0Z" fill="#5a8d3d"/>' + А.повтор(14, function (і) { return '<circle cx="' + (30 + і * 72) + '" cy="' + (300 + і * 37 % 70) + '" r="6" fill="' + ["#fff", "#ffd45e", "#f4a3bd"][і % 3] + '"/>'; })),
    річка: тло(400, '<rect width="1000" height="400" fill="#5fb0dc"/><path d="M0 0H1000V34Q760 62 500 38T0 46Z" fill="#6f9f4a"/><path d="M0 400H1000V372Q740 346 480 368T0 358Z" fill="#6f9f4a"/>' + А.повтор(16, function (і) { return '<path d="M' + (і * 151 % 940) + " " + (84 + і * 53 % 250) + 'q16-12 32 0t32 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>'; })),
    сходи: тло(400, '<rect width="1000" height="400" fill="url(#aSky)"/>' + А.хмара(120, 46, .9) + А.хмара(520, 24, .7) + '<path d="M420 400L760 70L860 190L920 130L1000 210V400Z" fill="#8aa79d"/><path d="M760 70L700 128L744 120L776 150L806 118Z" fill="#fff"/><path d="M0 330Q300 280 620 330T1000 310V400H0Z" fill="#6f9f4a"/>')
  };
  function крапки(n) { return '<div class="vp-dots" aria-hidden="true">' + А.повтор(n, function () { return "<b></b>"; }) + "</div>"; }

  const ІГРИ = {};

  /* ---------- Сортування: потяг, ракети, кошики ---------- */
  ІГРИ["сортування"] = function (с, г) {
    const сцена = ["потяг", "ракети", "кошики"][вигляд(с, 3)], клас = { "потяг": "train", "ракети": "rocket", "кошики": "basket" }[сцена];
    const мал = слова(с.мал), значки = слова(с.малГруп);
    const черга = г.Д.перемішати(с.елементи.map(function (е, і) { return { вид: вид(мал[і], е.текст), група: е.група, текст: е.текст }; }));
    let н = 0;
    г.поле.innerHTML = '<div class="vp-scene vp-' + клас + '">' + ТЛО[сцена] + крапки(черга.length) + '<div class="vp-stage" aria-live="polite"></div>' +
      '<div class="vp-bins" style="--n:' + с.групи.length + '">' + (клас === "train" ? '<span class="vp-loco" aria-hidden="true">' + ПАРОВОЗ + г.Д.тайгер("happy", "vp-loco__t") + "</span>" : "") +
      с.групи.map(function (назва, і) {
        const м = window.МАЛ(значки[і]), колір = значки[і] === "так" ? "#5f9139" : значки[і] === "ні" ? "#d8412a" : КОЛЬОРИ[і];
        return '<button type="button" class="vp-bin" data-g="' + і + '" style="--c:' + колір + '">' + (клас === "rocket" ? '<span class="vp-nose" aria-hidden="true"></span>' : "") +
          '<span class="vp-sign">' + (м ? '<span class="vp-pic">' + м.svg + "</span>" : "") + "<b>" + безЗначка(назва) + '</b></span><span class="vp-in" aria-hidden="true"></span>' + (клас === "rocket" ? '<span class="vp-fire" aria-hidden="true"></span>' : "") + "</button>";
      }).join("") + "</div></div>";
    г.сцена(г.поле.firstChild, сцена);
    const місце = г.поле.querySelector(".vp-stage"), точки = г.поле.querySelectorAll(".vp-dots b"), баки = г.поле.querySelector(".vp-bins");
    function картка() {
      const е = черга[н];
      місце.innerHTML = '<div class="vp-card vp-card--big is-new' + е.вид.клас + '">' + е.вид.html + (е.вид.html.indexOf("vp-txt") < 0 ? '<span class="vp-sr">' + е.текст + "</span>" : "") + "</div>";
    }
    function покласти(бак, де) {
      const к = місце.firstChild, е = черга[н];
      if (!к || !е) return;
      if (Number(бак.dataset.g) !== е.група) {
        if (де) прилетіти(к, де);
        труснути(бак); труснути(к);
        точки[н].className = "x";
        г.ні(випадкове(["Не сюди. Подумай ще!", "Ой, картка повернулася. Спробуй інше місце!"]));
        return;
      }
      де = де || к.getBoundingClientRect();
      const м = document.createElement("span");
      м.className = "vp-mini" + е.вид.клас; м.innerHTML = е.вид.міні;
      бак.querySelector(".vp-in").appendChild(м);
      прилетіти(м, де);
      if (точки[н].className !== "x") точки[н].className = "d"; else точки[н].className = "d x";
      н++;
      if (н < черга.length) { картка(); г.так(випадкове(ПОХВАЛА) + " Залишилося: " + (черга.length - н)); return; }
      місце.innerHTML = '<p class="vp-win">' + { "потяг": "Потяг повний. Рушаємо!", "ракети": "Вантаж на місці. Старт!", "кошики": "Усе розкладено!" }[сцена] + "</p>";
      баки.querySelectorAll(".vp-bin").forEach(function (б) { б.disabled = true; });
      г.пауза(function () { баки.classList.add("is-go"); }, 500);
      г.кінець("Усе правильно! 🎉");
    }
    баки.addEventListener("click", function (e) { const б = e.target.closest(".vp-bin"); if (б && !б.disabled) покласти(б); });
    нахиляти(місце);
    г.прибрати(тягати(г.поле, ".vp-card--big", { цілі: ".vp-bin", кинули: function (к, б, де) { покласти(б, де); } }));
    картка();
  };
  const ПАРОВОЗ = '<svg viewBox="0 0 150 150"><rect x="6" y="34" width="66" height="82" rx="10" fill="#c8451f"/><rect x="0" y="24" width="78" height="15" rx="7" fill="#37322b"/><rect x="17" y="48" width="44" height="36" rx="6" fill="#bfe3f3"/><rect x="66" y="66" width="70" height="50" rx="14" fill="#E8731C"/><path d="M104 66V36H98V26H126V36H120V66Z" fill="#37322b"/><circle cx="134" cy="90" r="9" fill="#ffd45e"/><path d="M128 116H148L140 132H116Z" fill="#37322b"/><g fill="#37322b" stroke="#dfe3e4" stroke-width="5"><circle cx="34" cy="126" r="19"/><circle cx="84" cy="130" r="14"/><circle cx="118" cy="130" r="14"/></g></svg>';

  /* ---------- Пари: дроти або пазл ---------- */
  ІГРИ["пари"] = function (с, г) {
    const пазл = вигляд(с, 2) === 1, мал = слова(с.мал).map(function (п) { return п.split("/"); });
    const ліві = с.пари.map(function (п, і) { return { і: і, вид: вид(мал[і] && мал[і][0], п[0]), текст: п[0] }; });
    const праві = г.Д.перемішати(с.пари.map(function (п, і) { return { і: і, вид: вид(мал[і] && мал[і][1], п[1]), текст: п[1] }; }));
    function плитка(п, бік) {
      return '<button type="button" class="vp-tile' + п.вид.клас + '" data-side="' + бік + '" data-i="' + п.і + '" aria-pressed="false" aria-label="' + атр(безЗначка(п.текст)) + '" style="--c:' + КОЛЬОРИ[п.і % 5] + '">' + п.вид.html + "</button>";
    }
    г.поле.innerHTML = пазл
      ? '<div class="vp-puz"><div class="vp-rows">' + ліві.map(function (п) { return '<div class="vp-row">' + плитка(п, "л") + '<span class="vp-gap" data-i="' + п.і + '" aria-hidden="true">?</span></div>'; }).join("") + '</div><div class="vp-tray">' + праві.map(function (п) { return плитка(п, "п"); }).join("") + "</div></div>"
      : '<div class="vp-wires"><svg class="vp-cords" aria-hidden="true"></svg><div>' + ліві.map(function (п) { return плитка(п, "л"); }).join("") + "</div><div>" + праві.map(function (п) { return плитка(п, "п"); }).join("") + "</div></div>";
    const дошка = г.поле.firstChild, шнури = г.поле.querySelector(".vp-cords");
    const с3 = г.сцена(дошка, пазл ? "стіл" : "щит");
    const вибрані = { "л": null, "п": null }, готові = [];
    function знайти(бік, і) { return дошка.querySelector('.vp-tile[data-side="' + бік + '"][data-i="' + і + '"]'); }

    // Дроти: від розетки ліворуч до розетки праворуч
    function кінчик(т) { const к = т.getBoundingClientRect(), д = дошка.getBoundingClientRect(); return [(т.dataset.side === "л" ? к.right : к.left) - д.left, к.top + к.height / 2 - д.top]; }
    function шнур(а, б, колір, клас) {
      const в = Math.max(30, Math.abs(б[0] - а[0]) * .5) * (б[0] >= а[0] ? 1 : -1), d = "M" + а[0] + " " + а[1] + "C" + (а[0] + в) + " " + а[1] + " " + (б[0] - в) + " " + б[1] + " " + б[0] + " " + б[1];
      return '<g class="' + (клас || "") + '"><path d="' + d + '" stroke="#1C1A17" stroke-width="13" opacity=".25"/><path d="' + d + '" stroke="' + колір + '" stroke-width="9"/><path d="' + d + '" stroke="#fff" stroke-width="2.500" opacity=".5"/></g>';
    }
    function малюй(ще, живий) {
      if (!шнури) return;
      шнури.innerHTML = готові.map(function (і) { return шнур(кінчик(знайти("л", і)), кінчик(знайти("п", і)), КОЛЬОРИ[і % 5]); }).join("") + (ще || "");
      if (с3) с3.шнури(готові.map(function (і) { return { а: кінчик(знайти("л", і)), б: кінчик(знайти("п", і)), колір: КОЛЬОРИ[і % 5], готово: true }; }).concat(живий || []));
    }
    if (шнури && window.ResizeObserver) { const с2 = new ResizeObserver(function () { малюй(); }); с2.observe(дошка); г.прибрати(function () { с2.disconnect(); }); }

    function обрати(т) {
      const бік = т.dataset.side, була = вибрані[бік];
      заграти(вид((мал[т.dataset.i] || [])[бік === "л" ? 0 : 1], "").нота);
      if (була) { була.classList.remove("is-on"); була.setAttribute("aria-pressed", "false"); }
      вибрані[бік] = була === т ? null : т;
      if (вибрані[бік]) { т.classList.add("is-on"); т.setAttribute("aria-pressed", "true"); }
      if (вибрані["л"] && вибрані["п"]) звести(вибрані["л"], вибрані["п"]);
    }
    function звести(л, п, де) {
      [вибрані["л"], вибрані["п"], л, п].forEach(function (т) { if (т) { т.classList.remove("is-on"); т.setAttribute("aria-pressed", "false"); } });
      вибрані["л"] = вибрані["п"] = null;
      if (л.dataset.i !== п.dataset.i) {
        if (де && пазл) прилетіти(п, де);
        if (шнури) { малюй(шнур(кінчик(л), кінчик(п), "#d8412a", "is-bad"), { а: кінчик(л), б: кінчик(п), колір: "#d8412a" }); г.пауза(function () { малюй(); }, 650); }
        труснути(л); труснути(п);
        г.ні("Це не пара. Спробуй ще!");
        return;
      }
      const і = Number(л.dataset.i);
      готові.push(і);
      if (пазл) {
        const з = де || п.getBoundingClientRect();
        дошка.querySelector('.vp-gap[data-i="' + і + '"]').replaceWith(п);
        прилетіти(п, з);
      }
      [л, п].forEach(function (т) { т.disabled = true; т.classList.add("is-ok"); });
      малюй();
      if (готові.length === с.пари.length) { дошка.classList.add("is-go"); г.кінець("Усі пари знайдено! 🎉"); }
      else г.так(випадкове(ПОХВАЛА) + " Залишилося пар: " + (с.пари.length - готові.length));
    }
    дошка.addEventListener("click", function (e) {
      const щ = e.target.closest(".vp-gap"), т = щ ? знайти("л", щ.dataset.i) : e.target.closest(".vp-tile");
      if (т && !т.disabled) обрати(т);
    });
    г.прибрати(тягати(г.поле, пазл ? '.vp-tray .vp-tile' : ".vp-tile", {
      цілі: пазл ? ".vp-row" : ".vp-tile:not(:disabled)",
      рух: пазл ? null : function (т, x, y) {
        if (!т) { малюй(); return; }
        const д = дошка.getBoundingClientRect(), а = кінчик(т), б = [x - д.left, y - д.top];
        const ліва = т.dataset.side === "л", к = т.style.getPropertyValue("--c").trim(), з = ліва ? а : б, до = ліва ? б : а;
        малюй(шнур(з, до, к), { а: з, б: до, колір: к });
      },
      кинули: function (т, ц, де) {
        if (пазл) { const л = ц.querySelector('[data-side="л"]'); if (!л.disabled) звести(л, т, де); else прилетіти(т, де); return; }
        if (т.dataset.side === ц.dataset.side) return;
        if (т.dataset.side === "л") звести(т, ц); else звести(ц, т);
      }
    }));
  };

  /* ---------- Порядок: камінці через річку або сходи на гору ---------- */
  ІГРИ["порядок"] = function (с, г) {
    const сходи = вигляд(с, 2) === 1, мал = слова(с.мал), n = с.елементи.length;
    const картки = г.Д.перемішати(с.елементи.map(function (т, і) { return { і: і, вид: вид(мал[і], т), текст: т }; }));
    let н = 0;
    г.поле.innerHTML = '<div class="vp-scene ' + (сходи ? "vp-stairs" : "vp-river") + '">' + ТЛО[сходи ? "сходи" : "річка"] +
      '<ol class="vp-path" style="--n:' + n + '">' + А.повтор(n, function (і) { return '<li class="vp-slot" style="--i:' + і + '"><b>' + (і + 1) + "</b></li>"; }) + "</ol>" +
      '<span class="vp-hero" aria-hidden="true">' + г.Д.тайгер("hello", "vp-hero__t") + "</span></div>" +
      '<div class="vp-tray vp-tray--cards">' + картки.map(function (к) { return '<button type="button" class="vp-card' + к.вид.клас + '" data-i="' + к.і + '" aria-label="' + атр(безЗначка(к.текст)) + '">' + к.вид.html + "</button>"; }).join("") + "</div>";
    г.сцена(г.поле.firstChild, сходи ? "острови" : "річка");
    const сцена = г.поле.firstChild, місця = г.поле.querySelectorAll(".vp-slot"), герой = г.поле.querySelector(".vp-hero");
    function стати(без) {   // Тайгер стоїть на останньому складеному камінці
      const м = місця[Math.max(0, н - 1)].getBoundingClientRect(), п = сцена.getBoundingClientRect();
      if (!м.width) return;
      герой.style.transition = без ? "none" : "";
      герой.style.left = (н ? м.left - п.left + м.width / 2 : Math.max(34, м.left - п.left - 4)) + "px";
      герой.style.top = (м.top - п.top + (н ? 6 : 26)) + "px";
    }
    function позначити() { місця.forEach(function (м, і) { м.classList.toggle("is-next", і === н); }); }
    function покласти(к, де) {
      if (Number(к.dataset.i) !== н) {
        if (де) прилетіти(к, де);
        труснути(к); труснути(герой.firstChild);
        г.ні(н ? "Ще рано! Шукаємо картку номер " + (н + 1) + "." : "Ні, це не перша картка. З чого все починається?");
        return;
      }
      де = де || к.getBoundingClientRect();
      місця[н].appendChild(к);
      місця[н].classList.add("is-full");
      к.disabled = true;
      заграти(картки.find(function (е) { return е.і === н; }).вид.нота);
      прилетіти(к, де);
      н++; позначити(); стати();
      герой.classList.remove("is-hop"); void герой.offsetWidth; герой.classList.add("is-hop");
      if (н === n) { г.поле.querySelector(".vp-tray").remove(); сцена.classList.add("is-go"); г.кінець(сходи ? "Тайгер на вершині! Порядок правильний! 🎉" : "Тайгер перейшов річку! Порядок правильний! 🎉"); }
      else г.так(випадкове(ПОХВАЛА) + " Що далі?");
    }
    г.поле.addEventListener("click", function (e) { const к = e.target.closest(".vp-tray .vp-card"); if (к) покласти(к); });
    г.прибрати(тягати(г.поле, ".vp-tray .vp-card", { цілі: ".vp-scene", кинули: function (к, _, де) { покласти(к, де); } }));
    if (window.ResizeObserver) { const с2 = new ResizeObserver(function () { стати(true); }); с2.observe(сцена); г.прибрати(function () { с2.disconnect(); }); }
    позначити(); стати(true);
  };

  /* ---------- Правда чи неправда: по одній картці ---------- */
  ІГРИ["правда"] = function (с, г) {
    const мал = слова(с.мал), черга = с.твердження.map(function (т, і) { return { т: т, м: window.МАЛ(мал[і], т.блок || "") }; }), n = черга.length;
    let зроблено = 0, чекає = false;
    г.поле.innerHTML = '<div class="vp-scene vp-tf">' + ТЛО["кошики"] + крапки(n) + '<div class="vp-stage" aria-live="polite"></div>' +
      '<div class="vp-tf__btns"><button type="button" class="vp-say vp-say--yes" data-v="1"><span class="vp-pic">' + window.МАЛ("лайк").svg + '</span>Правда</button><button type="button" class="vp-say vp-say--no" data-v="0"><span class="vp-pic">' + window.МАЛ("дизлайк").svg + "</span>Неправда</button></div></div>";
    г.сцена(г.поле.firstChild, "театр");
    const місце = г.поле.querySelector(".vp-stage"), точки = г.поле.querySelectorAll(".vp-dots b"), кнопки = г.поле.querySelectorAll(".vp-say");
    function картка() {
      чекає = false;
      кнопки.forEach(function (к) { к.disabled = false; });
      const е = черга[0];
      місце.innerHTML = '<div class="vp-card vp-card--big vp-card--say is-new">' + (е.м ? '<span class="vp-pic">' + е.м.svg + "</span>" : "") + '<span class="vp-txt">' + е.т.текст + "</span></div>";
    }
    function відповісти(так) {
      if (чекає) return;
      const е = черга.shift(), вірно = так === Boolean(е.т.правда), к = місце.firstChild;
      чекає = true;
      кнопки.forEach(function (б) { б.disabled = true; });
      к.insertAdjacentHTML("beforeend", '<span class="vp-stamp ' + (е.т.правда ? "is-yes" : "is-no2") + '">' + (е.т.правда ? "Правда" : "Неправда") + "</span>" + (е.т.пояснення ? '<span class="vp-why">' + е.т.пояснення + "</span>" : ""));
      if (вірно) { точки[зроблено].className = "d"; зроблено++; } else { черга.push(е); труснути(к); }
      if (зроблено === n) { г.кінець("Усі відповіді правильні! 🎉"); return; }
      if (вірно) г.так(випадкове(ПОХВАЛА)); else г.ні("Насправді це " + (е.т.правда ? "правда" : "неправда") + ". Ця картка ще повернеться!");
      к.insertAdjacentHTML("beforeend", '<button type="button" class="btn btn--orange vp-next">Далі</button>');
      к.lastChild.focus({ preventScroll: true });
    }
    г.поле.addEventListener("click", function (e) {
      const б = e.target.closest(".vp-say");
      if (б && !б.disabled) відповісти(б.dataset.v === "1");
      else if (e.target.closest(".vp-next")) картка();
    });
    нахиляти(місце);
    г.прибрати(тягати(г.поле, ".vp-card--say:not(:has(.vp-stamp))", { цілі: ".vp-say", кинули: function (к, б) { відповісти(б.dataset.v === "1"); } }));
    картка();
  };

  /* ---------- Пропуск: слово-малюнок летить у речення ---------- */
  ІГРИ["пропуск"] = function (с, г) {
    const мал = слова(с.мал), частини = с.текст.split("___");
    const набір = г.Д.перемішати(с.слова.map(function (т, і) { return { т: т, вид: вид(мал[і], т) }; }));
    г.поле.innerHTML = '<p class="vp-line">' + частини.map(function (ч, і) { return ч + (і < частини.length - 1 ? '<span class="vp-hole" data-i="' + і + '"><span class="vp-sr">пропуск</span></span>' : ""); }).join("") + "</p>" +
      '<div class="vp-tray vp-tray--cards">' + набір.map(function (е) { return '<button type="button" class="vp-card' + е.вид.клас + '" data-t="' + атр(е.т) + '" aria-label="' + атр(е.т) + '">' + е.вид.html + "</button>"; }).join("") + "</div>";
    г.сцена(г.поле, "стіл");
    function вставити(к, діра, де) {
      діра = діра || г.поле.querySelector(".vp-hole:not(.is-full)");
      if (!діра || діра.classList.contains("is-full")) return;
      const добре = [].concat(с.відповіді[Number(діра.dataset.i)]).indexOf(к.dataset.t) > -1;
      if (!добре) { if (де) прилетіти(к, де); труснути(к); труснути(діра); г.ні("Це слово не пасує. Прочитай речення ще раз."); return; }
      де = де || к.getBoundingClientRect();
      діра.textContent = к.dataset.t; діра.classList.add("is-full");
      к.disabled = true; к.classList.add("is-ok");
      прилетіти(діра, де);
      if (г.поле.querySelector(".vp-hole:not(.is-full)")) { г.так("Так! Тепер наступний пропуск."); return; }
      г.поле.querySelectorAll(".vp-card").forEach(function (б) { б.disabled = true; });
      г.кінець("Правильно! 🎉");
    }
    г.поле.addEventListener("click", function (e) { const к = e.target.closest(".vp-card"); if (к && !к.disabled) вставити(к); });
    г.прибрати(тягати(г.поле, ".vp-card", { цілі: ".vp-hole, .vp-line", кинули: function (к, ц, де) { вставити(к, ц.classList.contains("vp-hole") ? ц : null, де); } }));
  };

  /* ---------- Вибір: великі картки (клас option — для підказок Тайгера) ---------- */
  ІГРИ["вибір"] = function (с, г) {
    const мал = слова(с.мал);
    г.поле.innerHTML = '<div class="vp-tray vp-tray--cards">' + с.варіанти.map(function (т, і) {
      const в = вид(мал[і], т);
      return '<button type="button" class="vp-card option' + в.клас + '" data-v="' + і + '">' + в.html + "</button>";
    }).join("") + "</div>";
    г.сцена(г.поле, "стіл");
    г.поле.addEventListener("click", function (e) {
      const к = e.target.closest(".option");
      if (!к || к.disabled) return;
      if (Number(к.dataset.v) !== с.правильна) { труснути(к); к.disabled = true; г.ні("Ще ні. Спробуй інший варіант!"); return; }
      г.поле.querySelectorAll(".option").forEach(function (о) { о.disabled = true; });
      к.classList.add("is-ok");
      г.кінець("Правильно! 🎉" + (с.пояснення ? " " + с.пояснення : ""));
    });
  };

  /* ---------- Картки, що перевертаються ---------- */
  function картки(с, el) {
    const мал = слова(с.мал);
    el.innerHTML = "<h3>" + с.заголовок + '</h3><div class="vp-flips">' + с.картки.map(function (к, і) {
      const в = вид(мал[і], к.лице);
      return '<button type="button" class="vp-flip" aria-pressed="false"><span class="vp-flip__in"><span class="vp-flip__a">' + в.html + '</span><span class="vp-flip__b" style="--c:' + КОЛЬОРИ[і % 5] + '"><b>' + безЗначка(к.лице) + "</b>" + к.зворот + "</span></span></button>";
    }).join("") + "</div>";
    el.querySelectorAll(".vp-flip").forEach(function (б) {
      б.addEventListener("click", function () { б.setAttribute("aria-pressed", String(б.getAttribute("aria-pressed") !== "true")); });
    });
  }

  /* Вправа наочна, якщо має поле мал. Д — інструменти з js/app.js */
  window.НАОЧНІ = {
    має: function (с) { return !!(с.мал && window.МАЛ && (ІГРИ[с.тип] || с.тип === "картки")); },
    почати: function (с, el, готово, Д) {
      фільтр();
      if (с.тип === "картки") { картки(с, el); return; }
      const підпис = { "сортування": "Перетягни картку або натисни, куди її покласти.", "пари": вигляд(с, 2) ? "Склади пазли: перетягни шматочок до його пари." : "З'єднай дротом: натисни картку, а потім її пару.", "порядок": "Натискай картки по черзі: перша, друга, третя…", "правда": "Прочитай картку і натисни кнопку.", "пропуск": "Вибери картку, щоб вставити слово.", "вибір": "Вибери картку." }[с.тип];
      el.innerHTML = Д.заголовок({ завдання: с.завдання || с.питання }) + '<p class="slide__hint">' + підпис + '</p><div class="vp"></div><p class="feedback" aria-live="polite"></p>';
      const коробка = el.querySelector(".vp"), відгук = el.querySelector(".feedback");
      let прибирання = [], виконано = false;
      function сказати(клас, т) { відгук.className = "feedback" + клас; відгук.textContent = т; }
      function почистити() { прибирання.forEach(function (ф) { ф(); }); прибирання = []; }
      Д.прибрати(почистити);
      function старт() {
        почистити();
        сказати("", "");
        коробка.innerHTML = '<div class="vp-play"></div>';
        ІГРИ[с.тип](с, {
          поле: коробка.firstChild, Д: Д,
          сцена: function (ел, вид) { const с3 = window.СЦЕНА ? СЦЕНА.додати(ел, вид) : null; if (с3) прибирання.push(с3.прибрати); return с3; },
          прибрати: function (ф) { прибирання.push(ф); },
          пауза: function (ф, мс) { const т = setTimeout(ф, мс); прибирання.push(function () { clearTimeout(т); }); },
          так: function (т) { сказати(" feedback--ok", т); },
          ні: function (т) { сказати("", ""); void відгук.offsetWidth; сказати(" feedback--wrong", т); },
          кінець: function (т) {
            сказати(" feedback--right", т);
            конфеті(коробка);
            відгук.insertAdjacentHTML("beforeend", ' <button type="button" class="vp-again">Грати ще раз</button>');
            відгук.lastChild.addEventListener("click", старт);
            if (!виконано) { виконано = true; готово(); }
          }
        });
      }
      старт();
    }
  };
})();

/* =====================================================================
   EdiT — МАЛЕНЬКИЙ PYTHON У БРАУЗЕРІ (для тренажерів 7 і 8 класів)
   ---------------------------------------------------------------------
   ПАЙТОН.запуск(код, { ввід: ["5", "7"], зерно: 1 }) →
     { вивід:   "усе, що надрукував print",
       помилка: null | { рядок, тип, текст, укр },
       чекає:   null | "підказка input" — програма просить ще одне значення:
                додайте його у ввід і запустіть код знову з початку,
       змінні:  { ім'я: значення },
       слід:    [{ т: "лінія" | "коло" | "заливка" | "напис", … }] — малюнок Черепашки,
       черепаха: null | { x, y, кут, видно } }
   ПАЙТОН.розмітка(код) → HTML з кольорами, як в IDLE.

   Уміє: print, input, int, float, str, round, abs, max, min, sum, len, type, range;
   змінні, += -= …, a, b = b, a; if / elif / else, for, while, break, continue;
   рядки (і f-рядки), списки, кортежі, індекси, зрізи, генератори [x for x in a if …];
   sort, sorted, map, zip, reversed, find, join, del, not in; def, return, global, lambda,
   try / except; модулі turtle, random, math і tkinter (вікна — js/tkinter.js).
   Якщо програма створила вікно, результат має ще поле вікно й метод
   подія(функція) — виконати обробник у тій самій програмі. Класів class немає.
   Дійсне число — об'єкт Д, щоб 2.0 відрізнялося від 2.
   ===================================================================== */
(function () {
  "use strict";
  const МЕЖА = 60000;      // стільки кроків можна зробити, далі — «нескінченний цикл»
  const КЛЮЧОВІ = "if elif else for while in and or not import from as break continue pass True False None def return class global try except finally lambda del is".split(" ");
  const КОМАНДИ = "print input int float str round abs max min sum len type range enumerate list sorted map reversed zip tuple bool ord chr any all".split(" ");

  function Д(v) { this.v = v; }
  function П(тип, текст, укр) { this.тип = тип; this.текст = текст; this.укр = укр; }
  function стоп(тип, текст, укр) { throw new П(тип, текст, укр); }

  /* ---------- Розбір на слова ---------- */
  function слова(рядок) {
    const с = []; let фр = false;
    const р = /\s+|#.*|(\d+\.\d*|\.\d+|\d+)|([\p{L}_][\p{L}\p{N}_]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\*\*=|\/\/=|\*\*|\/\/|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|[-+*\/%<>=()[\],:.;])|([\s\S])/gu;
    let м;
    while ((м = р.exec(рядок))) {
      if (м[1] !== undefined) {
        if (/[\p{L}_]/u.test(рядок[р.lastIndex] || "")) стоп("SyntaxError", "invalid decimal literal", "Ім'я не може починатися з цифри. Або між числом і словом бракує пробілу.");
        с.push({ в: "ч", з: м[1] });
      }
      else if (/^[fF]$/.test(м[2] || "") && /["']/.test(рядок[р.lastIndex] || "")) фр = true;
      else if (м[2] !== undefined) с.push({ в: КЛЮЧОВІ.indexOf(м[2]) !== -1 ? "к" : "і", з: м[2] });
      else if (м[3] !== undefined && фр) { фр = false; с.push({ в: "ф", з: м[3].slice(1, -1) }); }
      else if (м[3] !== undefined) с.push({ в: "р", з: м[3].slice(1, -1).replace(/\\(.)/g, function (_, б) { return б === "n" ? "\n" : б === "t" ? "\t" : б; }) });
      else if (м[4] !== undefined) с.push({ в: "з", з: м[4] });
      else if (м[5] !== undefined) {
        if (м[5] === '"' || м[5] === "'") стоп("SyntaxError", "unterminated string literal", "Лапки відкрито, але не закрито.");
        if (/[«»“”„]/.test(м[5])) стоп("SyntaxError", "invalid character '" + м[5] + "'", "Python розуміє лише прямі лапки: \" або '.");
        if (/[×÷−–—]/.test(м[5])) стоп("SyntaxError", "invalid character '" + м[5] + "'", "Знаки дій у Python: + - * /");
        стоп("SyntaxError", "invalid character '" + м[5] + "'", "Python не знає цього знака.");
      }
    }
    return с;
  }

  /* ---------- Вирази: рядок слів → дерево ---------- */
  function Читач(с) { this.с = с; this.і = 0; }
  Читач.prototype = {
    є: function (з) { const к = this.с[this.і]; return !!к && к.в !== "р" && к.в !== "ф" && к.з === з; },
    їж: function (з) { if (this.є(з)) { this.і++; return true; } return false; },
    треба: function (з) {
      if (this.їж(з)) return;
      if (з === ")") стоп("SyntaxError", "'(' was never closed", "Не вистачає закритої дужки ). Або між значеннями бракує коми чи знака дії.");
      if (з === ":") стоп("SyntaxError", "expected ':'", this.є("=") ? "Для порівняння потрібно два знаки: ==" : "Після умови, else і циклу ставлять двокрапку.");
      стоп("SyntaxError", "invalid syntax", "Бракує знака " + з);
    },
    кінець: function () { return this.і >= this.с.length; },
    вираз: function () {
      if (this.їж("lambda")) { const пар = []; while (!this.є(":")) { const к = this.с[this.і++]; if (!к || к.в !== "і") стоп("SyntaxError", "invalid syntax", "Після lambda — імена через кому, а далі двокрапка."); пар.push({ ім: к.з, з: this.їж("=") ? this.вираз() : null }); this.їж(","); } this.треба(":"); return { о: "lambda", пар: пар, в: this.вираз() }; }
      const а = this.або();
      if (!this.їж("if")) return а;
      const у = this.або();
      if (!this.їж("else")) стоп("SyntaxError", "expected 'else' after 'if' expression", "Коротка умова: одне if умова else інше.");
      return { о: "якщо", у: у, а: а, б: this.вираз() };
    },
    або: function () { let а = this.та(); while (this.їж("or")) а = { о: "or", а: а, б: this.та() }; return а; },
    /* Генератор: вираз for x in список if умова */
    генератор: function (в) {
      const ц = [];
      while (this.їж("for")) {
        const імена = [];
        do { const к = this.с[this.і++]; if (!к || к.в !== "і") стоп("SyntaxError", "invalid syntax", "Після for — ім'я змінної: [x for x in a]"); імена.push(к.з); } while (this.їж(","));
        this.треба("in");
        const к = { імена: імена, де: this.або(), у: [] };
        while (this.їж("if")) к.у.push(this.або());
        ц.push(к);
      }
      return { о: "комп", в: в, ц: ц };
    },
    аргумент: function () { if (this.їж("*")) return { о: "розсип", а: this.вираз() }; const в = this.вираз(); return this.є("for") ? this.генератор(в) : в; },
    та: function () { let а = this.не(); while (this.їж("and")) а = { о: "and", а: а, б: this.не() }; return а; },
    не: function () { return this.їж("not") ? { о: "not", а: this.не() } : this.порівняння(); },
    порівняння: function () {
      const а = this.сума(), ланки = [];
      for (;;) {
        const к = this.с[this.і];
        if (к && к.в === "з" && /^(==|!=|<|>|<=|>=)$/.test(к.з)) { this.і++; ланки.push([к.з, this.сума()]); }
        else if (this.є("in")) { this.і++; ланки.push(["in", this.сума()]); }
        else if (this.є("not") && (this.с[this.і + 1] || {}).з === "in") { this.і += 2; ланки.push(["not in", this.сума()]); }
        else if (this.їж("is")) ланки.push([this.їж("not") ? "!=" : "==", this.сума()]);
        else break;
      }
      return ланки.length ? { о: "cmp", а: а, л: ланки } : а;
    },
    сума: function () { let а = this.добуток(); for (;;) { const к = this.с[this.і]; if (к && к.в === "з" && (к.з === "+" || к.з === "-")) { this.і++; а = { о: к.з, а: а, б: this.добуток() }; } else return а; } },
    добуток: function () { let а = this.знак(); for (;;) { const к = this.с[this.і]; if (к && к.в === "з" && /^(\*|\/|\/\/|%)$/.test(к.з)) { this.і++; а = { о: к.з, а: а, б: this.знак() }; } else return а; } },
    знак: function () { if (this.їж("-")) return { о: "neg", а: this.знак() }; if (this.їж("+")) return this.знак(); return this.степінь(); },
    степінь: function () { const а = this.хвіст(); return this.їж("**") ? { о: "**", а: а, б: this.знак() } : а; },
    хвіст: function () {
      let а = this.атом();
      for (;;) {
        if (this.їж("(")) {
          const арг = [], імен = {};
          while (!this.є(")")) {
            const к = this.с[this.і], н = this.с[this.і + 1];
            if (к && к.в === "і" && н && н.в === "з" && н.з === "=") { this.і += 2; імен[к.з] = this.вираз(); } else арг.push(this.аргумент());
            if (!this.їж(",")) break;
          }
          this.треба(")");
          а = { о: "call", ф: а, арг: арг, імен: імен };
        } else if (this.їж(".")) {
          const к = this.с[this.і++];
          if (!к || к.в !== "і") стоп("SyntaxError", "invalid syntax", "Після крапки має бути назва команди.");
          а = { о: "attr", а: а, ім: к.з };
        } else if (this.їж("[")) {
          const м = [null, null, null];
          let n = 0;
          if (this.є("]")) стоп("SyntaxError", "invalid syntax", "У [ ] потрібен номер елемента.");
          while (!this.є("]") && !this.кінець()) { if (this.їж(":")) { if (++n > 2) break; } else if (м[n]) break; else м[n] = this.вираз(); }
          this.треба("]");
          а = n ? { о: "зріз", а: а, м: м } : { о: "idx", а: а, б: м[0] };
        }
        else return а;
      }
    },
    атом: function () {
      const к = this.с[this.і++];
      if (!к) стоп("SyntaxError", "invalid syntax", "Рядок обірвано: після знака дії чогось бракує.");
      if (к.в === "ч") return { о: "знач", з: /\./.test(к.з) ? new Д(parseFloat(к.з)) : Number(к.з) };
      if (к.в === "р") { let з = к.з; while (this.с[this.і] && this.с[this.і].в === "р") з += this.с[this.і++].з; return { о: "знач", з: з }; }
      if (к.в === "ф") {
        const ч = [], р = /\{\{|\}\}|\{([^{}:]*)(?::([^{}]*))?\}|([^{}]+)|([{}])/g;
        let м;
        while ((м = р.exec(к.з))) {
          if (м[4]) стоп("SyntaxError", "f-string: expecting '}'", "У f-рядку фігурну дужку відкрито, але не закрито.");
          if (м[1] === undefined) { ч.push((м[3] || м[0][0]).replace(/\\n/g, "\n")); continue; }
          const ч2 = new Читач(слова(м[1]));
          ч.push({ в: ч2.вираз(), ф: м[2] || "" });
        }
        return { о: "фр", ч: ч };
      }
      if (к.в === "і") return { о: "ім", ім: к.з };
      if (к.з === "True" || к.з === "False") return { о: "знач", з: к.з === "True" };
      if (к.з === "None") return { о: "знач", з: null };
      if (к.з === "(") {
        if (this.їж(")")) return { о: "кортеж", м: [] };
        const а = this.вираз();
        if (!this.є(",")) { this.треба(")"); return а; }
        const м = [а];
        while (this.їж(",") && !this.є(")")) м.push(this.вираз());
        this.треба(")");
        return { о: "кортеж", м: м };
      }
      if (к.з === "[") { const м = []; while (!this.є("]")) { м.push(this.вираз()); if (м.length === 1 && this.є("for")) { const г = this.генератор(м[0]); this.треба("]"); return г; } if (!this.їж(",")) break; } this.треба("]"); return { о: "список", м: м }; }
      стоп("SyntaxError", "invalid syntax", к.з === "=" ? "Для порівняння потрібно два знаки: ==" : "Python не очікував тут «" + к.з + "».");
    }
  };

  /* ---------- Програма: рядки → блоки ---------- */
  function розбір(код) {
    const рядки = [];
    let глиб = 0, у = null;   // незакриті дужки: команда триває в наступному рядку
    код.replace(/\r/g, "").replace(/\t/g, "    ").split("\n").forEach(function (т, і) {
      try {
        const с = слова(т);
        if (!с.length) return;
        с.forEach(function (к) { if (к.в === "з") глиб += /[(\[]/.test(к.з) ? 1 : /[)\]]/.test(к.з) ? -1 : 0; });
        if (у) у.с = у.с.concat(с); else рядки.push(у = { н: і + 1, в: т.match(/^\s*/)[0].length, с: с });
        if (глиб <= 0) { глиб = 0; у = null; }
      } catch (п) { п.рядок = і + 1; throw п; }
    });
    let поз = 0;
    function прості(ч, н) {   // команди в одному рядку через ;
      const с = [];
      while (!ч.кінець()) {
        с.push(проста(ч, н));
        if (!ч.кінець() && !ч.їж(";")) {
          const к = ч.с[ч.і], перед = ч.с[ч.і - 1];
          if (ч.і === 1 && перед.з === "print") стоп("SyntaxError", "Missing parentheses in call to 'print'. Did you mean print(...)?", "Після print потрібні дужки.");
          стоп("SyntaxError", "invalid syntax", к.з === "=" ? "Ліворуч від = має бути ім'я змінної." : к.з === ")" ? "Зайва дужка )." : "Python не очікував тут «" + к.з + "».");
        }
      }
      return с;
    }
    function проста(ч, н) {
      const к = ч.с[ч.і];
      if (к.в === "к") {
        if (/^(break|continue|pass)$/.test(к.з)) { ч.і++; return { к: к.з, н: н }; }
        if (к.з === "import") { ч.і++; const м = Object.assign({}, ч.с[ч.і++]); if (ч.їж(".")) м.з += "." + (ч.с[ч.і++] || {}).з; let як = м.з; if (ч.їж("as")) як = (ч.с[ч.і++] || {}).з; return { к: "import", м: м && м.з, як: як, н: н }; }
        if (к.з === "from") { ч.і++; const м = Object.assign({}, ч.с[ч.і++]); if (ч.їж(".")) м.з += "." + (ч.с[ч.і++] || {}).з; ч.треба("import"); const імена = []; while (!ч.кінець()) { імена.push(ч.с[ч.і++].з); ч.їж(","); } return { к: "from", м: м && м.з, імена: імена, н: н }; }
        if (к.з === "return") { ч.і++; return { к: "return", в: ч.кінець() || ч.є(";") ? null : ч.вираз(), н: н }; }
        if (к.з === "global") { ч.і++; const імена = []; do { const і = ч.с[ч.і++]; if (!і || і.в !== "і") стоп("SyntaxError", "invalid syntax", "Після global пишуть імена змінних через кому."); імена.push(і.з); } while (ч.їж(",")); if (ч.є("=")) стоп("SyntaxError", "invalid syntax", "global і присвоювання — два різні рядки."); return { к: "global", імена: імена, н: н }; }
        if (к.з === "del") { ч.і++; const ц = [ч.вираз()]; while (ч.їж(",")) ц.push(ч.вираз()); ц.forEach(function (x) { if (!/^(ім|idx|зріз)$/.test(x.о)) стоп("SyntaxError", "cannot delete expression", "Пиши так: del a[0]"); }); return { к: "del", ц: ц, н: н }; }
        if (к.з === "except") стоп("SyntaxError", "invalid syntax", "except стоїть без свого try. Перевір відступи.");
        if (/^(class|finally)$/.test(к.з)) стоп("SyntaxError", к.з, "Команди " + к.з + " цей маленький Python ще не знає.");
        if (к.з === "else" || к.з === "elif") стоп("SyntaxError", "invalid syntax", к.з + " стоїть без свого if. Перевір відступи.");
      }
      const цілі = [ч.вираз()];
      while (ч.їж(",")) цілі.push(ч.вираз());
      const з = ч.с[ч.і];
      if (з && з.в === "з" && /^(\+|-|\*|\/|%|\*\*|\/\/)=$/.test(з.з)) { ч.і++; return { к: "=", ц: цілі, в: [{ о: з.з.slice(0, -1), а: цілі[0], б: ч.вираз() }], н: н }; }
      if (ч.їж("=")) {
        цілі.forEach(function (ц) { if (ц.о !== "ім" && ц.о !== "idx") стоп("SyntaxError", "cannot assign to expression", "Ліворуч від = має бути ім'я змінної."); });
        const в = [ч.вираз()];
        while (ч.їж(",")) в.push(ч.вираз());
        if (ч.їж("=")) стоп("SyntaxError", "invalid syntax", "Один рядок — одне присвоювання.");
        if (в.length !== цілі.length && !(в.length === 1 && цілі.length > 1)) стоп("ValueError", "not enough values to unpack", "Ліворуч і праворуч від = має бути порівну значень.");
        return { к: "=", ц: цілі, в: в, н: н };
      }
      if (цілі.length > 1) стоп("SyntaxError", "invalid syntax", "Кілька значень через кому пишуть у дужках команди.");
      return { к: "expr", в: цілі[0], н: н };
    }
    function тіло(ч, відступ, н) {
      ч.треба(":");
      if (!ч.кінець()) return прості(ч, н);
      if (поз >= рядки.length || рядки[поз].в <= відступ) { const п = new П("IndentationError", "expected an indented block", "Після двокрапки наступний рядок починають із відступу: клавіша Tab."); п.рядок = поз < рядки.length ? рядки[поз].н : н; throw п; }
      return блок(рядки[поз].в);
    }
    function блок(відступ) {
      const с = [];
      while (поз < рядки.length) {
        const р = рядки[поз];
        if (р.в < відступ) break;
        try {
          if (р.в > відступ) стоп("IndentationError", "unexpected indent", "Зайвий відступ на початку рядка.");
          поз++;
          const ч = new Читач(р.с), п = р.с[0];
          if (п.в === "к" && п.з === "if") {
            ч.і++;
            const гілки = [{ у: ч.вираз(), т: null, н: р.н }];
            гілки[0].т = тіло(ч, відступ, р.н);
            while (поз < рядки.length && рядки[поз].в === відступ && /^(elif|else)$/.test(рядки[поз].с[0].з) && рядки[поз].с[0].в === "к") {
              const р2 = рядки[поз++], ч2 = new Читач(р2.с);
              ч2.і++;
              try {
                if (р2.с[0].з === "else" && ч2.с[1] && ч2.с[1].з !== ":") стоп("SyntaxError", "expected ':'", "Після else умови не пишуть, лише двокрапку. Для ще однієї умови є elif.");
                const у = р2.с[0].з === "elif" ? ч2.вираз() : null;
                гілки.push({ у: у, т: тіло(ч2, відступ, р2.н), н: р2.н });
              } catch (п2) { if (п2 instanceof П && !п2.рядок) п2.рядок = р2.н; throw п2; }
              if (р2.с[0].з === "else") break;
            }
            с.push({ к: "if", г: гілки, н: р.н });
          } else if (п.в === "к" && п.з === "while") { ч.і++; const у = ч.вираз(); с.push({ к: "while", у: у, т: тіло(ч, відступ, р.н), н: р.н }); }
          else if (п.в === "к" && п.з === "for") {
            ч.і++;
            const зм = ч.с[ч.і++], ще = [];
            if (!зм || зм.в !== "і") стоп("SyntaxError", "invalid syntax", "Після for пишуть ім'я лічильника: for i in range(4):");
            while (ч.їж(",")) ще.push((ч.с[ч.і++] || {}).з);
            ч.треба("in");
            const в = ч.вираз();
            с.push({ к: "for", зм: зм.з, ще: ще, в: в, т: тіло(ч, відступ, р.н), н: р.н });
          } else if (п.в === "к" && п.з === "def") {
            ч.і++;
            const ім = ч.с[ч.і++], пар = [];
            if (!ім || ім.в !== "і") стоп("SyntaxError", "invalid syntax", "Після def пишуть назву функції: def hello():");
            if (!ч.їж("(")) стоп("SyntaxError", "expected '('", "Після назви функції потрібні дужки: def " + ім.з + "():");
            while (!ч.є(")")) { const к = ч.с[ч.і++]; if (!к || к.в !== "і") стоп("SyntaxError", "invalid syntax", "У дужках після def — імена параметрів через кому."); пар.push({ ім: к.з, з: ч.їж("=") ? ч.вираз() : null }); if (!ч.їж(",")) break; }
            ч.треба(")");
            const т = тіло(ч, відступ, р.н);
            с.push({ к: "def", ім: ім.з, пар: пар, т: т, свої: свої(т, пар), н: р.н });
          } else if (п.в === "к" && п.з === "try") {
            ч.і++;
            const к = { к: "try", т: тіло(ч, відступ, р.н), е: [], ф: null, н: р.н };
            while (поз < рядки.length && рядки[поз].в === відступ && рядки[поз].с[0].в === "к" && /^(except|finally|else)$/.test(рядки[поз].с[0].з)) {
              const р2 = рядки[поз++], ч2 = new Читач(р2.с), типи = [];
              ч2.і++;
              try {
                if (р2.с[0].з === "finally") { к.ф = тіло(ч2, відступ, р2.н); break; }
                if (р2.с[0].з === "else") { к.т = к.т.concat(тіло(ч2, відступ, р2.н)); continue; }
                while (!ч2.кінець() && !ч2.є(":") && !ч2.є("as")) { const з = ч2.с[ч2.і++]; if (з.в === "і") типи.push(з.з); }
                const як = ч2.їж("as") ? (ч2.с[ч2.і++] || {}).з : null;
                к.е.push({ типи: типи, як: як, т: тіло(ч2, відступ, р2.н) });
              } catch (п2) { if (п2 instanceof П && !п2.рядок) п2.рядок = р2.н; throw п2; }
            }
            if (!к.е.length && !к.ф) стоп("SyntaxError", "expected 'except' or 'finally' block", "Після try має бути except — що робити, якщо сталася помилка.");
            с.push(к);
          } else прості(ч, р.н).forEach(function (к) { с.push(к); });
        } catch (п) { if (п instanceof П && !п.рядок) п.рядок = р.н; throw п; }
      }
      if (поз < рядки.length && рядки[поз].в < відступ && !глибини.some(function (г) { return г === рядки[поз].в; })) { const п = new П("IndentationError", "unindent does not match any outer indentation level", "Відступи не збігаються. Вирівняй рядки."); п.рядок = рядки[поз].н; throw п; }
      return с;
    }
    const глибини = рядки.map(function (р) { return р.в; }).filter(function (в, і, м) { return м.indexOf(в) === і; });
    const в0 = рядки.length ? рядки[0].в : 0;
    if (в0) { const п = new П("IndentationError", "unexpected indent", "Перший рядок починають без відступу."); п.рядок = рядки[0].н; throw п; }
    return блок(0);
  }

  /* Які змінні функція створює сама (решта — глобальні) */
  function свої(т, пар) {
    const м = {}, глоб = {};
    пар.forEach(function (п) { м[п.ім] = true; });
    (function йди(б) {
      (б || []).forEach(function (к) {
        if (к.к === "=") к.ц.forEach(function (ц) { if (ц.о === "ім") м[ц.ім] = true; });
        else if (к.к === "global") к.імена.forEach(function (і) { глоб[і] = true; });
        else if (к.к === "for") { м[к.зм] = true; к.ще.forEach(function (і) { м[і] = true; }); йди(к.т); }
        else if (к.к === "while") йди(к.т);
        else if (к.к === "if") к.г.forEach(function (г) { йди(г.т); });
        else if (к.к === "try") { йди(к.т); йди(к.ф); к.е.forEach(function (е) { if (е.як) м[е.як] = true; йди(е.т); }); }
        else if (к.к === "def") м[к.ім] = true;
        else if (к.к === "import") м[к.як] = true;
      });
    })(т);
    Object.keys(глоб).forEach(function (і) { delete м[і]; });
    return м;
  }

  /* ---------- Значення ---------- */
  function число(а) { return typeof а === "number" || а instanceof Д || typeof а === "boolean"; }
  function v(а) { return а instanceof Д ? а.v : Number(а); }
  function тип(а) { return а === null ? "NoneType" : typeof а === "boolean" ? "bool" : typeof а === "number" ? "int" : а instanceof Д ? "float" : typeof а === "string" ? "str" : Array.isArray(а) ? (а.кортеж ? "tuple" : "list") : а.фун ? "function" : а.тип ? а.тип : а.діапазон ? "range" : "module"; }
  function дріб(ч) { if (!isFinite(ч)) return ч > 0 ? "inf" : ч < 0 ? "-inf" : "nan"; const а = Math.abs(ч); if (а >= 1e16 || а && а < 1e-4) return String(ч.toExponential()).replace(/e([+-])(\d)$/, "e$10$2"); const т = String(ч); return т.indexOf(".") === -1 ? т + ".0" : т; }
  function рядком(а, всередині) {
    if (а === null) return "None";
    if (а instanceof Д) return дріб(а.v);
    if (typeof а === "boolean") return а ? "True" : "False";
    if (typeof а === "string") return всередині ? "'" + а + "'" : а;
    if (а.кортеж) return "(" + а.map(function (x) { return рядком(x, true); }).join(", ") + (а.length === 1 ? ",)" : ")");
    if (Array.isArray(а)) return "[" + а.map(function (x) { return рядком(x, true); }).join(", ") + "]";
    if (а.діапазон) return "range(" + а.діапазон.slice(0, 2).join(", ") + (а.діапазон[2] === 1 ? "" : ", " + а.діапазон[2]) + ")";
    if (а.фун) return "<function " + (а.ім || "<lambda>") + ">";
    if (а.тип) return "<" + а.тип + ">";
    return String(а);
  }
  function істина(а) { return а instanceof Д ? а.v !== 0 : Array.isArray(а) ? а.length > 0 : !!а; }
  function рівні(а, б) { return число(а) && число(б) ? v(а) === v(б) : Array.isArray(а) && Array.isArray(б) ? рядком(а) === рядком(б) : а === б; }
  function рахуй(о, а, б) {
    if (о === "+" && typeof а === "string" && typeof б === "string") return а + б;
    if (о === "+" && Array.isArray(а) && Array.isArray(б)) return а.concat(б);
    if (о === "*" && (Array.isArray(а) && typeof б === "number" || Array.isArray(б) && typeof а === "number")) { const м = Array.isArray(а) ? а : б, n = Math.max(0, typeof а === "number" ? а : б); if (м.length * n > 20000) стоп("MemoryError", "", "Надто довгий список."); let р = []; for (let і = 0; і < n; і++) р = р.concat(м); return р; }
    if (о === "*" && (typeof а === "string" && typeof б === "number" || typeof б === "string" && typeof а === "number")) { const т = typeof а === "string" ? а : б, n = Math.max(0, typeof а === "number" ? а : б); if (т.length * n > 20000) стоп("MemoryError", "", "Надто довгий рядок."); return т.repeat(n); }
    if (!число(а) || !число(б)) {
      if (о === "+" && (typeof а === "string" || typeof б === "string")) стоп("TypeError", 'can only concatenate str (not "' + тип(typeof а === "string" ? б : а) + '") to str', "Текст і число не склеюються. Перетвори: str(число) або int(текст).");
      стоп("TypeError", "unsupported operand type(s) for " + о + ": '" + тип(а) + "' and '" + тип(б) + "'", "Ця дія не працює з такими типами" + (typeof а === "string" || typeof б === "string" ? ". input() дає текст — додай int()." : "."));
    }
    const x = v(а), y = v(б), ф = а instanceof Д || б instanceof Д;
    let р;
    if ((о === "/" || о === "//" || о === "%") && y === 0) стоп("ZeroDivisionError", "division by zero", "На нуль ділити не можна.");
    if (о === "+") р = x + y; else if (о === "-") р = x - y; else if (о === "*") р = x * y; else if (о === "/") return new Д(x / y);
    else if (о === "//") р = Math.floor(x / y); else if (о === "%") { р = x % y; if (р && (р < 0) !== (y < 0)) р += y; }
    else { р = Math.pow(x, y); if (y < 0) return new Д(р); }
    return ф ? new Д(р) : р;
  }
  function схоже(ім, список) {   // чи відрізняється назва на одну-дві літери
    function далеко(а, б) { const д = []; for (let i = 0; i <= а.length; i++) { д[i] = [i]; for (let j = 1; j <= б.length; j++) д[i][j] = i ? Math.min(д[i - 1][j] + 1, д[i][j - 1] + 1, д[i - 1][j - 1] + (а[i - 1] === б[j - 1] ? 0 : 1)) : j; } return д[а.length][б.length]; }
    return список.filter(function (с) { return с.length > 2 && далеко(ім.toLowerCase(), с.toLowerCase()) <= (с.length > 4 ? 2 : 1); })[0];
  }

  /* ---------- Виконання ---------- */
  function запуск(код, о) {
    о = о || {};
    const зм = {}, ввід = (о.ввід || []).slice(), слід = [];
    let вивід = "", кроки = 0, рядок = 0, зерно = о.зерно || 7, торкались = false;
    let лок = null, глибина = 0;   // лок — змінні функції, що зараз виконується
    const ч = { x: 0, y: 0, кут: 0, перо: true, w: 1, к: "black", ф: "black", видно: true, залив: null };
    function випадок() { зерно = (зерно * 16807) % 2147483647; return зерно / 2147483647; }

    /* Черепашка */
    function рухай(x, y) { if (ч.перо) слід.push({ т: "лінія", а: [ч.x, ч.y], б: [x, y], к: ч.к, w: ч.w }); ч.x = x; ч.y = y; if (ч.залив) ч.залив.push([x, y]); }
    function вперед(n) { const р = ч.кут * Math.PI / 180; рухай(ч.x + Math.cos(р) * n, ч.y + Math.sin(р) * n); }
    function колір(к) { if (typeof к !== "string") стоп("TurtleGraphicsError", "bad color", "Колір пишуть у лапках: \"red\"."); if (window.CSS && CSS.supports && !CSS.supports("color", к)) стоп("TurtleGraphicsError", "bad color string: " + к, "Такого кольору немає. Пиши англійською: red, blue, green, orange."); return к; }
    function ч1(а, що) { if (!число(а)) стоп("TypeError", "bad argument", а === undefined ? "Команді " + що + " потрібне число в дужках." : "Команді " + що + " потрібне число, а не текст."); return v(а); }
    const Т = {
      forward: function (n) { вперед(ч1(n, "forward")); }, backward: function (n) { вперед(-ч1(n, "backward")); },
      left: function (n) { ч.кут += ч1(n, "left"); }, right: function (n) { ч.кут -= ч1(n, "right"); },
      goto: function (x, y) { рухай(ч1(x, "goto"), ч1(y, "goto")); }, setx: function (x) { рухай(ч1(x, "setx"), ч.y); }, sety: function (y) { рухай(ч.x, ч1(y, "sety")); },
      setheading: function (n) { ч.кут = ч1(n, "setheading"); }, home: function () { рухай(0, 0); ч.кут = 0; },
      up: function () { ч.перо = false; }, down: function () { ч.перо = true; },
      width: function (n) { ч.w = Math.max(.5, ч1(n, "width")); }, color: function (к, ф) { ч.к = колір(к); ч.ф = ф === undefined ? ч.к : колір(ф); }, pencolor: function (к) { ч.к = колір(к); }, fillcolor: function (к) { ч.ф = колір(к); },
      begin_fill: function () { ч.залив = [[ч.x, ч.y]]; }, end_fill: function () { if (ч.залив) слід.push({ т: "заливка", м: ч.залив, к: ч.ф }); ч.залив = null; },
      circle: function (r, a) {
        r = ч1(r, "circle"); a = a === undefined ? 360 : ч1(a, "circle");
        const n = Math.max(4, Math.min(72, Math.ceil(Math.abs(a) / 6))), м = [[ч.x, ч.y]], р0 = ч.кут * Math.PI / 180, cx = ч.x - Math.sin(р0) * r, cy = ч.y + Math.cos(р0) * r, з = r < 0 ? -1 : 1;
        for (let і = 1; і <= n; і++) { const р = р0 + з * a * і / n * Math.PI / 180; м.push([cx + Math.sin(р) * r, cy - Math.cos(р) * r]); }
        if (ч.перо) слід.push({ т: "коло", м: м, к: ч.к, w: ч.w });
        if (ч.залив) м.forEach(function (p) { ч.залив.push(p); });
        ч.x = м[n][0]; ч.y = м[n][1]; ч.кут += з * a;
      },
      dot: function (r, к) { слід.push({ т: "крапка", x: ч.x, y: ч.y, r: r === undefined ? 5 : ч1(r, "dot") / 2, к: к === undefined ? ч.к : колір(к) }); },
      write: function (т) { слід.push({ т: "напис", x: ч.x, y: ч.y, що: рядком(т === undefined ? "" : т), к: ч.к }); },
      reset: function () { слід.length = 0; Object.assign(ч, { x: 0, y: 0, кут: 0, перо: true, w: 1, к: "black", ф: "black", видно: true, залив: null }); },
      clear: function () { слід.length = 0; }, hideturtle: function () { ч.видно = false; }, showturtle: function () { ч.видно = true; },
      xcor: function () { return new Д(ч.x); }, ycor: function () { return new Д(ч.y); }, Turtle: function () { return МОДУЛІ.turtle; }
    };
    [["fd", "forward"], ["bk", "backward"], ["back", "backward"], ["lt", "left"], ["rt", "right"], ["setpos", "goto"], ["setposition", "goto"], ["seth", "setheading"], ["penup", "up"], ["pu", "up"], ["pendown", "down"], ["pd", "down"], ["pensize", "width"], ["ht", "hideturtle"], ["st", "showturtle"]].forEach(function (п) { Т[п[0]] = Т[п[1]]; });
    ["shape", "speed", "done", "mainloop", "exitonclick", "title", "bgcolor", "setup", "tracer", "update", "shapesize", "Screen"].forEach(function (н) { Т[н] = function () { return null; }; });
    const МОДУЛІ = {
      turtle: { модуль: "turtle", м: Т },
      random: { модуль: "random", м: { randint: function (а, б) { return ч1(а, "randint") + Math.floor(випадок() * (ч1(б, "randint") - v(а) + 1)); }, choice: function (м) { return м[Math.floor(випадок() * м.length)]; }, random: function () { return new Д(випадок()); }, shuffle: function (м) { for (let і = м.length - 1; і > 0; і--) { const j = Math.floor(випадок() * (і + 1)), т = м[і]; м[і] = м[j]; м[j] = т; } return null; }, sample: function (м, n) { const к = ітеруй(м).slice(); if (n > к.length) стоп("ValueError", "Sample larger than population", "У списку немає стільки елементів."); for (let і = к.length - 1; і > 0; і--) { const j = Math.floor(випадок() * (і + 1)), т = к[і]; к[і] = к[j]; к[j] = т; } return к.slice(0, n); } } },
      math: { модуль: "math", м: { pi: new Д(Math.PI), sqrt: function (а) { return new Д(Math.sqrt(ч1(а, "sqrt"))); }, floor: function (а) { return Math.floor(v(а)); }, ceil: function (а) { return Math.ceil(v(а)); }, sin: function (а) { return new Д(Math.sin(v(а))); }, cos: function (а) { return new Д(Math.cos(v(а))); } } }
    };

    const ткінтер = window.ТКІНТЕР ? window.ТКІНТЕР.модуль({ рядком: рядком, число: число, v: v, тип: тип, істина: істина, стоп: стоп, схоже: схоже, Д: Д, виклич: function (ф, арг) { return виклич(ф, арг, {}); } }) : null;
    if (ткінтер) { МОДУЛІ.tkinter = { модуль: "tkinter", м: ткінтер.м }; МОДУЛІ["tkinter.messagebox"] = ткінтер.м.messagebox; }

    /* Вбудовані команди */
    function числа(м, н) { const с = м.length === 1 && Array.isArray(м[0]) ? м[0] : м; if (!с.length) стоп("TypeError", н + " expected at least 1 argument", "У дужках потрібні числа."); return с; }
    function край(н, з) { return function () { const с = числа(Array.from(arguments), н); return с.reduce(function (а, б) { if (тип(а) === "str" !== (тип(б) === "str")) стоп("TypeError", "'<' not supported between instances of 'str' and 'int'", "Не можна порівняти текст із числом."); const x = typeof а === "string" ? а : v(а), y = typeof б === "string" ? б : v(б); return (з > 0 ? y > x : y < x) ? б : а; }); }; }
    const Ф = {
      int: function (а) {
        if (а === undefined) return 0;
        if (typeof а === "string") { if (!/^\s*[+-]?\d+\s*$/.test(а)) стоп("ValueError", "invalid literal for int() with base 10: '" + а + "'", /^\s*[+-]?\d*[.,]\d+\s*$/.test(а) ? "Це дріб, а int() бере лише цілі. Спробуй float()." : "Це не ціле число."); return parseInt(а, 10); }
        return Math.trunc(ч1(а, "int"));
      },
      float: function (а) { if (typeof а === "string") { if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/.test(а)) стоп("ValueError", "could not convert string to float: '" + а + "'", /,/.test(а) ? "У дробах Python потрібна крапка, а не кома." : "Це не число."); return new Д(parseFloat(а)); } return new Д(ч1(а, "float")); },
      enumerate: function (м) { return ітеруй(м).map(function (x, і) { const к = [і, x]; к.кортеж = true; return к; }); },
      list: function (м) { return м === undefined ? [] : ітеруй(м).slice(); },
      sorted: function (м) { return упорядкуй(ітеруй(м).slice(), this); },
      reversed: function (м) { return ітеруй(м).slice().reverse(); },
      map: function (ф, м) { if (м === undefined) стоп("TypeError", "map() must have at least two arguments.", "map(int, список): що робити і з чим."); return ітеруй(м).map(function (x) { return виклич(ф, [x], {}); }); },
      zip: function () { const м = Array.from(arguments, ітеруй), р = []; for (let і = 0; м.length && м.every(function (x) { return і < x.length; }); і++) { const к = м.map(function (x) { return x[і]; }); к.кортеж = true; р.push(к); } return р; },
      tuple: function (м) { const к = м === undefined ? [] : ітеруй(м).slice(); к.кортеж = true; return к; },
      bool: function (а) { return істина(а === undefined ? null : а); },
      ord: function (а) { if (typeof а !== "string" || Array.from(а).length !== 1) стоп("TypeError", "ord() expected a character", "ord() бере рівно один символ."); return а.codePointAt(0); },
      chr: function (а) { return String.fromCodePoint(ч1(а, "chr")); },
      any: function (м) { return ітеруй(м).some(істина); }, all: function (м) { return ітеруй(м).every(істина); },
      str: function (а) { return а === undefined ? "" : рядком(а); },
      round: function (а, n) {
        const x = ч1(а, "round");
        if (n === undefined) { const н = Math.floor(x), р = x - н; return р < .5 ? н : р > .5 ? н + 1 : н % 2 ? н + 1 : н; }
        return typeof а === "number" ? а : new Д(Number(x.toFixed(v(n))));
      },
      abs: function (а) { const x = Math.abs(ч1(а, "abs")); return а instanceof Д ? new Д(x) : x; },
      max: край("max", 1), min: край("min", -1),
      sum: function (м) { return ітеруй(м).reduce(function (а, б) { return рахуй("+", а, б); }, 0); },
      len: function (а) { if (typeof а !== "string" && !Array.isArray(а)) стоп("TypeError", "object of type '" + тип(а) + "' has no len()", "Довжина є в рядка чи списку, а не в числа."); return а.length; },
      type: function (а) { return "<class '" + тип(а) + "'>"; },
      range: function () { const м = Array.from(arguments); м.forEach(function (а) { if (typeof а !== "number") стоп("TypeError", "'" + тип(а) + "' object cannot be interpreted as an integer", "У range() потрібні цілі числа" + (typeof а === "string" ? ". input() дає текст — додай int()." : ".")); }); if (!м.length) стоп("TypeError", "range expected at least 1 argument", "Скільки разів повторити? Наприклад, range(4)."); const р = м.length === 1 ? [0, м[0], 1] : [м[0], м[1], м[2] === undefined ? 1 : м[2]]; if (!р[2]) стоп("ValueError", "range() arg 3 must not be zero", "Крок не може бути нулем."); return { діапазон: р }; },
      input: function (п) { const підказка = п === undefined ? "" : рядком(п); друк(підказка); if (!ввід.length) throw { чекає: підказка }; const з = ввід.shift(); друк(з + "\n"); return з; }
    };
    function упорядкуй(м, імен) {   // sort і sorted: key, reverse
      const ключ = імен && імен.key, назад = !!(імен && істина(імен.reverse === undefined ? false : імен.reverse));
      const п = м.map(function (x) { return { x: x, к: ключ ? виклич(ключ, [x], {}) : x }; });
      function порівняй(а, б) {
        if (Array.isArray(а) && Array.isArray(б)) { for (let і = 0; і < Math.min(а.length, б.length); і++) { const р = порівняй(а[і], б[і]); if (р) return р; } return а.length - б.length; }
        if (число(а) && число(б)) return v(а) - v(б);
        if (typeof а === "string" && typeof б === "string") return а < б ? -1 : а > б ? 1 : 0;
        стоп("TypeError", "'<' not supported between instances of '" + тип(а) + "' and '" + тип(б) + "'", "У списку і числа, і тексти — порівняти їх не можна.");
      }
      п.sort(function (а, б) { return назад ? порівняй(б.к, а.к) : порівняй(а.к, б.к); });
      п.forEach(function (x, і) { м[і] = x.x; });
      return м;
    }
    function друк(т) { вивід += т; if (вивід.length > 12000) стоп("OutputError", "", "Забагато виведення. Перевір, чи цикл колись закінчиться."); }
    function ітеруй(а) {
      if (а && а.діапазон) { const р = а.діапазон, м = []; for (let і = р[0]; р[2] > 0 ? і < р[1] : і > р[1]; і += р[2]) { м.push(і); if (м.length > МЕЖА) break; } return м; }
      if (typeof а === "string") return Array.from(а);
      if (Array.isArray(а)) return а;
      стоп("TypeError", "'" + тип(а) + "' object is not iterable", "Після in потрібен діапазон: range(" + (число(а) ? рядком(а) : "4") + ").");
    }
    function крок() { if (++кроки > МЕЖА) стоп("KeyboardInterrupt", "", "Програма крутиться без кінця. Перевір умову циклу."); }

    function знач(е) {
      switch (е.о) {
        case "знач": return е.з;
        case "ім":
          if (лок && лок.свої[е.ім]) {
            if (Object.prototype.hasOwnProperty.call(лок.зм, е.ім)) return лок.зм[е.ім];
            стоп("UnboundLocalError", "cannot access local variable '" + е.ім + "' where it is not associated with a value", Object.prototype.hasOwnProperty.call(зм, е.ім) ? "Функція змінює глобальну змінну без дозволу. Додай на її початку: global " + е.ім : "Змінна " + е.ім + " у функції ще не має значення.");
          }
          if (лок && лок.зовні && Object.prototype.hasOwnProperty.call(лок.зовні, е.ім)) return лок.зовні[е.ім];
          if (Object.prototype.hasOwnProperty.call(зм, е.ім)) return зм[е.ім];
          if (е.ім === "print" || Ф[е.ім]) return { функція: е.ім };
          { const с = схоже(е.ім, КОМАНДИ.concat(Object.keys(зм))); стоп("NameError", "name '" + е.ім + "' is not defined", с ? "Описка? Можливо, це " + с + "." : МОДУЛІ[е.ім] ? "Спершу підключи модуль: import " + е.ім : "Змінна " + е.ім + " ще не має значення. Якщо це текст — візьми його в лапки."); }
          break;
        case "кортеж": { const м = е.м.map(знач); м.кортеж = true; return м; }
        case "lambda": return { фун: е, пар: е.пар.map(function (п) { return { ім: п.ім, з: п.з ? знач(п.з) : undefined }; }), свої: свої([], е.пар), зовні: лок && Object.assign({}, лок.зовні, лок.зм) };
        case "фр": return е.ч.map(function (ч0) {
          if (typeof ч0 === "string") return ч0;
          const а = знач(ч0.в), ф = ч0.ф.match(/^\.(\d+)f$/);
          return ф && число(а) ? v(а).toFixed(+ф[1]) : рядком(а);
        }).join("");
        case "список": return е.м.map(знач);
        case "якщо": return істина(знач(е.у)) ? знач(е.а) : знач(е.б);
        case "комп": {
          const був = лок, р = [];
          лок = { зм: Object.assign({}, був && був.зм), свої: Object.assign({}, був && був.свої), зовні: був && був.зовні };
          try {
            (function йди(j) {
              if (j === е.ц.length) { крок(); р.push(знач(е.в)); return; }
              const ц = е.ц[j];
              ітеруй(знач(ц.де)).forEach(function (x) {
                ц.імена.forEach(function (ім, q) { лок.свої[ім] = true; лок.зм[ім] = ц.імена.length > 1 ? x[q] : x; });
                if (ц.у.every(function (у) { return істина(знач(у)); })) йди(j + 1);
              });
            })(0);
          } finally { лок = був; }
          return р;
        }
        case "зріз": {
          const а = знач(е.а);
          if (typeof а !== "string" && !Array.isArray(а)) стоп("TypeError", "'" + тип(а) + "' object is not subscriptable", "Зріз [ : ] буває лише в рядка чи списку.");
          const p = е.м.map(function (x) { if (!x) return null; const з = знач(x); if (з !== null && typeof з !== "number") стоп("TypeError", "slice indices must be integers", "У зрізі потрібні цілі числа."); return з; });
          const к = p[2] === null ? 1 : p[2], n = а.length, р = [];
          if (!к) стоп("ValueError", "slice step cannot be zero", "Крок зрізу не може бути нулем.");
          function межа(x, інакше) { if (x === null) return інакше; if (x < 0) x += n; return к > 0 ? Math.max(0, Math.min(n, x)) : Math.max(-1, Math.min(n - 1, x)); }
          for (let і = межа(p[0], к > 0 ? 0 : n - 1), до = межа(p[1], к > 0 ? n : -1); к > 0 ? і < до : і > до; і += к) р.push(а[і]);
          return typeof а === "string" ? р.join("") : р;
        }
        case "neg": { const а = знач(е.а); if (!число(а)) стоп("TypeError", "bad operand type for unary -: '" + тип(а) + "'", "Мінус перед текстом не працює."); return а instanceof Д ? new Д(-а.v) : -v(а); }
        case "not": return !істина(знач(е.а));
        case "and": { const а = знач(е.а); return істина(а) ? знач(е.б) : а; }
        case "or": { const а = знач(е.а); return істина(а) ? а : знач(е.б); }
        case "cmp": {
          let а = знач(е.а);
          for (let і = 0; і < е.л.length; і++) {
            const о1 = е.л[і][0], б = знач(е.л[і][1]);
            let р;
            if (о1 === "not in") р = !(typeof б === "string" ? б.indexOf(а) !== -1 : ітеруй(б).some(function (x) { return рівні(x, а); }));
            else if (о1 === "==") р = рівні(а, б); else if (о1 === "!=") р = !рівні(а, б);
            else if (о1 === "in") р = typeof б === "string" ? б.indexOf(а) !== -1 : ітеруй(б).some(function (x) { return рівні(x, а); });
            else {
              if (!(число(а) && число(б)) && !(typeof а === "string" && typeof б === "string")) стоп("TypeError", "'" + о1 + "' not supported between instances of '" + тип(а) + "' and '" + тип(б) + "'", "Не можна порівняти текст із числом. Додай int() до input().");
              const x = typeof а === "string" ? а : v(а), y = typeof б === "string" ? б : v(б);
              р = о1 === "<" ? x < y : о1 === ">" ? x > y : о1 === "<=" ? x <= y : x >= y;
            }
            if (!р) return false;
            а = б;
          }
          return true;
        }
        case "idx": { const а = знач(е.а), і = знач(е.б); if (а && а.оп) return а.методи.cget(і); if (typeof а !== "string" && !Array.isArray(а)) стоп("TypeError", "'" + тип(а) + "' object is not subscriptable", "Номер у [ ] буває лише в рядка чи списку."); if (typeof і !== "number") стоп("TypeError", "indices must be integers", "У [ ] потрібне ціле число — номер."); const р = а[і < 0 ? а.length + і : і]; if (р === undefined) стоп("IndexError", (typeof а === "string" ? "string" : "list") + " index out of range", "Такого номера немає. Лічба починається з 0."); return р; }
        case "attr": {
          const а = знач(е.а);
          if (а && а.модуль) { if (а.м[е.ім] === undefined) { const с = схоже(е.ім, Object.keys(а.м)); стоп("AttributeError", "module '" + а.модуль + "' has no attribute '" + е.ім + "'", с ? "Описка? Можливо, це " + с + "." : "У модулі " + а.модуль + " немає команди " + е.ім + "."); } return typeof а.м[е.ім] === "function" ? { рідна: а.м[е.ім], ч: а.модуль === "turtle" } : а.м[е.ім]; }
          if (а && а.методи) {
            const м = а.методи[е.ім];
            if (м === undefined) { const с = схоже(е.ім, Object.keys(а.методи)); стоп("AttributeError", "'" + а.тип + "' object has no attribute '" + е.ім + "'", с ? "Описка? Можливо, це " + с + "." : "Об'єкт " + а.тип + " такого не вміє."); }
            return { рідна: м };
          }
          if (а === null) стоп("AttributeError", "'NoneType' object has no attribute '" + е.ім + "'", "Тут порожньо (None). Може, об'єкт створено й розміщено одним рядком? Пиши окремо: btn = tk.Button(…), а потім btn.pack().");
          if (typeof а === "string" && /^(isdigit|replace|split|count)$/.test(е.ім)) return { рідна: function (x, y) { return е.ім === "isdigit" ? /^\d+$/.test(а) : е.ім === "replace" ? а.split(x).join(y) : е.ім === "count" ? а.split(x).length - 1 : x === undefined ? а.trim().split(/\s+/) : а.split(x); } };
          if (typeof а === "string" && /^(find|index|join|startswith|endswith|isalpha|isupper|islower|title|capitalize|isspace)$/.test(е.ім)) return { рідна: function (x) {
            if (е.ім === "find") return а.indexOf(x);
            if (е.ім === "index") { const і = а.indexOf(x); if (і < 0) стоп("ValueError", "substring not found", "Такого в рядку немає. Команда find() повернула б -1."); return і; }
            if (е.ім === "join") return ітеруй(x).map(function (q) { if (typeof q !== "string") стоп("TypeError", "sequence item: expected str instance, " + тип(q) + " found", "join() склеює лише тексти. Числа перетвори: map(str, a)."); return q; }).join(а);
            if (е.ім === "startswith") return а.startsWith(x);
            if (е.ім === "endswith") return а.endsWith(x);
            if (е.ім === "isalpha") return /^\p{L}+$/u.test(а);
            if (е.ім === "isspace") return /^\s+$/.test(а);
            if (е.ім === "isupper") return а !== а.toLowerCase() && а === а.toUpperCase();
            if (е.ім === "islower") return а !== а.toUpperCase() && а === а.toLowerCase();
            if (е.ім === "capitalize") return а.charAt(0).toUpperCase() + а.slice(1).toLowerCase();
            return а.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, function (_, п, л) { return п + л.toUpperCase(); });
          } };
          if (typeof а === "string" && /^(upper|lower|strip)$/.test(е.ім)) return { рідна: function () { return е.ім === "upper" ? а.toUpperCase() : е.ім === "lower" ? а.toLowerCase() : а.trim(); } };
          if (Array.isArray(а) && !а.кортеж && /^(append|clear|pop|remove|insert|index|count|sort|reverse|extend|copy)$/.test(е.ім)) return { рідна: function (x, y) {
            if (е.ім === "append") { if (x === undefined) стоп("TypeError", "append() takes exactly one argument (0 given)", "Що додати? Напиши в дужках."); а.push(x); }
            else if (е.ім === "sort") упорядкуй(а, this);
            else if (е.ім === "reverse") а.reverse();
            else if (е.ім === "extend") ітеруй(x).slice().forEach(function (q) { а.push(q); });
            else if (е.ім === "copy") return а.slice();
            else if (е.ім === "clear") а.length = 0;
            else if (е.ім === "insert") { if (y === undefined) стоп("TypeError", "insert expected 2 arguments, got 1", "Потрібні два значення: insert(куди, що)."); а.splice(x, 0, y); }
            else if (е.ім === "count") return а.filter(function (q) { return рівні(q, x); }).length;
            else if (е.ім === "pop") { const і = x === undefined ? а.length - 1 : x < 0 ? а.length + x : x; if (!(і in а)) стоп("IndexError", "pop index out of range", "Такого елемента в списку немає."); return а.splice(і, 1)[0]; }
            else { const і = а.findIndex(function (q) { return рівні(q, x); }); if (і < 0) стоп("ValueError", "x not in list", "Такого елемента в списку немає."); if (е.ім === "index") return і; а.splice(і, 1); }
            return null;
          } };
          стоп("AttributeError", "'" + тип(а) + "' object has no attribute '" + е.ім + "'", "Такої команди тут немає.");
          break;
        }
        case "call": {
          const ф = знач(е.ф), арг = [];
          е.арг.forEach(function (а) { if (а.о === "розсип") ітеруй(знач(а.а)).forEach(function (x) { арг.push(x); }); else арг.push(знач(а)); });
          if (ф && ф.функція === "print") { const сеп = е.імен.sep ? знач(е.імен.sep) : " ", кін = е.імен.end ? знач(е.імен.end) : "\n"; друк(арг.map(function (а) { return рядком(а); }).join(сеп) + кін); return null; }
          const імен = {};
          Object.keys(е.імен).forEach(function (н) { імен[н] = знач(е.імен[н]); });
          if (ф && ф.функція) return Ф[ф.функція].apply(імен, арг);
          if (ф && ф.рідна) { if (ф.ч) торкались = true; const р = ф.рідна.apply(імен, арг); return р === undefined ? null : р; }
          if (ф && ф.фун) return виклич(ф, арг, імен);
          стоп("TypeError", "'" + тип(ф) + "' object is not callable", "Дужки ставлять після команди. Множення — це знак *.");
          break;
        }
        default: return рахуй(е.о, знач(е.а), знач(е.б));
      }
    }
    function виклич(ф, арг, імен) {
      if (ф && ф.функція) { if (ф.функція === "print") { друк(арг.map(function (а) { return рядком(а); }).join(" ") + "\n"); return null; } return Ф[ф.функція].apply(імен || {}, арг); }
      if (ф && ф.рідна) { const р = ф.рідна.apply(імен, арг); return р === undefined ? null : р; }
      if (!ф || !ф.фун) стоп("TypeError", "object is not callable", "Тут потрібна назва функції.");
      const ім = ф.ім || "<lambda>", нове = { зм: {}, свої: ф.свої, зовні: ф.зовні };
      if (арг.length > ф.пар.length) стоп("TypeError", ім + "() takes " + ф.пар.length + " positional arguments but " + арг.length + " were given", "Функція " + ім + " чекає значень: " + ф.пар.length + ", а отримала " + арг.length + ". Додай параметр у дужки після def.");
      ф.пар.forEach(function (п, і) { if (і < арг.length) нове.зм[п.ім] = арг[і]; else if (імен[п.ім] !== undefined) нове.зм[п.ім] = імен[п.ім]; else if (п.з !== undefined) нове.зм[п.ім] = п.з; else стоп("TypeError", ім + "() missing required argument: '" + п.ім + "'", "Функції " + ім + " бракує значення для " + п.ім + "."); });
      if (++глибина > 150) стоп("RecursionError", "maximum recursion depth exceeded", "Функція без кінця викликає сама себе.");
      const був = лок;
      лок = нове;
      try { if (ф.фун.о === "lambda") return знач(ф.фун.в); const р = виконай(ф.фун.т); return р && р.повернуто !== undefined ? р.повернуто : null; }
      finally { лок = був; глибина--; }
    }
    function поклади(ім, з) { if (лок && лок.свої[ім]) лок.зм[ім] = з; else зм[ім] = з; }
    function виконай(блок) {
      for (let і = 0; і < блок.length; і++) {
        const к = блок[і];
        рядок = к.н; крок();
        if (к.к === "=") {
          let в = к.в.map(знач);
          if (к.ц.length > 1 && в.length === 1) { в = ітеруй(в[0]); if (в.length !== к.ц.length) стоп("ValueError", (в.length > к.ц.length ? "too many values to unpack (expected " + к.ц.length + ")" : "not enough values to unpack (expected " + к.ц.length + ", got " + в.length + ")"), "Ліворуч змінних: " + к.ц.length + ", а значень: " + в.length + "."); }
          к.ц.forEach(function (ц, j) {
            if (ц.о === "idx") { const де = знач(ц.а), ключ = знач(ц.б); if (де && де.оп) де.методи.config.apply({ [ключ]: в[j] }, []); else { if (!Array.isArray(де) || де.кортеж) стоп("TypeError", "'" + тип(де) + "' object does not support item assignment", typeof де === "string" ? "Літеру в рядку змінити не можна. Створи новий рядок." : "Змінювати елементи можна лише в списку."); if (typeof ключ !== "number") стоп("TypeError", "list indices must be integers", "У [ ] потрібне ціле число — номер."); const q = ключ < 0 ? де.length + ключ : ключ; if (!(q in де)) стоп("IndexError", "list assignment index out of range", "Такого номера в списку немає. Щоб додати новий елемент, є append()."); де[q] = в[j]; } return; }
            if (в[j] && в[j].функція) стоп("TypeError", "function", "Після " + в[j].функція + " бракує дужок.");
            поклади(ц.ім, в[j]);
          });
        }
        else if (к.к === "del") к.ц.forEach(function (ц) {
          if (ц.о === "ім") { const де = лок && лок.свої[ц.ім] ? лок.зм : зм; знач(ц); delete де[ц.ім]; return; }
          const м = знач(ц.а);
          if (!Array.isArray(м) || м.кортеж) стоп("TypeError", "'" + тип(м) + "' object doesn't support item deletion", "Видаляти елементи можна лише зі списку.");
          if (ц.о === "зріз") { const усі = м.map(function (_, q) { return q; }), геть = знач({ о: "зріз", а: { о: "знач", з: усі }, м: ц.м }); геть.sort(function (а, б) { return б - а; }).forEach(function (q) { м.splice(q, 1); }); return; }
          const к0 = знач(ц.б), q = к0 < 0 ? м.length + к0 : к0;
          if (!(q in м)) стоп("IndexError", "list assignment index out of range", "Такого номера в списку немає.");
          м.splice(q, 1);
        });
        else if (к.к === "expr") { const в = знач(к.в); if (в && (в.рідна || в.функція || в.фун)) стоп("Підказка", "", "Команда без дужок не виконується. Додай ()."); }
        else if (к.к === "if") { for (let j = 0; j < к.г.length; j++) { рядок = к.г[j].н; if (!к.г[j].у || істина(знач(к.г[j].у))) { const р = виконай(к.г[j].т); if (р) return р; break; } } }
        else if (к.к === "while") { while (рядок = к.н, крок(), істина(знач(к.у))) { const р = виконай(к.т); if (р === "break") break; if (р && р.повернуто !== undefined) return р; } }
        else if (к.к === "for") { const м = ітеруй(знач(к.в)); for (let j = 0; j < м.length; j++) { рядок = к.н; крок(); if (к.ще.length) [к.зм].concat(к.ще).forEach(function (і, q) { поклади(і, м[j][q]); }); else поклади(к.зм, м[j]); const р = виконай(к.т); if (р === "break") break; if (р && р.повернуто !== undefined) return р; } }
        else if (к.к === "def") поклади(к.ім, { фун: к, ім: к.ім, пар: к.пар.map(function (п) { return { ім: п.ім, з: п.з ? знач(п.з) : undefined }; }), свої: к.свої, зовні: лок && Object.assign({}, лок.зовні, лок.зм) });
        else if (к.к === "return") { if (!лок) стоп("SyntaxError", "'return' outside function", "return пишуть лише всередині функції. Перевір відступ."); return { повернуто: к.в ? знач(к.в) : null }; }
        else if (к.к === "global") { /* враховано під час розбору функції */ }
        else if (к.к === "try") {
          let р = null;
          try { р = виконай(к.т); }
          catch (п) {
            const г = п instanceof П && п.тип !== "KeyboardInterrupt" && к.е.filter(function (е) { return !е.типи.length || е.типи.some(function (т) { return т === п.тип || т === "Exception" || т === "tk" && п.тип === "TclError" || т === "TclError" && п.тип === "TclError"; }); })[0];
            if (!г) { if (п instanceof П && !п.рядок) п.рядок = рядок; throw п; }
            if (г.як) поклади(г.як, п.текст);
            р = виконай(г.т);
          }
          finally { if (к.ф) виконай(к.ф); }
          if (р) return р;
        }
        else if (к.к === "import" || к.к === "from") {
          const м = МОДУЛІ[к.м];
          if (!м) { const с = схоже(к.м || "", Object.keys(МОДУЛІ)); стоп("ModuleNotFoundError", "No module named '" + к.м + "'", с ? "Описка? Можливо, це " + с + "." : "Тут є лише модулі turtle, random, math і tkinter."); }
          if (м === МОДУЛІ.turtle) торкались = true;
          if (м.модуль === "tkinter" && к.к === "import" && к.як === "tkinter.messagebox") поклади("tkinter", м);
          else if (к.к === "import") поклади(к.як, м);
          else (к.імена[0] === "*" ? Object.keys(м.м) : к.імена).forEach(function (н) { const ф = м.м[н]; if (ф === undefined) стоп("ImportError", "cannot import name '" + н + "'", "У модулі немає " + н + "."); поклади(н, typeof ф === "function" ? { рідна: ф, ч: к.м === "turtle" } : ф); });
        }
        else if (к.к === "break" || к.к === "continue") return к.к;
      }
      return null;
    }

    const р = { вивід: "", помилка: null, чекає: null, змінні: зм, слід: слід, черепаха: null };
    function біда(п) {
      if (п && п.чекає !== undefined) р.чекає = п.чекає;
      else if (п instanceof П) р.помилка = { рядок: п.рядок || рядок, тип: п.тип, текст: п.текст, укр: п.укр };
      else if (п instanceof RangeError) р.помилка = { рядок: рядок, тип: "RecursionError", текст: "", укр: "Програма надто велика." };
      else throw п;
    }
    try { виконай(розбір(String(код))); } catch (п) { біда(п); }
    р.вивід = вивід;
    р.вікно = ткінтер ? ткінтер.вікно() : null;
    р.подія = function (ф, арг) {   // клацання у вікні: виконати обробник
      кроки = 0; лок = null; глибина = 0; р.помилка = null;
      try { if (ф) виклич(ф, арг || [], {}); } catch (п) { біда(п); }
      р.вивід = вивід;
    };
    if (торкались) р.черепаха = { x: ч.x, y: ч.y, кут: ч.кут, видно: ч.видно };
    return р;
  }

  /* ---------- Кольори коду, як в IDLE ---------- */
  function розмітка(код) {
    function е(т) { return т.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
    return код.replace(/(#.*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|([\p{L}_][\p{L}\p{N}_]*)|([\s\S])/gu, function (_, к, р, с, і) {
      if (к) return '<i class="py-c">' + е(к) + "</i>";
      if (р) return '<i class="py-s">' + е(р) + "</i>";
      if (с) return КЛЮЧОВІ.indexOf(с) !== -1 ? '<i class="py-k">' + с + "</i>" : КОМАНДИ.indexOf(с) !== -1 ? '<i class="py-f">' + с + "</i>" : с;
      return е(і);
    });
  }

  window.ПАЙТОН = { запуск: запуск, розмітка: розмітка, рядком: рядком, Дріб: Д };
})();

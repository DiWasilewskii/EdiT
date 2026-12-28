/* =====================================================================
   EdiT — МАЛЕНЬКИЙ PYTHON У БРАУЗЕРІ (для тренажерів 7 класу)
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
   рядки, списки, індекси; модулі turtle, random, math. Функцій def немає.
   Дійсне число — об'єкт Д, щоб 2.0 відрізнялося від 2.
   ===================================================================== */
(function () {
  "use strict";
  const МЕЖА = 60000;      // стільки кроків можна зробити, далі — «нескінченний цикл»
  const КЛЮЧОВІ = "if elif else for while in and or not import from as break continue pass True False None def return class".split(" ");
  const КОМАНДИ = "print input int float str round abs max min sum len type range".split(" ");

  function Д(v) { this.v = v; }
  function П(тип, текст, укр) { this.тип = тип; this.текст = текст; this.укр = укр; }
  function стоп(тип, текст, укр) { throw new П(тип, текст, укр); }

  /* ---------- Розбір на слова ---------- */
  function слова(рядок) {
    const с = [], р = /\s+|#.*|(\d+\.\d*|\.\d+|\d+)|([\p{L}_][\p{L}\p{N}_]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\*\*=|\/\/=|\*\*|\/\/|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|[-+*\/%<>=()[\],:.;])|([\s\S])/gu;
    let м;
    while ((м = р.exec(рядок))) {
      if (м[1] !== undefined) {
        if (/[\p{L}_]/u.test(рядок[р.lastIndex] || "")) стоп("SyntaxError", "invalid decimal literal", "Ім'я не може починатися з цифри. Або між числом і словом бракує пробілу.");
        с.push({ в: "ч", з: м[1] });
      }
      else if (м[2] !== undefined) с.push({ в: КЛЮЧОВІ.indexOf(м[2]) !== -1 ? "к" : "і", з: м[2] });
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
    є: function (з) { const к = this.с[this.і]; return !!к && к.в !== "р" && к.з === з; },
    їж: function (з) { if (this.є(з)) { this.і++; return true; } return false; },
    треба: function (з) {
      if (this.їж(з)) return;
      if (з === ")") стоп("SyntaxError", "'(' was never closed", "Не вистачає закритої дужки ). Або між значеннями бракує коми чи знака дії.");
      if (з === ":") стоп("SyntaxError", "expected ':'", this.є("=") ? "Для порівняння потрібно два знаки: ==" : "Після умови, else і циклу ставлять двокрапку.");
      стоп("SyntaxError", "invalid syntax", "Бракує знака " + з);
    },
    кінець: function () { return this.і >= this.с.length; },
    вираз: function () {
      let а = this.та();
      while (this.їж("or")) а = { о: "or", а: а, б: this.та() };
      return а;
    },
    та: function () { let а = this.не(); while (this.їж("and")) а = { о: "and", а: а, б: this.не() }; return а; },
    не: function () { return this.їж("not") ? { о: "not", а: this.не() } : this.порівняння(); },
    порівняння: function () {
      const а = this.сума(), ланки = [];
      for (;;) {
        const к = this.с[this.і];
        if (к && к.в === "з" && /^(==|!=|<|>|<=|>=)$/.test(к.з)) { this.і++; ланки.push([к.з, this.сума()]); }
        else if (this.є("in")) { this.і++; ланки.push(["in", this.сума()]); }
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
            if (к && к.в === "і" && н && н.в === "з" && н.з === "=") { this.і += 2; імен[к.з] = this.вираз(); } else арг.push(this.вираз());
            if (!this.їж(",")) break;
          }
          this.треба(")");
          а = { о: "call", ф: а, арг: арг, імен: імен };
        } else if (this.їж(".")) {
          const к = this.с[this.і++];
          if (!к || к.в !== "і") стоп("SyntaxError", "invalid syntax", "Після крапки має бути назва команди.");
          а = { о: "attr", а: а, ім: к.з };
        } else if (this.їж("[")) { const б = this.вираз(); this.треба("]"); а = { о: "idx", а: а, б: б }; }
        else return а;
      }
    },
    атом: function () {
      const к = this.с[this.і++];
      if (!к) стоп("SyntaxError", "invalid syntax", "Рядок обірвано: після знака дії чогось бракує.");
      if (к.в === "ч") return { о: "знач", з: /\./.test(к.з) ? new Д(parseFloat(к.з)) : Number(к.з) };
      if (к.в === "р") { let з = к.з; while (this.с[this.і] && this.с[this.і].в === "р") з += this.с[this.і++].з; return { о: "знач", з: з }; }
      if (к.в === "і") return { о: "ім", ім: к.з };
      if (к.з === "True" || к.з === "False") return { о: "знач", з: к.з === "True" };
      if (к.з === "None") return { о: "знач", з: null };
      if (к.з === "(") { const а = this.вираз(); this.треба(")"); return а; }
      if (к.з === "[") { const м = []; while (!this.є("]")) { м.push(this.вираз()); if (!this.їж(",")) break; } this.треба("]"); return { о: "список", м: м }; }
      стоп("SyntaxError", "invalid syntax", к.з === "=" ? "Для порівняння потрібно два знаки: ==" : "Python не очікував тут «" + к.з + "».");
    }
  };

  /* ---------- Програма: рядки → блоки ---------- */
  function розбір(код) {
    const рядки = [];
    код.replace(/\r/g, "").replace(/\t/g, "    ").split("\n").forEach(function (т, і) {
      try {
        const с = слова(т);
        if (с.length) рядки.push({ н: і + 1, в: т.match(/^\s*/)[0].length, с: с });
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
        if (к.з === "import") { ч.і++; const м = ч.с[ч.і++]; let як = м && м.з; if (ч.їж("as")) як = (ч.с[ч.і++] || {}).з; return { к: "import", м: м && м.з, як: як, н: н }; }
        if (к.з === "from") { ч.і++; const м = ч.с[ч.і++]; ч.треба("import"); const імена = []; while (!ч.кінець()) { імена.push(ч.с[ч.і++].з); ч.їж(","); } return { к: "from", м: м && м.з, імена: імена, н: н }; }
        if (/^(def|return|class)$/.test(к.з)) стоп("SyntaxError", к.з, "Команди " + к.з + " цей маленький Python ще не знає.");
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
        if (в.length !== цілі.length) стоп("ValueError", "not enough values to unpack", "Ліворуч і праворуч від = має бути порівну значень.");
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
            const зм = ч.с[ч.і++];
            if (!зм || зм.в !== "і") стоп("SyntaxError", "invalid syntax", "Після for пишуть ім'я лічильника: for i in range(4):");
            ч.треба("in");
            const в = ч.вираз();
            с.push({ к: "for", зм: зм.з, в: в, т: тіло(ч, відступ, р.н), н: р.н });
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

  /* ---------- Значення ---------- */
  function число(а) { return typeof а === "number" || а instanceof Д || typeof а === "boolean"; }
  function v(а) { return а instanceof Д ? а.v : Number(а); }
  function тип(а) { return а === null ? "NoneType" : typeof а === "boolean" ? "bool" : typeof а === "number" ? "int" : а instanceof Д ? "float" : typeof а === "string" ? "str" : Array.isArray(а) ? "list" : а.діапазон ? "range" : "module"; }
  function дріб(ч) { if (!isFinite(ч)) return ч > 0 ? "inf" : ч < 0 ? "-inf" : "nan"; const а = Math.abs(ч); if (а >= 1e16 || а && а < 1e-4) return String(ч.toExponential()).replace(/e([+-])(\d)$/, "e$10$2"); const т = String(ч); return т.indexOf(".") === -1 ? т + ".0" : т; }
  function рядком(а, всередині) {
    if (а === null) return "None";
    if (а instanceof Д) return дріб(а.v);
    if (typeof а === "boolean") return а ? "True" : "False";
    if (typeof а === "string") return всередині ? "'" + а + "'" : а;
    if (Array.isArray(а)) return "[" + а.map(function (x) { return рядком(x, true); }).join(", ") + "]";
    if (а.діапазон) return "range(" + а.діапазон.slice(0, 2).join(", ") + (а.діапазон[2] === 1 ? "" : ", " + а.діапазон[2]) + ")";
    return String(а);
  }
  function істина(а) { return а instanceof Д ? а.v !== 0 : Array.isArray(а) ? а.length > 0 : !!а; }
  function рівні(а, б) { return число(а) && число(б) ? v(а) === v(б) : Array.isArray(а) && Array.isArray(б) ? рядком(а) === рядком(б) : а === б; }
  function рахуй(о, а, б) {
    if (о === "+" && typeof а === "string" && typeof б === "string") return а + б;
    if (о === "+" && Array.isArray(а) && Array.isArray(б)) return а.concat(б);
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
      random: { модуль: "random", м: { randint: function (а, б) { return ч1(а, "randint") + Math.floor(випадок() * (ч1(б, "randint") - v(а) + 1)); }, choice: function (м) { return м[Math.floor(випадок() * м.length)]; }, random: function () { return new Д(випадок()); } } },
      math: { модуль: "math", м: { pi: new Д(Math.PI), sqrt: function (а) { return new Д(Math.sqrt(ч1(а, "sqrt"))); }, floor: function (а) { return Math.floor(v(а)); }, ceil: function (а) { return Math.ceil(v(а)); }, sin: function (а) { return new Д(Math.sin(v(а))); }, cos: function (а) { return new Д(Math.cos(v(а))); } } }
    };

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
          if (Object.prototype.hasOwnProperty.call(зм, е.ім)) return зм[е.ім];
          if (е.ім === "print" || Ф[е.ім]) return { функція: е.ім };
          { const с = схоже(е.ім, КОМАНДИ.concat(Object.keys(зм))); стоп("NameError", "name '" + е.ім + "' is not defined", с ? "Описка? Можливо, це " + с + "." : МОДУЛІ[е.ім] ? "Спершу підключи модуль: import " + е.ім : "Змінна " + е.ім + " ще не має значення. Якщо це текст — візьми його в лапки."); }
          break;
        case "список": return е.м.map(знач);
        case "neg": { const а = знач(е.а); if (!число(а)) стоп("TypeError", "bad operand type for unary -: '" + тип(а) + "'", "Мінус перед текстом не працює."); return а instanceof Д ? new Д(-а.v) : -v(а); }
        case "not": return !істина(знач(е.а));
        case "and": { const а = знач(е.а); return істина(а) ? знач(е.б) : а; }
        case "or": { const а = знач(е.а); return істина(а) ? а : знач(е.б); }
        case "cmp": {
          let а = знач(е.а);
          for (let і = 0; і < е.л.length; і++) {
            const о1 = е.л[і][0], б = знач(е.л[і][1]);
            let р;
            if (о1 === "==") р = рівні(а, б); else if (о1 === "!=") р = !рівні(а, б);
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
        case "idx": { const а = знач(е.а), і = знач(е.б); if (typeof а !== "string" && !Array.isArray(а)) стоп("TypeError", "'" + тип(а) + "' object is not subscriptable", "Номер у [ ] буває лише в рядка чи списку."); const р = а[і < 0 ? а.length + і : і]; if (р === undefined) стоп("IndexError", "index out of range", "Такого номера немає. Лічба починається з 0."); return р; }
        case "attr": {
          const а = знач(е.а);
          if (а && а.модуль) { if (а.м[е.ім] === undefined) { const с = схоже(е.ім, Object.keys(а.м)); стоп("AttributeError", "module '" + а.модуль + "' has no attribute '" + е.ім + "'", с ? "Описка? Можливо, це " + с + "." : "У модулі " + а.модуль + " немає команди " + е.ім + "."); } return typeof а.м[е.ім] === "function" ? { рідна: а.м[е.ім], ч: а.модуль === "turtle" } : а.м[е.ім]; }
          if (typeof а === "string" && /^(upper|lower|strip)$/.test(е.ім)) return { рідна: function () { return е.ім === "upper" ? а.toUpperCase() : е.ім === "lower" ? а.toLowerCase() : а.trim(); } };
          if (Array.isArray(а) && е.ім === "append") return { рідна: function (x) { а.push(x); return null; } };
          стоп("AttributeError", "'" + тип(а) + "' object has no attribute '" + е.ім + "'", "Такої команди тут немає.");
          break;
        }
        case "call": {
          const ф = знач(е.ф), арг = е.арг.map(знач);
          if (ф && ф.функція === "print") { const сеп = е.імен.sep ? знач(е.імен.sep) : " ", кін = е.імен.end ? знач(е.імен.end) : "\n"; друк(арг.map(function (а) { return рядком(а); }).join(сеп) + кін); return null; }
          if (ф && ф.функція) return Ф[ф.функція].apply(null, арг);
          if (ф && ф.рідна) { if (ф.ч) торкались = true; const р = ф.рідна.apply(null, арг); return р === undefined ? null : р; }
          стоп("TypeError", "'" + тип(ф) + "' object is not callable", "Дужки ставлять після команди. Множення — це знак *.");
          break;
        }
        default: return рахуй(е.о, знач(е.а), знач(е.б));
      }
    }
    function виконай(блок) {
      for (let і = 0; і < блок.length; і++) {
        const к = блок[і];
        рядок = к.н; крок();
        if (к.к === "=") {
          const в = к.в.map(знач);
          к.ц.forEach(function (ц, j) {
            if (ц.о === "idx") { знач(ц.а)[знач(ц.б)] = в[j]; return; }
            if (в[j] && в[j].функція) стоп("TypeError", "function", "Після " + в[j].функція + " бракує дужок.");
            зм[ц.ім] = в[j];
          });
        }
        else if (к.к === "expr") { const в = знач(к.в); if (в && (в.рідна || в.функція)) стоп("Підказка", "", "Команда без дужок не виконується. Додай ()."); }
        else if (к.к === "if") { for (let j = 0; j < к.г.length; j++) { рядок = к.г[j].н; if (!к.г[j].у || істина(знач(к.г[j].у))) { const р = виконай(к.г[j].т); if (р) return р; break; } } }
        else if (к.к === "while") { while (рядок = к.н, крок(), істина(знач(к.у))) { const р = виконай(к.т); if (р === "break") break; } }
        else if (к.к === "for") { const м = ітеруй(знач(к.в)); for (let j = 0; j < м.length; j++) { рядок = к.н; крок(); зм[к.зм] = м[j]; const р = виконай(к.т); if (р === "break") break; } }
        else if (к.к === "import" || к.к === "from") {
          const м = МОДУЛІ[к.м];
          if (!м) { const с = схоже(к.м || "", Object.keys(МОДУЛІ)); стоп("ModuleNotFoundError", "No module named '" + к.м + "'", с ? "Описка? Можливо, це " + с + "." : "Тут є лише модулі turtle, random і math."); }
          if (м === МОДУЛІ.turtle) торкались = true;
          if (к.к === "import") зм[к.як] = м;
          else (к.імена[0] === "*" ? Object.keys(м.м) : к.імена).forEach(function (н) { const ф = м.м[н]; if (ф === undefined) стоп("ImportError", "cannot import name '" + н + "'", "У модулі немає " + н + "."); зм[н] = typeof ф === "function" ? { рідна: ф, ч: к.м === "turtle" } : ф; });
        }
        else if (к.к === "break" || к.к === "continue") return к.к;
      }
      return null;
    }

    const р = { вивід: "", помилка: null, чекає: null, змінні: зм, слід: слід, черепаха: null };
    try { виконай(розбір(String(код))); }
    catch (п) {
      if (п && п.чекає !== undefined) р.чекає = п.чекає;
      else if (п instanceof П) р.помилка = { рядок: п.рядок || рядок, тип: п.тип, текст: п.текст, укр: п.укр };
      else if (п instanceof RangeError) р.помилка = { рядок: рядок, тип: "RecursionError", текст: "", укр: "Програма надто велика." };
      else throw п;
    }
    р.вивід = вивід;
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

/* =====================================================================
   EdiT — МАЛЕНЬКИЙ tkinter: вікна для Python у браузері (8 клас, теми 10–16)
   ---------------------------------------------------------------------
   ТКІНТЕР.модуль(мова) → { м: вміст модуля tkinter, вікно() } — бере js/python.js.
   ТКІНТЕР.html(р)      → HTML вікна для результату ПАЙТОН.запуск(…)
   ТКІНТЕР.подія(р, що, id, значення) — дія користувача у вікні:
        "кнопка" | "пункт" (номер у списку) | "шкала" | "поле" (новий текст) | "enter" | "гаразд" | "закрити"
   ТКІНТЕР.знайди(р, вид, напис) → віджет: знайди(р, "Button", "OK"); без напису — перший
   ТКІНТЕР.написи(р)    → тексти всіх видимих написів Label

   Віджет: { id, вид, оп: {властивості}, батько, діти, де: null | {як: "pack"|"grid"|"place", …} }.
   Уміє: Tk, Label, Button, Entry, Listbox, Radiobutton, Checkbutton, Scale, Frame, LabelFrame,
   PhotoImage, StringVar/IntVar/DoubleVar/BooleanVar, messagebox; pack, grid, place, config, destroy.
   Картинки для PhotoImage — у КАРТИНКИ (малюнки з js/malunky.js).
   ===================================================================== */
(function () {
  "use strict";
  const КАРТИНКИ = { "cat.png": "кіт", "dog.png": "пес", "fish.png": "риба", "hedgehog.png": "їжак", "robot.png": "робот", "sun.png": "сонце", "pizza.png": "піца", "tree.png": "дерево", "rocket.png": "ракета", "flower.png": "квітка" };
  const СПІЛЬНІ = "bg background fg foreground font width height padx pady relief bd borderwidth cursor state anchor justify activebackground activeforeground highlightthickness takefocus".split(" ");
  const СВОЇ = {
    Label: "text textvariable image wraplength compound", Button: "text textvariable command image wraplength compound", Entry: "textvariable show insertwidth",
    Listbox: "selectmode exportselection listvariable", Radiobutton: "text variable value command indicatoron textvariable selectcolor image", Checkbutton: "text variable onvalue offvalue command textvariable selectcolor image",
    Scale: "from_ to orient label resolution command variable length tickinterval showvalue sliderlength", Frame: "", LabelFrame: "text"
  };
  const СИНОНІМИ = { background: "bg", foreground: "fg", borderwidth: "bd" };

  function модуль(м) {
    let вікно = null, лічба = 0;
    const стоп = м.стоп;
    function колір(к) { if (typeof к !== "string" || window.CSS && CSS.supports && !CSS.supports("color", к)) стоп("TclError", 'unknown color name "' + м.рядком(к) + '"', "Такого кольору немає. Пиши англійською в лапках: \"orange\", \"lightgreen\"."); }
    function функція(ф) { return ф && (ф.фун || ф.рідна || ф.функція); }
    function налаштуй(в, оп) {
      const можна = СПІЛЬНІ.concat((СВОЇ[в.вид] || "").split(" "));
      Object.keys(оп).forEach(function (н) {
        let з = оп[н];
        if (можна.indexOf(н) === -1) { const с = м.схоже(н, можна) || можна.filter(function (x) { return x.indexOf(н) === 0; })[0]; стоп("TclError", 'unknown option "-' + н + '"', н === "from" ? "Пиши з підкресленням: from_=1" : с ? "Описка? Можливо, це " + с + "." : "Властивості " + н + " у " + в.вид + " немає."); }
        н = СИНОНІМИ[н] || н;
        if (/^(bg|fg)$/.test(н)) колір(з);
        if (н === "command") { if (typeof з === "string") стоп("TypeError", "command", "Назву функції пишуть без лапок: command=hello"); if (з !== null && !функція(з)) стоп("TypeError", "command", "Після command= потрібна назва функції без дужок."); }
        if (н === "text") з = м.рядком(з);
        if (н === "image" && з !== null && з !== "" && !(з && з.картинка)) стоп("TclError", 'image "' + м.рядком(з) + '" doesn\'t exist', "Спершу створи картинку: img = tk.PhotoImage(file=\"cat.png\"), а тоді image=img.");
        if (/^(variable|textvariable)$/.test(н) && !(з && з.змінна)) стоп("TypeError", н, "Потрібна змінна керування: tk.StringVar() або tk.IntVar().");
        в.оп[н] = з;
      });
    }
    function обʼєкт(вид, методи) { return { вид: вид, тип: вид, id: ++лічба, оп: {}, діти: [], методи: методи }; }
    function корінь() { if (!вікно) стоп("RuntimeError", "Too early to create widget: no default root window", "Спершу створи вікно: root = tk.Tk()"); return вікно; }
    function живий(в) { if (в.мертвий) стоп("TclError", "bad window path name", "Цей об'єкт уже знищено методом destroy()."); }
    function прибери(в) { в.мертвий = true; в.діти.forEach(прибери); if (в.батько) в.батько.діти = в.батько.діти.filter(function (x) { return x !== в; }); }
    function розмісти(в, як, дозвіл, арг) {
      живий(в);
      if (арг.length) стоп("TypeError", як + "() takes keyword arguments", як === "place" ? "Пиши з назвами: place(x=20, y=20)" : як === "grid" ? "Пиши з назвами: grid(row=0, column=1)" : "У pack пишуть назви: pack(pady=10)");
      const о = this || {}, сусід = як !== "place" && в.батько.діти.filter(function (x) { return x !== в && x.де && x.де.як !== "place" && x.де.як !== як; })[0];
      Object.keys(о).forEach(function (н) { if (дозвіл.indexOf(н) === -1) стоп("TclError", 'bad option "-' + н + '"', н === "col" ? "Пиши повністю: column=1" : "Метод " + як + " не знає " + н + ". Є: " + дозвіл.slice(0, 5).join(", ") + "."); });
      if (сусід) стоп("TclError", "cannot use geometry manager " + як + " inside . which already has slaves managed by " + сусід.де.як, "В одному вікні не змішують pack і grid. Вибери щось одне.");
      в.де = Object.assign({ як: як }, о);
      if (в.батько.діти.indexOf(в) !== -1) { в.батько.діти = в.батько.діти.filter(function (x) { return x !== в; }); в.батько.діти.push(в); }
      return null;
    }
    function спільні(в) {
      const PACK = "side pady padx fill expand anchor ipadx ipady".split(" "), GRID = "row column sticky padx pady columnspan rowspan ipadx ipady".split(" "), PLACE = "x y width height anchor relx rely".split(" ");
      const к = function () { живий(в); if (arguments.length) стоп("TypeError", "config() takes keyword arguments", "Пиши з назвою властивості: config(text=\"Готово\")"); налаштуй(в, this || {}); return null; };
      return {
        pack: function () { return розмісти.call(this, в, "pack", PACK, arguments); }, grid: function () { return розмісти.call(this, в, "grid", GRID, arguments); }, place: function () { return розмісти.call(this, в, "place", PLACE, arguments); },
        pack_forget: function () { в.де = null; }, grid_forget: function () { в.де = null; }, place_forget: function () { в.де = null; },
        config: к, configure: к, cget: function (н) { н = СИНОНІМИ[н] || н; return в.оп[н] === undefined ? "" : в.оп[н]; },
        destroy: function () { прибери(в); }, focus: function () { return null; }, focus_set: function () { return null; }, update: function () { return null; },
        bind: function (п, ф) { if (!функція(ф)) стоп("TypeError", "bind", "Другим у bind пишуть назву функції без дужок."); (в.звʼязки = в.звʼязки || {})[п] = ф; return null; }
      };
    }
    function створи(вид) {
      return function (батько) {
        if (батько !== undefined && !(батько && (батько.вид === "Tk" || /Frame/.test(батько.вид)))) стоп("AttributeError", "'" + м.тип(батько) + "' object has no attribute 'tk'", "Першим у дужках пишуть вікно: tk." + вид + "(root, …)");
        const б = батько || корінь(), в = обʼєкт(вид, null), оп = this || {};
        живий(б);
        в.методи = спільні(в); в.батько = б;
        ВМІННЯ[вид] && ВМІННЯ[вид](в);
        налаштуй(в, оп);
        б.діти.push(в);
        if (вид === "Scale") в.знач = обмеж(в, в.оп.variable ? м.v(в.оп.variable.знач) : число0(в.оп.from_, 0));
        return в;
      };
    }
    function число0(а, інакше) { return а === undefined ? інакше : м.v(а); }
    function обмеж(в, ч) { const від = число0(в.оп.from_, 0), до = число0(в.оп.to, 100), к = число0(в.оп.resolution, 1) || 1; return Math.max(Math.min(від, до), Math.min(Math.max(від, до), +(від + Math.round((ч - від) / к) * к).toFixed(6))); }
    function зі(в, ч) { return Number.isInteger(число0(в.оп.resolution, 1)) ? ч : new м.Д(ч); }
    function індекс(а, довж, що) { if (а === "end") return довж; if (typeof а !== "number") стоп("TclError", 'bad ' + що + ' index "' + м.рядком(а) + '"', Array.isArray(а) ? "Тут кортеж, а потрібне число. Візьми перший елемент: sel[0]" : "Тут потрібен номер або tk.END."); return Math.max(0, Math.min(довж, а)); }
    function текст(в, т) { if (в.оп.textvariable) в.оп.textvariable.знач = т; else в.текст = т; }
    function читай(в) { return в.оп.textvariable ? м.рядком(в.оп.textvariable.знач) : в.текст; }
    const ВМІННЯ = {
      Entry: function (в) {
        в.текст = "";
        Object.assign(в.методи, {
          get: function () { return читай(в); },
          insert: function (і, т) { if (т === undefined) стоп("TypeError", "insert() missing 1 required argument: 'string'", "insert потрібні місце й текст: insert(0, \"привіт\")"); const с = читай(в), к = індекс(і, с.length, "entry"); текст(в, с.slice(0, к) + м.рядком(т) + с.slice(к)); },
          delete: function (а, б) { if (а === undefined) стоп("TypeError", "delete() missing 1 required argument: 'first'", "Що стерти? Усе — це delete(0, tk.END)"); const с = читай(в), п = індекс(а, с.length, "entry"), к = б === undefined ? п + 1 : індекс(б, с.length, "entry"); текст(в, с.slice(0, п) + с.slice(к)); }
        });
      },
      Listbox: function (в) {
        в.пункти = []; в.вибрано = [];
        Object.assign(в.методи, {
          insert: function (і) { const к = індекс(і, в.пункти.length, "listbox"), нові = Array.prototype.slice.call(arguments, 1).map(function (x) { return м.рядком(x); }); if (!нові.length) стоп("TypeError", "insert", "insert потрібні місце й текст: insert(tk.END, \"Чай\")"); в.пункти.splice.apply(в.пункти, [к, 0].concat(нові)); },
          delete: function (а, б) { const п = індекс(а, в.пункти.length, "listbox"), к = б === undefined ? п : індекс(б, в.пункти.length - 1, "listbox"); в.пункти.splice(п, к - п + 1); в.вибрано = []; },
          get: function (а, б) { if (б !== undefined) { const р = в.пункти.slice(індекс(а, в.пункти.length, "listbox"), індекс(б, в.пункти.length, "listbox") + 1); р.кортеж = true; return р; } if (а === undefined) стоп("TypeError", "get() missing 1 required argument: 'first'", "Який саме елемент? Наприклад, lb.get(0)."); return в.пункти[індекс(а, в.пункти.length, "listbox")] || ""; },
          size: function () { return в.пункти.length; },
          curselection: function () { const р = в.вибрано.slice(); р.кортеж = true; return р; },
          selection_clear: function () { в.вибрано = []; }, select_set: function (і) { в.вибрано = [і]; }, selection_set: function (і) { в.вибрано = [і]; }
        });
      },
      Scale: function (в) { Object.assign(в.методи, { get: function () { return зі(в, в.знач); }, set: function (ч) { в.знач = обмеж(в, м.v(ч)); if (в.оп.variable) в.оп.variable.знач = зі(в, в.знач); } }); },
      Radiobutton: function (в) { в.методи.select = function () { if (в.оп.variable) в.оп.variable.знач = в.оп.value; }; },
      Checkbutton: function (в) { в.методи.select = function () { if (в.оп.variable) в.оп.variable.знач = так(в); }; в.методи.deselect = function () { if (в.оп.variable) в.оп.variable.знач = ні(в); }; },
      Button: function (в) { в.методи.invoke = function () { return в.оп.command ? м.виклич(в.оп.command, []) : null; }; }
    };
    function так(в) { return в.оп.onvalue !== undefined ? в.оп.onvalue : в.оп.variable && в.оп.variable.вид === "BooleanVar" ? true : 1; }
    function ні(в) { return в.оп.offvalue !== undefined ? в.оп.offvalue : в.оп.variable && в.оп.variable.вид === "BooleanVar" ? false : 0; }
    function змінна(вид, почат) {
      return function () {
        const о = this || {}, з = { вид: вид, тип: вид, змінна: true, знач: почат() };
        корінь();
        if (о.value !== undefined) з.знач = о.value;
        з.методи = {
          get: function () { return вид === "StringVar" ? м.рядком(з.знач) : вид === "BooleanVar" ? м.істина(з.знач) : вид === "IntVar" ? Math.trunc(м.v(з.знач)) : new м.Д(м.v(з.знач)); },
          set: function (а) { if (а === undefined) стоп("TypeError", "set() missing 1 required argument: 'value'", "Яке значення? Напиши його в дужках set(…)."); з.знач = а; }
        };
        return з;
      };
    }
    const м0 = {
      Tk: function () {
        if (вікно) стоп("RuntimeError", "Tk", "Вікно вже створено. Команда tk.Tk() потрібна лише раз.");
        const в = вікно = обʼєкт("Tk", null);
        в.назва = "tk"; в.розмір = null; в.повідомлення = [];
        const с = спільні(в);
        в.методи = {
          title: function (т) { if (т !== undefined) в.назва = м.рядком(т); return в.назва; },
          geometry: function (т) { const р = typeof т === "string" && т.match(/^(\d+)x(\d+)([+-]\d+[+-]\d+)?$/); if (!р) стоп("TclError", 'bad geometry specifier "' + м.рядком(т) + '"', "Розмір пишуть одним текстом з латинською x: \"300x200\""); в.розмір = [+р[1], +р[2]]; },
          config: с.config, configure: с.config, cget: с.cget, bind: с.bind, destroy: function () { в.закрито = true; }, quit: function () { в.закрито = true; },
          mainloop: function () { в.цикл = true; }, resizable: function () { return null; }, update: function () { return null; }, iconbitmap: function () { return null; }, minsize: function () { return null; }, attributes: function () { return null; }
        };
        return в;
      },
      PhotoImage: function () {
        const ф = this && this.file;
        корінь();
        if (typeof ф !== "string") стоп("TypeError", "PhotoImage", "Напиши назву файлу: tk.PhotoImage(file=\"cat.png\")");
        if (/\.jpe?g$/i.test(ф)) стоп("TclError", 'couldn\'t recognize data in image file "' + ф + '"', "PhotoImage розуміє PNG і GIF, а не JPG.");
        if (!КАРТИНКИ[ф]) стоп("TclError", 'couldn\'t open "' + ф + '": no such file or directory', "Поруч із програмою є: " + Object.keys(КАРТИНКИ).slice(0, 6).join(", ") + ".");
        const фото = { тип: "PhotoImage", картинка: КАРТИНКИ[ф], файл: ф };
        фото.методи = { subsample: function () { return фото; }, width: function () { return 100; }, height: function () { return 100; } };
        return фото;
      },
      StringVar: змінна("StringVar", function () { return ""; }), IntVar: змінна("IntVar", function () { return 0; }), DoubleVar: змінна("DoubleVar", function () { return 0; }), BooleanVar: змінна("BooleanVar", function () { return false; }),
      messagebox: { модуль: "messagebox", м: {} }, TclError: "TclError",
      END: "end", HORIZONTAL: "horizontal", VERTICAL: "vertical", LEFT: "left", RIGHT: "right", TOP: "top", BOTTOM: "bottom", BOTH: "both", X: "x", Y: "y", CENTER: "center", W: "w", E: "e", N: "n", S: "s", NSEW: "nsew", EW: "ew", NORMAL: "normal", DISABLED: "disabled", SINGLE: "single", BROWSE: "browse", MULTIPLE: "multiple", RAISED: "raised", SUNKEN: "sunken", FLAT: "flat", GROOVE: "groove", RIDGE: "ridge", SOLID: "solid"
    };
    Object.keys(СВОЇ).forEach(function (в) { м0[в] = створи(в); });
    ["showinfo", "showwarning", "showerror"].forEach(function (н) { м0.messagebox.м[н] = function (з, т) { корінь().повідомлення.push({ вид: н, назва: м.рядком(з === undefined ? "" : з), текст: м.рядком(т === undefined ? "" : т) }); return "ok"; }; });
    return { м: м0, вікно: function () { if (вікно) { вікно.так = так; вікно.ні = ні; вікно.зі = зі; вікно.обмеж = обмеж; вікно.рядком = м.рядком; } return вікно; } };
  }

  /* ---------- Пошук віджетів ---------- */
  function усі(в) { return [].concat.apply([в], в.діти.map(усі)); }
  function видимий(в) { return в.вид === "Tk" || !!в.де && видимий(в.батько); }
  function за(р, id) { return р.вікно && усі(р.вікно).filter(function (в) { return в.id === +id; })[0]; }
  function напис(в, w) { return в.оп.textvariable ? w.рядком(в.оп.textvariable.знач) : в.оп.text || ""; }
  function знайди(р, вид, що) { return р.вікно && !р.вікно.закрито && усі(р.вікно).filter(function (в) { return в.вид === вид && видимий(в) && (що === undefined || (що instanceof RegExp ? що.test(напис(в, р.вікно)) : напис(в, р.вікно) === що)); })[0] || null; }
  function написи(р) { return р.вікно ? усі(р.вікно).filter(function (в) { return в.вид === "Label" && видимий(в); }).map(function (в) { return напис(в, р.вікно); }) : []; }

  /* ---------- Дії користувача ---------- */
  function подія(р, що, id, з) {
    const w = р.вікно, в = typeof id === "object" ? id : за(р, id);
    if (!w || w.закрито && що !== "гаразд") return;
    if (що === "закрити") { w.закрито = true; return; }
    if (що === "гаразд") { w.повідомлення.shift(); return; }
    if (!в || в.оп.state === "disabled" || w.повідомлення.length) return;
    if (що === "поле") { if (в.оп.textvariable) в.оп.textvariable.знач = з; else в.текст = з; return; }
    р.подій = (р.подій || 0) + 1;
    if (що === "enter") { const ф = в.звʼязки && в.звʼязки["<Return>"] || w.звʼязки && w.звʼязки["<Return>"]; if (ф) р.подія(ф, [{ тип: "Event", методи: {} }]); return; }
    if (що === "пункт") { в.вибрано = [+з]; const ф = в.звʼязки && в.звʼязки["<<ListboxSelect>>"]; if (ф) р.подія(ф, [{ тип: "Event", методи: {} }]); return; }
    if (що === "шкала") {
      const нове = w.обмеж(в, +з);
      if (нове === в.знач) return;
      в.знач = нове;
      if (в.оп.variable) в.оп.variable.знач = w.зі(в, нове);
      if (в.оп.command) р.подія(в.оп.command, [w.рядком(w.зі(в, нове))]);
      return;
    }
    const зм = в.оп.variable;
    if (в.вид === "Radiobutton" && зм) зм.знач = в.оп.value === undefined ? "" : в.оп.value;
    if (в.вид === "Checkbutton") { if (зм) зм.знач = w.рядком(зм.знач) === w.рядком(w.так(в)) ? w.ні(в) : w.так(в); else в.є = !в.є; }
    if (в.оп.command) р.подія(в.оп.command, []);
  }

  /* ---------- Малюємо вікно ---------- */
  function е(т) { return String(т).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function ч(а) { return а === undefined ? undefined : typeof а === "object" && а ? а.v : +а; }
  function відступ(а) { return Array.isArray(а) ? а.map(ч) : [ч(а) || 0, ч(а) || 0]; }
  function html(р) {
    const w = р.вікно;
    if (!w) return "";
    if (w.закрито) return '<div class="tk-off">Вікно закрито. Запусти програму ще раз.</div>';
    function вигляд(в) {   // колір, шрифт, розмір
      const о = в.оп, с = [], ш = о.font;
      if (о.bg) с.push("background:" + о.bg);
      if (о.fg) с.push("color:" + о.fg);
      if (ш) {
        const м = Array.isArray(ш) ? ш : String(ш).split(" "), р0 = м.map(ч).filter(function (x) { return x > 0; })[0];
        if (м[0] && isNaN(+м[0])) с.push("font-family:'" + String(м[0]).replace(/['";<>]/g, "") + "',sans-serif");
        if (р0) с.push("font-size:" + Math.min(60, Math.round(р0 * 1.33)) + "px");
        if (/bold/.test(м.join(" "))) с.push("font-weight:800");
        if (/italic/.test(м.join(" "))) с.push("font-style:italic");
      }
      if (о.width !== undefined && !(о.image) && в.вид !== "Scale" && !/Frame/.test(в.вид)) с.push("width:" + ch(о.width) + "ch");
      if (о.justify) с.push("text-align:" + (о.justify === "center" ? "center" : о.justify === "right" ? "right" : "left"));
      if (о.padx) с.push("padding-left:" + ч(о.padx) + "px;padding-right:" + ч(о.padx) + "px");
      if (о.pady) с.push("padding-top:" + ч(о.pady) + "px;padding-bottom:" + ч(о.pady) + "px");
      return с;
    }
    function ch(а) { return Math.min(60, (ч(а) || 0) + 2); }
    function місце(в) {
      const д = в.де, x = відступ(д.padx), y = відступ(д.pady), с = [];
      if (д.як === "place") return ["position:absolute", "left:" + (ч(д.x) || 0) + "px", "top:" + (ч(д.y) || 0) + "px"].concat(д.width !== undefined ? "width:" + ч(д.width) + "px;min-width:0;padding-left:2px;padding-right:2px" : [], д.height !== undefined ? "height:" + ч(д.height) + "px;min-height:0" : []);
      if (д.як === "grid") { с.push("grid-row:" + ((ч(д.row) || 0) + 1) + "/span " + (ч(д.rowspan) || 1), "grid-column:" + ((ч(д.column) || 0) + 1) + "/span " + (ч(д.columnspan) || 1)); const ст = String(д.sticky || ""); с.push("justify-self:" + (/w/.test(ст) && /e/.test(ст) ? "stretch" : /w/.test(ст) ? "start" : /e/.test(ст) ? "end" : "center")); }
      else if (д.fill === "x" || д.fill === "both") с.push("align-self:stretch"); else if (/^(w|e)$/.test(д.anchor)) с.push("align-self:" + (д.anchor === "w" ? "flex-start" : "flex-end"));
      с.push("margin:" + y[0] + "px " + x[1] + "px " + y[1] + "px " + x[0] + "px");
      return с;
    }
    function віджет(в) {
      const о = в.оп, ст = ' style="' + е(вигляд(в).concat(місце(в)).join(";")) + '"', вим = о.state === "disabled" ? " disabled" : "", що = е(напис(в, w)).replace(/\n/g, "<br>"), карт = о.image && о.image.картинка ? '<span class="tk-pic">' + window.МАЛ(о.image.картинка).svg + "</span>" : "";
      if (в.вид === "Label") return '<span class="tk-l"' + ст + ">" + карт + (карт && !о.compound ? "" : що) + "</span>";
      if (в.вид === "Button") return '<button type="button" class="tk-b" data-a="вк" data-z="' + в.id + '"' + ст + вим + ">" + карт + (карт && !о.compound ? "" : що || "&nbsp;") + "</button>";
      if (в.вид === "Entry") return '<input class="tk-e" type="' + (о.show ? "password" : "text") + '" data-i="вп' + в.id + '" data-enter="ве" data-tk="' + в.id + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Поле у вікні програми" value="' + е(о.textvariable ? w.рядком(о.textvariable.знач) : в.текст) + '"' + ст + вим + ">";
      if (в.вид === "Listbox") { const h = ч(о.height) || 10; return '<div class="tk-lb" role="group" aria-label="Список" style="' + е(вигляд(в).concat(місце(в)).join(";")) + ";height:" + Math.min(10, h) * 32 + 'px">' + в.пункти.map(function (п, і) { return '<button type="button" data-a="вс" data-z="' + в.id + "_" + і + '" aria-pressed="' + (в.вибрано.indexOf(і) !== -1) + '">' + (е(п) || "&nbsp;") + "</button>"; }).join("") + "</div>"; }
      if (в.вид === "Radiobutton" || в.вид === "Checkbutton") {
        const зм = о.variable, так = в.вид === "Radiobutton" ? !!зм && w.рядком(зм.знач) === w.рядком(о.value === undefined ? "" : о.value) : зм ? w.рядком(зм.знач) === w.рядком(w.так(в)) : !!в.є;
        return '<button type="button" class="tk-r' + (в.вид === "Checkbutton" ? " is-c" : "") + '" role="' + (в.вид === "Checkbutton" ? "checkbox" : "radio") + '" aria-checked="' + так + '" data-a="вк" data-z="' + в.id + '"' + ст + вим + "><i></i>" + що + "</button>";
      }
      if (в.вид === "Scale") return '<label class="tk-s' + (о.orient === "horizontal" ? "" : " is-v") + '"' + ст + "><span>" + е(о.label || "") + " <b>" + е(w.рядком(w.зі(в, в.знач))) + '</b></span><input type="range" data-i="вш' + в.id + '" min="' + (ч(о.from_) || 0) + '" max="' + (о.to === undefined ? 100 : ч(о.to)) + '" step="' + (ч(о.resolution) || 1) + '" value="' + в.знач + '" aria-label="' + е(о.label || "Шкала") + '"' + (о.length ? ' style="width:' + ч(о.length) + 'px"' : "") + вим + "></label>";
      return '<div class="tk-f' + (в.вид === "LabelFrame" ? " is-l" : "") + '"' + ст + ">" + (в.вид === "LabelFrame" ? "<small>" + що + "</small>" : "") + вміст(в) + "</div>";
    }
    function вміст(в) {
      const д = в.діти.filter(function (x) { return x.де; }), потік = д.filter(function (x) { return x.де.як !== "place"; }), точно = д.filter(function (x) { return x.де.як === "place"; });
      let т = "";
      if (потік.length && потік[0].де.як === "grid") т = '<div class="tk-g">' + потік.map(віджет).join("") + "</div>";
      else if (потік.length) {
        const ряди = [];
        потік.forEach(function (x) { const бік = /^(left|right)$/.test(x.де.side), ост = ряди[ряди.length - 1]; if (бік && ост && ост.бік) ост[x.де.side === "left" ? "л" : "п"].push(x); else ряди.push(бік ? { бік: true, л: x.де.side === "left" ? [x] : [], п: x.де.side === "right" ? [x] : [] } : { м: x, низ: x.де.side === "bottom" }); });
        т = '<div class="tk-p">' + ряди.map(function (р0) { return р0.бік ? '<div class="tk-row">' + р0.л.map(віджет).join("") + р0.п.reverse().map(віджет).join("") + "</div>" : віджет(р0.м); }).join("") + "</div>";
      }
      return т + точно.map(віджет).join("");
    }
    const р0 = w.розмір, повід = w.повідомлення[0], точно = w.діти.some(function (x) { return x.де && x.де.як === "place"; });
    return '<div class="tk-desk"><div class="tk" style="' + (р0 ? "width:" + (точно ? р0[0] + "px" : "min(100%," + р0[0] + "px)") + ";" : "") + '"><div class="tk-t"><b>' + е(w.назва) + '</b><button type="button" data-a="вх" data-z="" aria-label="Закрити вікно програми">✕</button></div><div class="tk-w" style="' + (р0 ? "min-height:" + р0[1] + "px;" : "") + (w.оп.bg ? "background:" + е(w.оп.bg) : "") + '">' + вміст(w) + "</div></div>" +
      (повід ? '<div class="tk-m pop" role="alertdialog"><div class="tk-t"><b>' + е(повід.назва) + "</b></div><p>" + (повід.вид === "showinfo" ? "ℹ️ " : "⚠️ ") + е(повід.текст) + '</p><button type="button" class="tk-b" data-a="вг" data-z="">OK</button></div>' : "") + "</div>";
  }
  /* Віджет створено, але забуто розмістити */
  function забуті(р) { return р.вікно ? усі(р.вікно).filter(function (в) { return в.вид !== "Tk" && !в.де; }) : []; }

  window.ТКІНТЕР = { модуль: модуль, html: html, подія: подія, знайди: знайди, написи: написи, забуті: забуті, усі: усі, за: за, КАРТИНКИ: КАРТИНКИ };
})();

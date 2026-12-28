/* =====================================================================
   EdiT — МАЛЕНЬКА ЕЛЕКТРОННА ТАБЛИЦЯ (для тренажерів 7 класу)
   ---------------------------------------------------------------------
   ТАБЛ.обчисли({ A1: 5, B1: "=A1*2" }, "B1") → 10   (число, текст, true/false або "#DIV/0!")
   ТАБЛ.зсунь("=E5+D3*2", -1, 1) → "=F4+E2*2"         (копіювання: на стільки рядків і стовпців)
   ТАБЛ.чиста(формула) — великі літери, латинські адреси, ";" між аргументами
   ТАБЛ.показ(значення) — як це видно в клітинці

   Уміє: + - * / ^, порівняння, & , діапазони, $ в адресах,
   SUM, AVERAGE, MAX, MIN, COUNT, COUNTA, IF, AND, OR, NOT, ROUND,
   COUNTIF, SUMIF, MEDIAN, FORECAST, CORREL.
   ===================================================================== */
(function () {
  "use strict";
  const СХОЖІ = { А: "A", В: "B", С: "C", Е: "E", Н: "H", К: "K", М: "M", О: "O", Р: "P", Т: "T", Х: "X", І: "I" };
  function Б(код) { this.код = код; }
  function біда(код) { throw new Б(код); }

  /* Виправляє українську розкладку й регістр, але не чіпає тексту в лапках */
  function чиста(ф) {
    return String(ф || "").trim().split(/("[^"]*")/).map(function (ч, і) {
      if (і % 2) return ч;
      ч = ч.toUpperCase().replace(/[«»“”„]/g, '"').replace(/\s+/g, "").replace(/СУММ|СУМ/g, "SUM").replace(/FORECAST\.LINEAR/g, "FORECAST");
      return ч.replace(/[A-ZА-ЯІЇЄҐ_\d]+/g, function (с) { return /^[A-ZАВСЕНКМОРТХІ_\d]+$/.test(с) ? с.replace(/[АВСЕНКМОРТХІ]/g, function (л) { return СХОЖІ[л]; }) : с; }).replace(/[×]/g, "*").replace(/[−–—]/g, "-");
    }).join("");
  }
  function зсунь(ф, dr, dc) {
    return ф.split(/("[^"]*")/).map(function (ч, і) {
      return і % 2 ? ч : ч.replace(/(\$?)([A-Z])(\$?)(\d+)(?![\d(])/g, function (_, а, с, б, р) {
        const c = а ? с.charCodeAt(0) - 65 : с.charCodeAt(0) - 65 + dc, r = б ? +р : +р + dr;
        return c < 0 || r < 1 ? "#REF!" : а + String.fromCharCode(65 + c) + б + r;
      });
    }).join("");
  }
  function обчисли(кл, адреса, шлях) {
    шлях = шлях || [];
    if (шлях.indexOf(адреса) !== -1) return "#ЦИКЛ!";
    const в = кл[адреса];
    if (typeof в !== "string" || в[0] !== "=") return в === undefined ? "" : в;
    try { return формула(чиста(в).slice(1), кл, шлях.concat(адреса)); }
    catch (п) { if (п instanceof Б) return п.код; throw п; }
  }
  function формула(т, кл, шлях) {
    if (/#REF!/.test(т)) біда("#REF!");
    const с = [], р = /("[^"]*")|(\d+(?:[.,]\d+)?%?)|(\$?[A-Z]\$?\d+(?![\d(A-Z]))|([A-ZА-ЯІЇЄҐ_][A-ZА-ЯІЇЄҐ_\d]*)|(<=|>=|<>|[-+*\/^&<>=();:,])|([\s\S])/g;
    let м, і = 0;
    while ((м = р.exec(т))) {
      if (м[6]) біда("#NAME?");
      с.push(м[1] ? { в: "т", з: м[1].slice(1, -1) } : м[2] ? { в: "ч", з: parseFloat(м[2].replace(",", ".")) / (/%/.test(м[2]) ? 100 : 1) } : м[3] ? { в: "а", з: м[3].replace(/\$/g, "") } : м[4] ? { в: "ф", з: м[4] } : { в: "з", з: м[5] });
    }
    function є(з) { return с[і] && с[і].в === "з" && с[і].з === з; }
    function їж(з) { if (є(з)) { і++; return true; } return false; }
    function взяти(а) { const з = обчисли(кл, а, шлях); if (typeof з === "string" && з[0] === "#") біда(з); return з; }
    function ч(з) { if (з === "" || з === undefined) return 0; if (typeof з === "boolean") return +з; if (typeof з === "number") return з; const n = parseFloat(String(з).replace(",", ".")); if (isNaN(n) || !/^[-\d.,\s]+$/.test(з)) біда("#VALUE!"); return n; }
    function порівняння() {
      let а = склейка();
      while (с[і] && с[і].в === "з" && /^(=|<>|<|>|<=|>=)$/.test(с[і].з)) {
        const о = с[і++].з, б = склейка(), x = typeof а === "string" ? а.toLowerCase() : а, y = typeof б === "string" ? б.toLowerCase() : б;
        а = о === "=" ? x === y : о === "<>" ? x !== y : о === "<" ? x < y : о === ">" ? x > y : о === "<=" ? x <= y : x >= y;
      }
      return а;
    }
    function склейка() { let а = сума(); while (їж("&")) а = показ(а) + показ(сума()); return а; }
    function сума() { let а = добуток(); for (;;) { if (їж("+")) а = ч(а) + ч(добуток()); else if (їж("-")) а = ч(а) - ч(добуток()); else return а; } }
    function добуток() { let а = степінь(); for (;;) { if (їж("*")) а = ч(а) * ч(степінь()); else if (їж("/")) { const б = ч(степінь()); if (!б) біда("#DIV/0!"); а = ч(а) / б; } else return а; } }
    function степінь() { let а = знак(); while (їж("^")) а = Math.pow(ч(а), ч(знак())); return а; }
    function знак() { if (їж("-")) return -ч(знак()); if (їж("+")) return знак(); return атом(); }
    function атом() {
      const к = с[і++];
      if (!к) біда("#ERROR!");
      if (к.в === "т" || к.в === "ч") return к.з;
      if (к.в === "а") return взяти(к.з);
      if (к.в === "ф") {
        if (/^(TRUE|FALSE)$/.test(к.з)) return к.з === "TRUE";
        if (!їж("(")) { if (кл[к.з] !== undefined) return взяти(к.з); біда("#NAME?"); }
        const арг = [];
        while (!є(")")) { арг.push(аргумент(к.з)); if (!їж(";") && !їж(",")) break; }
        if (!їж(")")) біда("#ERROR!");
        return функція(к.з, арг);
      }
      if (к.з === "(") { const а = порівняння(); if (!їж(")")) біда("#ERROR!"); return а; }
      біда("#ERROR!");
    }
    function аргумент(ф) {
      if (с[і] && с[і].в === "а" && с[і + 1] && с[і + 1].з === ":" && с[і + 2] && с[і + 2].в === "а") {
        const а = с[і].з, б = с[і + 2].з, м = [];
        і += 3;
        for (let r = Math.min(+а.slice(1), +б.slice(1)); r <= Math.max(+а.slice(1), +б.slice(1)); r++) for (let c = Math.min(а.charCodeAt(0), б.charCodeAt(0)); c <= Math.max(а.charCodeAt(0), б.charCodeAt(0)); c++) м.push(взяти(String.fromCharCode(c) + r));
        return { м: м };
      }
      if (ф === "IF") { try { return { з: порівняння() }; } catch (п) { if (!(п instanceof Б) || п.код === "#ERROR!" || п.код === "#NAME?") throw п; while (с[і] && !є(";") && !є(",") && !є(")")) і++; return { п: п }; } }
      return { з: порівняння() };
    }
    function функція(ф, арг) {
      function одне(а) { if (!а) return false; if (а.п) throw а.п; if (а.м) біда("#VALUE!"); return а.з; }
      const усі = [].concat.apply([], арг.map(function (а) { return а.м || [а.з]; }));
      const числа = [].concat.apply([], арг.map(function (а) { return а.м ? а.м.filter(function (з) { return typeof з === "number"; }) : [а.з]; }));
      switch (ф) {
        case "SUM": return числа.reduce(function (а, б) { return а + ч(б); }, 0);
        case "AVERAGE": if (!числа.length) біда("#DIV/0!"); return числа.reduce(function (а, б) { return а + ч(б); }, 0) / числа.length;
        case "MAX": return числа.length ? Math.max.apply(null, числа.map(ч)) : 0;
        case "MIN": return числа.length ? Math.min.apply(null, числа.map(ч)) : 0;
        case "MEDIAN": { const м = числа.map(ч).sort(function (а, б) { return а - б; }), n = м.length; if (!n) біда("#VALUE!"); return n % 2 ? м[(n - 1) / 2] : (м[n / 2 - 1] + м[n / 2]) / 2; }
        case "COUNTIF": case "SUMIF": {
          const сума = ф === "SUMIF";
          if (!арг[0] || !арг[0].м || арг.length < 2 || арг.length > (сума ? 3 : 2)) біда("#ERROR!");
          const о = String(одне(арг[1])).match(/^(<=|>=|<>|<|>|=)?(.*)$/), що = о[2].trim().toLowerCase(), n = /^-?\d+([.,]\d+)?$/.test(що) ? parseFloat(що.replace(",", ".")) : null, знак = о[1] || "=";
          function підходить(з) { if (n !== null) { if (typeof з !== "number") return знак === "<>"; return знак === "=" ? з === n : знак === "<>" ? з !== n : знак === "<" ? з < n : знак === ">" ? з > n : знак === "<=" ? з <= n : з >= n; } const т = String(з).toLowerCase(); return знак === "<>" ? т !== що : т === що; }
          const звідки = сума ? (арг[2] || арг[0]).м : null;
          if (сума && !звідки) біда("#ERROR!");
          return арг[0].м.reduce(function (р, з, j) { return підходить(з) ? р + (сума ? (typeof звідки[j] === "number" ? звідки[j] : 0) : 1) : р; }, 0);
        }
        case "FORECAST": case "CORREL": {
          const к = ф === "CORREL" ? 0 : 1, y = (арг[к] || {}).м, x = (арг[к + 1] || {}).м;
          if (!x || !y || x.length !== y.length || x.length < 2) біда(x && y ? "#N/A" : "#ERROR!");
          const mx = x.reduce(function (а, б) { return а + ч(б); }, 0) / x.length, my = y.reduce(function (а, б) { return а + ч(б); }, 0) / y.length;
          let xy = 0, xx = 0, yy = 0;
          x.forEach(function (_, j) { const а = ч(x[j]) - mx, б = ч(y[j]) - my; xy += а * б; xx += а * а; yy += б * б; });
          if (!xx || !к && !yy) біда("#DIV/0!");
          return к ? my + xy / xx * (ч(одне(арг[0])) - mx) : xy / Math.sqrt(xx * yy);
        }
        case "COUNT": return числа.filter(function (з) { return typeof з === "number"; }).length;
        case "COUNTA": return усі.filter(function (з) { return з !== ""; }).length;
        case "IF": if (арг.length < 2 || арг.length > 3) біда("#ERROR!"); return одне(арг[0]) ? одне(арг[1]) : одне(арг[2]);
        case "AND": return усі.every(Boolean);
        case "OR": return усі.some(Boolean);
        case "NOT": return !одне(арг[0]);
        case "ROUND": { const к = Math.pow(10, арг[1] ? ч(одне(арг[1])) : 0); return Math.round(ч(одне(арг[0])) * к) / к; }
      }
      біда("#NAME?");
    }
    const а = порівняння();
    if (і < с.length) біда("#ERROR!");
    return а;
  }
  function показ(з) { return typeof з === "boolean" ? з ? "TRUE" : "FALSE" : typeof з === "number" ? String(Math.round(з * 100) / 100).replace(".", ",") : String(з === undefined ? "" : з); }

  window.ТАБЛ = { обчисли: обчисли, зсунь: зсунь, чиста: чиста, показ: показ };
})();

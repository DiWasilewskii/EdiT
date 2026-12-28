/* =====================================================================
   EdiT — ТРИВИМІРНІ СІТКИ (9 клас, теми 20–24): маленький «Blender» для тренажерів
   ---------------------------------------------------------------------
   Сітка — { v: [[x, y, z], …], f: [[номери вершин проти годинникової, якщо дивитися ззовні], …] }.
   Вісь Z дивиться вгору, як у Blender. Операції не псують стару сітку, а повертають нову.
     СІТКА.куб(ш, д, в) .циліндр(n, r, h, "обидві" | "низ" | "") .конус(n, r, h) .куля(n, k, r)
          .тор(R, r, n, m) .площина(розмір, клітинок) .разом([сітки]) .зсунь(м, [x, y, z]) .розтягни(м, [a, b, c])
     СІТКА.екструд(м, грань, d) .вставка(м, грань, частка) .петля(м, вершина1, вершина2, t) → { м, кільце }
          .потовщ(м, d) .гладь(м) .нормаль(м, грань) .центр(м, грань) .ребра(м)
   Сцена:
     const сц = СІТКА.сцена({ тіла: [тіло], аз, вис, відст, ціль, підлога, осі });
     тіло = { м, поз, кут (градуси), масш, колір, метал, шорстк, гладко, сітка (показати ребра), привид, сховано,
              ред: "вершини" | "ребра" | "грані", виб: [номери] }
     сц.анім = { кадр, грає, кінець, стан(кадр) → { поз, кут, масш } для тіла 0 }
     СІТКА.вікно(сц, "опис") → html;   СІТКА.керуй(д, візьми) — для «запуск» тренажера:
     тягнути — обертати, клацнути в режимі редагування — дія "пік" (з = номер вершини, ребра чи грані).
   Малює Three.js, а без WebGL (або з ?2d в адресі) — простий художник на canvas.
   ===================================================================== */
(function () {
  "use strict";
  /* ---------- Вектори ---------- */
  function плюс(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function мінус(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function рази(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function ск(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function хрест(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function одинич(a) { const д = Math.hypot(a[0], a[1], a[2]) || 1; return рази(a, 1 / д); }
  function між(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function середнє(м) { return рази(м.reduce(плюс, [0, 0, 0]), 1 / м.length); }
  function копія(м) { return { v: м.v.map(function (p) { return p.slice(); }), f: м.f.map(function (г) { return г.slice(); }) }; }
  function нормальТочок(т) { let n = [0, 0, 0]; т.forEach(function (a, і) { const b = т[(і + 1) % т.length]; n = плюс(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]); }); return одинич(n); }
  function точки(м, г) { return м.f[г].map(function (і) { return м.v[і]; }); }
  function нормаль(м, г) { return нормальТочок(точки(м, г)); }
  function центр(м, г) { return середнє(точки(м, г)); }
  function ребра(м) { const є = {}, р = []; м.f.forEach(function (г) { г.forEach(function (a, і) { const b = г[(і + 1) % г.length], к = a < b ? a + "_" + b : b + "_" + a; if (!є[к]) { є[к] = true; р.push([Math.min(a, b), Math.max(a, b)]); } }); }); return р; }

  /* ---------- Фігури ---------- */
  function куб(ш, д, в) { const x = (ш || 1) / 2, y = (д || ш || 1) / 2, z = (в || ш || 1) / 2; return { v: [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], f: [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] }; }
  function коло(n, r, z) { const м = []; for (let і = 0; і < n; і++) { const к = і / n * 2 * Math.PI; м.push([r * Math.cos(к), r * Math.sin(к), z]); } return м; }
  function циліндр(n, r, h, кришки, r2) {
    const v = коло(n, r, -h / 2).concat(коло(n, r2 === undefined ? r : r2, h / 2)), f = [];
    for (let і = 0; і < n; і++) { const j = (і + 1) % n; f.push([і, j, j + n, і + n]); }
    if (кришки !== "") f.push(Array.from({ length: n }, function (_, і) { return n - 1 - і; }));
    if (кришки === "обидві" || кришки === undefined) f.push(Array.from({ length: n }, function (_, і) { return і + n; }));
    return { v: v, f: f };
  }
  function конус(n, r, h) { const v = коло(n, r, -h / 2).concat([[0, 0, h / 2]]), f = [Array.from({ length: n }, function (_, і) { return n - 1 - і; })]; for (let і = 0; і < n; і++) f.push([і, (і + 1) % n, n]); return { v: v, f: f }; }
  function куля(n, k, r) {
    const v = [[0, 0, -r]], f = [];
    for (let j = 1; j < k; j++) { const а = -Math.PI / 2 + j / k * Math.PI; коло(n, r * Math.cos(а), r * Math.sin(а)).forEach(function (p) { v.push(p); }); }
    v.push([0, 0, r]);
    for (let і = 0; і < n; і++) { const q = (і + 1) % n; f.push([0, 1 + q, 1 + і]); for (let j = 0; j < k - 2; j++) { const а = 1 + j * n; f.push([а + і, а + q, а + n + q, а + n + і]); } const з = 1 + (k - 2) * n; f.push([з + і, з + q, v.length - 1]); }
    return { v: v, f: f };
  }
  function тор(R, r, n, m) {
    const v = [], f = [];
    for (let і = 0; і < n; і++) for (let j = 0; j < m; j++) { const а = і / n * 2 * Math.PI, б = j / m * 2 * Math.PI, q = R + r * Math.cos(б); v.push([q * Math.cos(а), q * Math.sin(а), r * Math.sin(б)]); f.push([і * m + j, (і + 1) % n * m + j, (і + 1) % n * m + (j + 1) % m, і * m + (j + 1) % m]); }
    return { v: v, f: f };
  }
  function площина(р, n) { n = n || 1; const v = [], f = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) v.push([(x / n - .5) * р, (y / n - .5) * р, 0]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const а = y * (n + 1) + x; f.push([а, а + 1, а + n + 2, а + n + 1]); } return { v: v, f: f }; }
  function разом(м) { const р = { v: [], f: [] }; м.forEach(function (x) { const n = р.v.length; р.v = р.v.concat(x.v); x.f.forEach(function (г) { р.f.push(г.map(function (і) { return і + n; })); }); }); return р; }
  function зсунь(м, d) { return { v: м.v.map(function (p) { return плюс(p, d); }), f: м.f }; }
  function розтягни(м, k) { return { v: м.v.map(function (p) { return [p[0] * k[0], p[1] * k[1], p[2] * k[2]]; }), f: м.f }; }

  /* ---------- Операції ---------- */
  function наростити(м, г, куди) {   // нова грань того самого номера + бокові стінки
    const р = копія(м), с = м.f[г], нові = с.map(function (і) { р.v.push(куди(м.v[і])); return р.v.length - 1; });
    с.forEach(function (a, і) { const j = (і + 1) % с.length; р.f.push([a, с[j], нові[j], нові[і]]); });
    р.f[г] = нові; return р;
  }
  function екструд(м, г, d) { const n = рази(нормаль(м, г), d); return наростити(м, г, function (p) { return плюс(p, n); }); }
  function вставка(м, г, к) { const ц = центр(м, г); return наростити(м, г, function (p) { return між(p, ц, к); }); }
  function ключ(a, b) { return a < b ? a + "_" + b : b + "_" + a; }
  function петля(м, a, b, t) {
    const р = копія(м), різ = {}, черга = [[a, b]], кільце = [];
    while (черга.length) {
      const п = черга.pop(), к = ключ(п[0], п[1]);
      if (різ[к]) continue;
      р.v.push(між(м.v[п[0]], м.v[п[1]], t)); різ[к] = р.v.length - 1; кільце.push(р.v.length - 1);
      м.f.forEach(function (г) { if (г.length !== 4) return; for (let і = 0; і < 4; і++) { const x = г[і], y = г[(і + 1) % 4]; if (ключ(x, y) === к) черга.push(x === п[0] ? [г[(і + 3) % 4], г[(і + 2) % 4]] : [г[(і + 2) % 4], г[(і + 3) % 4]]); } });
    }
    р.f = [];
    м.f.forEach(function (г) {
      const і = г.length === 4 ? [0, 1].find(function (і) { return різ[ключ(г[і], г[і + 1])] !== undefined && різ[ключ(г[і + 2], г[(і + 3) % 4])] !== undefined; }) : undefined;
      if (і === undefined) { р.f.push(г.slice()); return; }
      const p = [0, 1, 2, 3].map(function (q) { return г[(і + q) % 4]; }), n1 = різ[ключ(p[0], p[1])], n2 = різ[ключ(p[2], p[3])];
      р.f.push([p[0], n1, n2, p[3]], [n1, p[1], p[2], n2]);
    });
    return { м: р, кільце: кільце };
  }
  function потовщ(м, d) {
    if (!d) return м;
    const n = м.v.length, сума = м.v.map(function () { return [0, 0, 0]; });
    м.f.forEach(function (г, і) { const q = нормаль(м, і); г.forEach(function (x) { сума[x] = плюс(сума[x], q); }); });
    const р = { v: м.v.concat(м.v.map(function (p, і) { return плюс(p, рази(одинич(сума[і]), d)); })), f: [] }, край = {};
    м.f.forEach(function (г) { const г2 = г.map(function (x) { return x + n; }); р.f.push(d > 0 ? г2 : г.slice(), d > 0 ? г.slice().reverse() : г2.reverse()); г.forEach(function (a, і) { const b = г[(і + 1) % г.length], к = ключ(a, b); край[к] = край[к] ? "всередині" : [a, b]; }); });
    Object.keys(край).forEach(function (к) { const e = край[к]; if (e === "всередині") return; р.f.push(d > 0 ? [e[0], e[1], e[1] + n, e[0] + n].reverse().map(function (x) { return x; }) : [e[1], e[0], e[0] + n, e[1] + n].reverse()); });
    return р;
  }
  function гладь(м) {   // Кетмелл — Кларк
    const n = м.v.length, гр = м.f.map(function (_, і) { return центр(м, і); }), реб = {}, біля = м.v.map(function () { return { г: [], р: [], к: [] }; });
    м.f.forEach(function (г, і) { г.forEach(function (a, j) { const b = г[(j + 1) % г.length], к = ключ(a, b); (реб[к] = реб[к] || { a: a, b: b, г: [] }).г.push(і); біля[a].г.push(гр[і]); }); });
    const v = [];
    Object.keys(реб).forEach(function (к) { const р = реб[к], с = між(м.v[р.a], м.v[р.b], .5); (р.г.length === 1 ? [біля[р.a].к, біля[р.b].к] : [біля[р.a].р, біля[р.b].р]).forEach(function (x) { x.push(с); }); р.т = р.г.length === 1 ? с : середнє([м.v[р.a], м.v[р.b], гр[р.г[0]], гр[р.г[1]]]); });
    м.v.forEach(function (p, і) { const б = біля[і]; if (б.к.length >= 2) v.push(плюс(рази(p, .5), рази(середнє(б.к), .5))); else if (!б.р.length) v.push(p); else { const k = б.р.length; v.push(рази(плюс(плюс(середнє(б.г), рази(середнє(б.р), 2)), рази(p, k - 3)), 1 / k)); } });
    гр.forEach(function (p) { v.push(p); });
    Object.keys(реб).forEach(function (к) { v.push(реб[к].т); реб[к].н = v.length - 1; });
    const f = [];
    м.f.forEach(function (г, і) { г.forEach(function (a, j) { const b = г[(j + 1) % г.length], до = г[(j + г.length - 1) % г.length]; f.push([a, реб[ключ(a, b)].н, n + і, реб[ключ(до, a)].н]); }); });
    return { v: v, f: f };
  }

  /* ---------- Сцена й камера ---------- */
  const СЦЕНИ = {}, РАД = Math.PI / 180, ПОЛЕ = 38, спокійно = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let номер = 0, T = null, рендер = null, пласке = /[?&]2d\b/.test(location.search), вантажу = null, живе = null, іде = false, оточення = null, остання = 0, номерСітки = 0;
  const якіСітки = new WeakMap();
  function сцена(о) { const с = Object.assign({ id: ++номер, тіла: [], аз: 32, вис: 24, відст: 8, ціль: [0, 0, .8], підлога: 0, осі: true }, о); СЦЕНИ[с.id] = с; Object.keys(СЦЕНИ).forEach(function (к) { if (к < номер - 12) delete СЦЕНИ[к]; }); return с; }
  function вікно(сц, опис) {
    if (!іде) { іде = true; requestAnimationFrame(цикл); }
    if (!пласке) завантаж();
    return '<div class="b9-view" data-b9="' + сц.id + '" tabindex="0" role="img" aria-label="' + (опис || "Тривимірна сцена") + ". Стрілки обертають сцену\">" + (сц.осі ? '<b class="b9-ax is-x">X</b><b class="b9-ax is-y">Y</b><b class="b9-ax is-z">Z</b>' : "") + "</div>";
  }
  function камера(сц) {
    const а = сц.аз * РАД, в = сц.вис * РАД, до = [Math.sin(а) * Math.cos(в), -Math.cos(а) * Math.cos(в), Math.sin(в)], пр = [Math.cos(а), Math.sin(а), 0], вперед = рази(до, -1);
    return { п: плюс(сц.ціль, рази(до, сц.відст)), пр: пр, верх: хрест(пр, вперед), вп: вперед };
  }
  function проєкція(сц, w, h) {
    const к = камера(сц), м = Math.min(h, w * .85) / 2 / Math.tan(ПОЛЕ / 2 * РАД);
    return { к: к, f: м, т: function (p) { const d = мінус(p, к.п), z = ск(d, к.вп); return [w / 2 + ск(d, к.пр) / z * м, h / 2 - ск(d, к.верх) / z * м, z]; } };
  }
  function світ(т, p) {
    const м = т._м || т.масш || [1, 1, 1], к = т._к || т.кут || [0, 0, 0], д = т._п || т.поз || [0, 0, 0];
    let x = p[0] * м[0], y = p[1] * м[1], z = p[2] * м[2], c = Math.cos(к[0] * РАД), s = Math.sin(к[0] * РАД), q;
    q = y * c - z * s; z = y * s + z * c; y = q;
    c = Math.cos(к[1] * РАД); s = Math.sin(к[1] * РАД); q = x * c + z * s; z = -x * s + z * c; x = q;
    c = Math.cos(к[2] * РАД); s = Math.sin(к[2] * РАД); q = x * c - y * s; y = x * s + y * c; x = q;
    return [x + д[0], y + д[1], z + д[2]];
  }
  /* Що під вказівником: номер вершини, ребра чи грані тіла, яке редагують */
  function влучив(сц, w, h, x, y) {
    const т = сц.тіла.find(function (т) { return т.ред && !т.сховано; });
    if (!т) return null;
    const п = проєкція(сц, w, h), v = т.м.v.map(function (p) { return світ(т, p); }), е = v.map(п.т);
    let кращий = null, міра = Infinity;
    if (т.ред === "вершини") { е.forEach(function (p, і) { const d = Math.hypot(p[0] - x, p[1] - y) + p[2]; if (Math.hypot(p[0] - x, p[1] - y) < 26 && d < міра) { міра = d; кращий = і; } }); return кращий; }
    if (т.ред === "ребра") { ребра(т.м).forEach(function (р, і) { const a = е[р[0]], b = е[р[1]], дx = b[0] - a[0], дy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * дx + (y - a[1]) * дy) / (дx * дx + дy * дy || 1))), d = Math.hypot(a[0] + дx * t - x, a[1] + дy * t - y); if (d < 20 && d + (a[2] + b[2]) / 2 < міра) { міра = d + (a[2] + b[2]) / 2; кращий = і; } }); return кращий; }
    const промінь = одинич(плюс(плюс(п.к.вп, рази(п.к.пр, (x - w / 2) / п.f)), рази(п.к.верх, (h / 2 - y) / п.f)));
    т.м.f.forEach(function (г, і) {
      let у = false;
      for (let j = 0, k = г.length - 1; j < г.length; k = j++) { const a = е[г[j]], b = е[г[k]]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) у = !у; }
      if (!у) return;
      const n = нормальТочок(г.map(function (q) { return v[q]; })), з = ск(n, промінь);
      if (з >= -1e-6) return;
      const t = ск(n, мінус(v[г[0]], п.к.п)) / з;
      if (t < міра) { міра = t; кращий = і; }
    });
    return кращий;
  }

  /* ---------- Three.js ---------- */
  function завантаж() {
    if (вантажу) return;
    вантажу = import("./lib/three.module.min.js").then(function (м) {
      T = м;
      const п = document.createElement("canvas"); п.className = "b9-cv"; п.setAttribute("aria-hidden", "true");
      рендер = new T.WebGLRenderer({ canvas: п, alpha: true, antialias: true });
      рендер.shadowMap.enabled = true; рендер.shadowMap.type = T.PCFSoftShadowMap; рендер.toneMapping = T.NeutralToneMapping;
      п.addEventListener("webglcontextlost", function (e) { e.preventDefault(); стишитися(); });
      const к = new T.Scene(); к.background = new T.Color("#8797a0");
      [[0, 0, 9, 9, 9, .2, "#ffffff", 5], [-9, -3, 3, .2, 7, 6, "#fff0d8", 4], [9, -2, 2, .2, 7, 5, "#d8ecff", 3], [0, 0, -9, 20, 20, .2, "#5d6a4c", .6], [0, -10, 3, 6, .2, 4, "#ffffff", 2]].forEach(function (л) { const с = new T.Mesh(new T.BoxGeometry(л[3], л[4], л[5]), new T.MeshBasicMaterial({ color: new T.Color(л[6]).multiplyScalar(л[7]) })); с.position.set(л[0], л[1], л[2]); к.add(с); });
      const г = new T.PMREMGenerator(рендер); оточення = г.fromScene(к, .04).texture; г.dispose();
    }).catch(function (п) { if (window.console) console.info("Сцени без WebGL:", п && п.message); стишитися(); });
  }
  function стишитися() { пласке = true; if (рендер && рендер.domElement) рендер.domElement.remove(); рендер = null; живе = null; }
  function буфер(т) { const г = new T.BufferGeometry(); г.setAttribute("position", new T.Float32BufferAttribute(т, 3)); return г; }
  function геометрія(м, які, гладко) {
    const т = [], і = [];
    if (гладко) { м.v.forEach(function (p) { т.push(p[0], p[1], p[2]); }); } else які.forEach(function (г) { const ф = м.f[г]; for (let j = 1; j < ф.length - 1; j++) [ф[0], ф[j], ф[j + 1]].forEach(function (q) { т.push(м.v[q][0], м.v[q][1], м.v[q][2]); }); });
    const г = буфер(т);
    if (гладко) { які.forEach(function (q) { const ф = м.f[q]; for (let j = 1; j < ф.length - 1; j++) і.push(ф[0], ф[j], ф[j + 1]); }); г.setIndex(і); }
    г.computeVertexNormals(); return г;
  }
  function збери(т) {
    const г = new T.Group(), м = т.м, виб = т.виб || [], усі = м.f.map(function (_, і) { return і; });
    const мт = т.привид ? new T.MeshBasicMaterial({ color: т.колір || "#7ff0c0", transparent: true, opacity: .16, depthWrite: false }) : new T.MeshStandardMaterial({ color: т.колір || "#b9bec2", metalness: т.метал || 0, roughness: т.шорстк === undefined ? .6 : т.шорстк, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const с = new T.Mesh(геометрія(м, усі, т.гладко), мт); с.castShadow = с.receiveShadow = !т.привид; г.add(с);
    if (т.ред || т.сітка || т.привид) {
      const л = []; ребра(м).forEach(function (р) { л.push.apply(л, м.v[р[0]].concat(м.v[р[1]])); });
      г.add(new T.LineSegments(буфер(л), new T.LineBasicMaterial({ color: т.привид ? "#a4ffd6" : "#14201a", transparent: т.сітка && !т.ред, opacity: т.сітка && !т.ред ? .55 : 1 })));
    }
    if (т.ред === "вершини") { const чк = new T.Points(буфер([].concat.apply([], м.v)), new T.PointsMaterial({ color: "#14201a", size: 11 * (window.devicePixelRatio > 1 ? 1.6 : 1), sizeAttenuation: false })); г.add(чк); виб.forEach(function (і) { const к = new T.Mesh(new T.SphereGeometry(.09, 12, 10), new T.MeshBasicMaterial({ color: "#ff8a2a", depthTest: false })); к.renderOrder = 3; к.position.fromArray(м.v[і]); г.add(к); }); }
    if (т.ред === "ребра" || т.кільце) { (т.кільце || виб.map(function (і) { return ребра(м)[і]; })).forEach(function (р) { const a = new T.Vector3().fromArray(м.v[р[0]]), b = new T.Vector3().fromArray(м.v[р[1]]), к = new T.Mesh(new T.CylinderGeometry(.03, .03, a.distanceTo(b), 6), new T.MeshBasicMaterial({ color: "#ff8a2a" })); к.position.copy(a).add(b).multiplyScalar(.5); к.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); г.add(к); }); }
    if (т.ред === "грані" && виб.length) г.add(new T.Mesh(геометрія(м, виб, false), new T.MeshBasicMaterial({ color: "#ff9a45", transparent: true, opacity: .75, side: T.DoubleSide })));
    return г;
  }
  function геть(о) { о.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }
  function підготуй(сц) {
    if (живе && живе.сц === сц) return живе;
    if (живе) { геть(живе.s); живе.св.dispose(); }
    const s = new T.Scene(), к = new T.PerspectiveCamera(ПОЛЕ, 1, .1, 100), св = new T.DirectionalLight("#fff4e0", 2.4);
    s.environment = оточення; s.environmentIntensity = .75; к.up.set(0, 0, 1);
    св.position.set(-4, -6, 9); св.castShadow = true; св.shadow.mapSize.set(1024, 1024); св.shadow.radius = 5; св.shadow.bias = -.0006; св.shadow.normalBias = .03;
    Object.assign(св.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 }); s.add(св);
    const пл = new T.Mesh(new T.PlaneGeometry(24, 24), new T.ShadowMaterial({ opacity: .38 })); пл.position.z = сц.підлога; пл.receiveShadow = true; s.add(пл);
    const л = []; for (let і = -6; і <= 6; і++) if (і) л.push(і, -6, 0, і, 6, 0, -6, і, 0, 6, і, 0);
    const ґ = new T.LineSegments(буфер(л), new T.LineBasicMaterial({ color: "#7d9186", transparent: true, opacity: .45 })); ґ.position.z = сц.підлога + .002; s.add(ґ);
    [["#ff6a5a", [-6, 0, 0, 6, 0, 0]], ["#8fdc5a", [0, -6, 0, 0, 6, 0]]].concat(сц.осі ? [["#6ab7ff", [0, 0, 0, 0, 0, 4]]] : []).forEach(function (о) { const q = new T.LineSegments(буфер(о[1]), new T.LineBasicMaterial({ color: о[0] })); q.position.z = сц.підлога + .004; s.add(q); });
    return (живе = { сц: сц, s: s, к: к, св: св, тіла: [] });
  }

  /* ---------- Художник без WebGL ---------- */
  let аркуш = null;
  function rgb(ф) { const м = /^#(..)(..)(..)$/.exec(ф || "#b9bec2"); return м ? [1, 2, 3].map(function (і) { return parseInt(м[і], 16); }) : [185, 190, 194]; }
  function художник(сц, w, h, k) {
    const c = аркуш.getContext("2d"), п = проєкція(сц, w, h), усе = [], світло = одинич([-4, -6, 9]);
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, w, h);
    function риска(a, b, ф, т) { const A = п.т(a), B = п.т(b); if (A[2] < .1 || B[2] < .1) return; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.strokeStyle = ф; c.lineWidth = т; c.stroke(); }
    const z = сц.підлога; for (let і = -4; і <= 4; і++) { риска([і, -4, z], [і, 4, z], і ? "#5f7268" : "#8fdc5a", і ? 1 : 2); риска([-4, і, z], [4, і, z], і ? "#5f7268" : "#ff6a5a", і ? 1 : 2); }
    if (сц.осі) риска([0, 0, z], [0, 0, z + 4], "#6ab7ff", 2);
    сц.тіла.forEach(function (т) {
      if (т.сховано) return;
      const v = т.м.v.map(function (p) { return світ(т, p); }), ф = rgb(т.колір);
      т.м.f.forEach(function (г, і) {
        const w3 = г.map(function (q) { return v[q]; }), n = нормальТочок(w3), це = середнє(w3), лице = ск(n, мінус(це, п.к.п)) < 0, е = w3.map(п.т);
        if (е.some(function (p) { return p[2] < .1; })) return;
        const я = .45 + .6 * Math.max(0, ск(лице ? n : рази(n, -1), світло)), обрано = т.ред === "грані" && (т.виб || []).indexOf(і) !== -1;
        усе.push({ z: п.т(це)[2], е: е, ф: обрано ? "#ff9a45" : "rgb(" + ф.map(function (x) { return Math.min(255, Math.round(x * я)); }).join() + ")", а: т.привид ? .2 : 1, л: т.ред || т.сітка || т.привид ? "#14201a" : null });
      });
      if (т.ред === "вершини") v.forEach(function (p, і) { const e = п.т(p), о = (т.виб || []).indexOf(і) !== -1; усе.push({ z: e[2] - .3, т: e, ф: о ? "#ff8a2a" : "#14201a", r: о ? 8 : 5 }); });
      if (т.кільце || т.ред === "ребра") (т.кільце || (т.виб || []).map(function (і) { return ребра(т.м)[і]; })).forEach(function (р) { const a = п.т(v[р[0]]), b = п.т(v[р[1]]); усе.push({ z: Math.min(a[2], b[2]) - .1, е: [a, b], л: "#ff8a2a", т2: 5, а: 1 }); });
    });
    усе.sort(function (a, b) { return b.z - a.z; }).forEach(function (о) {
      c.beginPath();
      if (о.т) { c.arc(о.т[0], о.т[1], о.r, 0, 7); c.fillStyle = о.ф; c.fill(); return; }
      о.е.forEach(function (p, і) { if (і) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      if (о.ф) { c.closePath(); c.globalAlpha = о.а; c.fillStyle = о.ф; c.fill(); c.globalAlpha = 1; }
      c.strokeStyle = о.л || о.ф; c.lineWidth = о.т2 || 1; c.stroke();
    });
  }

  /* ---------- Цикл: малює лише видиме вікно й лише коли щось змінилося ---------- */
  function ближче(т, поле, ціль, к) {
    if (!т[поле]) { т[поле] = ціль.slice(); return true; }
    let рух = false;
    ціль.forEach(function (x, і) { const d = x - т[поле][і]; if (Math.abs(d) < 1e-3) { if (d) { т[поле][і] = x; рух = true; } } else { т[поле][і] += d * к; рух = true; } });
    return рух;
  }
  function цикл(мить) {
    const усі = document.querySelectorAll(".b9-view");
    if (!усі.length) { іде = false; return; }
    const el = Array.prototype.find.call(усі, function (e) { return e.offsetParent && СЦЕНИ[e.dataset.b9]; });
    if (!el) { setTimeout(function () { requestAnimationFrame(цикл); }, 200); return; }
    requestAnimationFrame(цикл);
    const сц = СЦЕНИ[el.dataset.b9], dt = Math.min(.1, (мить - (остання || мить)) / 1000), w = el.clientWidth, h = el.clientHeight;
    остання = мить;
    if (!w || !h || !пласке && !рендер) return;
    let рух = false;
    const к = спокійно ? 1 : 1 - Math.exp(-dt * 14);
    if (сц.анім) {
      const а = сц.анім, т = сц.тіла[0];
      if (а.грає) { а.кадр += dt * 24; if (а.кадр > а.кінець) { а.кадр = 1; а.кіл = (а.кіл || 0) + 1; } }
      const с = а.стан(а.кадр); т.поз = с.поз || т.поз; т.кут = с.кут || т.кут; т.масш = с.масш || т.масш; т._п = т._к = т._м = null;
      if (а._б !== а.кадр || а.грає) { рух = true; а._б = а.кадр; const місце = el.closest(".gb-scene"), н = місце && місце.querySelector(".b9-now"), г = місце && місце.querySelector(".b9-head"); if (н) н.textContent = Math.round(а.кадр); if (г) г.style.left = (а.кадр - 1) / (а.кінець - 1) * 100 + "%"; }
    }
    сц.тіла.forEach(function (т) { if (ближче(т, "_п", т.поз || [0, 0, 0], к)) рух = true; if (ближче(т, "_к", т.кут || [0, 0, 0], к)) рух = true; if (ближче(т, "_м", т.масш || [1, 1, 1], к)) рух = true; });
    const підпис = [сц.id, сц.аз, сц.вис, сц.відст, w, h, сц.тіла.length].join() + сц.тіла.map(function (т) { if (!якіСітки.has(т.м)) якіСітки.set(т.м, ++номерСітки); return (т._кл = [якіСітки.get(т.м), т.колір, т.метал, т.шорстк, т.гладко, т.сітка, т.привид, т.ред, (т.виб || []).join(), т.кільце ? т.кільце.length : ""].join("|")) + !!т.сховано; }).join(";");
    let п = пласке ? аркуш || (аркуш = Object.assign(document.createElement("canvas"), { className: "b9-cv" })) : рендер.domElement;
    if (п.parentNode !== el) { el.insertBefore(п, el.firstChild); рух = true; }
    if (!рух && сц._підпис === підпис && цикл.сц === сц) return;
    цикл.сц = сц; сц._підпис = підпис;
    const k = Math.min(window.devicePixelRatio || 1, 2);
    if (пласке) { if (п.width !== Math.round(w * k) || п.height !== Math.round(h * k)) { п.width = Math.round(w * k); п.height = Math.round(h * k); } художник(сц, w, h, k); }
    else {
      try {
        const ж = підготуй(сц);
        сц.тіла.forEach(function (т, і) {
          let в = ж.тіла[і];
          if (!в || в.кл !== т._кл) { if (в) { ж.s.remove(в.г); геть(в.г); } в = ж.тіла[і] = { кл: т._кл, г: збери(т) }; ж.s.add(в.г); }
          в.г.visible = !т.сховано; в.г.position.fromArray(т._п); в.г.scale.fromArray(т._м); в.г.rotation.set(т._к[0] * РАД, т._к[1] * РАД, т._к[2] * РАД, "ZYX");
        });
        ж.тіла.splice(сц.тіла.length).forEach(function (в) { ж.s.remove(в.г); геть(в.г); });
        if (рендер._w !== w || рендер._h !== h) { рендер.setPixelRatio(k); рендер.setSize(w, h, false); рендер._w = w; рендер._h = h; }
        ж.к.aspect = w / h; ж.к.fov = 2 * Math.atan(h / 2 / проєкція(сц, w, h).f) / РАД; ж.к.updateProjectionMatrix();
        ж.к.position.fromArray(камера(сц).п); ж.к.lookAt(сц.ціль[0], сц.ціль[1], сц.ціль[2]);
        рендер.render(ж.s, ж.к);
      } catch (п1) { if (window.console) console.warn("3D-сцена:", п1); стишитися(); return; }
    }
    if (сц.осі) { const пр = проєкція(сц, w, h); [[4.3, 0, 0], [0, 4.3, 0], [0, 0, 4.2]].forEach(function (p, і) { const е = пр.т(плюс(p, [0, 0, сц.підлога])), б = el.querySelectorAll(".b9-ax")[і]; if (б) { б.style.transform = "translate(" + (е[0] - 12).toFixed(1) + "px," + (е[1] - 14).toFixed(1) + "px)"; б.hidden = е[2] < .5 || е[0] < 14 || е[0] > w - 14 || е[1] < 14 || е[1] > h - 14; } }); }
  }

  /* ---------- Мишка, палець, стрілки ---------- */
  function керуй(д, візьми) {
    const д0 = д.сцена;
    д0.addEventListener("pointerdown", function (e) {
      const в = e.target.closest(".b9-view"), сц = в && СЦЕНИ[в.dataset.b9];
      if (!сц || e.button > 0) return;
      let x = e.clientX, y = e.clientY, шлях = 0;
      function рух(ev) { шлях += Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y); if (шлях > 5) { сц.аз -= (ev.clientX - x) * .5; сц.вис = Math.max(-20, Math.min(89, сц.вис + (ev.clientY - y) * .4)); } x = ev.clientX; y = ev.clientY; }
      function кінець(ev) {
        window.removeEventListener("pointermove", рух); window.removeEventListener("pointerup", кінець); window.removeEventListener("pointercancel", кінець);
        const с = візьми();
        if (ev.type === "pointercancel" || !с || с.мить) return;
        if (шлях > 5) { с.дій("оберт", "", true); return; }
        const р = в.getBoundingClientRect(), н = влучив(сц, р.width, р.height, ev.clientX - р.left, ev.clientY - р.top);
        if (н !== null) с.дій("пік", String(н)); else if (сц.тіла.some(function (т) { return т.ред; })) с.дій("пік", "-1");
      }
      window.addEventListener("pointermove", рух); window.addEventListener("pointerup", кінець); window.addEventListener("pointercancel", кінець);
    });
    д0.addEventListener("keydown", function (e) {
      const в = e.target.closest && e.target.closest(".b9-view"), сц = в && СЦЕНИ[в.dataset.b9], к = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key], с = візьми();
      if (!сц) return;
      if (к) { e.preventDefault(); сц.аз += к[0]; сц.вис = Math.max(-20, Math.min(89, сц.вис + к[1])); }
      else if (e.key === "Enter" && с && !с.мить) { e.preventDefault(); const н = влучив(сц, в.clientWidth, в.clientHeight, в.clientWidth / 2, в.clientHeight / 2); if (н !== null) с.дій("пік", String(н)); }
    });
  }

  window.СІТКА = { куб: куб, циліндр: циліндр, конус: конус, куля: куля, тор: тор, площина: площина, разом: разом, зсунь: зсунь, розтягни: розтягни, екструд: екструд, вставка: вставка, петля: петля, потовщ: потовщ, гладь: гладь, нормаль: нормаль, центр: центр, ребра: ребра, сцена: сцена, вікно: вікно, керуй: керуй, проєкція: проєкція,
    стан: function (id) { return id ? СЦЕНИ[id] : { пласке: пласке, готово: !!рендер || пласке }; } };
})();

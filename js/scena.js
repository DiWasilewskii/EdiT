/* =====================================================================
   EdiT — ТРИВИМІРНІ СЦЕНИ ДЛЯ ВПРАВ (js/vpravy.js)
   ---------------------------------------------------------------------
   Малює бібліотека Three.js (js/lib/three.module.min.js, ліцензія MIT).
   Вона завантажується, лише коли на екрані з'являється перша вправа-гра.

   Як це влаштовано: написи, картки й кнопки лишаються звичайним HTML, а
   3D-предмети стоять під ними. Одна одиниця сцени = один піксель, тому
   вагон, ракета чи острів щокадру стає точно на місце свого елемента —
   і їде разом із ним, коли елемент рухає CSS.

     СЦЕНА.додати(el, "потяг") → { шнури(список), прибрати() }
   Види: потяг, ракети, кошики, річка, острови, театр, щит, стіл.
   Якщо відеокарта не тягне 3D, лишається пласке тло (клас is-3d не ставимо).
   Показати сторінку без 3D: додайте ?2d до адреси перед #.
   ===================================================================== */
(function () {
  "use strict";
  const спокійно = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let вимкнено = /[?&]2d\b/.test(location.search);
  let T = null, рендер = null, оточення = null, якість = 0, завантаження = null;
  let усі = [], жива = null, годинник = 0, рахунок = { n: 0, мс: 0 };

  /* ---------- Матеріали й форми ---------- */
  let кеш = {};
  function мат(колір, о) {
    о = о || {};
    const ключ = колір + JSON.stringify(о);
    return кеш[ключ] || (кеш[ключ] = new T.MeshStandardMaterial(Object.assign({ color: колір, roughness: .42, metalness: 0 }, о)));
  }
  function метал(к) { return мат(к || "#c9d0d4", { metalness: .85, roughness: .28 }); }
  function світло(к, сила) { return мат(к, { emissive: к, emissiveIntensity: сила || 1 }); }
  function сітка(гео, м, x, y, z) { const с = new T.Mesh(гео, м); с.position.set(x || 0, y || 0, z || 0); с.castShadow = с.receiveShadow = true; return с; }
  function куля(р, м, x, y, z, sx, sy, sz) { const д = р < 8 ? [10, 8] : р < 20 ? [16, 12] : [28, 20], с = сітка(new T.SphereGeometry(р, д[0], д[1]), м, x, y, z); if (р > 1 && р < 8) с.castShadow = false; с.scale.set(sx || 1, sy || 1, sz || 1); return с; }
  function циліндр(а, б, h, м, x, y, z, n) { return сітка(new T.CylinderGeometry(а, б, h, n || 32), м, x, y, z); }
  function контурПрямокутника(w, h, r) {
    const с = new T.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - .1, h / 2 - .1);
    с.moveTo(x + r, y); с.lineTo(x + w - r, y); с.quadraticCurveTo(x + w, y, x + w, y + r); с.lineTo(x + w, y + h - r); с.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    с.lineTo(x + r, y + h); с.quadraticCurveTo(x, y + h, x, y + h - r); с.lineTo(x, y + r); с.quadraticCurveTo(x, y, x + r, y);
    return с;
  }
  // Брус із заокругленими ребрами
  function брус(w, h, d, r, м, x, y, z) {
    const б = Math.min(r, w / 3, h / 3, d / 3);
    const г = new T.ExtrudeGeometry(контурПрямокутника(w - 2 * б, h - 2 * б, Math.max(1, r - б * .4)), { depth: Math.max(.5, d - 2 * б), bevelEnabled: true, bevelSize: б, bevelThickness: б, bevelSegments: 4, curveSegments: 6 });
    г.translate(0, 0, -(d - 2 * б) / 2);
    return сітка(г, м, x, y, z);
  }
  function точіння(точки, м, n) { return сітка(new T.LatheGeometry(точки.map(function (т) { return new T.Vector2(т[0], т[1]); }), n || 40), м); }
  function група() { const г = new T.Group(); for (let і = 0; і < arguments.length; і++) if (arguments[і]) г.add(arguments[і]); return г; }
  function шум(x, y, z) { return Math.sin(x * 1.7 + y * 2.3) * .5 + Math.sin(y * 3.1 - z * 1.9 + 1) * .3 + Math.sin(z * 4.3 + x * 2.9 + 2) * .2; }
  function погнути(с, сила, крок) {   // нерівна поверхня: камінь, пагорб
    const п = с.geometry.attributes.position;
    for (let і = 0; і < п.count; і++) {
      const x = п.getX(і), y = п.getY(і), z = п.getZ(і), к = 1 + шум(x / крок, y / крок, z / крок) * сила;
      п.setXYZ(і, x * к, y * к, z * к);
    }
    с.geometry.computeVertexNormals();
    return с;
  }
  let випадок = 1;
  function вип(а, б) { випадок = (випадок * 16807) % 2147483647; return а + (б - а) * (випадок / 2147483647); }
  function полотно(w, h, малюй) {
    const к = document.createElement("canvas"); к.width = w; к.height = h; малюй(к.getContext("2d"), w, h);
    const т = new T.CanvasTexture(к); т.colorSpace = T.SRGBColorSpace; т.wrapS = т.wrapT = T.RepeatWrapping; т.anisotropy = 4; return т;
  }
  function дерево(колір, темний) {   // дошки з волокнами
    return полотно(512, 512, function (к, w, h) {
      for (let д = 0; д < 4; д++) {
        к.fillStyle = колір; к.fillRect(0, д * 128, w, 128);
        к.globalAlpha = .1 + д % 2 * .06; к.fillStyle = темний; к.fillRect(0, д * 128, w, 128); к.globalAlpha = 1;
        к.strokeStyle = темний;
        for (let і = 0; і < 26; і++) {
          const y = д * 128 + 6 + вип(0, 116), а = вип(1, 5); к.globalAlpha = вип(.08, .3); к.lineWidth = вип(.6, 2.4);
          к.beginPath(); for (let x = 0; x <= w; x += 16) к.lineTo(x, y + Math.sin(x / 512 * Math.PI * 2 * 2 + і) * а); к.stroke();
        }
        к.globalAlpha = .75; к.fillStyle = "#2b1608"; к.fillRect(0, д * 128, w, 3); к.globalAlpha = 1;
      }
    });
  }
  function плетіння() {
    return полотно(128, 128, function (к) {
      к.fillStyle = "#7a4a1e"; к.fillRect(0, 0, 128, 128);
      for (let р = 0; р < 4; р++) for (let с = 0; с < 4; с++) {
        const г = (р + с) % 2 ? к.createLinearGradient(с * 32, 0, с * 32 + 32, 0) : к.createLinearGradient(0, р * 32, 0, р * 32 + 32);
        г.addColorStop(0, "#8f5a28"); г.addColorStop(.5, (р + с) % 2 ? "#e3b071" : "#f0c78c"); г.addColorStop(1, "#8f5a28");
        к.fillStyle = г; к.beginPath(); к.roundRect(с * 32 + 1.5, р * 32 + 1.5, 29, 29, 7); к.fill();
      }
    });
  }

  /* ---------- Готові предмети ---------- */
  const П = {
    ялинка: function (к) {
      const г = група(циліндр(6, 9, 34, мат("#7a4a26", { roughness: .9 }), 0, 17, 0, 12));
      [[44, 62, 58], [35, 54, 92], [24, 48, 124]].forEach(function (я, і) { const с = сітка(new T.ConeGeometry(я[0], я[1], 14, 3), мат(["#2f7a3a", "#3a8c45", "#49a052"][і], { roughness: .85 }), 0, я[2], 0); погнути(с, .07, 13); г.add(с); });
      г.scale.setScalar(к || 1); return г;
    },
    дерево: function (к) {
      const г = група(циліндр(7, 11, 60, мат("#8a5630", { roughness: .9 }), 0, 30, 0, 12));
      [[0, 92, 0, 38], [-27, 74, 8, 26], [27, 78, 6, 27], [4, 72, 24, 25], [-8, 116, 2, 24]].forEach(function (к2, і) { г.add(погнути(куля(к2[3], мат(["#5fa03e", "#4f8d33", "#6db04a"][і % 3], { roughness: .85 }), к2[0], к2[1], к2[2]), .07, 11)); });
      г.scale.setScalar(к || 1); return г;
    },
    хмара: function (к) {
      const м = мат("#ffffff", { roughness: 1, emissive: "#b9d4e6", emissiveIntensity: .35 }), г = група();
      [[0, 0, 0, 40], [44, -6, 4, 31], [-44, -8, 2, 30], [18, 22, -6, 30], [-20, 16, 8, 28], [74, -14, 0, 19], [-73, -15, 0, 18]].forEach(function (б) { const с = куля(б[3], м, б[0], б[1], б[2]); с.castShadow = false; г.add(с); });
      г.scale.setScalar(к || 1); return г;
    },
    квітка: function (колір, к) {
      const г = група(циліндр(1.6, 2, 22, мат("#3f8a34"), 0, 11, 0, 6), куля(4.6, мат("#ffcf3f"), 0, 24, 3));
      for (let і = 0; і < 6; і++) { const а = і * Math.PI / 3; г.add(куля(5, мат(колір), Math.cos(а) * 7, 24 + Math.sin(а) * 7, 0, 1, 1, .5)); }
      г.scale.setScalar(к || 1); return г;
    },
    колесо: function (р) {
      const г = група(); const ш = циліндр(р, р, 12, мат("#2b2824", { roughness: .7 })); ш.rotation.x = Math.PI / 2;
      const о = сітка(new T.TorusGeometry(р * .8, р * .13, 10, 28), метал(), 0, 0, 6), в = циліндр(р * .26, р * .26, 18, метал("#ffcf6b")); в.rotation.x = Math.PI / 2;
      г.add(ш, о, в);
      for (let і = 0; і < 3; і++) { const с = сітка(new T.BoxGeometry(р * 1.6, р * .16, 4), метал(), 0, 0, 6); с.rotation.z = і * Math.PI / 3; г.add(с); }
      return г;
    }
  };

  /* ---------- Сцена: камера, світло, актори ---------- */
  function створити(з) {
    const w = з.el.clientWidth, h = з.el.clientHeight, с = { w: w, h: h, s: new T.Scene(), актори: [], рухи: [], дим: [], час: 0, з: з };
    випадок = 77;
    const кут = 36;
    с.D = h / 2 / Math.tan(кут / 2 * Math.PI / 180);
    с.к = new T.PerspectiveCamera(кут, w / h, 20, 9000); с.к.position.z = с.D;
    с.s.environment = оточення; с.s.environmentIntensity = .55;
    с.небо = new T.HemisphereLight("#dff0ff", "#7d8a55", .75);
    с.сонце = new T.DirectionalLight("#fff1d6", 2.3);
    с.сонце.position.set(-w * .35, h * 1.1 + 200, 620);
    const т = с.сонце.shadow, м = Math.max(w, h) * .62 + 60;
    с.сонце.castShadow = якість < 2; т.mapSize.set(2048, 2048); т.radius = 5; т.normalBias = 2; т.bias = -.0006;
    Object.assign(т.camera, { left: -м, right: м, top: м, bottom: -м, near: 10, far: 3200 });
    с.s.add(с.небо, с.сонце, с.сонце.target);
    с.X = function (px) { return px - w / 2; }; с.Y = function (py) { return h / 2 - py; };
    // Поставити предмет у глибину: x, y — частки видимого поля на цій глибині
    с.даль = function (що, x, y, z) { const к = (с.D - z) / с.D; що.position.set(x * w / 2 * к, y * h / 2 * к, z); с.s.add(що); return що; };
    // Актор стоїть під HTML-елементом і рухається разом із ним
    с.актор = function (ел, будуй, о) { if (ел) с.актори.push(Object.assign({ ел: ел, будуй: будуй, w: 0, h: 0, г: null }, о)); };
    ВИДИ[з.вид](с, з.el, w, h);
    return с;
  }
  function поставити(с, а, поле) {
    const w = а.ел.offsetWidth, h = а.ел.offsetHeight;
    if (!w) { if (а.г) а.г.visible = false; return; }
    if (!а.г || Math.abs(w - а.w) > 1 || Math.abs(h - а.h) > 1) {
      if (а.г) { с.s.remove(а.г); викинути(а.г); }
      а.w = w; а.h = h; а.г = а.будуй(w, h); с.s.add(а.г);
    }
    const р = а.ел.getBoundingClientRect(), x = с.X(р.left + р.width / 2 - поле.left), y = с.Y(р.top + р.height / 2 - поле.top);
    а.dx = а.x === undefined ? 0 : x - а.x; а.x = x; а.y = y;
    const z = а.г.userData.z || 0, k = (с.D - z) / с.D;
    а.г.visible = true; а.г.position.set(x * k, y, z); а.г.scale.setScalar((р.width / w || 1) * k);
    if (а.рух) а.рух(а.г, а);
  }
  // Предмет, збудований углиб від z: середина стає на z, а перспективу враховує поставити()
  function глиб(г, z) { г.children.forEach(function (д) { д.position.z -= z; }); г.userData.z = z; return г; }
  function викинути(о) { о.traverse(function (д) { if (д.geometry) д.geometry.dispose(); }); }

  // Клуби диму й полум'я
  function пихнути(с, x, y, z, о) {
    if (спокійно || с.дим.length > 90) return;
    const к = куля(о.р, о.м, x, y, z); к.castShadow = false; с.s.add(к);
    с.дим.push({ к: к, vx: о.vx || 0, vy: о.vy || 0, ж: 0, д: о.д || 1.6, ріст: о.ріст || 2 });
  }

  function земля(с, y, колір) {
    const г = new T.PlaneGeometry(9000, 3600, 90, 40); г.rotateX(-Math.PI / 2);
    const п = г.attributes.position;
    for (let і = 0; і < п.count; і++) { const z = п.getZ(і); if (z < -100) п.setY(і, шум(п.getX(і) / 300, 0, z / 260) * Math.min(26, (-z - 100) * .06)); }
    г.computeVertexNormals();
    const м = сітка(г, мат(колір, { roughness: .95 }), 0, y, -1500); м.castShadow = false; с.s.add(м); return м;
  }
  function краєвид(с, y) {
    земля(с, y, "#4f8a30");
    [[-.8, -1500, 620, "#6aa544"], [.35, -1750, 760, "#82b65a"], [1.05, -1300, 560, "#5d9a3b"], [-1.5, -1150, 480, "#558f36"]].forEach(function (п) {
      const к = погнути(куля(п[2], мат(п[3], { roughness: 1 }), 0, 0, 0, 1.5, .52, .7), .035, 210); с.даль(к, п[0], 0, п[1]); к.position.y = y - 60; к.castShadow = false;
    });
    const n = с.w < 620 ? 7 : 15;
    for (let і = 0; і < n; і++) {
      const бік = і % 2 ? 1 : -1, z = -вип(150, 760), д = вип(0, 1) > .45 ? П.ялинка(вип(.9, 1.5)) : П.дерево(вип(.9, 1.4));
      с.даль(д, бік * вип(.5, 1.02), 0, z); д.position.y = y - 4; д.rotation.y = вип(0, 6);
    }
    хмари(с, [[-.72, .74, -700, .95], [.66, .8, -900, 1.3], [.36, .5, -1500, 1.1]]);
  }
  function хмари(с, сп) { сп.forEach(function (х, і) { const к = с.даль(П.хмара(х[3]), х[0], х[1], х[2]), x0 = к.position.x; с.рухи.push(function (ч) { к.position.x = x0 + Math.sin(ч * .12 + і * 2) * 60; }); }); }
  function трава(с, y, zА, zБ, n) {
    const г = new T.ConeGeometry(2.2, 15, 4), м = new T.InstancedMesh(г, мат("#5fa036", { roughness: 1 }), n), о = new T.Object3D();
    for (let і = 0; і < n; і++) { о.position.set(вип(-.62, .62) * с.w, y + 6, вип(zА, zБ)); о.rotation.set(вип(-.3, .3), 0, вип(-.35, .35)); о.scale.setScalar(вип(.7, 1.5)); о.updateMatrix(); м.setMatrixAt(і, о.matrix); }
    м.receiveShadow = true; с.s.add(м);
  }
  function низ(с, ел) { return с.Y(ел.getBoundingClientRect().bottom - с.з.el.getBoundingClientRect().top); }
  const колір = function (ел) { return ел.style.getPropertyValue("--c").trim() || "#E8731C"; };

  function старт(с, el, що) {
    const г = el.querySelector(".vp-hero"), x = що.position.x, y = що.position.y;
    if (!г) return;
    що.visible = false; с.s.add(що);
    с.рухи.push(function () {
      // Стоїть під Тайгером, доки він не стрибнув на перше місце
      if (!el.querySelector(".is-full")) { const р = г.getBoundingClientRect(), п = el.getBoundingClientRect(); с.з.місце = [р.left + р.width / 2 - п.left, р.bottom - п.top]; }
      if (!с.з.місце) return;
      що.visible = true; що.position.x = x + с.X(с.з.місце[0]); що.position.y = y + с.Y(с.з.місце[1]);
    });
  }

  const ВИДИ = {
    /* ----- Потяг ----- */
    "потяг": function (с, el) {
      const баки = el.querySelector(".vp-bins"), y = низ(с, баки) + 5;
      краєвид(с, y - 9);
      трава(с, y - 9, -140, -56, 220); трава(с, y - 9, 40, 90, 60);
      const шпали = new T.InstancedMesh(new T.BoxGeometry(13, 7, 92), мат("#6e4526", { roughness: .95 }), 70), о = new T.Object3D();
      for (let і = 0; і < 70; і++) { о.position.set((і - 35) * 34, y - 6, -24); о.updateMatrix(); шпали.setMatrixAt(і, о.matrix); }
      шпали.castShadow = шпали.receiveShadow = true; с.s.add(шпали);
      [6, -54].forEach(function (z) { с.s.add(сітка(new T.BoxGeometry(2600, 5, 5), метал("#b9c2c7"), 0, y, z)); });
      function колеса(г, xs, R, w, h) { г.userData.колеса = []; xs.forEach(function (x) { [4, -56].forEach(function (z) { const к = П.колесо(R); к.position.set(x, -h / 2 - 31 + R + 3, z); г.add(к); г.userData.колеса.push([к, R]); }); }); }
      function котити(г, а) { г.userData.колеса.forEach(function (к) { к[0].rotation.z -= а.dx / к[1]; }); }
      el.querySelectorAll(".vp-bin").forEach(function (б) {
        с.актор(б, function (w, h) {
          const к = колір(б), г = група(брус(w, h - 6, 74, 13, мат(к, { roughness: .3 }), 0, 3, -38));
          г.add(брус(w - 26, 8, 48, 3, мат("#2b2420", { roughness: 1 }), 0, h / 2 - 2, -38));
          г.add(брус(w + 8, 9, 82, 4, метал("#e9c46a"), 0, -h / 2 + 5, -38));
          г.add(брус(w - 14, 13, 58, 5, мат("#37322b"), 0, -h / 2 - 8, -36));
          [-1, 1].forEach(function (б2) { for (let і = 0; і < 4; і++) г.add(куля(3.2, метал("#ffe2a0"), б2 * (w / 2 - 9), -h / 2 + 24 + і * (h - 48) / 3, 0)); });
          const з = циліндр(5, 5, 26, метал("#8b9092"), w / 2 + 9, -h / 2 + 2, -34); з.rotation.z = Math.PI / 2; г.add(з);
          колеса(г, w > 200 ? [-w * .34, w * .34] : [-w * .28, w * .28], 17, w, h); return г;
        }, { рух: котити });
      });
      с.актор(el.querySelector(".vp-loco"), function (w, h) {
        const ч = мат("#c8371f", { roughness: .25 }), п = мат("#f07f22", { roughness: .25 }), г = група();
        const В = група(брус(74, 92, 76, 9, ч, -37, 6, -40), брус(90, 12, 92, 6, мат("#37322b"), -37, 56, -38), брус(154, 14, 66, 5, мат("#37322b"), 0, -46, -38), брус(154, 5, 72, 2, метал("#e9c46a"), 0, -38, -38));
        const в = сітка(new T.TorusGeometry(24, 4, 10, 32), метал("#ffd98a"), -37, 12, 0); В.add(в, циліндр(23, 23, 3, мат("#3d2a20", { roughness: 1 }), -37, 12, -1).rotateX(Math.PI / 2));
        const к = циліндр(29, 29, 80, п, 36, -6, -38); к.rotation.z = Math.PI / 2; В.add(к);
        [8, 34, 62].forEach(function (x) { const о2 = сітка(new T.TorusGeometry(29.5, 2.6, 8, 40), метал("#ffd98a"), x, -6, -38); о2.rotation.y = Math.PI / 2; В.add(о2); });
        const н = куля(28, метал("#5c5650"), 75, -6, -38, .4, 1, 1); В.add(н, куля(9, світло("#fff0b0", 1.6), 84, -2, -38, .7, 1, 1));
        const т = точіння([[9, 0], [9, 26], [18, 42], [18, 47], [12, 47]], мат("#37322b", { roughness: .3, metalness: .4 })); т.position.set(52, 20, -38); В.add(т);
        const д = куля(12, метал("#ffd98a"), 22, 24, -38, 1, 1.1, 1); В.add(д);
        const ґ = сітка(new T.ConeGeometry(34, 40, 4), метал("#8b9092"), 80, -60, -38); ґ.rotation.set(0, Math.PI / 4, 0); ґ.scale.set(.9, .75, 1); В.add(ґ);
        г.add(В); колеса(г, [-52, -14], 21, w, h - 26); г.userData.в = В;
        const г2 = []; [28, 58].forEach(function (x) { const к2 = П.колесо(14); к2.position.set(x, -h / 2 - 1, 4); г.add(к2); г2.push([к2, 14]); }); г.userData.колеса = г.userData.колеса.concat(г2);
        return г;
      }, { рух: function (г, а) {
        котити(г, а); г.userData.в.position.y = спокійно ? 0 : Math.sin(с.час * 9) * .7;
        const швидко = Math.abs(а.dx) > 1;
        if (с.час - (а.пих || 0) > (швидко ? .06 : .5)) { а.пих = с.час; пихнути(с, а.x + 52, а.y + 70, -38, { р: 8, м: мат("#f4f6f7", { roughness: 1, transparent: true, opacity: .8 }), vx: швидко ? -80 : 12, vy: 62, ріст: 3.2 }); }
      } });
    },

    /* ----- Ракети ----- */
    "ракети": function (с, el, w, h) {
      const баки = el.querySelector(".vp-bins"), y = низ(с, баки) - 8;
      с.небо.color.set("#8fa4e8"); с.небо.groundColor.set("#3a3560"); с.небо.intensity = .8; с.сонце.color.set("#fff4e0"); с.сонце.intensity = 3;
      const зорі = new T.BufferGeometry(), т = []; for (let і = 0; і < 420; і++) т.push(вип(-3400, 3400), вип(-900, 2000), вип(-3600, -2600));
      зорі.setAttribute("position", new T.Float32BufferAttribute(т, 3));
      const зм = new T.PointsMaterial({ color: "#ffffff", size: 38, sizeAttenuation: true, transparent: true, map: пляма(), depthWrite: false }); с.s.add(new T.Points(зорі, зм));
      с.рухи.push(function (ч) { зм.opacity = .8 + Math.sin(ч * 2) * .2; });
      const зем = земля(с, y - 26, "#8d8fb0"); зем.material = мат("#77789a", { roughness: 1 });
      for (let і = 0; і < 12; і++) { const R = вип(24, 70), к = сітка(new T.TorusGeometry(R, R * .2, 10, 30), мат("#8a8bac", { roughness: 1 })); к.rotation.x = -Math.PI / 2; к.scale.z = .45; с.даль(к, вип(-1, 1), 0, -вип(120, 900)); к.position.y = y - 27; }
      const пл = група(погнути(куля(95, мат("#c46ad0", { roughness: .6 })), .03, 40)), кі = сітка(new T.RingGeometry(120, 180, 64), new T.MeshBasicMaterial({ color: "#f2c98a", side: T.DoubleSide, transparent: true, opacity: .85 })); кі.rotation.x = 1.25; пл.add(кі); пл.rotation.z = .35; с.даль(пл, -.74, .5, -950);
      const мі = погнути(куля(110, мат("#ffe6a6", { roughness: .9, emissive: "#b98a3a", emissiveIntensity: .25 })), .05, 34); с.даль(мі, .78, .62, -900);
      const зе = полотно(512, 256, function (к) { к.fillStyle = "#2f7fd0"; к.fillRect(0, 0, 512, 256); к.fillStyle = "#6fbf55"; for (let і = 0; і < 26; і++) { к.beginPath(); к.ellipse(вип(0, 512), вип(40, 216), вип(20, 60), вип(12, 34), вип(0, 3), 0, 7); к.fill(); } к.fillStyle = "#ffffffcc"; for (let і = 0; і < 22; і++) { к.beginPath(); к.ellipse(вип(0, 512), вип(0, 256), вип(20, 50), 6, 0, 0, 7); к.fill(); } });
      const зл = куля(80, new T.MeshStandardMaterial({ map: зе, roughness: .5 })); с.даль(зл, .3, .8, -1500);
      с.рухи.push(function (ч) { пл.rotation.y = ч * .1; мі.rotation.y = ч * .05; зл.rotation.y = ч * .15; });
      el.querySelectorAll(".vp-bin").forEach(function (б) {
        с.актор(б, function (w, h) {
          const г = група(), к = колір(б), К = група(), R = w / 2, d = Math.min(.62, 62 / R), бл = мат("#e9e6df", { roughness: .22 }), H = 108, рад = function (т) { return R * Math.pow(1 - Math.pow(т, 1.75), .8); }, ніс = Array.from({ length: 25 }, function (_, і) { return [Math.max(.1, рад(і / 24)), h / 2 + H * і / 24]; }), кол = мат(к, { roughness: .22 });
          К.add(точіння([[R * .55, -h / 2 - 8], [R * .8, -h / 2 + 4], [R * .96, -h / 2 + 30], [R, 0], [R, h / 2 + 2]], кол));
          К.add(точіння(ніс, бл, 56));
          const о = сітка(new T.TorusGeometry(R, 4.5, 10, 56), метал("#ffd98a"), 0, h / 2 + 1); о.rotation.x = Math.PI / 2; К.add(о);
          const о2 = о.clone(); о2.position.y = -h / 2 + 26; о2.scale.setScalar(.965); К.add(о2);
          К.scale.z = d; К.position.z = -R * d; г.add(К);
          const ів = група(сітка(new T.TorusGeometry(17, 4, 12, 32), метал("#ffd98a")), куля(16, мат("#5cc0f0", { roughness: .05, emissive: "#1b6fa8", emissiveIntensity: .5 }), 0, 0, 0, 1, 1, .35)); ів.position.set(0, h / 2 + 40, -R * d + рад(40 / H) * d + 1); ів.rotation.x = -.32; г.add(ів);
          г.add(циліндр(1.6, 1.6, 22, метал(), 0, h / 2 + H + 8, -R * d, 8), куля(5, світло("#ff5a3c", 1.6), 0, h / 2 + H + 21, -R * d));
          const п = new T.Shape(); п.moveTo(0, 0); п.quadraticCurveTo(24, -18, 26, -58); п.lineTo(8, -46); п.lineTo(0, -42); п.closePath();
          const пг = new T.ExtrudeGeometry(п, { depth: 7, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2 });
          [1, -1].forEach(function (бік) { const с2 = сітка(пг, мат("#e0402a", { roughness: .3 }), бік * (R - 7), -h / 2 + 42, -R * d - 4); с2.scale.x = бік; if (бік < 0) с2.material = мат("#e0402a", { roughness: .3, side: T.DoubleSide }); г.add(с2); });
          const соп = точіння([[14, 0], [26, -16]], мат("#4a4640", { metalness: .8, roughness: .4, side: T.DoubleSide })); соп.position.set(0, -h / 2 - 4, -R * d); г.add(соп);
          const вог = група(); [[17, 60, "#ff7a1a"], [11, 42, "#ffd04a"], [6, 26, "#fffbe0"]].forEach(function (я, і) { const м = new T.MeshBasicMaterial({ color: я[2], transparent: true, opacity: .92 }), k = new T.Mesh(new T.ConeGeometry(я[0], я[1], 20), м); k.rotation.x = Math.PI; k.position.set(0, -я[1] / 2, і * 4); вог.add(k); });
          вог.position.set(0, -h / 2 - 16, -R * d + 6); г.add(вог); г.userData.вог = вог; return глиб(г, -R * d);
        }, { рух: function (г, а) {
          const йде = баки.classList.contains("is-go"), в = г.userData.вог; в.visible = йде; if (!йде) return;
          в.scale.set(1.3 + Math.sin(с.час * 50) * .12, 1.7 + Math.sin(с.час * 37) * .35, 1.3);
          if (а.y < -с.h * .1 && с.час - (а.пих || 0) > .05) { а.пих = с.час; пихнути(с, а.x + (Math.random() - .5) * 60, y - 8, 10, { р: 13, м: мат("#e9e6f2", { roughness: 1, transparent: true, opacity: .85 }), vx: (Math.random() - .5) * 240, vy: 16, ріст: 2.6 }); }
        } });
      });
    },

    /* ----- Кошики ----- */
    "кошики": function (с, el) {
      const баки = el.querySelector(".vp-bins"), y = низ(с, баки) - 2, тк = плетіння();
      краєвид(с, y); трава(с, y, -170, 70, 420);
      квіти(с, y, 34); метелики(с, 3);
      el.querySelectorAll(".vp-bin").forEach(function (б) {
        с.актор(б, function (w, h) {
          const г = група(), К = група(), R = w / 2, d = Math.min(.55, 72 / R), т = тк.clone(); т.repeat.set(Math.round(w / 9), Math.round(h / 34)); т.needsUpdate = true;
          const м = new T.MeshStandardMaterial({ map: т, bumpMap: т, bumpScale: 5, roughness: .75 });
          К.add(точіння([[.1, -h / 2], [R * .84, -h / 2], [R * .92, -h / 2 + 12], [R * .98, 0], [R, h / 2]], м, 56));
          const дно = сітка(new T.CircleGeometry(R * .95, 40), мат("#4a2c12", { roughness: 1 }), 0, h / 2 - 8); дно.rotation.x = -Math.PI / 2; К.add(дно);
          [[h / 2, 8, колір(б)], [h / 2 - 13, 5, "#a8703a"], [-h / 2 + 7, 6, "#a8703a"]].forEach(function (о, і) { const к = сітка(new T.TorusGeometry(R * (і === 2 ? .9 : 1), о[1], 12, 64), мат(о[2], { roughness: .5 }), 0, о[0]); к.rotation.x = Math.PI / 2; К.add(к); });
          К.scale.z = d; К.position.z = -R * d; г.add(К);
          const ру = сітка(new T.TorusGeometry(R * .72, 7, 12, 48, Math.PI), мат("#b57a40", { roughness: .6, bumpMap: т, bumpScale: 3 }), 0, h / 2 - 4, -R * d); ру.scale.y = Math.min(1, 62 / (R * .72)); г.add(ру);
          const бант = мат(колір(б), { roughness: .4 }); [-1, 1].forEach(function (я) { const л = куля(13, бант, я * 15, h / 2 + 52, -R * d + 8, 1.25, .75, .5); л.rotation.z = я * .4; г.add(л); }); г.add(куля(6.5, бант, 0, h / 2 + 51, -R * d + 11));
          return глиб(г, -R * d);
        });
      });
    },

    /* ----- Річка: вид згори, вода і береги — шейдер ----- */
    "річка": function (с, el, w, h) {
      const слоти = Array.prototype.slice.call(el.querySelectorAll(".vp-slot")).slice(0, 8), центри = [];
      for (let і = 0; і < 8; і++) центри.push(new T.Vector4(0, 9999, 1, 1));
      const м = new T.ShaderMaterial({
        uniforms: { t: { value: 0 }, r: { value: new T.Vector2(w, h) }, k: { value: центри } },
        vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader: ВОДА
      });
      const вода = new T.Mesh(new T.PlaneGeometry(w + 80, h + 80), м); вода.position.z = -14; с.s.add(вода);
      с.рухи.push(function (ч) { м.uniforms.t.value = ч; });
      с.сонце.position.set(-w * .4, h * .8, 700);
      // Береги: кущі, квіти, каміння
      const n = Math.round(w / 46);
      for (let і = 0; і < n; і++) {
        const x = -w / 2 + (і + .5) * w / n + вип(-12, 12), верх = і % 2, yy = (верх ? 1 : -1) * (h / 2 - вип(2, 13));
        if (вип(0, 1) > .45) { const г = група(); for (let j = 0; j < 4; j++) г.add(погнути(куля(вип(10, 17), мат(["#4f9a3a", "#62ad48", "#3f8733"][j % 3], { roughness: .9 }), вип(-14, 14), вип(-8, 8), вип(0, 8)), .1, 7)); г.position.set(x, yy, -8); с.s.add(г); }
        else for (let j = 0; j < 3; j++) { const к = ["#ffffff", "#ffb3cf", "#ffd84a", "#b79cf0"][(і + j) % 4], г = група(куля(3.4, мат("#ffb52e"), 0, 0, 3)); for (let q = 0; q < 5; q++) г.add(куля(3.9, мат(к), Math.cos(q * 1.257) * 5.4, Math.sin(q * 1.257) * 5.4, 0, 1, 1, .5)); г.position.set(x + вип(-16, 16), yy + вип(-6, 6), 0); с.s.add(г); }
      }
      // Латаття
      for (let і = 0; і < Math.max(4, w / 150); і++) {
        const лист = сітка(new T.CylinderGeometry(вип(15, 23), 15, 3, 30, 1, false, .3, 5.7), мат("#4c9b48", { roughness: .6 })); лист.rotation.x = Math.PI / 2;
        const г = група(лист); if (і % 2) for (let q = 0; q < 7; q++) { const п = куля(7, мат("#ff9ec4"), Math.cos(q * .9) * 6, Math.sin(q * .9) * 6, 6, .55, 1.1, .6); п.rotation.z = q * .9 - 1.57; г.add(п); }
        const x = -w / 2 + 40 + вип(0, 1) * (w - 80), yy = (і % 2 ? 1 : -1) * (h / 2 - вип(44, 58)); г.position.set(x, yy, -8); с.s.add(г);
        с.рухи.push(function (ч) { г.position.x = x + Math.sin(ч * .7 + і) * 4; г.rotation.z = Math.sin(ч * .5 + і * 2) * .15; });
      }
      // Рибки
      for (let і = 0; і < 3; і++) {
        const г = група(куля(13, мат(["#ff8a2a", "#ffd23f", "#ff6a5a"][і], { roughness: .3 }), 0, 0, 0, 1.5, .8, .7)), хв = сітка(new T.ConeGeometry(10, 16, 3), мат("#ffb45e"), -24, 0, 0); хв.rotation.z = -Math.PI / 2; хв.scale.z = .3; г.add(хв, куля(2, мат("#1c1a17"), 11, 5, 6)); с.s.add(г);
        с.рухи.push(function (ч) { const ц = (ч * (.055 + і * .013) + і * .37) % 1, б = і % 2 ? 1 : -1; г.position.set(б * (ц - .5) * (w + 120), (і - 1) * h * .3 + Math.sin(ч + і) * 14, -9 + Math.max(0, Math.sin(ч * .9 + і * 2) - .86) * 420); г.scale.x = б; хв.rotation.y = Math.sin(ч * 9 + і) * .5; });
      }
      const пліт = група(); for (let q = 0; q < 5; q++) { const б = циліндр(8, 8, 66 - (q % 2) * 7, мат(["#b57a40", "#a56c35"][q % 2], { roughness: .8 }), 0, (q - 2) * 15, 0, 14); б.rotation.z = Math.PI / 2; пліт.add(б); } [-20, 20].forEach(function (x) { пліт.add(брус(7, 78, 6, 2, мат("#e8cf9a"), x, 0, 8)); }); пліт.position.set(0, 12, -8); старт(с, el, пліт);
      слоти.forEach(function (сл, і) {
        с.актор(сл, function (w, h) {
          const в = h - 40, г = група(), т = погнути(куля(1, мат(["#a9a397", "#b5ae9f", "#9d988f"][і % 3], { roughness: .85 }), 0, 0, 0), .001, 1);
          т.geometry.scale(w / 2 + 4, в / 2 + 6, 34); const п = т.geometry.attributes.position;
          for (let q = 0; q < п.count; q++) { const x = п.getX(q), y = п.getY(q), z = п.getZ(q), к = 1 + шум(x / 30 + і * 3, y / 30, z / 30) * .06; п.setXYZ(q, x * к, y * к, Math.min(z, 19 + шум(x / 22, y / 22, і) * 2.5)); } т.geometry.computeVertexNormals(); т.position.set(0, -20, -14); г.add(т);
          for (let q = 0; q < 5; q++) { const а = вип(.3, 2.8) + (q % 2) * 3.1; г.add(погнути(куля(вип(8, 15), мат("#6fa348", { roughness: 1 }), Math.cos(а) * w * .44, -20 + Math.sin(а) * в * .42, 0, 1.3, .9, .5), .12, 5)); }
          return г;
        }, { рух: function (г, а) { центри[і].set(а.x, а.y - 20, а.w / 2 + 4, (а.h - 40) / 2 + 6); } });
      });
    },

    /* ----- Острови в небі ----- */
    "острови": function (с, el, w, h) {
      хмари(с, [[-.8, .8, -500, .9], [.5, .86, -700, 1.1], [-.2, .62, -1300, 1.5], [.9, .2, -900, 1.3], [-.95, -.1, -1000, 1.6], [.2, -.75, -800, 1.7], [-.6, -.9, -500, 1.4], [.75, -.95, -450, 1.3]]);
      const го = група(); [[0, 330, 480, "#7f9fb0"], [-300, 220, 330, "#93b1bf"], [330, 250, 360, "#8aa9b8"]].forEach(function (г2) {
        const т = погнути(сітка(new T.ConeGeometry(г2[1], г2[2], 9, 8), мат(г2[3], { roughness: 1, flatShading: true }), г2[0], г2[2] / 2 - 240, 0), .09, 80); const сн = погнути(сітка(new T.ConeGeometry(г2[1] * .36, г2[2] * .36, 9, 4), мат("#ffffff", { roughness: .8, flatShading: true }), г2[0], г2[2] * .84 - 236, 4), .07, 40); го.add(т, сн); }); с.даль(го, .55, -.1, -1700);
      const ку = група(точіння([[8, -62], [40, -36], [54, 0], [44, 36], [20, 54], [.1, 58]], new T.MeshStandardMaterial({ roughness: .4, map: полотно(256, 8, function (к) { for (let і = 0; і < 8; і++) { к.fillStyle = і % 2 ? "#fff6e6" : ["#e8731c", "#3b83c4", "#5f9139", "#d8412a"][і / 2]; к.fillRect(і * 32, 0, 32, 8); } }) })), брус(26, 20, 22, 4, мат("#b57a40"), 0, -96, 0)); [-10, 10].forEach(function (x) { ку.add(циліндр(1, 1, 34, мат("#6e4526"), x, -74, 8, 6)); });
      с.даль(ку, -.42, .55, -420); const y0 = ку.position.y; с.рухи.push(function (ч) { ку.position.y = y0 + Math.sin(ч * .6) * 16; ку.rotation.y = ч * .2; });
      const слоти = el.querySelectorAll(".vp-slot"), останній = слоти.length - 1;
      const під = П.хмара(.5); під.position.set(0, -10, -26); старт(с, el, під);
      слоти.forEach(function (сл, і) {
        с.актор(сл, function (w, h) {
          const R = w / 2 + 1, верх = h / 2 - 40, г = група(), К = група(), в = h - 40;
          К.add(погнути(точіння([[.1, верх - в - 34], [R * .3, верх - в - 10], [R * .72, верх - в * .72], [R * .93, верх - в * .36], [R * .97, верх - 12]], мат("#a8744a", { roughness: 1, flatShading: true }), 18), .05, 26));
          К.add(точіння([[R * .9, верх - 24], [R * 1.01, верх - 15], [R * 1.02, верх - 5], [R * .95, верх], [.1, верх + 2]], мат("#78bb45", { roughness: .85 }), 44));
          for (let q = 0; q < 13; q++) { const а = q / 13 * Math.PI * 2; К.add(куля(вип(8, 13), мат("#6cad3d", { roughness: .9 }), Math.cos(а) * R * .95, верх - вип(16, 25), Math.sin(а) * R * .95, 1, 1.4, 1)); }
          К.scale.z = .5; К.position.z = -R * .5; г.add(К);
          const д = і % 2 ? П.ялинка(.42) : П.дерево(.42); д.position.set((і % 2 ? 1 : -1) * R * .66, верх, -R * .55); г.add(д);
          const кв = П.квітка(["#ff9ec4", "#ffffff", "#ffd84a"][і % 3], .7); кв.position.set((і % 2 ? -1 : 1) * R * .62, верх, -R * .4); г.add(кв);
          if (і === останній) { const прx = і % 2 ? -R * .3 : R * .1; г.add(циліндр(2.6, 2.6, 84, метал("#ffd98a"), прx, верх + 42, -R * .7, 10)); const пр = new T.PlaneGeometry(46, 28, 14, 4), пм = сітка(пр, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .6, map: полотно(4, 4, function (к) { к.fillStyle = "#2f73c8"; к.fillRect(0, 0, 4, 2); к.fillStyle = "#ffd600"; к.fillRect(0, 2, 4, 2); }) }), прx + 24, верх + 70, -R * .7); пм.material.map.magFilter = T.NearestFilter; г.add(пм); г.userData.пр = пр; }
          return глиб(г, -R * .5);
        }, { рух: function (г) { const п = г.userData.пр; if (!п) return; const а = п.attributes.position; for (let q = 0; q < а.count; q++) а.setZ(q, Math.sin(а.getX(q) * .14 - с.час * 6) * 4 * (а.getX(q) + 23) / 46); а.needsUpdate = true; п.computeVertexNormals(); } });
      });
    },

    /* ----- Театр ----- */
    "театр": function (с, el, w, h) {
      с.небо.intensity = .55; с.небо.color.set("#ffe9d0"); с.небо.groundColor.set("#6b2a1c"); с.сонце.intensity = 1.1;
      const y = -h / 2 + 52, пт = дерево("#d69a5c", "#7a431c"); пт.repeat.set(4, 3); пт.rotation = Math.PI / 2;
      const п = сітка(new T.PlaneGeometry(2400, 900), new T.MeshStandardMaterial({ map: пт, roughness: .32 }), 0, y, -330); п.rotation.x = -Math.PI / 2; с.s.add(п);
      с.s.add(брус(2400, 120, 40, 6, мат("#8a4f26", { roughness: .5 }), 0, y - 62, 104), брус(2400, 9, 48, 4, метал("#ffcf6b"), 0, y, 104));
      function завіса(ш, вис, крок, гл, кол) {
        const г = new T.PlaneGeometry(ш, вис, Math.round(ш / 5), 18), а = г.attributes.position;
        for (let і = 0; і < а.count; і++) { const x = а.getX(і), v = (а.getY(і) + вис / 2) / вис; а.setZ(і, Math.sin(x / крок) * гл * (1.25 - v * .5) + Math.sin(x / крок * .37) * гл * .5); } г.computeVertexNormals();
        return сітка(г, мат(кол, { roughness: .55, side: T.DoubleSide }));
      }
      const зад = завіса(w * 2.4, h * 2, 17, 15, "#8f1f24"); зад.position.set(0, h * .3, -420); с.s.add(зад);
      const шБ = w < 620 ? 46 : Math.min(190, w * .17);
      [-1, 1].forEach(function (б) { const з = завіса(шБ * 1.7, h * 1.35, 9, 12, "#b81f24"); з.position.set(б * (w / 2 - шБ * .3), h * .1, -10); с.s.add(з); const о = сітка(new T.TorusGeometry(шБ * .62, 5, 10, 40), метал("#ffcf6b"), б * (w / 2 - шБ * .12), -h * .08, 0); о.rotation.x = Math.PI / 2.3; о.scale.y = .5; с.s.add(о); });
      const кр = Math.max(4, Math.round(w / 150)), шк = w / кр; for (let і = 0; і < кр; і++) { const ф = new T.Shape(); ф.moveTo(-шк / 2 - 4, 40); ф.lineTo(шк / 2 + 4, 40); ф.quadraticCurveTo(шк * .4, -26, 0, -28); ф.quadraticCurveTo(-шк * .4, -26, -шк / 2 - 4, 40); с.s.add(сітка(new T.ExtrudeGeometry(ф, { depth: 10, bevelEnabled: true, bevelSize: 5, bevelThickness: 7, bevelSegments: 5 }), мат("#b3161d", { roughness: .5 }), -w / 2 + шк * (і + .5), h / 2 - 16, 16), куля(6, метал("#ffcf6b"), -w / 2 + шк * (і + .5), h / 2 - 50, 28)); }
      [[-.55, "#fff0c0"], [.55, "#ffe0f0"]].forEach(function (л, і) {
        const сп = new T.SpotLight(л[1], 5, 0, .42, .7, 0); сп.position.set(л[0] * w, h * .75, 330); сп.target.position.set(0, 0, -180); с.s.add(сп, сп.target);
        с.рухи.push(function (ч) { сп.target.position.x = Math.sin(ч * .5 + і * 3) * w * .1; });
      });
      const nл = Math.round(w / 74); for (let і = 0; і < nл; і++) { const б = куля(6.5, new T.MeshStandardMaterial({ color: "#ffcf6b", emissive: "#ffa21a", emissiveIntensity: 1 }), -w / 2 + (і + .5) * w / nл, y + 7, 112); с.s.add(б); с.рухи.push(function (ч) { б.material.emissiveIntensity = .7 + (Math.sin(ч * 4 - і * .8) + 1) * .8; }); }
    },

    /* ----- Щит із дротами ----- */
    "щит": function (с, el, w, h) {
      const пл = полотно(256, 256, function (к) { к.fillStyle = "#2f6076"; к.fillRect(0, 0, 256, 256); for (let і = 0; і < 1400; і++) { к.globalAlpha = .07; к.fillStyle = і % 2 ? "#fff" : "#000"; к.fillRect(вип(0, 256), вип(0, 256), вип(20, 90), 1); } }); пл.repeat.set(w / 256, h / 256);
      const д = сітка(new T.PlaneGeometry(w + 60, h + 60), new T.MeshStandardMaterial({ map: пл, roughness: .45, metalness: .35 }), 0, 0, -46); д.castShadow = false; с.s.add(д);
      const м = метал("#aebbc2"); [[0, h / 2 - 5, w, 10], [0, -h / 2 + 5, w, 10], [-w / 2 + 5, 0, 10, h], [w / 2 - 5, 0, 10, h]].forEach(function (б) { с.s.add(брус(б[2], б[3], 24, 4, м, б[0], б[1], -36)); });
      [-1, 1].forEach(function (а) { [-1, 1].forEach(function (б) { const г = циліндр(7.5, 8.5, 6, метал("#e3e9ec")); г.rotation.x = Math.PI / 2; const щ = сітка(new T.BoxGeometry(11, 2, 2), мат("#37322b"), 0, 0, 3); щ.rotation.z = а * б * .6; const о = група(г, щ); о.position.set(а * (w / 2 - 15), б * (h / 2 - 15), -20); с.s.add(о); }); });
      // Шестерні посередині
      const колонка = el.querySelectorAll(".vp-wires > div"), а = колонка[0].getBoundingClientRect(), б = колонка[1].getBoundingClientRect(), п0 = el.getBoundingClientRect(), сер = с.X((а.right + б.left) / 2 - п0.left), прос = б.left - а.right;
      const R = Math.min(52, прос * .34), зуб = 12; с.шес = [];
      const nш = Math.max(2, Math.floor((h - 60) / (R * 2.02))); for (let і = 0; і < nш; і++) {
        const ф = new T.Shape(); for (let q = 0; q < зуб * 4; q++) { const к = q / (зуб * 4) * Math.PI * 2, р = q % 4 < 2 ? R : R * .82; ф[q ? "lineTo" : "moveTo"](Math.cos(к) * р, Math.sin(к) * р); } ф.closePath();
        for (let q = 0; q < 5; q++) { const о = new T.Path(); о.absarc(Math.cos(q * 1.257) * R * .5, Math.sin(q * 1.257) * R * .5, R * .15, 0, Math.PI * 2, true); ф.holes.push(о); }
        const ш = сітка(new T.ExtrudeGeometry(ф, { depth: 8, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 1.5, bevelSegments: 2 }), метал(["#d9a24a", "#9fb0b8", "#c97f52"][і % 3]), сер + (і % 2 ? 1 : -1) * R * .16, h / 2 - 30 - R - і * (h - 60 - 2 * R) / Math.max(1, nш - 1), -44); ш.rotation.z = і % 2 ? Math.PI / зуб : 0; с.s.add(ш); с.шес.push(ш);
      }
      let хід = 0; const шнури = new T.Group(); с.s.add(шнури); const n0 = el.querySelectorAll('[data-side="л"]').length;
      с.рухи.push(function (ч, dt) { const є = (с.з.шнурки || []).filter(function (ш) { return ш.готово; }).length, ціль = є / n0 * 2.2; хід += (ціль - хід) * Math.min(1, dt * 2); с.шес.forEach(function (ш, і) { ш.rotation.z += (і % 2 ? -1 : 1) * хід * dt; });
        if (с.з.нові || !спокійно && с.з.рухливі) { с.з.нові = false; плести(ч); } });
      function плести(ч) {
        while (шнури.children.length) { const к = шнури.children[0]; шнури.remove(к); викинути(к); }
        с.з.рухливі = false;
        (с.з.шнурки || []).forEach(function (ш) {
          ш.поч = ш.поч || ч; const вік = ч - ш.поч, гой = Math.exp(-вік * 2.6) * Math.sin(вік * 15) * 22; if (вік < 2) с.з.рухливі = true;
          const A = new T.Vector3(с.X(ш.а[0]), с.Y(ш.а[1]), 0), B = new T.Vector3(с.X(ш.б[0]), с.Y(ш.б[1]), 0), dx = B.x - A.x, пров = Math.min(46, 16 + Math.abs(dx) * .12) + гой;
          const крива = new T.CatmullRomCurve3([A, new T.Vector3(A.x + dx * .13, A.y, 12), new T.Vector3((A.x + B.x) / 2, (A.y + B.y) / 2 - пров, 34), new T.Vector3(B.x - dx * .13, B.y, 12), B]);
          const м2 = мат(ш.колір, { roughness: .28 }); шнури.add(сітка(new T.TubeGeometry(крива, 40, 6.5, 12), м2));
          [[A, 1], [B, -1]].forEach(function (к) { const x = к[0].x + к[1] * Math.sign(dx || 1) * 15, в = циліндр(11, 9, 24, м2, x, к[0].y, 4); в.rotation.z = Math.PI / 2; const о = циліндр(12, 12, 5, метал(), x + к[1] * Math.sign(dx || 1) * 11, к[0].y, 4); о.rotation.z = Math.PI / 2; шнури.add(в, о); });
        });
      }
    },

    /* ----- Стіл для пазлів і слів ----- */
    "стіл": function (с, el, w, h) {
      const т = дерево("#c98f56", "#6b3a16"); т.repeat.set(w / 620, h / 620);
      const с2 = сітка(new T.PlaneGeometry(w + 60, h + 60), new T.MeshStandardMaterial({ map: т, bumpMap: т, bumpScale: 1.5, roughness: .5 }), 0, 0, -20); с2.castShadow = false; с.s.add(с2);
      с.сонце.position.set(-w * .5, h * .7, 480); с.небо.intensity = .75;
      const ла = new T.PointLight("#ffd9a0", 1.6, 0, 0); ла.position.set(-w * .3, h * .4, 260); с.s.add(ла);
      function олівець(к, x, y, кут, д) { const г = група(), т2 = циліндр(5.5, 5.5, д, мат(к, { roughness: .3 }), 0, 0, 0, 6), к2 = сітка(new T.ConeGeometry(5.5, 16, 6), мат("#f0cfa0"), 0, д / 2 + 8, 0), г2 = сітка(new T.ConeGeometry(2.2, 6.5, 6), мат(к), 0, д / 2 + 13.2, 0); г.add(т2, к2, г2, циліндр(5.8, 5.8, 9, метал(), 0, -д / 2 - 3, 0), циліндр(5.4, 5.4, 9, мат("#f28aa4"), 0, -д / 2 - 11, 0)); г.position.set(x, y, -12); г.rotation.z = кут; с.s.add(г); }
      if (w > 620) { олівець("#e8731c", -w / 2 + 15, -h / 2 + 120, .04, 130); олівець("#3b83c4", w / 2 - 14, h / 2 - 110, -.06, 120); }
    }
  };
  function пляма() { return полотно(64, 64, function (к) { const г = к.createRadialGradient(32, 32, 0, 32, 32, 32); г.addColorStop(0, "#fff"); г.addColorStop(.25, "#ffffffcc"); г.addColorStop(1, "#ffffff00"); к.fillStyle = г; к.fillRect(0, 0, 64, 64); }); }
  function квіти(с, y, n) { for (let і = 0; і < n; і++) { const к = П.квітка(["#ff8fb8", "#ffffff", "#ffd23f", "#a78bf0", "#ff7a5a"][і % 5], вип(.8, 1.3)); к.position.set(вип(-.6, .6) * с.w, y, вип(-230, 60)); к.rotation.z = вип(-.15, .15); с.s.add(к); } }
  function метелики(с, n) {
    for (let і = 0; і < n; і++) {
      const м = мат(["#ff8a2a", "#5aa7f0", "#e06ad0"][і], { side: T.DoubleSide, roughness: .5 }), л = new T.Group(), п = new T.Group();
      [[л, -1], [п, 1]].forEach(function (к) { к[0].add(куля(9, м, к[1] * 8, 4, 0, 1, 1.2, .12), куля(6, м, к[1] * 6, -7, 0, 1, 1.1, .12)); });
      const г = група(л, п, куля(3, мат("#2b2420"), 0, 0, 0, .7, 3, .7)); с.s.add(г);
      с.рухи.push(function (ч) { const q = ч * .35 + і * 2.1; г.position.set(Math.sin(q) * с.w * .4, Math.sin(q * 2.3) * с.h * .16 + с.h * .16, -60 + Math.cos(q) * 60); л.rotation.y = Math.sin(ч * 13 + і) * 1; п.rotation.y = -л.rotation.y; г.rotation.z = Math.cos(q) * .4; });
    }
  }

  /* Вода й береги: r — розмір, k — камені (центр і півосі), t — час */
  const ВОДА = [
    "varying vec2 p; uniform float t; uniform vec2 r; uniform vec4 k[8];",
    "float hs(vec2 a){ return fract(sin(dot(a, vec2(127.1,311.7)))*43758.5453); }",
    "float ns(vec2 a){ vec2 i=floor(a), f=fract(a); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }",
    "float fb(vec2 a){ return ns(a)*.55+ns(a*2.1+7.)*.3+ns(a*4.3+3.)*.15; }",
    // Сітка відблисків на дні
    "float net(vec2 a){ vec2 i=floor(a), g=fract(a); float d=1., e=1.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 q=vec2(float(x),float(y)); vec2 o=vec2(hs(i+q),hs(i+q+19.)); o=.5+.42*sin(t*.9+6.28*o); float l=length(q+o-g); if(l<d){ e=d; d=l; } else if(l<e) e=l; } return e-d; }",
    "void main(){",
    "  vec2 w = p + (vec2(fb(p/70.+t*.25), fb(p/70.-t*.2+9.))-.5)*26.;",
    "  float edge = r.y*.5 - abs(p.y) - (fb(vec2(p.x/85., sign(p.y)*4.))-.2)*44.;",
    "  vec3 a = mix(vec3(.30,.78,.82), vec3(.07,.47,.72), smoothstep(0., 90., edge));",
    "  a += (1.-smoothstep(.0,.10,net(w/62.+vec2(t*.10,0.))))*vec3(.25,.31,.29)*.7;",
    "  a += (1.-smoothstep(.0,.07,net(w/33.-vec2(t*.12,.3))))*vec3(.1,.13,.13)*.6;",
    "  a += smoothstep(.66,.74,fb(vec2(p.x/120.-t*.35, p.y/14.)))*.22;",
    "  for(int i=0;i<8;i++){ vec2 z=k[i].zw; float d=length((p-k[i].xy)/z)-1.; float s=length((p-k[i].xy-vec2(13.,-16.))/z)-1.;",
    "    a *= 1.-.42*(1.-smoothstep(-.1,.22,s));",
    "    float x=d+(fb(p/18.+t*.4)-.5)*.13;",
    "    a=mix(a,vec3(1.),(1.-smoothstep(.03,.12,x))*.85); a=mix(a,vec3(1.),(1.-smoothstep(.0,.025,abs(x-.24-.05*sin(t*1.6))))*.45*step(0.,d)); }",
    "  float foam = edge+(fb(p/14.+t*.5)-.5)*9.; a=mix(a,vec3(1.),1.-smoothstep(2.,9.,foam));",
    "  a=mix(a,mix(vec3(.93,.82,.58),vec3(.86,.72,.47),ns(p/3.)),1.-smoothstep(-2.,2.,foam));",
    "  a=mix(a,mix(vec3(.36,.64,.24),vec3(.52,.78,.33),fb(p/9.)),1.-smoothstep(-15.,-11.,edge+(ns(p/7.)-.5)*9.));",
    "  gl_FragColor=vec4(a,1.);",
    "}"
  ].join("\n");

  /* ---------- Рушій ---------- */
  function почати() {
    if (завантаження || вимкнено) return завантаження;
    завантаження = import("./lib/three.module.min.js").then(function (м) {
      T = м;
      const п = document.createElement("canvas"); п.className = "vp-3d"; п.setAttribute("aria-hidden", "true");
      рендер = new T.WebGLRenderer({ canvas: п, alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
      рендер.shadowMap.enabled = true; рендер.shadowMap.type = T.PCFSoftShadowMap; рендер.toneMapping = T.NeutralToneMapping; рендер.toneMappingExposure = 1.05;
      п.addEventListener("webglcontextlost", function (e) { e.preventDefault(); здатися(); });
      // Відблиски: маленька «студія» з вікнами світла
      const к = new T.Scene(); к.background = new T.Color("#9fb4c4");
      [[0, 9, 0, 9, .2, 9, "#ffffff", 5], [-9, 3, 3, .2, 7, 7, "#fff0d8", 4], [9, 2, 2, .2, 5, 9, "#d8ecff", 2.5], [0, -9, 0, 20, .2, 20, "#7a8a58", .6], [0, 3, 10, 8, 4, .2, "#ffffff", 2]].forEach(function (л) { const с = new T.Mesh(new T.BoxGeometry(л[3], л[4], л[5]), new T.MeshBasicMaterial({ color: new T.Color(л[6]).multiplyScalar(л[7]) })); с.position.set(л[0], л[1], л[2]); к.add(с); });
      const г = new T.PMREMGenerator(рендер); оточення = г.fromScene(к, .04).texture; г.dispose();
      requestAnimationFrame(крок);
    }).catch(function (п) { if (window.console) console.info("Вправи без 3D:", п && п.message); здатися(); });
    return завантаження;
  }
  function здатися() { вимкнено = true; усі.forEach(function (з) { з.el.classList.remove("is-3d"); }); if (рендер) { рендер.domElement.remove(); } жива = null; }
  function погасити() {
    if (!жива) return;
    жива.з.el.classList.remove("is-3d");
    жива.s.traverse(function (о) { if (о.geometry) о.geometry.dispose(); [].concat(о.material || []).forEach(function (м) { if (м.map) м.map.dispose(); м.dispose(); }); if (о.shadow && о.shadow.map) { о.shadow.map.dispose(); о.shadow.map = null; } });
    кеш = {}; жива = null;
  }
  function розмір() { рендер.setPixelRatio(Math.min(window.devicePixelRatio || 1, [2, 1.25, 1][якість])); рендер.setSize(жива.w, жива.h, false); }

  function крок(мить) {
    if (вимкнено) return;
    const з = усі.find(function (з) { return з.el.isConnected && з.el.offsetParent; });
    if (!з) { погасити(); if (усі.length) setTimeout(function () { requestAnimationFrame(крок); }, 200); else годинник = 0; return; }
    requestAnimationFrame(крок);
    const w = з.el.clientWidth, h = з.el.clientHeight;
    if (!жива || жива.з !== з || Math.abs(жива.w - w) > 1 || Math.abs(жива.h - h) > 1) {
      const час = жива && жива.з === з ? жива.час : 0;
      погасити();
      try { жива = створити(з); } catch (п) { if (window.console) console.warn("3D-сцена:", п); здатися(); return; }
      жива.час = час; з.нові = true; розмір();
      з.el.insertBefore(рендер.domElement, з.el.firstChild);
      рахунок = { n: -8, мс: 0 };
    }
    // Далеко за екраном не малюємо
    const поле = з.el.getBoundingClientRect(), було = годинник; годинник = мить;
    if (поле.bottom < -50 || поле.top > innerHeight + 50) return;
    const мс = Math.min(100, Math.max(1, мить - (було || мить - 16))), dt = мс / 1000;
    if (!спокійно) жива.час += dt; else if (!жива.час) жива.час = 3;
    жива.рухи.forEach(function (р) { р(жива.час, dt); });
    жива.актори.forEach(function (а) { поставити(жива, а, поле); });
    жива.дим = жива.дим.filter(function (д) {
      д.ж += dt; const ч = д.ж / д.д; if (ч >= 1) { жива.s.remove(д.к); д.к.geometry.dispose(); return false; }
      д.к.position.x += д.vx * dt; д.к.position.y += д.vy * dt; д.к.scale.setScalar(ч < .75 ? 1 + ч * д.ріст : (1 + ч * д.ріст) * (1 - ч) * 4); return true;
    });
    рендер.render(жива.s, жива.к);
    if (!з.el.classList.contains("is-3d")) з.el.classList.add("is-3d");
    // Якщо комп'ютер не встигає — спершу зменшуємо якість, а тоді повертаємо пласке тло
    if (document.hasFocus()) { рахунок.n++; if (рахунок.n > 0) рахунок.мс += мс; }
    if (рахунок.n >= 60) {
      const сер = рахунок.мс / 60; рахунок = { n: 0, мс: 0 };
      if (сер > 34 && якість < 2) { якість++; жива.сонце.castShadow = якість < 2; розмір(); } else if (сер > 75) здатися();
    }
  }

  window.СЦЕНА = {
    додати: function (el, вид) {
      const з = { el: el, вид: вид, шнурки: [] };
      el.classList.add("vp-s3", "vp-s3--" + { "потяг": "train", "ракети": "rocket", "кошики": "basket", "річка": "river", "острови": "sky", "театр": "stage", "щит": "panel", "стіл": "desk" }[вид]);
      const перша = !усі.length; усі.push(з);
      if (рендер && перша && !вимкнено) requestAnimationFrame(крок); else почати();
      return {
        // [{ а: [x, y], б: [x, y], колір, готово }] у пікселях від кута елемента
        шнури: function (сп) { сп.forEach(function (ш) { const був = ш.готово && з.шнурки.find(function (х) { return х.готово && х.колір === ш.колір; }); if (був) ш.поч = був.поч; else if (!ш.готово) ш.поч = -9; }); з.шнурки = сп; з.нові = true; },
        прибрати: function () { усі = усі.filter(function (х) { return х !== з; }); if (жива && жива.з === з) { погасити(); if (рендер.domElement.parentNode === el) рендер.domElement.remove(); } }
      };
    },
    стан: function () { return { вид: жива && жива.з.вид, якість: якість, вимкнено: вимкнено, акторів: жива && жива.актори.length, виклики: рендер && рендер.info.render.calls, трикутники: рендер && рендер.info.render.triangles }; }
  };
})();

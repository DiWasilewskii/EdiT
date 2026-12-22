/* =====================================================================
   EdiT — МАЛЮНКИ ДЛЯ УРОКІВ ПО КРОКАХ
   ---------------------------------------------------------------------
   Кожен малюнок — це рядок SVG. Тут є:
     АРТ.обкладинки["2-1"]  — велика ілюстрація в помаранчевій шапці уроку
     АРТ.<деталь>(…)        — окремі предмети (монітор, миша, вівця …),
                              з яких складено обкладинки й тренажери (js/games.js)
   Щоб додати обкладинку до іншої теми — допишіть рядок в «обкладинки».
   ===================================================================== */
(function () {
  "use strict";

  /* Спільні градієнти: вставляємо в сторінку один раз */
  document.body.insertAdjacentHTML("beforeend",
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<linearGradient id="aBody" x2="0" y2="1"><stop stop-color="#4a443d"/><stop offset="1" stop-color="#211e1a"/></linearGradient>' +
    '<linearGradient id="aSky" x2="0" y2="1"><stop stop-color="#7cc4e8"/><stop offset="1" stop-color="#e3f3ee"/></linearGradient>' +
    '<linearGradient id="aWood" x2="0" y2="1"><stop stop-color="#c98f55"/><stop offset="1" stop-color="#8f5a2c"/></linearGradient>' +
    '<linearGradient id="aMetal" x2="0" y2="1"><stop stop-color="#fbfbfa"/><stop offset=".5" stop-color="#b9bcbd"/><stop offset="1" stop-color="#8b9092"/></linearGradient>' +
    '<linearGradient id="aPaper" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#efe7d6"/></linearGradient>' +
    '<linearGradient id="aFold" x2="0" y2="1"><stop stop-color="#ffcf6b"/><stop offset="1" stop-color="#eea32f"/></linearGradient>' +
    '<linearGradient id="aShine" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>' +
    '<clipPath id="aCard"><rect width="520" height="310" rx="30"/></clipPath>' +
    "</defs></svg>");

  const ОР = "#E8731C", ТЕМ = "#1C1A17", САВ = "#E8D9B8", ЛИСТ = "#4F7A30", ПАП = "#FAF8F3", ДЖ = "#1F3A2B";

  function повтор(n, ф) { let р = ""; for (let і = 0; і < n; і++) р += ф(і); return р; }
  function місце(x, y, к, що) { return '<g transform="translate(' + x + " " + y + ") scale(" + (к || 1) + ')">' + що + "</g>"; }

  const А = {
    місце: місце,
    повтор: повтор,

    /* Пейзаж: шпалери робочого столу */
    пейзаж: function (w, h) {
      const ш = w / 300, в = h / 180;
      return '<g transform="scale(' + ш + " " + в + ')"><rect width="300" height="180" fill="url(#aSky)"/>' +
        '<circle cx="238" cy="42" r="19" fill="#ffd45e"/>' +
        '<path d="M0 108Q50 70 104 100T216 92T300 104V180H0Z" fill="#a9cf8a"/>' +
        '<path d="M0 134Q70 98 150 128T300 122V180H0Z" fill="#6f9f4a"/>' +
        '<path d="M0 158Q90 132 176 152T300 148V180H0Z" fill="#4F7A30"/>' +
        '<g fill="#fff" opacity=".9"><ellipse cx="70" cy="40" rx="24" ry="8"/><ellipse cx="86" cy="33" rx="16" ry="8"/><ellipse cx="160" cy="58" rx="18" ry="6"/></g></g>';
    },

    /* Монітор: x, y — кут; w, h — розмір разом з рамкою; вміст — що на екрані */
    монітор: function (x, y, w, h, вміст) {
      const c = x + w / 2;
      return '<path d="M' + (c - 20) + " " + (y + h - 4) + "h40l7 26h-54z\" fill=\"#2d2924\"/>" +
        '<rect x="' + (c - 52) + '" y="' + (y + h + 20) + '" width="104" height="11" rx="5.5" fill="#37322b"/>' +
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="url(#aBody)"/>' +
        '<svg x="' + (x + 10) + '" y="' + (y + 10) + '" width="' + (w - 20) + '" height="' + (h - 24) + '">' + вміст + "</svg>" +
        '<circle cx="' + c + '" cy="' + (y + h - 7) + '" r="2.6" fill="#8fc062"/>';
    },

    /* Клавіатура шириною w */
    клавіатура: function (x, y, w) {
      const к = w / 220;
      return місце(x, y, к, '<rect y="4" width="220" height="64" rx="10" fill="#1C1A17" opacity=".28"/><rect width="220" height="64" rx="10" fill="#37322b"/>' +
        '<rect width="220" height="60" rx="10" fill="#4d463d"/>' +
        повтор(3, function (р) { return повтор(12, function (і) {
          return '<rect x="' + (9 + і * 17 + р * 1.5) + '" y="' + (7 + р * 13) + '" width="14" height="10" rx="2.5" fill="' + (р === 0 && і === 0 ? ОР : ПАП) + '"/>'; }); }) +
        '<rect x="56" y="46" width="104" height="9" rx="2.5" fill="#FAF8F3"/><rect x="9" y="46" width="40" height="9" rx="2.5" fill="#d9cba9"/><rect x="167" y="46" width="44" height="9" rx="2.5" fill="#E8731C"/>');
    },

    миша: function (x, y, к) {
      return місце(x, y, к, '<ellipse cx="25" cy="66" rx="27" ry="8" fill="#1C1A17" opacity=".25"/><path d="M25 2C25-16 44-14 60-24" fill="none" stroke="#2d2924" stroke-width="3.5" stroke-linecap="round"/>' +
        '<rect width="50" height="70" rx="25" fill="#FAF8F3"/><path d="M0 28V25A25 25 0 0 1 24 0V28Z" fill="#E8731C"/><path d="M26 0A25 25 0 0 1 50 25V28H26Z" fill="#E8D9B8"/>' +
        '<rect x="21" y="9" width="8" height="15" rx="4" fill="#2d2924"/><path d="M50 34V45A25 25 0 0 1 25 70A25 25 0 0 0 42 34Z" fill="#1C1A17" opacity=".12"/>');
    },

    /* Системний блок 90×190; увімк — чи світиться кнопка */
    блок: function (x, y, к, увімк) {
      return місце(x, y, к, '<rect x="4" y="184" width="86" height="9" rx="4" fill="#1C1A17" opacity=".3"/><rect width="90" height="188" rx="10" fill="url(#aBody)"/>' +
        '<rect x="10" y="12" width="70" height="17" rx="4" fill="#5d564c"/><rect x="10" y="35" width="70" height="17" rx="4" fill="#5d564c"/><path d="M16 43.500H60" stroke="#1C1A17" stroke-width="3"/>' +
        '<circle cx="45" cy="80" r="15" fill="' + (увімк ? "#8fc062" : ОР) + '"/><path d="M39.500 75a8 8 0 1 0 11 0M45 70V80" fill="none" stroke="#1C1A17" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="33" y="106" width="24" height="9" rx="2" fill="#0f0e0c" stroke="#8b8378"/>' +
        повтор(5, function (і) { return '<path d="M18 ' + (132 + і * 9) + 'H72" stroke="#1C1A17" stroke-width="3.500" stroke-linecap="round"/>'; }));
    },

    флешка: function (x, y, к) {
      return місце(x, y, к, '<rect x="60" y="8" width="26" height="24" rx="2" fill="url(#aMetal)"/><rect x="68" y="13" width="5" height="5" fill="#33363a"/><rect x="68" y="22" width="5" height="5" fill="#33363a"/>' +
        '<rect width="64" height="40" rx="9" fill="#E8731C"/><rect width="64" height="40" rx="9" fill="url(#aShine)"/><circle cx="12" cy="20" r="5" fill="#1C1A17"/><rect x="24" y="14" width="30" height="12" rx="3" fill="#FAF8F3"/>');
    },

    папка: function (x, y, к) {
      return місце(x, y, к, '<path d="M0 12a8 8 0 0 1 8-8H38l10 12H92a8 8 0 0 1 8 8V74a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="#d98a1c"/><path d="M0 30H100V74a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="url(#aFold)"/>');
    },

    /* Аркуш із малюнком будиночка */
    малюнок: function (x, y, к) {
      return місце(x, y, к, '<rect width="80" height="62" rx="4" fill="#fff"/><rect x="5" y="5" width="70" height="52" fill="#bfe3f3"/><rect x="5" y="43" width="70" height="14" fill="#6f9f4a"/><circle cx="63" cy="16" r="7" fill="#ffd45e"/><rect x="22" y="28" width="26" height="22" fill="#FAF8F3"/><path d="M17 29L35 14L53 29Z" fill="#c8451f"/><rect x="31" y="37" width="8" height="13" fill="#8f5a2c"/>');
    },

    вівця: function (x, y, к) {
      return місце(x, y, к, '<ellipse cx="34" cy="55" rx="30" ry="4" fill="#0e1d15" opacity=".35"/><path d="M22 40V54M31 42V54M42 42V54M50 40V54" stroke="#2d2924" stroke-width="5" stroke-linecap="round"/>' +
        '<g fill="#FAF8F3"><circle cx="20" cy="28" r="13"/><circle cx="33" cy="21" r="14"/><circle cx="47" cy="26" r="13"/><circle cx="28" cy="36" r="12"/><circle cx="43" cy="37" r="12"/></g>' +
        '<ellipse cx="60" cy="24" rx="10" ry="13" fill="#3b352e"/><ellipse cx="52" cy="17" rx="6" ry="3.500" fill="#3b352e" transform="rotate(-24 52 17)"/><circle cx="62" cy="21" r="2.400" fill="#fff"/><circle cx="58" cy="12" r="6" fill="#FAF8F3"/>');
    },

    /* Бирка: паличка довжиною 460 з n зарубками */
    бирка: function (x, y, к, n) {
      return місце(x, y, к, '<rect x="4" y="9" width="460" height="52" rx="24" fill="#0e1d15" opacity=".35"/><rect width="460" height="52" rx="24" fill="url(#aWood)"/>' +
        '<path d="M22 17Q150 9 270 19T440 15M30 38Q170 44 300 35T436 38" fill="none" stroke="#6e4220" stroke-width="2" opacity=".5"/><ellipse cx="444" cy="26" rx="12" ry="22" fill="#e2b783"/><ellipse cx="444" cy="26" rx="6" ry="12" fill="none" stroke="#a8713c" stroke-width="2"/>' +
        повтор(n, function (і) { const a = 34 + і * 38; return '<path d="M' + (a - 9) + " -1L" + a + " 25L" + (a + 9) + ' -1Z" fill="' + ДЖ + '"/><path d="M' + (a - 9) + " 0L" + a + " 25L" + (a + 9) + ' 0" fill="none" stroke="#f0cfa0" stroke-width="3"/>'; }));
    },

    /* Вікно програми для обкладинок */
    вікно: function (x, y, w, h, назва, вміст) {
      return '<rect x="' + (x + 4) + '" y="' + (y + 7) + '" width="' + w + '" height="' + h + '" rx="12" fill="#1C1A17" opacity=".25"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="#FAF8F3"/>' +
        '<path d="M' + x + " " + (y + 28) + "V" + (y + 12) + "a12 12 0 0 1 12-12H" + (x + w - 12) + "a12 12 0 0 1 12 12V" + (y + 28) + 'Z" fill="' + ДЖ + '"/>' +
        '<text x="' + (x + 14) + '" y="' + (y + 20) + '" font-size="14" font-weight="800" fill="#FAF8F3">' + назва + "</text>" +
        '<g transform="translate(' + (x + w - 62) + " " + (y + 14) + ')" stroke="#FAF8F3" stroke-width="2.500" fill="none" stroke-linecap="round"><path d="M0 4H9M20-4H29V4H20Z"/><path d="M41-4L49 4M49-4L41 4" stroke="#ff9a4a"/></g>' + (вміст || "");
    },

    замок: function (x, y, к, колір, відкритий) {
      return місце(x, y, к, '<path d="M22 60V36a28 28 0 0 1 56 0V' + (відкритий ? 40 : 60) + '" fill="none" stroke="url(#aMetal)" stroke-width="13"/><rect x="4" y="54" width="100" height="78" rx="14" fill="#1C1A17" opacity=".25"/><rect y="50" width="100" height="78" rx="14" fill="' + (колір || ОР) + '"/><rect y="50" width="100" height="78" rx="14" fill="url(#aShine)" opacity=".7"/><circle cx="50" cy="82" r="10" fill="#1C1A17"/><path d="M46 84L43 108H57L54 84Z" fill="#1C1A17"/>');
    },

    /* Щит: n — скільки з 5 частин зафарбовано */
    щит: function (x, y, к, n) {
      const і = "щ" + Math.random().toString(36).slice(2, 8), ф = "M60 2Q88 20 116 20V66Q114 116 60 140Q6 116 4 66V20Q32 20 60 2Z";
      return місце(x, y, к, '<clipPath id="' + і + '"><path d="' + ф + '"/></clipPath><path d="' + ф + '" fill="#e6dcc6"/><g clip-path="url(#' + і + ')"><rect y="' + (142 - n * 28.4) + '" width="120" height="142" fill="#5f9139"/><path d="M60 0H120V142H60Z" fill="#1C1A17" opacity=".12"/></g><path d="' + ф + '" fill="none" stroke="#1F3A2B" stroke-width="7" stroke-linejoin="round"/>' +
        (n >= 5 ? '<path d="M34 70L54 90L88 50" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>' : ""));
    },

    /* Принтер 200×130 */
    принтер: function (x, y, к) {
      return місце(x, y, к, '<path d="M44 0H156V46H44Z" fill="url(#aPaper)"/><rect y="40" width="200" height="72" rx="14" fill="url(#aBody)"/><rect y="40" width="200" height="24" rx="12" fill="#5d564c"/><circle cx="178" cy="52" r="5" fill="#8fc062"/><circle cx="162" cy="52" r="5" fill="#E8731C"/><rect x="30" y="86" width="140" height="10" rx="5" fill="#0f0e0c"/>');
    },

    /* Музичні інструменти, поле 120×90 */
    трембіта: '<path d="M8 80L92 20" stroke="#8f5a2c" stroke-width="7" stroke-linecap="round"/><path d="M8 80L92 20" stroke="#dba868" stroke-width="2.500" stroke-linecap="round"/><path d="M84 17L112 0Q120 12 116 26L92 29Z" fill="#c98f55" stroke="#8f5a2c" stroke-width="2.500"/><g stroke="#4b2d13" stroke-width="3"><path d="M27 63l5 7M45 50l5 7M63 37l5 7"/></g>',
    сопілка: '<g transform="rotate(-24 60 45)"><rect x="4" y="36" width="112" height="18" rx="9" fill="url(#aWood)"/><path d="M4 45a9 9 0 0 1 9-9H22V54H13a9 9 0 0 1-9-9Z" fill="#6e4220"/><rect x="28" y="38" width="9" height="7" rx="2" fill="#2d1a0a"/><g fill="#2d1a0a"><circle cx="52" cy="44" r="3.500"/><circle cx="64" cy="44" r="3.500"/><circle cx="76" cy="44" r="3.500"/><circle cx="88" cy="44" r="3.500"/><circle cx="100" cy="44" r="3.500"/></g></g>',
    бандура: '<path d="M58 34Q22 34 22 60Q22 88 58 88Q98 88 98 56Q98 34 78 30Z" fill="url(#aWood)" stroke="#6e4220" stroke-width="3"/><path d="M56 40L46 2L58 0L70 36Z" fill="#8f5a2c"/><circle cx="54" cy="60" r="10" fill="#2d1a0a"/><g stroke="#fff3d6" stroke-width="1.600"><path d="M50 6L46 82M54 6L54 82M58 6L62 82M66 34L70 80M74 34L78 77M82 36L86 72"/></g>',
    соловей: '<path d="M10 78Q60 66 112 80" fill="none" stroke="#6e4220" stroke-width="7" stroke-linecap="round"/><path d="M8 34L36 48Q42 22 66 20Q88 18 92 36Q90 66 58 70Q36 70 30 56Z" fill="#a2683a"/><path d="M44 62Q74 66 86 44Q84 68 58 70Q48 70 44 62Z" fill="#f0dcb8"/><path d="M91 31L109 26L92 40Z" fill="#E8731C"/><circle cx="79" cy="32" r="4" fill="#1C1A17"/><circle cx="80" cy="31" r="1.400" fill="#fff"/><path d="M42 44Q58 38 70 48Q58 60 42 56Z" fill="#7c4a24"/><path d="M54 70V77M64 69V77" stroke="#1C1A17" stroke-width="3"/>',
    нота: function (x, y, к, к2) { return місце(x, y, к, '<path d="M12 34V4L34 0V29" fill="none" stroke="' + (к2 || ТЕМ) + '" stroke-width="5"/><ellipse cx="7" cy="35" rx="8" ry="6" fill="' + (к2 || ТЕМ) + '"/><ellipse cx="29" cy="30" rx="8" ry="6" fill="' + (к2 || ТЕМ) + '"/>'); },

    /* П'ять речей для теми «Органи чуття», поле 120×110 */
    речі: {
      веселка: повтор(5, function (і) { return '<path d="M' + (8 + і * 9) + " 92A" + (52 - і * 9) + " " + (52 - і * 9) + " 0 0 1 " + (112 - і * 9) + ' 92" fill="none" stroke="' + ["#d8412a", "#E8731C", "#ffd45e", "#5f9139", "#3b83c4"][і] + '" stroke-width="9"/>'; }) + '<g fill="#fff"><circle cx="14" cy="94" r="12"/><circle cx="30" cy="96" r="10"/><circle cx="106" cy="94" r="12"/><circle cx="90" cy="96" r="10"/></g>',
      дзвоник: '<path d="M60 10V22" stroke="#8f5a2c" stroke-width="8" stroke-linecap="round"/><path d="M60 20Q88 24 90 58L98 80H22L30 58Q32 24 60 20Z" fill="url(#aFold)"/><path d="M60 20Q88 24 90 58L98 80H70Q80 50 60 20Z" fill="#b8741a" opacity=".5"/><circle cx="60" cy="88" r="10" fill="#8f5a2c"/><path d="M10 36Q2 50 8 64M110 36Q118 50 112 64" fill="none" stroke="#FAF8F3" stroke-width="5" stroke-linecap="round"/>',
      квітка: '<path d="M60 58Q58 86 62 108M61 90Q78 74 92 82Q80 98 61 94" fill="#5f9139" stroke="#4F7A30" stroke-width="5"/>' + повтор(6, function (і) { return '<ellipse cx="60" cy="22" rx="12" ry="19" fill="#f4a3b8" transform="rotate(' + і * 60 + ' 60 42)"/>'; }) + '<circle cx="60" cy="42" r="12" fill="#ffd45e"/>',
      лимон: '<path d="M10 58Q16 46 26 44Q42 20 72 28Q96 34 100 52L112 60L102 70Q94 94 62 94Q32 92 24 74Q12 70 10 58Z" fill="#ffd940"/><path d="M100 52L112 60L102 70Q94 94 62 94Q44 93 34 85Q84 90 100 52Z" fill="#dba814" opacity=".6"/><path d="M40 44Q50 36 64 38" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".8"/><path d="M62 28Q66 8 88 8Q84 26 62 28Z" fill="#5f9139"/>',
      їжак: '<path d="M14 82L10 66L22 66L16 48L30 52L30 34L42 42L50 24L58 38L72 26L74 42L90 38L86 54Q92 62 90 84Z" fill="#6e4a2c"/><path d="M78 52Q98 58 114 76Q112 86 98 88H70Q66 66 78 52Z" fill="#e2b783"/><circle cx="112" cy="77" r="5" fill="#1C1A17"/><circle cx="92" cy="68" r="4" fill="#1C1A17"/><path d="M34 86V94M52 86V94M78 88V94M92 88V94" stroke="#e2b783" stroke-width="7" stroke-linecap="round"/>'
    },

    /* Обличчя дитини з долонями. Частини мають data-p — на них натискають у тренажері. Поле 300×270 */
    дитина: function (активна) {
      function ч(ім, назва, вм) { return '<g ' + (активна ? 'data-p="' + ім + '" tabindex="0" role="button" aria-label="' + назва + '"' : "") + ">" + вм + "</g>"; }
      return '<path d="M78 270Q82 218 150 216Q218 218 222 270Z" fill="#E8731C"/>' +
        ч("вуха", "Вуха", '<rect x="44" y="96" width="42" height="60" fill="transparent"/><rect x="214" y="96" width="42" height="60" fill="transparent"/><ellipse cx="66" cy="126" rx="17" ry="24" fill="#f0b98d"/><ellipse cx="66" cy="126" rx="8" ry="13" fill="#d38f63"/><ellipse cx="234" cy="126" rx="17" ry="24" fill="#f0b98d"/><ellipse cx="234" cy="126" rx="8" ry="13" fill="#d38f63"/>') +
        '<ellipse cx="150" cy="122" rx="82" ry="92" fill="#f7cba4"/><path d="M66 112Q58 16 150 16Q242 16 234 112Q222 66 176 56Q120 70 66 112Z" fill="#6e4220"/>' +
        ч("очі", "Очі", '<rect x="88" y="88" width="124" height="42" fill="transparent"/>' + [114, 186].map(function (x) { return '<ellipse cx="' + x + '" cy="110" rx="18" ry="20" fill="#fff"/><circle cx="' + x + '" cy="112" r="10" fill="#4F7A30"/><circle cx="' + x + '" cy="112" r="5" fill="#1C1A17"/><circle cx="' + (x + 4) + '" cy="107" r="3" fill="#fff"/>'; }).join("")) +
        ч("ніс", "Ніс", '<rect x="132" y="126" width="36" height="32" fill="transparent"/><path d="M150 122Q168 148 150 152Q134 152 138 142" fill="#eab084" stroke="#cf8a5c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>') +
        ч("язик", "Язик", '<path d="M112 164Q150 178 188 164Q182 204 150 204Q118 204 112 164Z" fill="#8c2f22"/><path d="M126 188Q150 172 174 188Q170 216 150 216Q130 216 126 188Z" fill="#ef7f82"/><path d="M150 186V206" stroke="#c8565c" stroke-width="3"/>') +
        ч("руки", "Руки — дотик", [0, 1].map(function (і) { return '<g transform="translate(' + (і ? 300 : 0) + ' 0) scale(' + (і ? -1 : 1) + ' 1)"><path d="M16 270L22 222H54L60 270Z" fill="#E8731C"/><path d="M20 226Q8 200 6 186Q12 178 18 188L22 198V164Q28 156 33 164V192V156Q39 148 44 157V192L46 162Q53 156 56 164L56 204Q56 222 50 232H24Z" fill="#f7cba4" stroke="#d99a6c" stroke-width="2"/></g>'; }).join(""));
    },

    /* Маленькі значки для «комп'ютера в комп'ютері», поле 48×48 */
    значки: {
      малювання: '<rect x="4" y="6" width="40" height="36" rx="7" fill="#fff"/><circle cx="15" cy="18" r="5" fill="#d8412a"/><circle cx="28" cy="15" r="5" fill="#ffd45e"/><circle cx="15" cy="32" r="5" fill="#3b83c4"/><path d="M42 12L24 30L20 38L28 34L46 16Z" fill="#E8731C" stroke="#1C1A17" stroke-width="2" stroke-linejoin="round"/>',
      калькулятор: '<rect x="8" y="3" width="32" height="42" rx="6" fill="#37322b"/><rect x="13" y="8" width="22" height="9" rx="2" fill="#cfe0b0"/>' + повтор(9, function (і) { return '<rect x="' + (13 + і % 3 * 8) + '" y="' + (21 + Math.floor(і / 3) * 7.500) + '" width="6" height="5" rx="1.500" fill="' + (і % 3 === 2 ? "#E8731C" : "#FAF8F3") + '"/>'; }),
      браузер: '<circle cx="24" cy="24" r="20" fill="#3b83c4"/><path d="M24 4Q8 24 24 44Q40 24 24 4ZM4 24H44M8 13H40M8 35H40" fill="none" stroke="#fff" stroke-width="2.500"/>',
      папка: місце(3, 7, .42, '<path d="M0 12a8 8 0 0 1 8-8H38l10 12H92a8 8 0 0 1 8 8V74a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="#d98a1c"/><path d="M0 30H100V74a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="url(#aFold)"/>'),
      флешка: '<g transform="rotate(-35 24 24)"><rect x="32" y="16" width="13" height="16" fill="url(#aMetal)"/><rect x="3" y="12" width="31" height="24" rx="6" fill="#E8731C"/><rect x="13" y="20" width="14" height="8" rx="2" fill="#FAF8F3"/></g>',
      пуск: '<path d="M6 6H22V22H6ZM26 6H42V22H26ZM6 26H22V42H6ZM26 26H42V42H26Z" fill="currentColor"/>'
    }
  };

  /* Мініатюра робочого столу для обкладинок */
  function стіл(w, h) {
    return А.пейзаж(w, h) + ["малювання", "папка", "браузер"].map(function (з, і) { return місце(8, 8 + і * 40, .7, А.значки[з]); }).join("") +
      '<rect y="' + (h - 20) + '" width="' + w + '" height="20" fill="#1C1A17" opacity=".85"/>' + '<g color="#E8731C">' + місце(6, h - 17, .3, А.значки.пуск) + "</g>" +
      '<text x="' + (w - 8) + '" y="' + (h - 6) + '" text-anchor="end" font-size="11" font-weight="800" fill="#fff">10:25</text>';
  }
  const парта = '<rect y="272" width="520" height="38" fill="#b9793e"/><rect y="272" width="520" height="8" fill="#d99a5c"/>';

  function рахівниця(ряди) {
    return '<rect x="6" y="12" width="300" height="220" rx="18" fill="#1C1A17" opacity=".25"/><rect width="300" height="220" rx="18" fill="url(#aWood)"/><rect x="20" y="20" width="260" height="180" rx="6" fill="#FAF8F3"/>' +
      ряди.map(function (n, р) { const y = 46 + р * 43; return '<path d="M20 ' + y + 'H280" stroke="#8b9092" stroke-width="4"/>' + повтор(10, function (і) {
        const x = і < n ? 32 + і * 19 : 97 + і * 19; return '<rect x="' + (x - 9) + '" y="' + (y - 15) + '" width="17" height="30" rx="8" fill="' + (і === 4 || і === 5 ? "#37322b" : "#E8731C") + '"/><rect x="' + (x - 5) + '" y="' + (y - 11) + '" width="4" height="13" rx="2" fill="#fff" opacity=".45"/>'; }); }).join("");
  }

  А.обкладинки = {
    "2-1": парта + А.монітор(130, 18, 246, 176, стіл(226, 152)) + А.блок(402, 76, 1.05, true) + А.клавіатура(132, 238, 224) + А.миша(56, 222, .82),
    "2-2": місце(18, 30, 1, рахівниця([3, 7, 5, 9])) + місце(346, 62, 1, '<rect x="6" y="10" width="146" height="212" rx="20" fill="#1C1A17" opacity=".25"/><rect width="146" height="212" rx="20" fill="url(#aBody)"/><rect x="16" y="18" width="114" height="44" rx="8" fill="#cfe0b0"/><text x="122" y="51" text-anchor="end" font-size="31" font-weight="800" fill="#1C1A17">24</text>' +
      повтор(12, function (і) { return '<rect x="' + (16 + і % 3 * 40) + '" y="' + (74 + Math.floor(і / 3) * 32) + '" width="34" height="25" rx="7" fill="' + (і % 3 === 2 ? ОР : ПАП) + '"/>'; })),
    "2-3": місце(120, 30, 1.03, А.дитина(false)) + місце(4, 20, 1.05, А.речі.веселка) + місце(404, 14, 1, А.речі.дзвоник) + місце(6, 178, .95, А.речі.квітка) + місце(408, 186, .95, А.речі.лимон),
    "2-4": '<path d="M112 6H408a14 14 0 0 1 14 14V190H98V20a14 14 0 0 1 14-14Z" fill="url(#aBody)"/><rect x="112" y="20" width="296" height="156" rx="4" fill="#FAF8F3"/><text x="260" y="116" text-anchor="middle" font-size="56" font-weight="800" fill="#1F3A2B">Привіт!</text><path d="M372 72V122" stroke="#E8731C" stroke-width="5"/>' +
      '<path d="M98 190H422L474 296a8 8 0 0 1-8 10H54a8 8 0 0 1-8-10Z" fill="#5d564c"/>' + повтор(4, function (р) { const л = 92 - р * 9, ш = (520 - л * 2) / 11; return повтор(11, function (і) { return р === 3 && і > 2 && і < 8 ? "" : '<rect x="' + (л + і * ш) + '" y="' + (202 + р * 20) + '" width="' + (ш - 5) + '" height="15" rx="4" fill="' + ((р + і * 3) % 13 === 5 ? ОР : ПАП) + '"/>'; }) + (р === 3 ? '<rect x="' + (л + 3 * ш) + '" y="262" width="' + (5 * ш - 5) + '" height="15" rx="4" fill="#E8D9B8"/>' : ""); }),
    "2-5": '<g clip-path="url(#aCard)">' + '<path d="M0 190Q140 150 280 182T520 168V310H0Z" fill="#6f9f4a"/><path d="M0 232Q160 206 300 228T520 218V310H0Z" fill="#4F7A30"/><circle cx="452" cy="58" r="34" fill="#ffd45e"/>' + А.вівця(40, 126, 1.35) + А.вівця(166, 112, 1.35) + А.вівця(292, 124, 1.35) + А.вівця(400, 146, 1.2) + '<g transform="rotate(-3 260 250)">' + А.бирка(28, 232, 1, 4) + "</g>" + "</g>",
    "2-6": А.монітор(90, 8, 356, 244, стіл(336, 220)) + '<path d="M300 150l6 44 11-13 17 21 9-7-17-20 16-5Z" fill="#fff" stroke="#1C1A17" stroke-width="3" stroke-linejoin="round" transform="translate(-10 -10) scale(1.1)"/>',
    "2-7": А.вікно(20, 18, 280, 188, "Малювання", '<svg x="34" y="56" width="252" height="138">' + А.пейзаж(252, 138) + "</svg>") + А.вікно(236, 92, 176, 206, "Калькулятор", '<rect x="250" y="132" width="148" height="38" rx="7" fill="#cfe0b0"/><text x="388" y="160" text-anchor="end" font-size="26" font-weight="800" fill="#1C1A17">7 + 5</text>' + повтор(12, function (і) { return '<rect x="' + (250 + і % 4 * 38) + '" y="' + (180 + Math.floor(і / 4) * 36) + '" width="33" height="29" rx="7" fill="' + (і % 4 === 3 ? ОР : САВ) + '"/>'; })) + А.миша(442, 196, .95),
    "2-8": місце(196, 8, 1.7, '<g transform="rotate(-9 40 31)">' + А.малюнок(0, 0, 1) + "</g>") + місце(300, 30, 1.5, '<g transform="rotate(11 40 31)">' + А.малюнок(0, 0, 1) + "</g>") + А.папка(92, 78, 2.6) + '<rect x="142" y="196" width="160" height="46" rx="10" fill="#FAF8F3"/><text x="222" y="227" text-anchor="middle" font-size="22" font-weight="800" fill="#1C1A17">Мої малюнки</text>',
    "2-9": місце(16, 120, 1, '<path d="M4 20Q30-4 74 6Q124 0 130 40Q140 100 112 126Q60 142 18 126Q-10 90 4 20Z" fill="#8b8378"/><path d="M4 20Q30-4 74 6Q124 0 130 40Q120 26 74 28Q30 24 4 20Z" fill="#b5ab9a"/><g fill="none" stroke="#3b352e" stroke-width="5" stroke-linecap="round"><path d="M34 90L44 62L54 90M80 60V92M68 70H92"/><circle cx="102" cy="104" r="7"/><path d="M30 46H58M72 46H104"/></g>') +
      місце(168, 74, 1, '<rect x="5" y="8" width="120" height="152" rx="6" fill="#1C1A17" opacity=".25"/><rect width="120" height="152" rx="6" fill="url(#aPaper)"/>' + повтор(6, function (і) { return '<path d="M16 ' + (26 + і * 20) + "H" + (і === 5 ? 70 : 104) + '" stroke="#1F3A2B" stroke-width="5" stroke-linecap="round" opacity=".7"/>'; })) +
      '<g transform="rotate(-24 420 150)">' + А.флешка(316, 104, 2.1) + "</g>",
    "2-10": '<g clip-path="url(#aCard)">' + '<path d="M0 200L90 84L160 170L262 52L372 178L440 108L520 196V310H0Z" fill="#c95d10"/><path d="M0 250Q130 206 270 240T520 226V310H0Z" fill="#4F7A30"/>' + місце(34, 40, 3.1, А.трембіта) + місце(352, 164, 1.3, А.соловей) + А.нота(430, 28, 1.3) + А.нота(388, 84, 1) + А.нота(470, 96, .9) + "</g>",
    "2-11": А.вікно(16, 20, 330, 246, "Браузер", '<rect x="32" y="58" width="298" height="30" rx="15" fill="#fff" stroke="#E8731C" stroke-width="3"/><text x="50" y="79" font-size="16" font-weight="800" fill="#1C1A17">kazka.test</text><svg x="32" y="100" width="298" height="104">' + А.пейзаж(298, 104) + "</svg>" + повтор(3, function (і) { return '<rect x="' + (32 + і * 102) + '" y="214" width="94" height="38" rx="9" fill="' + [ОР, САВ, "#8fc062"][і] + '"/>'; })) +
      '<circle cx="408" cy="196" r="98" fill="#1C1A17" opacity=".2"/><circle cx="404" cy="188" r="96" fill="#3b83c4"/><path d="M334 122Q382 96 396 130Q392 160 356 166Q340 190 320 156ZM430 168Q488 158 498 200Q478 256 446 268Q428 238 440 212Q418 194 430 168Z" fill="#6f9f4a"/><path d="M404 92Q334 188 404 284Q474 188 404 92M308 188H500" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>',
    "2-12": А.замок(150, 6, 1.6, "#FAF8F3") + місце(76, 232, 1, '<rect x="4" y="6" width="370" height="64" rx="18" fill="#1C1A17" opacity=".25"/><rect width="370" height="64" rx="18" fill="#1F3A2B"/>' + повтор(8, function (і) { return '<circle cx="' + (42 + і * 41) + '" cy="32" r="10" fill="' + (і === 5 ? ОР : ПАП) + '"/>'; })),
    "2-13": А.щит(170, 6, 2.05, 5) + місце(8, 60, 1, '<path d="M18 0H132a18 18 0 0 1 18 18V62a18 18 0 0 1-18 18H60L36 104V80H18A18 18 0 0 1 0 62V18A18 18 0 0 1 18 0Z" fill="#FAF8F3"/><path d="M26 28H122M26 50H92" stroke="#1F3A2B" stroke-width="8" stroke-linecap="round"/>') + місце(398, 150, 1, '<path d="M50 0L108 100H-8Z" fill="#ffd45e" stroke="#1C1A17" stroke-width="7" stroke-linejoin="round"/><path d="M50 34V66M50 82V83" stroke="#1C1A17" stroke-width="10" stroke-linecap="round"/>'),
    "2-14": А.принтер(66, 40, 1.95) + '<path d="M150 224H362L378 304H134Z" fill="#fff"/><path d="M158 232H354L366 298H146Z" fill="#bfe3f3"/><path d="M151 274H361L366 298H146Z" fill="#6f9f4a"/><circle cx="326" cy="248" r="11" fill="#ffd45e"/><path d="M212 252L246 234L280 252V282H212Z" fill="#FAF8F3"/><path d="M204 254L246 232L288 254Z" fill="#c8451f"/><rect x="236" y="262" width="18" height="20" fill="#8f5a2c"/>'
  };

  window.АРТ = А;
})();

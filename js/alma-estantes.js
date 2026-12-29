/* ── Entretenimiento · Estantes (Juan, 28-dic-2026: eligió «A · Estantes» en la prueba «Entretenimiento con Alma») ───────────
   Los estantes de la pantalla Entretenimiento del Tablero (js/alma-tablero.js): «Seguir viendo» (lo último que abriste, en este
   aparato), «Para los niños», «Tus clásicos» y «Para escuchar y descubrir». Cada portada es un dibujo nuestro (quieto: en
   Estantes el dibujo no se mueve) con la imagen de verdad del programa encima cuando la hay, y su lámina holográfica (Juan,
   29-dic-2026: «no veo el holográfico… no veo imágenes de los programas reales»). La lámina la mueve js/alma-tablero.js
   (entHolo). La imagen: el video oficial que se abre (YouTube) o el cartel de TMDB (AlmaEstantes.fotos, que llena el
   Tablero con «entretenimiento_portadas»); si no carga, se queda el dibujo. Cada portada abre el título con un toque en el servicio donde está en España (JustWatch,
   28-dic-2026); si todavía no está en ninguno, lo dice. Se carga solo al abrir Entretenimiento: no pesa en el inicio.
     AlmaEstantes.pintar(el, { ir(servicio, url), fuera(url), dice(texto), ultimo(), guardar(k) })
     AlmaEstantes.busca(texto)  → el título que nombra («quiero ver Friends», «pon Bluey») o null
     AlmaEstantes.limpia(texto) → lo que se busca, sin «quiero ver», «pon», «la película»…
   Netflix y Disney+ van por ir() (en la app, su app: alma-app EntretenimientoReglas.busqueda); lo demás, por fuera() (su página
   o su enlace universal). Nunca se piden contraseñas: cada quien entra en su servicio. ── */
(function (w) {
  "use strict";
  const R = n => [...Array(n).keys()], d = s => `style="animation-delay:${s}s"`, bg = (a, b) => `<defs><linearGradient id="ID" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="-700" y="-100" width="1700" height="700" fill="url(#ID)"/>`;
  const olas = (y, c, t) => `<path class="m ol" ${d(-t)} d="M-700 ${y}${R(18).map(i => `q50 -${16 + t * 3} 100 0`).join(' ')}V600H-700Z" fill="${c}"/>`;
  const loma = (y, c, k) => `<path d="M-700 600V${y}Q-300 ${y - k} 40 ${y}T520 ${y - 14}T1000 ${y}V600Z" fill="${c}"/>`;
  const lluvia = c => R(34).map(i => `<path class="m ll" ${d(-(i * .37) % 1.1)} d="M${-380 + i * 33} ${20 + (i * 61) % 330}l-5 20" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`).join('');
  const estrellas = n => R(n).map(i => `<circle class="m ti" ${d(-(i * .7) % 4)} cx="${-420 + (i * 97) % 1140}" cy="${(i * 53) % 260}" r="${1.4 + i % 3}" fill="#fff"/>`).join('');
  const M = {
    bluey: bg('#5FB6E8', '#BFE6F2') + loma(300, '#8CCB7E', 40) + loma(346, '#5FAE6B', 30) + `<g class="m va" opacity=".9" fill="#fff"><ellipse cx="60" cy="86" rx="38" ry="15"/><ellipse cx="86" cy="76" rx="26" ry="16"/></g><g class="m fl"><path d="M150 214q-7 32 4 66" stroke="#fff" stroke-width="2.4" fill="none"/><ellipse cx="150" cy="166" rx="42" ry="50" fill="#F0604D"/><path d="M143 214h14l-7-9z" fill="#C9432F"/><ellipse cx="134" cy="146" rx="9" ry="14" fill="#fff" opacity=".6"/></g>`,
    stillwater: bg('#E9D9C2', '#7FA9A4') + `<circle cx="150" cy="104" r="44" fill="#F7F0DF"/>` + R(4).map(i => `<ellipse class="m on2" ${d(-i * 1.4)} cx="150" cy="232" rx="92" ry="26" fill="none" stroke="#fff" stroke-width="2.4"/>`).join('') + `<g stroke="#33524C" stroke-width="7" stroke-linecap="round"><path class="m me" d="M34 420V120"/><path class="m me" ${d(-2)} d="M58 420V176"/><path class="m me" ${d(-1)} d="M268 420V140"/></g><g fill="#33524C"><path class="m me" ${d(-1)} d="M36 160q34-22 58-6q-30 20-58 6M266 184q-36-20-60-2q32 18 60 2"/></g>`,
    daniel: bg('#F7B267', '#D1495B') + R(12).map(i => `<path class="" d="M150 210L${-700 + i * 150} -100h70z" fill="#fff" opacity=".1"/>`).join('') + loma(318, '#7A2F44', 26) + `<g class="m va"><rect x="70" y="236" width="112" height="56" rx="13" fill="#C6262E"/><rect x="62" y="226" width="128" height="14" rx="7" fill="#F5D547"/><g fill="#FFF1CF"><rect x="82" y="248" width="22" height="20" rx="4"/><rect x="114" y="248" width="22" height="20" rx="4"/><rect x="146" y="248" width="22" height="20" rx="4"/></g><circle cx="94" cy="296" r="11" fill="#2B1720"/><circle cx="158" cy="296" r="11" fill="#2B1720"/></g>`,
    kipper: bg('#FBE7A8', '#F6F1DC') + `<g class="m gi">${R(12).map(i => `<path d="M150 76l8 62h-16z" fill="#F2B632" transform="rotate(${i * 30} 150 160)" style="transform-box:view-box;transform-origin:0 0"/>`).join('')}</g><circle cx="150" cy="160" r="43" fill="#F6C445"/>` + loma(296, '#9CC77A', 34) + `<g class="m br"><circle cx="226" cy="300" r="25" fill="#DD5B4A"/><path d="M202 300a25 25 0 0 0 48 0z" fill="#fff"/></g>`,
    miffy: bg('#2C6DB5', '#2C6DB5') + `<rect x="-700" y="306" width="1700" height="300" fill="#2F8F4E"/><circle class="m br" cx="238" cy="96" r="32" fill="#F6C400" stroke="#111" stroke-width="6"/><g stroke="#111" stroke-width="6" stroke-linejoin="round"><path d="M80 210h140v110H80z" fill="#fff"/><path d="M62 212l88-84 88 84z" fill="#E4461E"/><path d="M132 262h36v58h-36z" fill="#F6C400"/></g><g class="m fl" stroke="#111" stroke-width="5"><path d="M34 176q-22-26-22 2q0 20 22 4q22 18 22-4q0-28-22-2z" fill="#F6C400"/></g>`,
    number: bg('#4CC3E0', '#C9F1F2') + loma(328, '#79C267', 20) + ['#E5383B', '#F48C28', '#F7D038', '#57B24C', '#36A5DB'].map((c, i) => `<g class="m br" ${d(-i * .22)}>${R(i + 1).map(j => `<rect x="${40 + i * 46}" y="${288 - j * 42}" width="41" height="41" rx="7" fill="${c}"/><rect x="${45 + i * 46}" y="${293 - j * 42}" width="31" height="7" rx="3.5" fill="#fff" opacity=".45"/>`).join('')}</g>`).join(''),
    gullah: bg('#F4845F', '#FBD38D') + `<circle cx="96" cy="168" r="46" fill="#FFF0C2"/>` + olas(232, '#2A9D8F', 1) + olas(276, '#1F7A8C', 3) + `<g class="m me"><path d="M226 330q-8-90 10-172" stroke="#5B3420" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M236 158q-62-34-92 12q50-16 92-12q-34-60-82-54q54 10 82 54q18-62 62-52q-40 6-62 52q58-26 74 16q-34-22-74-16" fill="#2D6A4F"/></g>` + olas(330, '#E9C46A', 2),
    boz: bg('#9AD1F5', '#E6F5D8') + `<g fill="none" stroke-width="13">${['#E5566D', '#F5A65B', '#F9D65C', '#6CC27A', '#5B9BE0'].map((c, i) => `<circle cx="150" cy="300" r="${168 - i * 14}" stroke="${c}" opacity=".85"/>`).join('')}</g>` + loma(296, '#6DBB5A', 46) + loma(344, '#3F9348', 26) + `<g class="m va" fill="#fff" ${d(-5)}><ellipse cx="60" cy="92" rx="40" ry="16"/><ellipse cx="38" cy="82" rx="22" ry="15"/></g>`,
    friends: bg('#2D1E4A', '#7A3E63') + `<g fill="#F4C95D">${R(16).map(i => `<circle class="m ti" ${d(-i * .4)} cx="${-420 + i * 74}" cy="${94 + 26 * Math.sin(i * 1.3)}" r="6"/>`).join('')}</g><path d="M-460 82Q150 178 760 82" stroke="#1B1030" stroke-width="2.4" fill="none"/><g><rect x="34" y="196" width="232" height="92" rx="30" fill="#E07A2D"/><rect x="18" y="232" width="58" height="80" rx="24" fill="#C9641C"/><rect x="224" y="232" width="58" height="80" rx="24" fill="#C9641C"/><rect class="m br" x="70" y="252" width="160" height="56" rx="20" fill="#F09243"/></g>`,
    himym: bg('#1D2B45', '#4A5D7E') + lluvia('#9FB6D9') + `<g class="m me"><path d="M150 176v124q0 22-20 22t-20-20" stroke="#2A2118" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M50 190a100 92 0 0 1 200 0q-16-16-33 0q-17-16-34 0q-16-16-33 0q-17-16-34 0q-16-16-33 0q-17-16-33 0z" fill="#F7C948"/><path d="M150 98v-14" stroke="#2A2118" stroke-width="6" stroke-linecap="round"/></g>`,
    mork: bg('#0B1033', '#5B2A86') + estrellas(46) + `<g class="m fl"><path d="M96 214q0-86 54-86t54 86q-54 34-108 0z" fill="#F7F3E8"/><path d="M96 214q54 34 108 0q-54-22-108 0z" fill="#D7CBB2"/><path d="M106 176l18-16 16 18 18-20 16 20 20-14" stroke="#E4572E" stroke-width="6" fill="none" stroke-linejoin="round"/></g><path d="M-700 320q700-56 1700 0v300H-700z" fill="#2A1650"/>`,
    alf: bg('#12263A', '#2A5C6E') + estrellas(30) + `<path d="M20 330V236l130-86 130 86v94z" fill="#C98B54"/><path d="M2 246l148-100 148 100" stroke="#6B3E23" stroke-width="16" fill="none" stroke-linejoin="round" stroke-linecap="round"/><rect class="m ti" x="120" y="250" width="60" height="52" rx="6" fill="#FFE29A"/><g class="m fl"><ellipse cx="206" cy="112" rx="52" ry="14" fill="#B9C6D0"/><path d="M180 106a26 24 0 0 1 52 0z" fill="#8FE3FF"/></g><rect x="-700" y="326" width="1700" height="300" fill="#1D3B33"/>`,
    genio: bg('#5A189A', '#F28482') + R(3).map(i => `<ellipse class="m on2" ${d(-i * 1.9)} cx="150" cy="150" rx="40" ry="30" fill="#FFD6F0" opacity=".5"/>`).join('') + `<g class="m br"><path d="M139 170h22v30q44 22 44 74q0 30-55 30t-55-30q0-52 44-74z" fill="#E9B44C"/><path d="M104 246q46 20 92 0M100 270q50 20 100 0" stroke="#9B2C6B" stroke-width="7" fill="none"/><path d="M137 170l13-44 13 44z" fill="#9B2C6B"/></g><rect x="-700" y="306" width="1700" height="300" fill="#3C0F63"/>`,
    chiflados: bg('#D8D4CC', '#77716A') + `<g>${[82, 150, 218].map((x, i) => `<g class="m br" ${d(-i * .5)}><rect x="${x - 27}" y="238" width="54" height="80" rx="12" fill="#2B2926"/><path d="M${x} 246l-15-9v18zl15-9v18z" fill="#F3EEE7"/><ellipse cx="${x}" cy="${204}" rx="31" ry="9" fill="#1B1A18"/><path d="M${x - 21} 204v-26q21-19 42 0v26z" fill="#1B1A18"/></g>`).join('')}</g><rect x="-700" y="312" width="1700" height="300" fill="#4A4540"/>`,
    chavo: bg('#F1C27B', '#E08E45') + `<rect x="-700" y="306" width="1700" height="300" fill="#8E6B4E"/><g class="m br"><path d="M86 178h128l-11 138H97z" fill="#A8662F"/><path d="M90 214h120M95 276h110" stroke="#6D6A66" stroke-width="9"/><path d="M118 178l4 138M150 178v138M182 178l-4 138" stroke="#7C4720" stroke-width="4"/><ellipse cx="150" cy="178" rx="64" ry="15" fill="#5E3315"/></g><g class="m fl"><circle cx="236" cy="122" r="22" fill="#fff"/><path d="M216 122q20-14 40 0M236 100v44" stroke="#D23B2F" stroke-width="5" fill="none"/></g>`,
    rober: bg('#0F4C81', '#38BDF8') + `<g class="m gi">${R(10).map(i => `<rect x="138" y="82" width="24" height="42" rx="6" fill="#FFB703" transform="rotate(${i * 36} 150 180)" style="transform-box:view-box;transform-origin:0 0"/>`).join('')}<circle cx="150" cy="180" r="66" fill="#FFB703"/><circle cx="150" cy="180" r="29" fill="#0F4C81"/></g><g class="m fl"><path d="M232 264q0-52 22-74q22 22 22 74z" fill="#fff"/><path d="M240 266h28l-14 30z" fill="#FB5607"/></g>`,
    gentle: bg('#E8E1D5', '#A5B4A0') + `<circle cx="150" cy="140" r="46" fill="#FBF7EC"/>` + R(3).map(i => `<ellipse class="m on2" ${d(-i * 1.9)} cx="150" cy="140" rx="50" ry="50" fill="none" stroke="#fff" stroke-width="3"/>`).join('') + `<g class="m br" fill="#6F6A62"><ellipse cx="150" cy="300" rx="72" ry="22"/><ellipse cx="150" cy="266" rx="50" ry="18" fill="#8B857B"/><ellipse cx="150" cy="238" rx="32" ry="14" fill="#A8A298"/></g><rect x="-700" y="314" width="1700" height="300" fill="#7E8E78"/>`,
    yotod: bg('#F85E41', '#FFB199') + `<g class="m gi" fill="#FFE08A">${R(8).map(i => `<rect x="139" y="66" width="22" height="22" transform="rotate(${i * 45} 150 170)" style="transform-box:view-box;transform-origin:0 0"/>`).join('')}</g><g fill="#FFE08A">${R(5).flatMap(y => R(5).map(x => (x + y) % 9 && !((x % 4 === 0) && (y % 4 === 0)) || (x === 2 && y === 2) ? `<rect x="${95 + x * 22}" y="${115 + y * 22}" width="20" height="20" rx="2"/>` : '')).join('')}</g>`,
    yotor: bg('#17324D', '#2EC4B6') + R(17).map(i => `<rect class="m ec" ${d(-(i * .29) % 1.4)} x="${-104 + i * 30}" y="${130 + 34 * Math.sin(i)}" width="20" height="${166 - 34 * Math.sin(i)}" rx="4" fill="${['#FF9F1C', '#FFE08A', '#F85E41'][i % 3]}"/>`).join(''),
    tonies: bg('#2B1055', '#D2000F') + estrellas(30) + `<path d="M196 70a44 44 0 1 0 34 66a36 36 0 0 1-34-66z" fill="#FFE9B0"/><g class="m br"><rect x="84" y="232" width="120" height="84" rx="24" fill="#fff"/><path d="M96 238l8-28 26 24M192 238l-8-28-26 24" fill="#fff"/><circle cx="144" cy="224" r="14" fill="#F4A6A6"/></g>`
  };

  /* El dibujo de cada portada: [clave] → svg (ancho: el de «Seguir viendo») */
  let n = 0;
  const mundo = (k, ancho) => { const id = "ee" + (++n); return `<svg class="ee-mundo" viewBox="${ancho ? "-430 48 860 300" : "0 0 300 400"}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(M[k] || M.gentle).replaceAll("#ID", "#" + id).replace('id="ID"', `id="${id}"`)}</svg>`; };

  /* La imagen de verdad. FO[k] = { v: cartel, h: apaisada }, de TMDB; sin él, la del video que se abre. Solo de estos sitios. */
  const FO = {}, SITIO = /^https:\/\/(image\.tmdb\.org\/t\/p\/|is\d-ssl\.mzstatic\.com\/|i\.ytimg\.com\/vi\/)[\w\/.:%-]+$/;
  const HOLO = '<span class="ho-f" aria-hidden="true"></span><span class="ho-g" aria-hidden="true"></span>';
  const video = (k) => { const m = /[?&]v=([\w-]{11})$/.exec(T[k].url || ""); return m ? "https://i.ytimg.com/vi/" + m[1] + "/" : ""; };
  /* Pone la imagen encima del dibujo cuando ya cargó; YouTube contesta una gris de 120 px si no tiene la grande */
  function foto(b, k, ancho) {
    const f = FO[k] || {}, y = video(k), cartel = ancho ? f.h : f.v, l = [cartel].concat(y ? [y + "maxresdefault.jpg", y + "mqdefault.jpg"] : []).filter((u) => u && SITIO.test(u));
    if (!l.length || b._foto === l[0]) return; b._foto = l[0];
    const prueba = (i) => {
      if (i >= l.length || b._foto !== l[0]) return;
      const im = new Image(); im.className = "ee-foto"; im.alt = ""; im.decoding = "async"; im.referrerPolicy = "no-referrer";
      im.onerror = () => prueba(i + 1);
      im.onload = () => {
        if (im.naturalWidth <= 120) { prueba(i + 1); return; } if (b._foto !== l[0]) return;
        const v = b.querySelector(".ee-foto"); if (v) v.remove();
        b.querySelector(".ee-mundo").after(im); b.classList.toggle("ee-cartel", !ancho && l[i] === cartel);
      };
      im.src = l[i];
    };
    prueba(0);
  }
  function fotos(el, nuevas) {
    if (nuevas) Object.keys(nuevas).forEach((k) => { if (de(k) && nuevas[k]) FO[k] = nuevas[k]; });
    if (!el) return;
    el.querySelectorAll("[data-ee]").forEach((b) => foto(b, b.getAttribute("data-ee"), b.classList.contains("ee-sigue")));
    const c = el.querySelector(".ee-cre"); if (c) c.hidden = !Object.keys(FO).some((k) => /tmdb/.test(FO[k].v || ""));
  }

  /* s: dónde abre (netflix y disneyplus por ir; lo demás por fuera) · en: dónde está en España · url: su enlace (si no, la
     búsqueda del servicio con el nombre) · falta: todavía no está en ningún servicio de España */
  const NS = { netflix: "Netflix", disneyplus: "Disney+", appletv: "Apple TV", primevideo: "Prime Video", youtube: "YouTube", spotify: "Spotify", yoto: "Yoto", tonies: "tonies" };
  const BUSCA = { netflix: "https://www.netflix.com/search?q=", disneyplus: "https://www.disneyplus.com/search?q=", appletv: "https://tv.apple.com/search?term=", primevideo: "https://www.primevideo.com/search?phrase=" };
  const T = {
    bluey: { n: "Bluey", s: "disneyplus", en: "En Disney+" },
    stillwater: { n: "Stillwater", s: "appletv", en: "En Apple TV" },
    daniel: { n: "Daniel Tiger", s: "primevideo", en: "En Prime Video" },
    kipper: { n: "Kipper", s: "youtube", en: "En el YouTube de Fisher-Price", url: "https://www.youtube.com/watch?v=T5ZblWOHBYM" },
    miffy: { n: "Miffy", s: "youtube", en: "En su canal de YouTube", url: "https://www.youtube.com/watch?v=HLnyg2OX31E" },
    number: { n: "Numberblocks", s: "youtube", en: "En su canal de YouTube", url: "https://www.youtube.com/watch?v=yj5p0-uGR5U" },
    boz: { n: "Boz", en: "Falta confirmar dónde está en España", falta: 1 },
    gullah: { n: "Gullah Gullah Island", en: "Solo está a la venta en Estados Unidos", falta: 1 },
    friends: { n: "Friends", s: "netflix", en: "En Netflix" },
    himym: { n: "How I Met Your Mother", s: "disneyplus", en: "En Disney+" },
    mork: { n: "Mork & Mindy", en: "Hoy no está en ninguna plataforma de España", falta: 1 },
    alf: { n: "ALF", s: "primevideo", en: "En AMC, dentro de Prime Video" },
    genio: { n: "Mi bella genio", s: "youtube", en: "En su canal de YouTube", url: "https://www.youtube.com/watch?v=OlOOxYmeCaQ" },
    chiflados: { n: "Los tres chiflados", s: "youtube", en: "En su canal de YouTube", url: "https://www.youtube.com/watch?v=fcyZUBjHKZo" },
    chavo: { n: "El Chavo del 8", s: "youtube", en: "En su canal de YouTube", url: "https://www.youtube.com/watch?v=fy_fYd3ZwPE" },
    yotod: { n: "Yoto Daily", s: "yoto", en: "Gratis en Yoto, Spotify y Apple Podcasts", url: "https://shows.acast.com/yotodaily" },
    yotor: { n: "Yoto Radio", s: "yoto", en: "En la app de Yoto", url: "https://yotoplay.com/" },
    tonies: { n: "Cuentos de tonies", s: "tonies", en: "En su caja y en la app de tonies", url: "https://tonies.com/" },
    rober: { n: "Mark Rober", s: "youtube", en: "En su canal de YouTube", url: "https://www.youtube.com/@MarkRober" },
    gentle: { n: "Gentle Stoic Minds", s: "spotify", en: "En Spotify", url: "https://open.spotify.com/search/Gentle%20Stoic%20Minds" }
  };
  const FILAS = [["ninos", "Para los niños", ["bluey", "stillwater", "daniel", "kipper", "miffy", "number", "boz", "gullah"]],
    ["clasicos", "Tus clásicos", ["friends", "himym", "mork", "alf", "genio", "chiflados", "chavo"]],
    ["oir", "Para escuchar y descubrir", ["yotod", "yotor", "tonies", "rober", "gentle"]]];

  const de = (k) => Object.prototype.hasOwnProperty.call(T, k) ? T[k] : null;   // solo un título de verdad (revisor-seguridad: «constructor» no)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pl = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  /* «Quiero ver…», «pon…», «la película…»: lo que sobra se quita y queda lo que se busca */
  function limpia(t) {
    return String(t || "").replace(/[¿?¡!.,]/g, " ").replace(/\s+/g, " ").trim()
      .replace(/^(alma\s+)?(quiero\s+(ver|oir|oír|escuchar)|quiero|ponme|pon|abre|busca|búscame|buscame)\s+/i, "")
      .replace(/^(la|el|los|las|una|un)\s+(serie|pel[ií]cula|programa|caricatura)\s+(de\s+)?/i, "").trim();
  }
  /* El título que nombra: igual, o que empieza o contiene su nombre completo (nunca por una palabra suelta de 3 letras) */
  function busca(t) {
    const q = pl(limpia(t)); if (q.length < 2) return null;
    const ks = Object.keys(T);
    return ks.find((k) => pl(T[k].n) === q) || ks.find((k) => pl(T[k].n).startsWith(q) && q.length >= 3) ||
      ks.find((k) => pl(T[k].n).length > 3 && (" " + q + " ").includes(" " + pl(T[k].n) + " ")) || null;
  }
  function abrir(k, op) {
    const t = de(k); if (!t) return false;
    if (t.falta) { op.dice(t.n + ": " + t.en.charAt(0).toLowerCase() + t.en.slice(1) + "."); return true; }
    const url = t.url || BUSCA[t.s] + encodeURIComponent(t.n);
    op.dice("Abriendo " + t.n + " en " + NS[t.s] + "…");
    if (op.guardar) op.guardar(k);
    if (t.s === "netflix" || t.s === "disneyplus") op.ir(t.s, url); else op.fuera(url);
    return true;
  }
  const marca = (t) => t.falta ? '<span class="ee-sv ee-falta">Falta</span>' : `<span class="ee-sv">${esc(NS[t.s])}</span>`;
  const portada = (k) => { const t = T[k]; return `<button type="button" class="ee-cv" data-ee="${k}" aria-label="${esc(t.n + ". " + t.en)}">${mundo(k)}${HOLO}${marca(t)}<span class="ee-n">${esc(t.n)}</span></button>`; };
  /* «Seguir viendo»: lo último que abriste (op.ultimo). Se rehace solo si cambió, sin tocar los estantes ni su scroll. */
  function heroe(el) {
    const h = el.querySelector(".ee-h"), u = el._op.ultimo ? el._op.ultimo() : "", t = de(u); if (!h || h._u === u) return; h._u = u;
    h.innerHTML = t ? `<button type="button" class="ee-sigue" data-ee="${u}" aria-label="${esc("Seguir viendo " + t.n + ". " + t.en)}">${mundo(u, 1)}${HOLO}<span class="ee-t"><small>Seguir viendo</small><b>${esc(t.n)}</b><span>${esc(t.en)}</span><em>Volver a abrir</em></span></button>` : "";
  }
  /* Se llama cada vez que abres Entretenimiento: la primera vez arma los estantes; después solo pone al día «Seguir viendo» */
  function pintar(el, op) {
    if (!el) return; el._op = op;
    if (!el._ee) {
      el._ee = 1;
      el.innerHTML = '<div class="ee-h"></div>' + FILAS.map((f) => `<section class="ee-sec" aria-label="${f[1]}"><h2>${f[1]}</h2><div class="ee-fila">${f[2].map(portada).join("")}</div></section>`).join("") +
        '<p class="ee-cre" hidden>Carteles: TMDB. Alma usa la API de TMDB, pero TMDB no la avala ni la certifica.</p>';
      el.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-ee]"); if (!b) return; e.stopPropagation(); abrir(b.getAttribute("data-ee"), el._op); heroe(el); fotos(el); if (el._op.lista) el._op.lista(); });
    }
    heroe(el); fotos(el);
  }
  w.AlmaEstantes = { pintar, fotos, busca, limpia, abrir: (k, op) => abrir(k, op), titulos: T, filas: FILAS };
})(window);

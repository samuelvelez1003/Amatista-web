/* Tienda Amatista. Sin dependencias: funciona abriendo index.html con doble clic.
   Precios y existencias se refrescan en vivo desde amatistajoyas.co; el pago se hace en su caja oficial (Shopify). */
(() => {
  'use strict';
  const A = window.AMATISTA, R = document.body.dataset.r || '', PZ = A.piezas, porV = new Map(PZ.map((p) => [p.v, p]));
  const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const cop = (n) => '$' + Math.round(n).toLocaleString('es-CO').replace(/[,\s\u00a0]/g, '.');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sinTilde = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const guarda = { lee(k, d, s = localStorage) { try { return JSON.parse(s.getItem(k)) ?? d; } catch { return d; } }, pon(k, v, s = localStorage) { try { s.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } } };
  const CORA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5C6 15.5 3.5 12.4 3.5 9.2A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 8.5 1.6c0 3.2-2.5 6.3-8.5 10.3z"/></svg>';
  let fav = guarda.lee('amatista-guardadas', []);

  /* tarjeta de producto */
  const tarjeta = (p) => `<article class="tarjeta${p.a ? '' : ' agotada'}" data-v="${p.v}"><div class="t-foto"><a href="${R}producto/${p.h}.html" tabindex="-1" aria-hidden="true"><img src="${R}medien/us/${p.i}-${p.x}.webp" alt="" loading="lazy" width="480" height="576">${p.y >= 0 ? `<img class="t-dos" src="${R}medien/us/${p.i}-${p.y}.webp" alt="" loading="lazy" width="480" height="576">` : ''}</a><button class="t-fav" type="button" data-fav="${p.v}" aria-label="Guardar ${esc(p.t)}" aria-pressed="${fav.includes(p.v)}">${CORA}</button>${p.a ? `<button class="t-mas" type="button" data-agregar="${p.v}" aria-label="Agregar ${esc(p.t)} al carrito">Agregar</button>` : '<span class="t-no">Agotada</span>'}</div><a class="t-txt" href="${R}producto/${p.h}.html"><span>${esc(p.t)}</span><small>${esc(p.m)}</small><b>${p.p ? cop(p.p) : 'Precio por WhatsApp'}</b></a></article>`;

  /* diálogos */
  const abre = (id) => { const d = document.getElementById(id); if (d && !d.open) { d.showModal(); if (id === 'buscar') $('[data-q]').focus(); if (id === 'carrito') pintaCarrito(); } };
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-abre]'); if (a) return abre(a.dataset.abre);
    if (ev.target.closest('[data-cierra],[data-cierra-y]')) return ev.target.closest('dialog')?.close();
    if (ev.target.matches('dialog')) ev.target.close();
  });

  /* guardadas */
  const pintaFav = () => { $$('[data-fav]').forEach((b) => b.setAttribute('aria-pressed', fav.includes(+b.dataset.fav))); $$('[data-nfav]').forEach((b) => { b.textContent = fav.length; b.hidden = !fav.length; }); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-fav]'); if (!b) return; const v = +b.dataset.fav, ya = fav.includes(v); fav = ya ? fav.filter((x) => x !== v) : [...fav, v]; guarda.pon('amatista-guardadas', fav); pintaFav(); avisa(ya ? 'Quitada de tus guardadas' : 'Guardada'); });

  /* carrito */
  let carro = guarda.lee('amatista-carrito', []).filter((l) => porV.has(l.v));
  const cuenta = () => $$('[data-cuenta]').forEach((b) => { const n = carro.reduce((s, l) => s + l.q, 0); b.textContent = n; b.hidden = !n; });
  const cambia = () => { guarda.pon('amatista-carrito', carro); cuenta(); pintaCarrito(); };
  const linea = (l) => {
    const p = porV.get(l.v);
    return `<div class="linea"><img src="${R}medien/us/${p.i}-${p.x}.webp" alt=""><a href="${R}producto/${p.h}.html">${esc(p.t)}<small>${esc(p.m)}</small>${p.e && (p.es || l.t) ? `<small>Por encargo${l.t ? ` en talla ${l.t}` : ''}, unos ${p.e} días hábiles</small>` : ''}</a><b>${cop(p.p * l.q)}</b>${p.a ? '' : '<span class="alerta">Se agotó. Quítala para poder pagar.</span>'}<div class="l-acc"><div class="cant"><button type="button" data-q-menos="${l.v}" aria-label="Quitar uno">−</button><span>${l.q}</span><button type="button" data-q-mas="${l.v}" aria-label="Sumar uno">+</button></div><button type="button" data-quita="${l.v}">Quitar</button></div></div>`;
  };
  const sumas = () => { const s = carro.reduce((n, l) => n + porV.get(l.v).p * l.q, 0), i = s * A.iva; return { s, html: `<dl class="sumas"><dt>Joyas</dt><dd>${cop(s)}</dd><dt>Impuestos (19 %)</dt><dd>${cop(i)}</dd><dt>Envío</dt><dd>Lo eliges al pagar</dd><dt class="tot">Total</dt><dd class="tot">${cop(s + i)}</dd></dl>` }; };
  const nota = () => carro.filter((l) => l.t).map((l) => `${porV.get(l.v).t}: fabricar en talla ${l.t}`).join('. ');
  // Enlace de carrito de Shopify: abre la caja oficial con estas piezas. No lleva datos personales.
  const caja = () => `${A.tienda}/cart/${carro.map((l) => `${l.v}:${l.q}`).join(',')}${nota() ? `?note=${encodeURIComponent(nota())}` : ''}`;
  const porWa = () => `https://wa.me/${A.wa}?text=${encodeURIComponent('Hola, quiero hacer este pedido:\n' + carro.map((l) => { const p = porV.get(l.v); return `- ${l.q} x ${p.t} (${p.m})${l.t ? `, en talla ${l.t}` : ''}, ${cop(p.p)}`; }).join('\n') + `\nTotal con impuestos: ${cop(sumas().s * (1 + A.iva))}`)}`;
  function pintaCarrito() {
    const vacio = '<div class="vacio"><h2>Tu carrito está vacío</h2><p>Las joyas que agregues aparecen aquí.</p>', L = $('#carrito [data-lineas]'), S = $('[data-resumen]');
    L.innerHTML = carro.length ? carro.map(linea).join('') : `${vacio}<button type="button" class="boton" data-cierra-y>Seguir mirando</button></div>`;
    S.innerHTML = carro.length ? `${sumas().html}<a class="boton grande" href="${R}pagar.html">Ir a pagar</a>` : ''; S.hidden = !carro.length;
    const P = $('.pagar'); if (!P) return;
    $('[data-lineas]', P).innerHTML = carro.length ? carro.map(linea).join('') : `${vacio}<a class="boton" href="${R}catalogo.html">Ver las joyas</a></div>`;
    const mal = carro.some((l) => !porV.get(l.v).a);
    $('[data-resumen-pagar]').innerHTML = carro.length ? `${sumas().html}<a class="boton grande"${mal ? ' aria-disabled="true" style="opacity:.45;pointer-events:none" tabindex="-1"' : ''} href="${caja()}">Pagar ahora</a><a class="boton grande borde" href="${porWa()}">Pedir por WhatsApp</a><p>Se abre la caja segura de amatistajoyas.co con estas joyas. Ahí escribes tus datos y eliges cómo pagar.</p>` : '<p>Agrega una joya para ver el total.</p>';
  }
  let tAviso; function avisa(t) { const a = $('[data-aviso]'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 2200); }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-agregar]');
    if (b) {
      const v = +b.dataset.agregar, fi = b.hasAttribute('data-ficha'), st = fi && $('[data-talla]'), talla = st ? (st.value !== st.dataset.base || porV.get(v).es ? st.value : '') : undefined;
      if (st && !st.value) { st.focus(); return avisa('Elige tu talla'); }
      let l = carro.find((x) => x.v === v); if (l) l.q = Math.min(20, l.q + 1); else carro.push(l = { v, q: 1 }); if (talla) l.t = talla; else if (talla === '') delete l.t;
      b.classList.add('hecho'); setTimeout(() => b.classList.remove('hecho'), 900); cambia(); b.closest('dialog')?.close(); return abre('carrito');
    }
    const t = ev.target.closest('[data-q-menos],[data-q-mas],[data-quita]'); if (!t) return;
    const v = +(t.dataset.qMenos || t.dataset.qMas || t.dataset.quita), l = carro.find((x) => x.v === v); if (!l) return;
    if (t.dataset.qMas) l.q = Math.min(20, l.q + 1); else if (t.dataset.qMenos && l.q > 1) l.q--; else carro = carro.filter((x) => x !== l);
    const en = t.closest('dialog') || $('.pagar') || document, k = t.dataset.qMas ? 'q-mas' : t.dataset.qMenos ? 'q-menos' : null; cambia(); (k && $(`[data-${k}="${v}"]`, en) || $('button', en))?.focus({ preventScroll: true });
  });
  const relee = () => { carro = guarda.lee('amatista-carrito', []).filter((l) => porV.has(l.v)); fav = guarda.lee('amatista-guardadas', []); cuenta(); pintaCarrito(); pintaFav(); };
  addEventListener('storage', relee); addEventListener('pageshow', (e) => { if (e.persisted) relee(); }); cuenta(); pintaCarrito(); pintaFav();

  /* cabecera */
  const pega = () => document.body.classList.toggle('pegada', scrollY > 36); addEventListener('scroll', pega, { passive: true }); pega();
  const marca = (g) => $$('.nav [data-g]').forEach((a) => a.dataset.g === g ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));

  /* carriles */
  $$('[data-carril]').forEach((s) => { const c = $('.carril', s), B = $$('[data-mueve]', s), ve = () => { B[0].disabled = c.scrollLeft < 8; B[1].disabled = c.scrollLeft > c.scrollWidth - c.clientWidth - 8; }; B.forEach((b) => b.addEventListener('click', () => c.scrollBy({ left: +b.dataset.mueve * c.clientWidth * .75, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }))); c.addEventListener('scroll', ve, { passive: true }); ve(); });

  /* catálogo */
  const TOPES = [[0, 'Todos'], [300000, 'Hasta $300.000'], [600000, 'Hasta $600.000'], [1000000, 'Hasta $1.000.000'], [2000000, 'Hasta $2.000.000'], [4000000, 'Hasta $4.000.000']];
  const numTalla = (t) => parseFloat(t.replace('¾', '.75').replace(',', '.')), esTalla = (g) => g === 'anillos' || g === 'argollas';
  const medidas = (L, g) => esTalla(g) ? [...new Set(L.flatMap((p) => p.ta ? p.ta.split(' y ') : []))].sort((a, b) => numTalla(a) - numTalla(b)).map((t) => [t, t]) : g === 'cadenas' || g === 'pulsos' ? [...new Set(L.map((p) => p.la).filter(Boolean))].sort((a, b) => a - b).map((l) => [String(l), `${String(l).replace('.', ',')} cm`]) : [];
  const pasa = (p, f) => (!f.fav || fav.includes(p.v)) && (!f.g || p.g === f.g) && (!f.s || p.s === f.s) && (!f.m || (esTalla(p.g) ? p.ta.split(' y ').includes(f.m) : String(p.la) === f.m)) && (!f.tope || (p.p > 0 && p.p <= f.tope)) && (!f.circon || p.c) && (f.todas || f.fav || p.a);
  const opciones = (s, o, v) => { s.innerHTML = o.map(([k, t]) => `<option value="${k}">${t}</option>`).join(''); s.value = o.some(([k]) => String(k) === String(v)) ? v : o[0][0]; };
  const rej = $('[data-rejilla]');
  if (rej) {
    const q = new URLSearchParams(location.search), F = { g: q.get('g') || '', s: q.get('s') || '', m: q.get('m') || '', tope: +q.get('tope') || 0, orden: q.get('orden') || 'nuevas', circon: q.get('circon') === '1', todas: q.get('todas') === '1', fav: q.get('fav') === '1' };
    if (!A.grupos[F.g]) F.g = F.s = '';
    const C = (k) => $(`[data-c=${k}]`), fin = $('[data-fin]'); let L = [], n = 0;
    const EDITO = { 5: `<a class="edito" href="${R}talla.html"><img src="${R}medien/m/mano.webp" alt="" loading="lazy"><span>¿No sabes tu talla?<u>Mídela en la pantalla</u></span></a>`, 16: `<a class="edito" href="${R}nosotros.html"><img src="${R}medien/m/taller.webp" alt="" loading="lazy"><span>Hacemos tu joya a la medida<u>Nuestro taller</u></span></a>` };
    const mas = () => { if (n >= L.length) return; rej.insertAdjacentHTML('beforeend', L.slice(n, n + 24).map((p, i) => (n === 0 && L.length > 12 && !F.fav && (!F.g || esTalla(F.g) ? EDITO[i] : i === 9 && EDITO[16]) || '') + tarjeta(p)).join('')); n += 24; };
    const ve = new IntersectionObserver(([x]) => { if (x.isIntersecting) mas(); }, { rootMargin: '1200px' });
    const pinta = () => {
      const G = A.grupos[F.g], base = PZ.filter((p) => pasa(p, { g: F.g, s: F.s, todas: F.todas })), o = medidas(base, F.g), t = F.fav ? 'Tus guardadas' : G ? (G.s[F.s] ? `${G.n} ${/^\d/.test(G.s[F.s]) ? 'de ' + G.s[F.s] : F.g === 'anillos' ? 'de ' + G.s[F.s].toLowerCase() : ''}`.trim() : G.n) : 'Todas las joyas';
      $('[data-titulo]').textContent = G && G.s[F.s] && !/^\d/.test(G.s[F.s]) && F.g !== 'anillos' ? G.s[F.s] : t; document.title = `${t} | Amatista`; marca(F.g);
      const ls = $(`[data-losas="${G && Object.keys(G.s).length ? F.g : ''}"]`); $$('[data-losas]').forEach((x) => { x.hidden = x !== ls || F.fav; }); $$('[data-losa]').forEach((x) => x.toggleAttribute('aria-current', x.dataset.losa === `${F.g}:${F.s}`));
      $('[data-campo=medida]').hidden = !o.length; $('[data-campo=medida] span').textContent = esTalla(F.g) ? 'Talla' : 'Largo'; opciones(C('medida'), [['', 'Todas'], ...o], F.m); F.m = C('medida').value;
      opciones(C('tope'), TOPES, F.tope); C('orden').value = F.orden; C('circon').checked = F.circon; C('todas').checked = F.todas;
      L = PZ.filter((p) => pasa(p, F)); const por = { menor: (a, b) => (a.p || 1e12) - (b.p || 1e12), mayor: (a, b) => b.p - a.p, peso: (a, b) => b.pe - a.pe }[F.orden]; if (por) L.sort(por); else L.sort((a, b) => b.a - a.a);
      $('[data-total]').textContent = L.length === 1 ? '1 joya' : `${L.length} joyas`; rej.innerHTML = ''; n = 0; mas(); ve.disconnect(); ve.observe(fin);
      if (!L.length) rej.innerHTML = F.fav ? '<div class="vacio"><h2>Aún no has guardado joyas</h2><p>Toca el corazón de una joya para encontrarla aquí.</p><a class="boton" href="catalogo.html">Ver las joyas</a></div>' : '<div class="vacio"><h2>No hay joyas con esos filtros</h2><p>Prueba otra medida o un precio más alto.</p><button class="boton" type="button" data-limpia>Quitar filtros</button></div>';
      const u = new URLSearchParams(); Object.entries({ ...F, orden: F.orden === 'nuevas' ? '' : F.orden }).forEach(([k, v]) => { if (v) u.set(k, v === true ? 1 : v); }); try { history.replaceState(null, '', '?' + u); } catch { /* archivo abierto con doble clic */ }
    };
    Object.entries({ medida: ['m', (e) => e.value], tope: ['tope', (e) => +e.value], orden: ['orden', (e) => e.value], circon: ['circon', (e) => e.checked], todas: ['todas', (e) => e.checked] }).forEach(([k, [f, v]]) => C(k).addEventListener('change', (e) => { F[f] = v(e.target); pinta(); }));
    rej.addEventListener('click', (e) => { if (e.target.closest('[data-limpia]')) { Object.assign(F, { s: '', m: '', tope: 0, circon: false }); pinta(); } });
    pinta(); window.__cat = pinta;
  }

  /* ficha */
  const fi = $('.ficha');
  if (fi) { const p = porV.get(+fi.dataset.v), z = $('#zoom'); if (p) marca(p.g); $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => { const i = $('img', b), y = $('img', z); y.src = i.src; y.alt = i.alt; z.showModal(); })); $('img', z).addEventListener('click', () => z.close()); }

  /* buscador */
  const inp = $('[data-q]'), out = $('[data-res]'), indice = PZ.map((p) => [p, sinTilde(`${p.t} ${p.m} ${A.grupos[p.g].n} ${A.grupos[p.g].s[p.s] || ''} ${p.s === 'dama' ? 'mujer' : ''} ${p.c ? 'circon circones' : ''}`)]);
  const busca = () => {
    const t = sinTilde(inp.value.trim()).split(/\s+/).filter(Boolean).map((x) => x.length > 4 ? x.replace(/(es|s)$/, '') : x); if (!t.length) { out.innerHTML = ''; return; }
    const L = indice.filter(([, s]) => t.every((x) => /^\d/.test(x) ? new RegExp(`(^|\\D)${x.replace('.', ',')}(\\D|$)`).test(s) : s.includes(x))).map(([p]) => p).sort((a, b) => b.a - a.a);
    out.innerHTML = L.length ? `<p>${L.length === 1 ? '1 joya' : `${L.length} joyas`}</p><div class="rejilla">${L.slice(0, 12).map(tarjeta).join('')}</div>` : '<p>No encontramos esa joya. Prueba con otra palabra, como «trébol» o «cubana».</p>';
  };
  let tb; inp.addEventListener('input', () => { clearTimeout(tb); tb = setTimeout(busca, 110); });

  /* medidor de talla: la tarjeta bancaria (53,98 mm) da la escala de la pantalla */
  const med = $('[data-medidor]');
  if (med) {
    const ta = $('[data-tarjeta]'), ar = $('[data-aro]'), an = PZ.filter((p) => p.a && p.g === 'anillos' && p.ta); ta.value = guarda.lee('amatista-escala', 204);
    const calc = () => {
      med.style.setProperty('--k', ta.value / 53.98); med.style.setProperty('--mm', ar.value); guarda.pon('amatista-escala', +ta.value);
      const t = Math.round((ar.value - 11.63) / .8128 * 2) / 2, s = String(t).replace('.', ','), n = an.filter((p) => p.ta.split(' y ').includes(s)).length, v = $('[data-talla-ver]');
      $('[data-talla-r]').textContent = s; $('[data-talla-mm]').textContent = `${(+ar.value).toFixed(1).replace('.', ',')} mm por dentro`; v.textContent = n ? (n === 1 ? `Ver el anillo en talla ${s}` : `Ver ${n} anillos en talla ${s}`) : 'Ver todos los anillos'; v.href = `catalogo.html?g=anillos${n ? '&m=' + encodeURIComponent(s) : ''}`;
    }; ta.oninput = ar.oninput = calc; calc();
  }
  $('[data-escribe]')?.addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target); window.open(`https://wa.me/${A.wa}?text=${encodeURIComponent(`Hola, soy ${f.get('nombre')}. ${f.get('mensaje')}`)}`, '_blank', 'noopener'); });

  /* precios y existencias en vivo (como mucho cada 10 minutos) */
  const estado = $('[data-estado]');
  async function vivo() {
    let m = guarda.lee('amatista-vivo', null, sessionStorage);
    if (!m || Date.now() - m.t > 6e5 || estado) {
      if (estado && carro.length) estado.textContent = 'Comprobando precios y existencias…';
      const x = {}; for (let k = 1; k < 9; k++) { const r = await fetch(`${A.tienda}/products.json?limit=250&page=${k}`); if (!r.ok) throw r.status; const L = (await r.json()).products; L.forEach((p) => p.variants.forEach((v) => { x[v.id] = [+v.price, +v.available]; })); if (L.length < 250) break; }
      m = { t: Date.now(), x }; guarda.pon('amatista-vivo', m, sessionStorage);
    }
    let cambios = 0; PZ.forEach((p) => { const [pr, a] = m.x[p.v] || [p.p, 0], d = a && pr > 0 ? 1 : 0; if (p.p !== pr || p.a !== d) { p.p = pr; p.a = d; cambios++; } });
    if (cambios) {
      $$('.tarjeta').forEach((c) => { const p = porV.get(+c.dataset.v); if (p) c.outerHTML = tarjeta(p); }); window.__cat?.();
      const p = fi && porV.get(+fi.dataset.v); if (p && $('[data-precio]')) { $('[data-precio]').textContent = cop(p.p); $('[data-iva]').textContent = p.a ? `${cop(p.p * (1 + A.iva))} con impuestos` : 'Agotada por ahora'; $('[data-ficha]').disabled = !p.a; }
    }
    pintaCarrito(); if (estado) estado.textContent = carro.length ? (carro.some((l) => !porV.get(l.v).a) ? 'Una de tus joyas se agotó.' : 'Precios y existencias al día.') : '';
  }
  vivo().catch(() => { if (estado && carro.length) estado.textContent = 'Sin conexión con la tienda: los precios se confirman en la caja.'; });
})();

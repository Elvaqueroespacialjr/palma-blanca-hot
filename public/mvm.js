/* =====================================================================
   PALMA BLANCA · MESA VS MESA
   Las mesas compiten en retos que lanza el staff. Todo pasa en el cel:
   elegir mesa, capitán, 10 juegos, votos, marcador en vivo, avisos push
   y el tragamonedas «Gana un shot». El servidor es /api/mvm.
   Temas y nombres de los juegos: data/mesa-vs-mesa.js
   antro.js llama a window.__mvmExt(...) al abrir el Modo Antro.
   ===================================================================== */
window.__mvmExt = function (T) {
"use strict";
const { S, save, go, VIEWS, nav, cabecera, app, esc, toast, BASE, vib, tone, actx, lock, avisar, camara, pedirApodo, tm, reduce, celebrar, logoHTML, pintarReto: pintarColor, colorDe } = T;
const $ = s => document.querySelector(s);
const D = Object.assign({ mesas: 40, juegos: [], categorias: [], creativa: [] }, window.MVM_DATA || {});
const API = BASE + "/api/mvm";
/* Colores de mesa: solo de la paleta de Palma Blanca */
const COLORES = ["#c9a46a", "#efe8d8", "#6B1E2E", "#1F4A38", "#1B3470", "#B8892B", "#b9b3a4", "#223765"];
const FOTO_VOTO = ["creativa", "selfie", "outfit", "cara"];
/* Los tiempos de cada ronda los manda el servidor en el reto (r.ppt, r.vasoT) */
const pptT = r => r.ppt || { ronda: 11000, elegir: 8000 }, vasoT = r => r.vasoT || { mostrar: 2500, revolver: 6000, elegir: 10000 };
const antro = () => S.antro || "general";
const juego = t => D.juegos.find(j => j.tipo === t) || { nombre: t, como: "" };

let V = null, skew = 0, sondeo = null, reloj = null, faseVista = "", conectado = true;
const ahora = () => Date.now() + skew;
const seVe = () => !!$("#mvm");

/* ---------- Servidor ---------- */
async function pedir(a, body, extraHeaders) {
  const r = await fetch(API + "?a=" + a, { method: "POST", headers: Object.assign({ "content-type": "application/json" }, extraHeaders || {}),
    body: JSON.stringify(Object.assign({ antro: antro(), jugador: S.device }, body || {})) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || ("Error " + r.status)); e.d = d; e.status = r.status; throw e; }
  return d;
}
async function cargar() {
  try {
    const r = await fetch(API + "?antro=" + encodeURIComponent(antro()) + "&yo=" + encodeURIComponent(S.device || ""), { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    recibir(await r.json());
  } catch (e) { conectado = false; pintarConexion(); }
}
function recibir(d) {
  const antes = V;
  skew = (d.now || Date.now()) - Date.now();
  V = d; conectado = true;
  if (d.reto && (!antes || !antes.reto || antes.reto.id !== d.reto.id)) nuevoReto(d.reto);
  /* El resultado solo sale si no empezó otro reto (si no, taparía el juego nuevo) */
  if (d.ultimo && antes && (!antes.ultimo || antes.ultimo.id !== d.ultimo.id) && d.yo && !d.reto) mostrarResultado(d.ultimo);
  if (d.yo) { S.mvmNoche = Date.now(); save(); }
  pintar();
}
/* Sondeo: rápido con reto en curso, lento sin reto; en segundo plano solo si ya estás en una mesa */
function programar() {
  clearTimeout(sondeo);
  const activo = V && V.reto, enPantalla = seVe();
  if (!enPantalla && !(S.mvmNoche && Date.now() - S.mvmNoche < 12 * 3600e3)) return;
  const ms = document.visibilityState !== "visible" ? 30000 : enPantalla ? (activo ? 2000 : 5000) : 12000;
  sondeo = setTimeout(async () => { await cargar(); programar(); }, ms);
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && (seVe() || S.mvmNoche)) { cargar().then(programar); } });

/* ---------- Avisos dentro de la app ---------- */
function nuevoReto(r) {
  /* Si quedó abierto el resultado del reto anterior, se cierra para que no tape el juego */
  document.querySelectorAll(".ov.mv-res").forEach(o => o.remove());
  if (!tm.querySelector(".ov")) lock(false);
  actx(); vib([200, 100, 200, 100, 400]);
  [523, 659, 784].forEach((f, i) => tone(f, .18, "triangle", .12, i * .12));
  if (!seVe()) {
    const b = document.createElement("button"); b.type = "button"; b.className = "mv-banner";
    b.innerHTML = `<small>Mesa vs Mesa</small><b>${esc(r.nombre)}</b><span>Toca para jugar</span>`;
    b.onclick = () => { b.remove(); go("mesas"); };
    tm.appendChild(b); setTimeout(() => b.remove(), 12000);
  }
}

/* ---------- Fase del reto según la hora del servidor ---------- */
function fase(r, t) {
  if (!r) return { f: "nada" };
  if (t < r.inicio) return { f: "previa", hasta: r.inicio };
  if (r.tipo === "tap" || r.tipo === "shake" || r.tipo === "categorias") return t < r.fin ? { f: "juego", hasta: r.fin } : { f: "espera" };
  if (FOTO_VOTO.includes(r.tipo)) return t < r.fin ? { f: "subir", hasta: r.fin } : t < r.finVoto ? { f: "votar", hasta: r.finVoto } : { f: "espera" };
  if (r.tipo === "mesero") return t < r.fin ? { f: "subir", hasta: r.fin } : { f: "espera" };
  if (r.tipo === "ppt") {
    if (t >= r.fin) return { f: "espera" };
    const P = pptT(r), k = Math.floor((t - r.inicio) / P.ronda), base = r.inicio + k * P.ronda;
    return t < base + P.elegir ? { f: "elegir", k, hasta: base + P.elegir } : { f: "revelar", k, hasta: base + P.ronda };
  }
  const VT = vasoT(r), a = r.inicio + VT.mostrar, b = a + VT.revolver;
  if (t < a) return { f: "mostrar", hasta: a };
  if (t < b) return { f: "revolver", hasta: b };
  return t < r.fin ? { f: "elegir", hasta: r.fin } : { f: "espera" };
}
const seg = ms => Math.max(0, Math.ceil(ms / 1000));
const nombreMesa = n => { const m = (V && V.marcador || []).find(x => x.num === n); return m ? m.nombre : "Mesa " + n; };
const colorMesa = n => { const m = (V && V.marcador || []).find(x => x.num === n); return m ? m.color : "#b9b3a4"; };

/* =====================================================================
   PANTALLA
   ===================================================================== */
VIEWS.mesas = () => {
  nav("mesas"); faseVista = "";
  app.innerHTML = `<button type="button" class="atras-antro">${PBI("chevron-left")}Menú</button>${cabecera()}<div id="mvm" class="mvm"><p class="mv-cargando">Cargando…</p></div>`;
  app.querySelector(".atras-antro").onclick = () => go("inicio");
  if (V) pintar();
  cargar().then(programar);
  clearInterval(reloj); reloj = setInterval(tick, 250);
};
function pintar() {
  const box = $("#mvm"); if (!box) return;
  if (!V) return;
  if (!V.yo) { if (!box.querySelector(".mv-elegir")) pintarElegir(box); return; }
  if (!box.querySelector(".mv-mesa-top")) {
    box.innerHTML = `<div class="mv-mesa-top" id="mvTop"></div>
      <div class="mv-acciones" id="mvAcc"></div>
      <div class="mv-reto" id="mvReto"></div>
      <button type="button" class="mv-staff" id="mvStaff">Staff</button>
      <div class="mv-espacio"></div>`;
    $("#mvStaff").onclick = panelStaff;
    if (!$("#mvSlot")) { const b = document.createElement("button"); b.type = "button"; b.id = "mvSlot"; b.className = "mv-slot"; b.onclick = tragamonedas; tm.appendChild(b); }
    faseVista = "";
  }
  pintarTop(); pintarAcciones(); tick(true);
}
function pintarConexion() { const t = $("#mvTop .mv-red"); if (t) t.hidden = conectado; }
function pintarTop() {
  const el = $("#mvTop"); if (!el) return;
  const m = V.yo.mesa, fila = (V.marcador || []).find(x => x.num === m.num) || { pos: "–", pts: 0 };
  el.innerHTML = `<div class="mv-chip" style="--c:${esc(m.color)}"><span class="mv-n">${m.num}</span><b>${esc(m.nombre)}</b></div>
    <div class="mv-pos"><b>${fila.pos === "–" ? "–" : "#" + fila.pos}</b><span>${fila.pts} pts</span></div>
    <div class="mv-cap">${V.yo.capitan ? "Eres el capitán" : "Capitán: " + esc(m.capNick || "")}</div>
    <div class="mv-red" ${conectado ? "hidden" : ""}>Sin señal · reconectando…</div>`;
}
function pintarAcciones() {
  const el = $("#mvAcc"); if (!el) return;
  const puedePush = "Notification" in window && Notification.permission === "granted" && S.mvmPush;
  el.innerHTML = `<button type="button" class="btn btn-line" data-x="marcador">Marcador en vivo</button>
    <div class="row2">${V.yo.capitan ? `<button type="button" class="btn btn-line" data-x="mesa">Mi mesa</button>` : `<button type="button" class="btn btn-line" data-x="cambiar">Cambiar mesa</button>`}
    <button type="button" class="btn btn-line" data-x="avisos"${puedePush ? " disabled" : ""}>${puedePush ? "Avisos activos" : "Activar avisos"}</button></div>`;
  el.onclick = e => { const b = e.target.closest("[data-x]"); if (!b) return; const x = b.dataset.x;
    if (x === "marcador") verMarcador(); else if (x === "mesa") editarMesa(); else if (x === "avisos") activarAvisos(); else if (x === "cambiar") { V = Object.assign({}, V, { yo: null }); faseVista = ""; $("#mvm").innerHTML = ""; pintarElegir($("#mvm")); } };
}

/* ---------- Elegir mesa (option 2: la botella abre la app; aquí se elige la mesa) ---------- */
function pintarElegir(box) {
  const sugerida = parseInt(S.mesa, 10);
  box.innerHTML = `<div class="mv-elegir"><h1 class="h-lg">Mesa vs Mesa</h1>
    <p class="mv-q">¿Qué número de mesa?</p>
    ${sugerida > 0 ? `<button type="button" class="btn btn-gold mv-sug" data-m="${sugerida}">Mesa ${sugerida}</button>` : ""}
    <div class="mv-grid">${Array.from({ length: D.mesas }, (_, i) => `<button type="button" data-m="${i + 1}">${i + 1}</button>`).join("")}</div></div>`;
  box.querySelector(".mv-elegir").onclick = async e => {
    const b = e.target.closest("[data-m]"); if (!b) return;
    await unirse(+b.dataset.m);
  };
}
async function unirse(num) {
  if (!S.nombre) await pedirApodo();
  if (!S.nombre) { toast("Escribe tu apodo para jugar."); return; }
  try { const d = await pedir("entrar", { mesa: num, nick: S.nombre }); S.mesa = String(num); save(); $("#mvm").innerHTML = ""; recibir(d); programar(); vib(30); }
  catch (e) { toast(e.message || "No se pudo entrar. Revisa tu señal."); }
}

/* ---------- El reto (se rehace cuando cambia la fase; los relojes se actualizan solos) ---------- */
function tick(forzar) {
  pintarSlot();
  if (!seVe()) { clearInterval(reloj); return; }
  const box = $("#mvReto"); if (!box || !V || !V.yo) return;
  const r = V.reto, t = ahora(), F = fase(r, t);
  const clave = (r ? r.id : "-") + "|" + F.f + "|" + (F.k ?? "") + "|" + (V.ultimo ? V.ultimo.id : "");
  if (forzar === true || clave !== faseVista) {
    const cambio = clave !== faseVista; faseVista = clave;
    pintarReto(box, r, F, cambio);
  } else if (r && (r.tipo === "categorias" || FOTO_VOTO.includes(r.tipo) || r.tipo === "mesero" || r.tipo === "ppt" || r.tipo === "vaso")) actualizarEnVivo(box, r, F);
  box.querySelectorAll("[data-hasta]").forEach(el => { el.textContent = seg(+el.dataset.hasta - t); });
}
function encabezado(r, extra) {
  const j = juego(r.tipo);
  return `<div class="mv-tit">${esc(r.nombre || j.nombre)}</div>
    ${r.tema ? `<div class="mv-tema">${esc(r.tema)}</div>` : ""}${extra || ""}`;
}
function pintarReto(box, r, F, cambio) {
  limpiarJuego();
  const enJuego = !!r && F.f !== "espera";
  const acc = $("#mvAcc"); if (acc) acc.hidden = enJuego;
  const mvm = $("#mvm"); if (mvm) mvm.classList.toggle("jugando", enJuego);
  if (enJuego && cambio && F.f === "previa") setTimeout(() => { const b = $("#mvReto"); if (b) b.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }, 60);
  if (!r) {
    const u = V.ultimo, m = V.yo.mesa.num;
    box.innerHTML = `<div class="mv-nada"><div class="mv-tit">Esperando el próximo reto</div>
      ${u ? `<div class="mv-ult">${resumenMio(u, m)}<button type="button" class="btn btn-line" id="mvVerRes">Ver resultados de ${esc(u.nombre)}</button></div>` : ""}</div>`;
    const b = $("#mvVerRes"); if (b) b.onclick = () => mostrarResultado(u);
    return;
  }
  const yo = V.yo, cap = yo.capitan;
  if (F.f === "previa") {
    box.innerHTML = `${encabezado(r, `<div class="mv-como">${esc(juego(r.tipo).como)}</div>`)}
      <div class="mv-cuenta" data-hasta="${r.inicio}">${seg(r.inicio - ahora())}</div>
      ${r.tipo === "shake" ? botonMovimiento() : ""}`;
    enlazarMovimiento(box);
    return;
  }
  if (F.f === "espera") { box.innerHTML = `${encabezado(r)}<div class="mv-espera">Calculando resultados…</div>`; return; }

  if (r.tipo === "tap") {
    box.innerHTML = `${encabezado(r)}<div class="mv-reloj"><span data-hasta="${F.hasta}">${seg(F.hasta - ahora())}</span> s</div>
      <button type="button" class="mv-tap" id="mvTap"><span id="mvTapN">${J.v}</span><small>Pícale</small></button>`;
    const btn = $("#mvTap");
    btn.addEventListener("pointerdown", e => { e.preventDefault(); if (ahora() > r.fin) return; J.v++; $("#mvTapN").textContent = J.v; if (J.v % 4 === 0) vib(5); });
    empezarEnvio(r);
    return;
  }
  if (r.tipo === "shake") {
    box.innerHTML = `${encabezado(r)}<div class="mv-reloj"><span data-hasta="${F.hasta}">${seg(F.hasta - ahora())}</span> s</div>
      <div class="mv-shake"><div class="mv-barra"><i id="mvShakeBar"></i></div><b id="mvShakeN">${Math.round(J.v)}</b><small>Agita el cel</small></div>${botonMovimiento()}`;
    enlazarMovimiento(box); escucharMovimiento(r); empezarEnvio(r);
    return;
  }
  if (r.tipo === "categorias") {
    if (J.reto !== r.id) { J.reto = r.id; J.lista = []; }
    box.innerHTML = `${encabezado(r)}<div class="mv-reloj"><span data-hasta="${F.hasta}">${seg(F.hasta - ahora())}</span> s</div>
      <form class="mv-cat" id="mvCat"><input id="mvCatIn" maxlength="40" autocomplete="off" placeholder="Escribe una respuesta" aria-label="Respuesta"><button class="btn btn-gold" type="submit">Agregar</button></form>
      <div class="mv-cuantas" id="mvCatN"></div><div class="mv-lista" id="mvCatL"></div>`;
    $("#mvCat").onsubmit = e => {
      e.preventDefault(); const i = $("#mvCatIn"), v = i.value.replace(/\s+/g, " ").trim(); if (!v) return;
      J.lista.push(v); i.value = ""; i.focus(); vib(10); pintarCategorias(); enviarCategorias(r);
    };
    pintarCategorias(); setTimeout(() => { const i = $("#mvCatIn"); if (i) i.focus(); }, 50);
    return;
  }
  if (FOTO_VOTO.includes(r.tipo) || r.tipo === "mesero") {
    if (F.f === "subir") {
      const ya = (r.fotos || []).includes(yo.mesa.num);
      box.innerHTML = `${encabezado(r)}<div class="mv-reloj"><span data-hasta="${F.hasta}">${seg(F.hasta - ahora())}</span> s</div>
        ${ya ? `<div class="mv-ok">Foto de tu mesa subida</div>` : cap ? `<button type="button" class="btn btn-gold mv-grande" id="mvFoto">Tomar la foto</button>` : `<div class="mv-msg">Tu capitán sube la foto</div>`}
        ${ya && cap && r.tipo !== "mesero" ? `<button type="button" class="btn btn-line" id="mvFoto">Cambiar la foto</button>` : ""}
        <div class="mv-cuantas" id="mvFotosN">${(r.fotos || []).length} mesa(s) ya subieron</div>`;
      const b = $("#mvFoto"); if (b) b.onclick = () => subirFoto(r);
      return;
    }
    // Votar
    const fotos = (r.fotos || []);
    box.innerHTML = `${encabezado(r)}<div class="mv-reloj">Vota · <span data-hasta="${F.hasta}">${seg(F.hasta - ahora())}</span> s</div>
      ${fotos.length ? "" : `<div class="mv-msg">Ninguna mesa subió foto</div>`}
      <div class="mv-galeria" id="mvGal">${fotos.map(n => `<button type="button" class="mv-foto${n === yo.mesa.num ? " mia" : ""}${r.miVoto === n ? " votada" : ""}" data-v="${n}" ${n === yo.mesa.num || r.miVoto != null ? "disabled" : ""}>
        <img src="${API}?a=img&antro=${encodeURIComponent(antro())}&reto=${encodeURIComponent(r.id)}&mesa=${n}" alt="Foto de ${esc(nombreMesa(n))}" loading="lazy">
        <span style="--c:${esc(colorMesa(n))}">${n === yo.mesa.num ? "Tu mesa" : esc(nombreMesa(n))}${r.miVoto === n ? " · tu voto" : ""}</span></button>`).join("")}</div>
      <div class="mv-cuantas">${r.miVoto != null ? "Ya votaste" : "Toca la foto que más te guste (no la de tu mesa)"}</div>`;
    $("#mvGal").onclick = async e => {
      const b = e.target.closest("[data-v]"); if (!b || b.disabled) return;
      const n = +b.dataset.v;
      try { await pedir("voto", { reto: r.id, por: n }); r.miVoto = n; vib(30); faseVista = ""; tick(); toast("Voto registrado."); }
      catch (err) { toast(err.message); }
    };
    return;
  }
  if (r.tipo === "ppt") {
    const d = r.duelo || {};
    if (!d.rival) { box.innerHTML = `${encabezado(r)}<div class="mv-msg">Esta ronda tu mesa descansa</div>`; return; }
    const gan = (d.rondas || []).reduce((a, x) => [a[0] + (x.g > 0 ? 1 : 0), a[1] + (x.g < 0 ? 1 : 0)], [0, 0]);
    const marc = `<div class="mv-duelo"><span style="--c:${esc(V.yo.mesa.color)}">${esc(V.yo.mesa.nombre)}</span><b>${gan[0]} - ${gan[1]}</b><span style="--c:${esc(colorMesa(d.rival))}">${esc(nombreMesa(d.rival))}</span></div>`;
    if (F.f === "elegir") {
      const mia = d.rondas && d.rondas[F.k] && d.rondas[F.k].mia;
      box.innerHTML = `${encabezado(r, marc)}<div class="mv-reloj">Ronda ${F.k + 1} de 3 · <span data-hasta="${F.hasta}">${seg(F.hasta - ahora())}</span> s</div>
        ${cap ? `<div class="mv-ppt" id="mvPpt">${["piedra", "papel", "tijera"].map(j => `<button type="button" class="${mia === j ? "on" : ""}" data-j="${j}">${j}</button>`).join("")}</div>`
              : `<div class="mv-msg">Tu capitán elige${mia ? ": listo" : "…"}</div>`}`;
      const p = $("#mvPpt"); if (p) p.onclick = async e => {
        const b = e.target.closest("[data-j]"); if (!b) return;
        p.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); vib(20);
        try { await pedir("ppt", { reto: r.id, jugada: b.dataset.j }); } catch (err) { toast(err.message); }
      };
      return;
    }
    const x = (d.rondas || [])[F.k] || {};
    const txt = x.g > 0 ? "Ganaron la ronda" : x.g < 0 ? "Perdieron la ronda" : "Empate";
    box.innerHTML = `${encabezado(r, marc)}<div class="mv-reloj">Ronda ${F.k + 1} de 3</div>
      <div class="mv-revela"><div><small>Ustedes</small><b>${esc(x.mia || "nada")}</b></div><div><small>Ellos</small><b>${esc(x.suya || (x.cerrada ? "nada" : "…"))}</b></div></div>
      <div class="mv-msg">${x.cerrada ? txt : "Revelando…"}</div>`;
    return;
  }
  if (r.tipo === "vaso") { pintarVaso(box, r, F); return; }
}
function actualizarEnVivo(box, r, F) {
  if (r.tipo === "categorias") pintarCategorias();
  if ((FOTO_VOTO.includes(r.tipo) || r.tipo === "mesero") && F.f === "subir") { const n = $("#mvFotosN"); if (n) n.textContent = (r.fotos || []).length + " mesa(s) ya subieron"; }
  if (r.tipo === "ppt" && F.f === "revelar") { const x = (r.duelo && r.duelo.rondas || [])[F.k]; if (x && x.cerrada && box.querySelector(".mv-msg") && /Revelando/.test(box.querySelector(".mv-msg").textContent)) { faseVista = ""; } }
}

/* ---------- Tap y shake: cada quien manda lo que juntó ---------- */
const J = { reto: null, v: 0, envio: null, lista: [], movimiento: null };
function limpiarJuego() { clearInterval(J.envio); J.envio = null; if (J.movimiento) { window.removeEventListener("devicemotion", J.movimiento); J.movimiento = null; } }
function empezarEnvio(r) {
  if (J.reto !== r.id) { J.reto = r.id; J.v = 0; }
  const mandar = () => pedir("valor", { reto: r.id, v: Math.round(J.v) }).catch(() => {});
  J.envio = setInterval(() => { if (ahora() > r.fin + 1500) { clearInterval(J.envio); return; } mandar(); }, 2500);
  const fin = r.fin - ahora();
  setTimeout(() => { if (J.reto === r.id) mandar(); }, Math.max(0, fin + 300));
}
function botonMovimiento() {
  const necesita = typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function" && !S.mvmMov;
  return necesita ? `<button type="button" class="btn btn-gold mv-grande" id="mvMov">Activar movimiento</button>` : "";
}
function enlazarMovimiento(box) {
  const b = box.querySelector("#mvMov"); if (!b) return;
  b.onclick = async () => {   // iPhone pide permiso; solo se pide al empezar el Shake battle
    try { const p = await DeviceMotionEvent.requestPermission(); if (p === "granted") { S.mvmMov = true; save(); b.remove(); } else toast("Sin permiso de movimiento no cuenta tu agitada."); }
    catch (e) { toast("No se pudo activar el movimiento."); }
  };
}
function escucharMovimiento(r) {
  if (J.reto !== r.id) { J.reto = r.id; J.v = 0; }
  let ultimo = null;
  J.movimiento = e => {
    if (ahora() > r.fin || ahora() < r.inicio) return;
    const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
    const v = [a.x || 0, a.y || 0, a.z || 0];
    if (ultimo) { const d = Math.abs(v[0] - ultimo[0]) + Math.abs(v[1] - ultimo[1]) + Math.abs(v[2] - ultimo[2]); if (d > 1.2) J.v += Math.min(d, 40) / 4; }
    ultimo = v;
    const n = $("#mvShakeN"), bar = $("#mvShakeBar"); if (n) n.textContent = Math.round(J.v); if (bar) bar.style.width = Math.min(100, J.v / 10) + "%";
  };
  window.addEventListener("devicemotion", J.movimiento);
}

/* ---------- Categorías ---------- */
const norm = t => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
function pintarCategorias() {
  const L = $("#mvCatL"), N = $("#mvCatN"); if (!L) return;
  const vistos = new Set(), todas = [];
  [...(V.reto && V.reto.respuestasMesa || []), ...J.lista].forEach(t => { const n = norm(t); if (n && !vistos.has(n)) { vistos.add(n); todas.push(t); } });
  N.textContent = todas.length + " respuesta(s) de tu mesa";
  L.innerHTML = todas.map(t => `<span>${esc(t)}</span>`).join("");
}
let catT = null;
function enviarCategorias(r) { clearTimeout(catT); catT = setTimeout(() => pedir("respuestas", { reto: r.id, lista: J.lista }).catch(e => toast(e.message)), 500); }

/* ---------- Fotos: se comprimen antes de subir (rápido aunque haya mala señal) ---------- */
function comprimir(src) {
  const w0 = src.videoWidth || src.naturalWidth || src.width, h0 = src.videoHeight || src.naturalHeight || src.height;
  const k = Math.min(1, 1280 / Math.max(w0, h0)), c = document.createElement("canvas");
  c.width = Math.round(w0 * k); c.height = Math.round(h0 * k); c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, "image/jpeg", 0.72));
}
function subirFoto(r) {
  camara({ titulo: r.nombre, sub: r.tema || "Mesa vs Mesa", facing: r.tipo === "selfie" ? "user" : "environment", usarTxt: "Subir foto",
    onFoto: async src => {
      const av = document.createElement("div"); av.className = "aviso"; av.innerHTML = `<div class="aviso-c" style="align-items:center;text-align:center"><div class="spin"></div><p>Subiendo la foto…</p></div>`; tm.appendChild(av);
      try {
        const blob = await comprimir(src);
        const res = await fetch(API + "?a=foto&antro=" + encodeURIComponent(antro()), { method: "POST", headers: { "content-type": "image/jpeg", "x-jugador": S.device }, body: blob });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.error || "No se pudo subir.");
        toast(d.ya ? "Tu mesa ya había subido su foto." : "Foto subida."); vib([40, 40, 120]);
        if (V.reto && V.reto.id === r.id) { V.reto.fotos = [...new Set([...(V.reto.fotos || []), V.yo.mesa.num])]; faseVista = ""; }
        cargar();
      } catch (e) { toast(e.message || "Sin señal. Intenta otra vez."); }
      av.remove(); lock(false);
    }, onCancel: () => {} });
}

/* ---------- El vaso escondido: los vasos se mueven igual en todos los celulares ---------- */
function pintarVaso(box, r, F) {
  const t = ahora(), v = r.vaso, VT = vasoT(r), inicioRev = r.inicio + VT.mostrar, paso = VT.revolver / v.cambios.length;
  const hechos = F.f === "mostrar" ? 0 : F.f === "revolver" ? Math.min(v.cambios.length, Math.floor((t - inicioRev) / paso)) : v.cambios.length;
  // pos[c] = posición del vaso c; los vasos empiezan en su lugar
  const pos = [0, 1, 2];
  const aplicar = ([x, y]) => { const cx = pos.indexOf(x), cy = pos.indexOf(y); pos[cx] = y; pos[cy] = x; };
  v.cambios.slice(0, hechos).forEach(aplicar);
  const bolaEn = v.inicial;   // la pelotita está bajo el vaso que empezó en esa posición
  const fin = F.f === "espera";
  const correcto = v.cambios.reduce((p, [x, y]) => p === x ? y : p === y ? x : p, v.inicial);
  const mio = r.miVaso;
  const titulo = F.f === "mostrar" ? "Mira dónde está la pelotita" : F.f === "revolver" ? "Síguela" : F.f === "elegir" ? (V.yo.capitan ? "¿En qué vaso está? Toca uno" : "Tu capitán elige el vaso") : "";
  box.innerHTML = `${encabezado(r)}<div class="mv-reloj">${titulo}${F.hasta ? ` · <span data-hasta="${F.hasta}">${seg(F.hasta - t)}</span> s` : ""}</div>
    <div class="mv-vasos" id="mvVasos">${[0, 1, 2].map(c => `<button type="button" class="mv-vaso${F.f === "mostrar" && c === bolaEn ? " arriba" : ""}${mio != null && pos[c] === mio ? " elegido" : ""}${fin && pos[c] === correcto ? " arriba" : ""}" data-c="${c}" style="--x:${pos[c]}" ${F.f === "elegir" && V.yo.capitan ? "" : "disabled"}>
      <i class="cuerpo"></i>${c === bolaEn ? `<i class="bola"></i>` : ""}</button>`).join("")}</div>
    ${fin ? `<div class="mv-msg">${mio == null ? "Su mesa no eligió" : mio === correcto ? "Atinaron" : "Fallaron"}</div>` : ""}`;
  if (F.f === "revolver") {   // programa los cambios que faltan, a su hora
    for (let i = hechos; i < v.cambios.length; i++) {
      const cuando = inicioRev + i * paso - ahora();
      setTimeout(() => {
        if (!$("#mvVasos") || !V.reto || V.reto.id !== r.id) return;
        aplicar(v.cambios[i]);
        $("#mvVasos").querySelectorAll(".mv-vaso").forEach(b => b.style.setProperty("--x", pos[+b.dataset.c]));
        tone(900 + (i % 3) * 120, .04, "triangle", .05);
      }, Math.max(0, cuando));
    }
  }
  const vasos = $("#mvVasos");
  vasos.onclick = async e => {
    const b = e.target.closest("[data-c]"); if (!b || b.disabled) return;
    const posicion = pos[+b.dataset.c];
    vasos.querySelectorAll(".mv-vaso").forEach(x => x.classList.toggle("elegido", x === b)); vib(20);
    try { await pedir("vaso", { reto: r.id, v: posicion }); r.miVaso = posicion; } catch (err) { toast(err.message); }
  };
}

/* ---------- Resultados ---------- */
function resumenMio(u, m) {
  const f = (u.ranking || []).find(x => x.mesa === m);
  if (f && f.pts > 0) return `<div class="mv-gano">+${f.pts} pts · lugar ${f.pos}</div>`;
  if ((u.toman || []).includes(m)) return `<div class="mv-toma">Su mesa toma un shot</div>`;
  return "";
}
function mostrarResultado(u) {
  if (!V || !V.yo) return;
  document.querySelectorAll(".ov.mv-res").forEach(o => o.remove());
  const m = V.yo.mesa.num, f = (u.ranking || []).find(x => x.mesa === m), gano = f && f.pts > 0, toma = (u.toman || []).includes(m);
  const foto = FOTO_VOTO.includes(u.tipo) || u.tipo === "mesero";
  const ov = document.createElement("div"); ov.className = "ov ov-mision mv-res"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  /* Ganaron: dorado mostaza (premio). Les toca tomar: vino. */
  if (pintarColor && colorDe && (gano || toma)) pintarColor(ov, colorDe(gano ? "premio" : "shots"));
  ov.innerHTML = `<div class="rl-centro">${logoHTML()}<div class="eti rl-eti" style="background:#c9a46a;color:#0f1d3a">${esc(u.nombre)} · Mesa vs Mesa</div>
      <div class="big${gano ? "" : " largo"}">${gano ? "+" + f.pts + " pts" : toma ? "Su mesa toma un shot" : "Sin puntos esta vez"}</div>
      ${gano ? `<div class="ins">Lugar ${f.pos} · ${esc(nombreMesa(m))}</div>` : ""}
      <div class="mv-podio">${(u.ranking || []).filter(x => x.pts > 0).slice(0, 3).map(x => `<div class="${x.mesa === m ? "mia" : ""}">
        ${foto ? `<img src="${API}?a=img&antro=${encodeURIComponent(antro())}&reto=${encodeURIComponent(u.id)}&mesa=${x.mesa}" alt="">` : ""}
        <b>${x.pos}</b><span style="--c:${esc(colorMesa(x.mesa))}">${esc(nombreMesa(x.mesa))}</span><em>+${x.pts}</em></div>`).join("") || `<p class="mv-msg">Nadie ganó puntos</p>`}</div>
    </div>
    <div class="acc2"><button class="btn rl-b" data-r="marcador">Ver marcador</button><button class="btn rl-b2" data-r="cerrar">Cerrar</button></div>`;
  tm.appendChild(ov); lock(true);
  if (gano) { celebrar(); vib([300, 100, 300]); } else if (toma) vib([200, 80, 200]);
  ov.onclick = e => { const b = e.target.closest("[data-r]"); if (!b) return; ov.remove(); lock(false); if (b.dataset.r === "marcador") verMarcador(); };
}

/* ---------- Marcador en vivo ---------- */
function verMarcador() {
  const ov = document.createElement("div"); ov.className = "ov ov-mision mv-marc"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  tm.appendChild(ov); lock(true);
  const dibujar = () => {
    const L = (V && V.marcador) || [], mia = V && V.yo ? V.yo.mesa.num : 0;
    ov.innerHTML = `<div class="mv-marc-in"><div class="mv-tit">Marcador en vivo</div>
      <div class="rk">${L.map(x => `<div class="rk-fila${x.pos <= 3 ? " podio" : ""}${x.num === mia ? " yo" : ""}"><span class="rk-pos">${x.pos}</span><span class="rk-nick"><i class="mv-dot" style="background:${esc(x.color)}"></i>${esc(x.nombre)}</span><span class="rk-pts">${x.pts}</span></div>`).join("") || `<p class="rk-vacio">Todavía no hay mesas.</p>`}</div></div>
      <div class="acc2"><button class="btn rl-b2" data-r="cerrar">Cerrar</button></div>`;
  };
  dibujar();
  const t = setInterval(() => { if (!ov.isConnected) { clearInterval(t); return; } cargar().then(dibujar); }, 3000);
  ov.onclick = e => { if (e.target.closest("[data-r]")) { clearInterval(t); ov.remove(); lock(false); } };
}

/* ---------- Capitán: nombre, color y pasar el rol ---------- */
async function editarMesa() {
  const m = V.yo.mesa;
  const ov = document.createElement("div"); ov.className = "aviso"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  ov.innerHTML = `<div class="aviso-c mv-editar"><p><b>Mi mesa</b></p>
    <input id="mvNom" maxlength="20" value="${esc(m.nombre)}" aria-label="Nombre de la mesa">
    <div class="mv-colores">${COLORES.map(c => `<button type="button" data-c="${c}" style="background:${c}" class="${c === m.color ? "on" : ""}" aria-label="Color"></button>`).join("")}</div>
    <button class="btn btn-gold" data-a="guardar">Guardar</button>
    <button class="btn btn-line" data-a="capitan">Pasar capitán</button>
    <button class="btn btn-line" data-a="cerrar">Cerrar</button></div>`;
  tm.appendChild(ov);
  let color = m.color;
  ov.onclick = async e => {
    const c = e.target.closest("[data-c]"); if (c) { color = c.dataset.c; ov.querySelectorAll("[data-c]").forEach(x => x.classList.toggle("on", x === c)); return; }
    const b = e.target.closest("[data-a]"); if (!b) return;
    if (b.dataset.a === "cerrar") { ov.remove(); return; }
    if (b.dataset.a === "guardar") { try { recibir(await pedir("mesa", { nombre: $("#mvNom").value, color })); ov.remove(); toast("Mesa actualizada."); } catch (err) { toast(err.message); } return; }
    if (b.dataset.a === "capitan") {
      try {
        const d = await pedir("miembros", {});
        const otros = d.miembros.filter(x => x.id !== d.capitan);
        if (!otros.length) { toast("Todavía no hay nadie más en tu mesa."); return; }
        ov.querySelector(".aviso-c").innerHTML = `<p><b>¿A quién le pasas el capitán?</b></p>${otros.map(x => `<button class="btn btn-line" data-p="${esc(x.id)}">${esc(x.nick)}</button>`).join("")}<button class="btn btn-line" data-a="cerrar">Cancelar</button>`;
        ov.onclick = async e2 => { const p = e2.target.closest("[data-p]"); if (p) { try { recibir(await pedir("mesa", { capitan: p.dataset.p })); toast("Listo: ya no eres el capitán."); } catch (err) { toast(err.message); } ov.remove(); return; } if (e2.target.closest("[data-a=cerrar]")) ov.remove(); };
      } catch (err) { toast(err.message); }
    }
  };
}

/* ---------- Avisos push (se piden solo al tocar el botón) ---------- */
const b64aBytes = s => { const p = "=".repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function activarAvisos() {
  const esIOS = /iP(hone|ad|od)/.test(navigator.userAgent), instalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    if (esIOS && !instalada) avisar("<b>En iPhone, los avisos solo llegan si agregas la app a tu inicio.</b><br><br>Toca Compartir y luego «Agregar a inicio». Ábrela desde ahí y activa los avisos.", "Entendido");
    else toast("Este celular no permite avisos. Con la app abierta te llegan igual.");
    return;
  }
  try {
    const k = (await (await fetch(API + "?a=vapid", { cache: "no-store" })).json()).key;
    if (!k) { toast("Los avisos todavía no están configurados."); return; }
    const p = await Notification.requestPermission();
    if (p !== "granted") { toast("Sin permiso no te podemos avisar. Con la app abierta te llegan igual."); return; }
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aBytes(k) });
    await pedir("push", { sub: sub.toJSON() });
    S.mvmPush = true; save(); pintarAcciones(); toast("Listo: te avisamos cuando haya reto.");
  } catch (e) { toast("No se pudieron activar los avisos."); }
}

/* =====================================================================
   GANA UN SHOT: tragamonedas (el servidor decide; 1 tirada cada 15 min)
   ===================================================================== */
const SIM = {   // íconos de línea dorados de los rodillos
  agave: '<path d="M12 21V12"/><path d="M12 12C10 8 7 6 4 5c1 4 3 7 8 7Z"/><path d="M12 12c2-4 5-6 8-7-1 4-3 7-8 7Z"/><path d="M12 12c-1-4 0-7 0-10 0 3 1 6 0 10Z"/><path d="M8 21h8"/>',
  caballito: '<path d="M7 4h10l-1.5 15a2 2 0 0 1-2 1.8h-3a2 2 0 0 1-2-1.8z"/><path d="M7.6 10h8.8"/>',
  limon: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.5"/><path d="M12 6.5v11M6.5 12h11M8.1 8.1l7.8 7.8M15.9 8.1l-7.8 7.8"/>',
  sal: '<path d="M8 9h8l-1 12H9z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/><circle cx="11" cy="5" r=".6"/><circle cx="13" cy="5" r=".6"/>',
  botella: '<path d="M10 2h4v5l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-3z"/><path d="M8 14h8"/>',
  estrella: '<path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L12 17.4l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z"/>'
};
const simSVG = n => `<svg viewBox="0 0 24 24" fill="none" stroke="#D4AF6A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SIM[n] || SIM.estrella}</svg>`;
const NOMBRES = Object.keys(SIM);
function pintarSlot() {
  const b = $("#mvSlot"); if (!b) return;
  const jugando = V && V.reto && fase(V.reto, ahora()).f !== "espera";
  if (!seVe() || !V || !V.yo || jugando) { b.hidden = true; return; }
  b.hidden = false;
  const falta = (S.slotProx || 0) - ahora();
  b.disabled = falta > 0;
  b.innerHTML = falta > 0 ? `Siguiente tirada en <b>${Math.floor(falta / 60000)}:${String(Math.floor(falta / 1000) % 60).padStart(2, "0")}</b>` : `<b>Gana un shot</b>`;
}
async function tragamonedas() {
  if (!V || !V.yo || (S.slotProx || 0) > ahora()) return;
  actx();
  const ov = document.createElement("div"); ov.className = "ov ov-mision mv-slotov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  ov.innerHTML = `<div class="rl-centro">${logoHTML()}<div class="eti rl-eti" style="background:#c9a46a;color:#0f1d3a">Gana un shot</div>
    <div class="mv-rodillos">${[0, 1, 2].map(i => `<div class="mv-rod" id="rod${i}"><div class="mv-tira"></div></div>`).join("")}</div>
    <div class="big largo" id="slotTxt">Girando…</div><div id="slotExtra"></div></div>
    <div class="acc2" id="slotAcc" hidden></div>`;
  tm.appendChild(ov); lock(true);
  // Los rodillos giran mientras responde el servidor
  const tiras = [0, 1, 2].map(i => ov.querySelector(`#rod${i} .mv-tira`));
  const giro = tiras.map((t, i) => setInterval(() => { t.innerHTML = simSVG(NOMBRES[Math.floor(Math.random() * NOMBRES.length)]); tone(1400 + i * 80, .015, "square", .02); }, 70 + i * 10));
  let d;
  try { d = await pedir("slot", {}); }
  catch (e) {
    giro.forEach(clearInterval);
    if (e.d && e.d.proxima) { S.slotProx = e.d.proxima - skew; save(); }
    ov.querySelector("#slotTxt").textContent = e.d && e.d.proxima ? "Espera tu siguiente tirada" : (e.message || "Sin señal");
    cerrarSlot(ov, false); return;
  }
  S.slotProx = d.proxima - ((d.now || Date.now()) - Date.now()); save();
  const parar = (i, ms) => new Promise(ok => setTimeout(() => { clearInterval(giro[i]); tiras[i].innerHTML = simSVG(d.simbolos[i]); tiras[i].parentNode.classList.add("paro"); vib(25); tone(700 + i * 120, .08, "triangle", .1); ok(); }, ms));
  await parar(0, reduce() ? 100 : 900); await parar(1, reduce() ? 100 : 500); await parar(2, reduce() ? 100 : (d.simbolos[0] === d.simbolos[1] ? 1200 : 600));
  const txt = ov.querySelector("#slotTxt");
  if (d.gano) {
    if (pintarColor && colorDe) pintarColor(ov, colorDe("premio"));
    txt.textContent = "Ganaste un shot"; txt.classList.remove("largo"); celebrar(); vib([500, 120, 500, 120, 900]);
    ov.querySelector("#slotExtra").innerHTML = `<div class="mv-codigo"><small>Enséñale este código al mesero</small><b>${esc(d.codigo)}</b><span id="slotEstado">Sin canjear · solo se usa una vez</span></div>`;
    S.slotCodigos = (S.slotCodigos || []).concat({ c: d.codigo, ts: Date.now() }).slice(-5); save();
    cerrarSlot(ov, true, d.codigo);
  } else {
    txt.textContent = d.simbolos[0] === d.simbolos[1] || d.simbolos[1] === d.simbolos[2] || d.simbolos[0] === d.simbolos[2] ? "Casi. Esta vez no" : "Esta vez no";
    ov.querySelector("#slotExtra").innerHTML = `<div class="ins">Vuelve a intentar en 15 minutos</div>`;
    cerrarSlot(ov, false);
  }
}
function cerrarSlot(ov, gano, codigo) {
  const acc = ov.querySelector("#slotAcc"); acc.hidden = false;
  acc.innerHTML = `${gano ? `<button class="btn rl-b" data-s="entregar">Entregar (solo staff)</button>` : ""}<button class="btn rl-b2" data-s="cerrar">Cerrar</button>`;
  acc.onclick = async e => {
    const b = e.target.closest("[data-s]"); if (!b) return;
    if (b.dataset.s === "cerrar") { ov.remove(); lock(false); pintarSlot(); return; }
    const pin = await pinStaff(); if (!pin) return;
    try { await pedir("canjear", { codigo }, { "x-staff-pin": pin }); const s = ov.querySelector("#slotEstado"); if (s) s.textContent = "Canjeado"; b.remove(); toast("Salud. Shot entregado."); }
    catch (err) { toast(err.message); }
  };
}

/* =====================================================================
   PANEL DEL STAFF (PIN): lanzar retos, ajustar puntos, canjear códigos
   ===================================================================== */
async function pinStaff() {
  let pin = ""; try { pin = sessionStorage.getItem("pb_staff") || ""; } catch (e) {}
  if (pin) return pin;
  pin = await avisar("Staff: escribe tu PIN.", "Entrar", "Cancelar", `<input type="password" autocomplete="off" maxlength="40" placeholder="PIN del staff" aria-label="PIN del staff">`);
  if (!pin) return "";
  try { const r = await fetch(API + "?a=staff", { headers: { "x-staff-pin": pin }, cache: "no-store" }); if (!(await r.json()).staff) { toast("PIN incorrecto."); return ""; } } catch (e) { toast("Sin señal."); return ""; }
  try { sessionStorage.setItem("pb_staff", pin); } catch (e) {}
  return pin;
}
async function panelStaff() {
  const pin = await pinStaff(); if (!pin) return;
  const ov = document.createElement("div"); ov.className = "ov ov-mision mv-staffov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  const temas = t => t === "categorias" ? D.categorias : t === "creativa" ? D.creativa : null;
  const dibujar = () => {
    const r = V && V.reto;
    ov.innerHTML = `<div class="mv-staff-in"><div class="mv-tit">Panel del staff</div>
      <div class="mv-k">Antro: ${esc(antro())}</div>
      ${r ? `<div class="mv-actual">En curso: <b>${esc(r.nombre)}</b><button class="btn rl-b2" data-g="cancelar">Cancelar reto</button></div>` : `<div class="mv-actual">Sin reto en curso</div>`}
      <div class="mv-juegos">${D.juegos.map(j => `<div class="mv-j"><b>${esc(j.nombre)}</b>
        ${temas(j.tipo) ? `<select data-t="${j.tipo}"><option value="">Tema al azar</option>${temas(j.tipo).map(t => `<option>${esc(t)}</option>`).join("")}</select>` : ""}
        <button class="btn rl-b" data-l="${j.tipo}"${r ? " disabled" : ""}>Lanzar</button></div>`).join("")}</div>
      <div class="mv-j"><b>Ajustar puntos</b><div class="mv-ajuste"><input id="ajM" type="number" inputmode="numeric" placeholder="Mesa"><input id="ajP" type="number" inputmode="numeric" placeholder="+/- pts"><button class="btn rl-b" data-g="ajustar">Aplicar</button></div></div>
      <div class="mv-j"><b>Canjear código de shot</b><div class="mv-ajuste"><input id="cjC" placeholder="PB-XXXXXX" autocapitalize="characters"><button class="btn rl-b" data-g="canjear">Canjear</button></div></div>
      </div><div class="acc2"><button class="btn rl-b2" data-g="cerrar">Cerrar</button></div>`;
  };
  dibujar(); tm.appendChild(ov); lock(true);
  ov.onclick = async e => {
    const l = e.target.closest("[data-l]"), g = e.target.closest("[data-g]");
    const h = { "x-staff-pin": pin };
    try {
      if (l) {
        const tipo = l.dataset.l, sel = ov.querySelector(`select[data-t="${tipo}"]`), lista = temas(tipo);
        const tema = sel ? (sel.value || lista[Math.floor(Math.random() * lista.length)]) : "";
        await pedir("lanzar", { tipo, tema }, h); toast("Reto lanzado."); ov.remove(); lock(false); cargar().then(programar); return;
      }
      if (!g) return;
      if (g.dataset.g === "cerrar") { ov.remove(); lock(false); return; }
      if (g.dataset.g === "cancelar") { await pedir("cancelar", {}, h); toast("Reto cancelado."); await cargar(); dibujar(); return; }
      if (g.dataset.g === "ajustar") { await pedir("ajustar", { mesa: +$("#ajM").value, puntos: +$("#ajP").value }, h); toast("Puntos ajustados."); await cargar(); return; }
      if (g.dataset.g === "canjear") { const d = await pedir("canjear", { codigo: $("#cjC").value.trim() }, h); toast(`Canjeado: ${d.nick} · mesa ${d.mesa}`); $("#cjC").value = ""; return; }
    } catch (err) { if (err.status === 403) { try { sessionStorage.removeItem("pb_staff"); } catch (x) {} } toast(err.message); }
  };
}

/* Al salir de la pantalla se esconde el botón del tragamonedas */
window.addEventListener("hashchange", () => { const b = $("#mvSlot"); if (b) b.hidden = true; });

/* Si ya está en una mesa esta noche, revisa en segundo plano si hay reto nuevo */
if (S.mvmNoche && Date.now() - S.mvmNoche < 12 * 3600e3) setTimeout(() => cargar().then(programar), 1500);
/* El aviso push abre la app con ?mvm=1: directo a Mesa vs Mesa */
try { if (new URLSearchParams(location.search).has("mvm") && S.registrado) setTimeout(() => go("mesas"), 60); } catch (e) {}
};

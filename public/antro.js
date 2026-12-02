/* =====================================================================
   PALMA BLANCA · MODO ANTRO
   Selfie de entrada, ruleta y el muro de fotos (se borran solas
   a las 24 h). Ruleta: data/ruleta.js · pickup lines: data/pickup-lines.js.
   La app llama a window.__antroExt(...) al abrir el Modo Antro.
   ===================================================================== */
window.__antroExt = function (T) {
"use strict";
const { S, save, sumar, log, toast, go, VIEWS, nav, cabecera, pie, app, CONFIG, ASSET, esc, emph, rival, flush } = T;
const $ = s => document.querySelector(s);
const RD = window.RULETA || { opciones: [] };   /* opciones de la ruleta: data/ruleta.js */
const BASE = window.PB_API_BASE || "";   /* lo define index.html: siempre el mismo sitio (versión hot) */
const API = BASE + "/api/fotos";
const DAY = 864e5;
const tm = $("#tm");
const reduce = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

/* ---------- Vibración y sonido ---------- */
function vib(p) { try { const ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(p); } catch (e) {} }
let ac = null;
function actx() { if (!ac) { try { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); } catch (e) {} } try { if (ac && ac.state === "suspended") ac.resume(); } catch (e) {} return ac; }
function tone(freq, dur, type, vol, delay) {
  if (!ac) return;
  try {
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.03);
  } catch (e) {}
}
/* =====================================================================
   RANKING de la noche (por persona). Los puntos se reinician 12 h después
   de empezar la noche; el servidor también borra a cada quien a las 12 h.
   ===================================================================== */
const NOCHE_RK = 12 * 60 * 60 * 1000;
const nuevaNoche = () => { S.puntos = 0; S.ruletaHechos = []; S.retosHechos = {}; S.nocheInicio = Date.now(); };
if (!S.nocheInicio || Date.now() - S.nocheInicio > NOCHE_RK) { nuevaNoche(); save(); }
/* El antro viene del link del NFC/QR: …/?antro=chapala. Cada antro tiene su propio ranking.
   Si la persona cambia de antro, sus puntos empiezan de cero. Sin antro: ranking «general». */
const slugAntro = a => String(a || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
(() => {
  let a = ""; try { a = slugAntro(new URLSearchParams(location.search).get("antro")); } catch (e) {}
  if (a && a !== S.antro) { if (S.antro) nuevaNoche(); S.antro = a; save(); }
})();
const antroActual = () => S.antro || "general";
const nombreAntro = a => a === "general" ? "" : a.replace(/-/g, " ");
let rkEnvio = null;
async function enviarRanking() {
  if (!S.nombre || !(S.puntos > 0) || !S.device) return;
  try { await fetch(BASE + "/api/ranking", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ antro: antroActual(), dispositivo: S.device, nick: S.nombre, puntos: S.puntos }) }); } catch (e) {}
}
window.pbRankingSync = () => { clearTimeout(rkEnvio); rkEnvio = setTimeout(enviarRanking, 1200); };
const PASO = ["Sin presión: pasar también se vale.", "Paso aceptado. Un trago de agua y seguimos.", "Nadie está obligado a tomar. ¡Siguiente!"];
const passToast = () => toast(PASO[Math.floor(Math.random() * PASO.length)]);

function cargar(src) { return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; }); }
function lock(on) { document.body.classList.toggle("lock", !!on); }

/* ---------- Aviso (confirmación) ---------- */
function avisar(texto, siTxt, noTxt, extraHTML) {
  return new Promise(res => {
    const ov = document.createElement("div"); ov.className = "aviso"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = `<div class="aviso-c"><p>${texto}</p>${extraHTML || ""}<button class="btn btn-gold" data-a="si">${esc(siTxt)}</button>${noTxt ? `<button class="btn btn-line" data-a="no">${esc(noTxt)}</button>` : ""}</div>`;
    tm.appendChild(ov);
    const inp = ov.querySelector("input"); if (inp) setTimeout(() => inp.focus(), 50);
    ov.addEventListener("click", e => {
      const b = e.target.closest("[data-a]"); if (!b && e.target !== ov) return;
      const si = !!b && b.dataset.a === "si"; const val = inp ? inp.value : null; ov.remove(); res(si ? (inp ? val : true) : false);
    });
  });
}

/* =====================================================================
   CÁMARA (selfie y fotos de grupo). Si no hay permiso, no truena.
   ===================================================================== */
function camara(o) {
  let stream = null, face = o.facing || "user", shot = null, alive = true;
  const ov = document.createElement("div"); ov.className = "cam"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  ov.innerHTML = `<div class="cam-top">${o.onAtras ? `<button type="button" class="atras-antro" data-c="atras">${PBI("chevron-left")}${esc(String(o.atrasTxt || "Atrás").replace(/^‹\s*/, ""))}</button>` : ""}${o.sub ? `<div class="cond gold cam-k">${esc(o.sub)}</div>` : ""}<h1 class="h-lg">${esc(o.titulo)}</h1>${o.nota ? `<p class="small" style="margin-top:6px">${esc(o.nota)}</p>` : ""}</div>
    <div class="cam-view"><video playsinline muted autoplay></video><canvas hidden></canvas><div class="cam-msg" hidden></div></div>
    <div class="cam-acts"></div>`;
  tm.appendChild(ov); lock(true);
  const v = ov.querySelector("video"), cv = ov.querySelector("canvas"), msg = ov.querySelector(".cam-msg"), acts = ov.querySelector(".cam-acts");
  const file = document.createElement("input"); file.type = "file"; file.accept = "image/*"; file.hidden = true; ov.appendChild(file);
  const cancelTxt = esc(o.cancelTxt || "Cancelar");
  const stop = () => { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } };
  const close = () => { alive = false; stop(); ov.remove(); lock(false); };
  const setActs = h => { acts.innerHTML = h; };
  const liveActs = () => setActs(`<button class="btn btn-gold" data-c="tomar">Tomar foto</button><div class="row2"><button class="btn btn-line" data-c="voltear">Voltear</button><button class="btn btn-line" data-c="cancel">${cancelTxt}</button></div>`);
  const reviewActs = () => setActs(`<button class="btn btn-gold" data-c="usar">${esc(o.usarTxt || "Usar esta foto")}</button><div class="row2"><button class="btn btn-line" data-c="repetir">Repetir</button><button class="btn btn-line" data-c="cancel">${cancelTxt}</button></div>`);
  function fail(t) {
    stop(); v.hidden = true; cv.hidden = true; msg.hidden = false; msg.textContent = t;
    setActs(`<button class="btn btn-gold" data-c="cancel">${cancelTxt}</button><button class="btn btn-line" data-c="archivo">Intentar con la cámara del cel</button>`);
  }
  async function start() {
    shot = null; msg.hidden = true; cv.hidden = true; v.hidden = false; stop();
    file.setAttribute("capture", face === "user" ? "user" : "environment");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fail("Este navegador no deja abrir la cámara aquí. No pasa nada: puedes seguir sin foto."); return; }
    setActs(`<p class="small" style="text-align:center">Abriendo la cámara…</p><button class="btn btn-line" data-c="cancel">${cancelTxt}</button>`);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1440 }, height: { ideal: 1440 } }, audio: false });
      if (!alive) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s; v.srcObject = s; v.classList.toggle("mirror", face === "user");
      try { await v.play(); } catch (e) {}
      liveActs();
    } catch (e) {
      const negado = e && (e.name === "NotAllowedError" || e.name === "SecurityError" || e.name === "PermissionDeniedError");
      fail(negado
        ? "No nos diste permiso de usar la cámara. No pasa nada: puedes seguir sin foto, o darle permiso desde los ajustes de tu navegador."
        : "No pudimos abrir la cámara de este cel. No pasa nada: puedes seguir sin foto.");
    }
  }
  function capture() {
    const w = v.videoWidth, h = v.videoHeight; if (!w || !h) { toast("La cámara todavía no está lista."); return; }
    cv.width = w; cv.height = h; const x = cv.getContext("2d");
    if (face === "user") { x.translate(w, 0); x.scale(-1, 1); }
    x.drawImage(v, 0, 0, w, h); x.setTransform(1, 0, 0, 1, 0, 0);
    stop(); v.hidden = true; cv.hidden = false; shot = cv;
    actx(); vib(30); tone(1500, 0.05, "square", 0.05); reviewActs();
  }
  ov.querySelector(".cam-top").addEventListener("click", e => { if (e.target.closest("[data-c=atras]")) { close(); o.onAtras && o.onAtras(); } });
  acts.addEventListener("click", e => {
    const b = e.target.closest("[data-c]"); if (!b) return; const c = b.dataset.c;
    if (c === "tomar") capture();
    else if (c === "repetir") start();
    else if (c === "voltear") { face = face === "user" ? "environment" : "user"; start(); }
    else if (c === "usar") { const src = shot; close(); o.onFoto && o.onFoto(src); }
    else if (c === "archivo") file.click();
    else if (c === "cancel") { close(); o.onCancel && o.onCancel(); }
  });
  file.onchange = async () => {
    const f = file.files && file.files[0]; if (!f) return;
    try { const img = await cargar(URL.createObjectURL(f)); shot = img; v.hidden = true; msg.hidden = true; cv.hidden = false;
      cv.width = img.naturalWidth; cv.height = img.naturalHeight; cv.getContext("2d").drawImage(img, 0, 0); shot = cv; reviewActs();
    } catch (err) { toast("No se pudo leer esa foto."); }
  };
  start();
  return { close };
}

/* =====================================================================
   MARCO PREMIUM: logo, nombre de la foto, fecha y hora
   ===================================================================== */
const MES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
function fmtFecha(d) {
  let h = d.getHours(); const ap = h < 12 ? "AM" : "PM"; h = h % 12 || 12;
  return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()} · ${h}:${String(d.getMinutes()).padStart(2, "0")} ${ap}`;
}
function fitFont(x, text, weight, size, family, maxW, min) {
  let s = size; x.font = `${weight} ${s}px ${family}`;
  while (x.measureText(text).width > maxW && s > min) { s -= 2; x.font = `${weight} ${s}px ${family}`; }
}
async function marcoFoto(src, nick, fecha, etiqueta) {
  try { await Promise.all([document.fonts.load("800 72px 'Plus Jakarta Sans',sans-serif"), document.fonts.load("700 34px 'Plus Jakarta Sans',sans-serif"), document.fonts.load("500 20px 'Plus Jakarta Sans',sans-serif")]); } catch (e) {}
  const W = 1080, H = 1440, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#13244b"); bg.addColorStop(1, "#0b1630"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const M = 56, PW = W - 2 * M, PY = 56, PH = 1100;
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
  const s = Math.max(PW / sw, PH / sh), dw = sw * s, dh = sh * s;
  x.save(); x.beginPath(); x.rect(M, PY, PW, PH); x.clip();
  x.drawImage(src, M + (PW - dw) / 2, PY + (PH - dh) / 2, dw, dh);
  const vg = x.createLinearGradient(0, PY + PH - 240, 0, PY + PH); vg.addColorStop(0, "rgba(11,22,48,0)"); vg.addColorStop(1, "rgba(11,22,48,.45)");
  x.fillStyle = vg; x.fillRect(M, PY + PH - 240, PW, 240); x.restore();
  // Etiqueta (ej. «Reto de la ruleta») arriba a la izquierda de la foto
  if (etiqueta) {
    const et = String(etiqueta).toUpperCase(); x.font = "800 38px 'Plus Jakarta Sans',sans-serif"; try { x.letterSpacing = "2px"; } catch (e) {}
    const ew = x.measureText(et).width + 44, ex = M + 26, ey = PY + 26;
    x.fillStyle = "rgba(42,6,16,.82)"; x.beginPath(); if (x.roundRect) x.roundRect(ex, ey, ew, 62, 31); else x.rect(ex, ey, ew, 62); x.fill();
    x.strokeStyle = "#f2c97a"; x.lineWidth = 2; x.stroke();
    x.fillStyle = "#f2c97a"; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText(et, ex + 22, ey + 33);
    try { x.letterSpacing = "0px"; } catch (e) {} x.textBaseline = "alphabetic";
  }
  // Doble filete dorado
  x.strokeStyle = "#c9a46a"; x.lineWidth = 3; x.strokeRect(M - 16, PY - 16, PW + 32, PH + 32);
  x.strokeStyle = "rgba(201,164,106,.45)"; x.lineWidth = 1.5; x.strokeRect(M - 28, PY - 28, PW + 56, PH + 56);
  // Esquinas en rombo
  x.fillStyle = "#c9a46a";
  [[M - 16, PY - 16], [M + PW + 16, PY - 16], [M - 16, PY + PH + 16], [M + PW + 16, PY + PH + 16]].forEach(([cx, cy]) => { x.beginPath(); x.moveTo(cx, cy - 9); x.lineTo(cx + 9, cy); x.lineTo(cx, cy + 9); x.lineTo(cx - 9, cy); x.closePath(); x.fill(); });
  // Banda inferior
  const by = PY + PH + 58;
  let lw = 0;
  try { const lg = await cargar(ASSET.logo); const lh = 150; lw = lg.width * lh / lg.height; x.drawImage(lg, M - 4, by, lw, lh); } catch (e) {}
  x.fillStyle = "#c9a46a"; x.fillRect(M + lw + 26, by + 14, 2, 122);
  const tx = W - M, maxW = W - M - (M + lw + 60);
  x.textAlign = "right"; x.textBaseline = "alphabetic";
  x.fillStyle = "#f6f2e8"; fitFont(x, nick.toUpperCase(), 800, 76, "'Plus Jakarta Sans',sans-serif", maxW, 40); x.fillText(nick.toUpperCase(), tx, by + 70);
  try { x.letterSpacing = "3px"; } catch (e) {}
  x.fillStyle = "#c9a46a"; x.font = "700 34px 'Plus Jakarta Sans',sans-serif"; x.fillText(fecha, tx, by + 116);
  try { x.letterSpacing = "2px"; } catch (e) {}
  x.fillStyle = "rgba(246,242,232,.55)"; x.font = "500 19px 'Plus Jakarta Sans',sans-serif"; x.fillText("MODO ANTRO · EVITE EL EXCESO", tx, by + 150);
  return await new Promise(r => c.toBlob(r, "image/jpeg", 0.86));
}

/* =====================================================================
   MURO: subir, listar y borrar (el servidor borra todo a las 24 h)
   ===================================================================== */
const TK = "pb_muro_tokens";
function tokens() { try { return JSON.parse(localStorage.getItem(TK) || "{}") || {}; } catch (e) { return {}; } }
function setTokens(t) { try { localStorage.setItem(TK, JSON.stringify(t)); } catch (e) {} }
function newToken() { const a = new Uint8Array(24); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, "0")).join(""); }
let staffPin = (() => { try { return sessionStorage.getItem("pb_staff") || ""; } catch (e) { return ""; } })();

async function subir(blob, tipo) {
  const token = newToken();
  const r = await fetch(API, { method: "POST", headers: { "content-type": "image/jpeg", "x-token": token, "x-nick": encodeURIComponent(S.nombre || ""), "x-tipo": tipo, "x-device": S.device || "" }, body: blob });
  if (!r.ok) throw new Error("http " + r.status);
  const d = await r.json(); const t = tokens(); t[d.id] = token;
  Object.keys(t).forEach(k => { if (Date.now() - Number(k.split("-")[0]) > DAY) delete t[k]; });
  setTokens(t); log("foto_muro", tipo); return d;
}
const ETIQUETA = { selfie: "Selfie de la noche", ruleta: "Reto de la ruleta", muro: "Foto de la noche" };
const nombreFoto = (nick, tipo) => (nick && nick !== "Anónimo") ? nick : (ETIQUETA[tipo] || ETIQUETA.muro);
const enmarcar = (src, tipo) => marcoFoto(src, nombreFoto(S.nombre, tipo), fmtFecha(new Date()), tipo === "ruleta" ? ETIQUETA.ruleta : "");
async function publicar(src, tipo) {
  let blob = null;
  try { blob = await enmarcar(src, tipo); } catch (e) { return { ok: false, blob: null }; }
  try { const d = await subir(blob, tipo); return { ok: true, blob, d }; } catch (e) { return { ok: false, blob }; }
}
/* Sube con pantalla de "subiendo" y luego muestra el resultado */
async function publicarUI(src, tipo) {
  const ov = document.createElement("div"); ov.className = "aviso";
  ov.innerHTML = `<div class="aviso-c" style="align-items:center;text-align:center"><div class="spin" aria-hidden="true"></div><p>Poniéndole el marco y subiéndola al muro…</p></div>`;
  tm.appendChild(ov);
  const r = await publicar(src, tipo); ov.remove();
  if (r.ok) { vib([40, 40, 120]); actx(); tone(880, .12, "sine", .1); tone(1320, .18, "sine", .1, .1); }
  verResultado(r);
  return r;
}
function verResultado(r) {
  const ov = document.createElement("div"); ov.className = "aviso"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  const url = r.blob ? URL.createObjectURL(r.blob) : "";
  if (r.soloCel) {
    ov.innerHTML = `<div class="aviso-c res-foto">
      ${url ? `<img src="${url}" alt="Tu foto con el marco de Palma Blanca">` : ""}
      <p><b>Tu foto NO se subió al mural.</b> Solo queda en tu cel: guárdala aquí.</p>
      ${url ? `<button class="btn btn-gold" data-a="share">Guardar en mi cel</button>` : ""}
      <button class="btn btn-line" data-a="x">Cerrar</button>
    </div>`;
  } else
  ov.innerHTML = `<div class="aviso-c res-foto">
    ${url ? `<img src="${url}" alt="Tu foto con el marco de Palma Blanca">` : ""}
    <p>${r.ok ? "<b>¡Ya está en el mural!</b> Se borra sola en 24 horas, o antes si tú la borras." : "No se pudo subir al muro. Revisa tu señal e inténtalo otra vez. Mientras, puedes compartirla desde tu cel."}</p>
    ${url ? `<button class="btn btn-gold" data-a="share">Compartir en tu historia</button>` : ""}
    <div class="row2">${r.ok ? `<button class="btn btn-line" data-a="muro">Ver el mural</button>` : url ? `<a class="btn btn-line" href="${url}" download="palma-blanca.jpg" data-a="save">Guardar</a>` : ""}<button class="btn btn-line" data-a="x"${!r.ok && !url ? ' style="grid-column:1/-1"' : ""}>Cerrar</button></div>
  </div>`;
  tm.appendChild(ov); lock(true);
  ov.addEventListener("click", async e => {
    const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
    if (a === "share") {
      const f = new File([r.blob], "palma-blanca.jpg", { type: "image/jpeg" });
      try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: "@" + CONFIG.instagram }); return; } } catch (err) { if (err && err.name === "AbortError") return; }
      const a2 = document.createElement("a"); a2.href = url; a2.download = "palma-blanca.jpg"; document.body.appendChild(a2); a2.click(); a2.remove();
      return;
    }
    if (a === "save") return;
    ov.remove(); if (a === "muro") go("muro"); else if (!$("#tm .ov")) lock(false);
  });
}

function restante(ms) {
  if (ms <= 0) return "se está borrando";
  const h = Math.floor(ms / 36e5); if (h >= 1) return `se borra en ${h} h`;
  return `se borra en ${Math.max(1, Math.ceil(ms / 6e4))} min`;
}
function hace(ms) {
  const m = Math.floor(ms / 6e4); if (m < 1) return "ahora"; if (m < 60) return `hace ${m} min`;
  return `hace ${Math.floor(m / 60)} h`;
}
let muroData = null, muroTimer = null, muroTick = null, muroSkew = 0;
function pintarMuro() {
  const box = $("#muro"); if (!box) return;
  if (muroData === null) return;
  const now = Date.now() + muroSkew, mine = tokens();
  const list = muroData.filter(f => f.exp > now);
  if (!list.length) { box.innerHTML = `<div class="muro-vacio"><b>Todavía no hay fotos</b><span>Sé el primero en subir una. Se borra sola en 24 horas.</span></div>`; return; }
  box.innerHTML = list.map(f => `<article class="post">
      <div class="post-h"><b>${esc(nombreFoto(f.nick, f.tipo))}</b>${f.tipo === "ruleta" && f.nick && f.nick !== "Anónimo" ? `<span class="post-tag">${ETIQUETA.ruleta}</span>` : ""}<span>${hace(now - f.ts)}</span></div>
      <img src="${esc(BASE + f.url)}" alt="${esc(nombreFoto(f.nick, f.tipo))} en el muro de Palma Blanca" loading="lazy" decoding="async">
      <div class="post-f"><span class="post-t">${restante(f.exp - now)}</span><button class="post-del" data-del="${esc(f.id)}">Quitar foto</button></div>
    </article>`).join("");
}
async function cargarMuro(silencioso) {
  const box = $("#muro"); if (!box) return;
  if (!silencioso && muroData === null) box.innerHTML = `<p class="small muro-load">Cargando fotos…</p>`;
  try {
    const r = await fetch(API, { cache: "no-store" }); if (!r.ok) throw new Error(r.status);
    const d = await r.json(); muroData = Array.isArray(d.fotos) ? d.fotos : [];
    if (d.now) muroSkew = Number(d.now) - Date.now();
    pintarMuro();
  } catch (e) {
    if (!silencioso || muroData === null) box.innerHTML = BASE
      ? `<div class="muro-vacio"><b>El muro vive en la app completa</b><span>Desde este link no se pueden ver ni subir fotos. Ábrelo aquí y sigue jugando.</span><a class="btn btn-gold" style="margin-top:10px" href="${BASE}/#antro" target="_blank" rel="noopener">Abrir el muro</a></div>`
      : `<div class="muro-vacio"><b>No se pudo cargar el muro</b><span>Revisa tu señal. Volvemos a intentar en un momento.</span></div>`;
  }
}
async function borrarFoto(id) {
  const mine = tokens()[id];
  let pin = staffPin;
  if (mine || staffPin) {
    const ok = await avisar(mine ? "¿Quitar tu foto del mural? Se borra para siempre." : "¿Quitar esta foto del mural? Se borra para siempre.", "Sí, quitarla", "Cancelar");
    if (!ok) return;
  } else {
    /* Fotos de otra persona: solo el staff las puede quitar (así nadie borra las fotos de los demás) */
    pin = await avisar("Esta foto la subió otra persona: solo ella o el staff la pueden quitar. <b>Si sales en la foto y quieres que la quiten, pídeselo al staff.</b><br><br>Staff: escribe el PIN.", "Quitar foto", "Cancelar",
      `<input type="password" inputmode="text" autocomplete="off" maxlength="40" placeholder="PIN del staff" aria-label="PIN del staff">`);
    if (!pin) return;
  }
  const h = {}; if (mine) h["x-token"] = mine; else if (pin) h["x-staff-pin"] = pin;
  try {
    const r = await fetch(API + "?id=" + encodeURIComponent(id), { method: "DELETE", headers: h });
    if (r.status === 403) { toast(mine ? "No se pudo quitar. Intenta otra vez." : "PIN incorrecto."); return; }
    if (!r.ok) throw new Error(r.status);
    const t = tokens(); delete t[id]; setTokens(t);
    muroData = (muroData || []).filter(f => f.id !== id); pintarMuro(); toast("Foto borrada.");
    log("foto_borrada", mine ? "propia" : "staff");
  } catch (e) { toast("No se pudo borrar. Intenta otra vez."); }
}
async function modoStaff() {
  if (staffPin) { staffPin = ""; try { sessionStorage.removeItem("pb_staff"); } catch (e) {} toast("Saliste del modo staff."); VIEWS.muro(); return; }
  const pin = await avisar("Modo staff: escribe el PIN para poder quitar fotos del muro.", "Entrar", "Cancelar",
    `<input type="password" inputmode="text" autocomplete="off" maxlength="40" placeholder="PIN del staff" aria-label="PIN del staff">`);
  if (!pin) return;
  try {
    const r = await fetch(API + "?staff=1", { headers: { "x-staff-pin": pin }, cache: "no-store" });
    const d = await r.json();
    if (!d.staff) { toast("PIN incorrecto."); return; }
    staffPin = pin; try { sessionStorage.setItem("pb_staff", pin); } catch (e) {}
    toast("Modo staff activado."); VIEWS.muro();
  } catch (e) { toast("No se pudo revisar el PIN."); }
}
async function subirAlMuro(tipo, titulo, sub) {
  const ok = await avisar("<b>Asegúrate de que todos en la foto estén de acuerdo</b> antes de subirla. El muro lo ve toda la gente del lugar.", "Todos están de acuerdo", "Mejor no");
  if (!ok) return null;
  return await new Promise(res => {
    camara({ titulo: titulo || "Foto para el muro", sub: sub || "Se borra sola en 24 h", facing: "environment", usarTxt: "Subir al muro",
      onFoto: async src => { res(await publicarUI(src, tipo)); }, onCancel: () => res(null) });
  });
}

/* =====================================================================
   FOTO DE RETO (ruleta): cámara → «¿Te late que salga en el mural?»
   Sí: se sube con el marco y la etiqueta «Reto de la ruleta».
   No: solo se guarda en el cel, no se sube.
   ===================================================================== */
function fotoReto(titulo) {
  return new Promise(res => {
    camara({ titulo: titulo || "Foto del reto", sub: "Reto de la ruleta", facing: "environment", usarTxt: "Usar esta foto",
      onFoto: src => preguntarMural(src).then(res), onCancel: () => res(null) });
  });
}
function preguntarMural(src) {
  return new Promise(res => {
    let prev = ""; try { const k = 520, s = Math.min(1, k / Math.max(src.width, src.height)), m = document.createElement("canvas"); m.width = src.width * s; m.height = src.height * s; m.getContext("2d").drawImage(src, 0, 0, m.width, m.height); prev = m.toDataURL("image/jpeg", .75); } catch (e) {}
    const ov = document.createElement("div"); ov.className = "ov ov-mision"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = pantallaReto({ eti: "Reto de la ruleta",
      centro: `<div class="big largo">¿Subimos tu foto al mural?</div>
        ${prev ? `<img class="rl-prev" src="${prev}" alt="Tu foto">` : ""}
        <p class="rl-nota">Solo si todos en la foto están de acuerdo.</p>`,
      botones: `<button class="btn rl-b" data-m="si">Sí, súbela</button><button class="btn rl-b2" data-m="no">No</button>` });
    tm.appendChild(ov); lock(true); vib(20);
    ov.addEventListener("click", async e => {
      const b = e.target.closest("[data-m]"); if (!b) return;
      ov.remove();
      if (b.dataset.m === "si") {
        if (!S.nombre) {
          const n = await avisar("¿Con qué apodo firmamos tu foto?", "Listo", "Sin apodo",
            `<input type="text" maxlength="15" autocomplete="nickname" placeholder="Tu apodo" aria-label="Tu apodo">`);
          if (n && n.trim()) { S.nombre = n.replace(/\s+/g, " ").trim().slice(0, 15); save(); }
        }
        res(await publicarUI(src, "ruleta"));
      } else {
        let blob = null; try { blob = await enmarcar(src, "ruleta"); } catch (err) {}
        log("foto_solo_cel", "ruleta");
        verResultado({ ok: false, soloCel: true, blob });
        res({ ok: false, soloCel: true });
      }
    });
  });
}

VIEWS.muro = () => {
  nav("muro"); clearInterval(muroTimer); clearInterval(muroTick);
  app.innerHTML = `${cabecera()}
    <h1 class="h-lg">El muro</h1>
    <p style="margin-top:10px;font-size:15px;color:var(--muted);line-height:1.5">Las fotos de la noche, con su marco. Cada una se borra sola 24 horas después de subirse.</p>
    <p class="legal-antro" style="margin-top:6px">Registramos datos anónimos de uso (sin nombres ni teléfonos). <button type="button" class="link-btn" data-privacidad style="font-size:inherit;padding:0">Aviso de privacidad</button> · <button type="button" class="link-btn" data-terminos style="font-size:inherit;padding:0">Reglas del muro</button></p>
    <button class="btn btn-gold" id="subir" style="margin-top:18px">Subir foto</button>
    <div class="muro" id="muro"></div>
    <button class="staff-link" id="staff" type="button">${staffPin ? "Salir del modo staff" : "Staff: moderar el muro"}</button>
    ${pie()}`;
  $("#subir").onclick = async () => { const r = await subirAlMuro("muro"); if (r && r.ok) cargarMuro(true); };
  $("#staff").onclick = modoStaff;
  $("#muro").onclick = e => { const b = e.target.closest("[data-del]"); if (b) borrarFoto(b.dataset.del); };
  if (muroData !== null) pintarMuro();
  cargarMuro();
  muroTimer = setInterval(() => { if (!$("#muro")) { clearInterval(muroTimer); return; } if (document.visibilityState === "visible") cargarMuro(true); }, 45000);
  muroTick = setInterval(() => { if (!$("#muro")) { clearInterval(muroTick); return; } pintarMuro(); }, 60000);
};
VIEWS.foto = VIEWS.muro;

/* ---------- Pestaña RANKING: se actualiza sola cada 5 s ---------- */
let rkTimer = null, rkData = null;
async function cargarRanking() {
  try {
    const r = await fetch(BASE + "/api/ranking?antro=" + encodeURIComponent(antroActual()) + "&yo=" + encodeURIComponent(S.device || ""), { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    rkData = await r.json();
  } catch (e) { if (!rkData) rkData = { error: true }; }
  pintarRanking();
}
const filaRk = f => `<div class="rk-fila${f.pos <= 3 ? " podio" : ""}${f.tu ? " yo" : ""}"><span class="rk-pos">${f.pos}</span><span class="rk-nick">${esc(f.nick)}${f.tu ? " · tú" : ""}</span><span class="rk-pts">${f.puntos}</span></div>`;
function pintarRanking() {
  const box = $("#rk"); if (!box) return;
  if (!rkData) { box.innerHTML = `<p class="rk-vacio">Cargando…</p>`; return; }
  if (rkData.error) { box.innerHTML = `<p class="rk-vacio">Sin señal. Reintentando…</p>`; return; }
  const L = rkData.ranking || [];
  if (!L.length) { box.innerHTML = `<p class="rk-vacio">Nadie tiene puntos todavía.<br>¡Gira la ruleta!</p>`; return; }
  box.innerHTML = L.map(filaRk).join("") + (rkData.tu && !L.some(f => f.tu) ? `<div class="rk-sep">···</div>${filaRk(rkData.tu)}` : "");
}
VIEWS.ranking = () => {
  nav("ranking"); clearInterval(rkTimer);
  app.innerHTML = `${cabecera()}
    <h1 class="h-lg">Ranking</h1>${nombreAntro(antroActual()) ? `<div class="rk-antro">${esc(nombreAntro(antroActual()))}</div>` : ""}
    ${S.nombre ? "" : `<form class="rk-unir" id="rkUnir"><input id="rkNick" type="text" maxlength="15" autocomplete="nickname" placeholder="Tu apodo" aria-label="Tu apodo"><button class="btn btn-gold" type="submit">Entrar</button></form>`}
    <div class="rk" id="rk"></div>`;
  const f = $("#rkUnir");
  if (f) f.onsubmit = async e => {
    e.preventDefault(); const n = $("#rkNick").value.replace(/\s+/g, " ").trim().slice(0, 15); if (!n) { $("#rkNick").focus(); return; }
    S.nombre = n; save(); await enviarRanking(); VIEWS.ranking();
  };
  pintarRanking();
  enviarRanking().then(cargarRanking);
  rkTimer = setInterval(() => { if (!$("#rk")) { clearInterval(rkTimer); return; } if (document.visibilityState === "visible") cargarRanking(); }, 5000);
};

/* =====================================================================
   GIRA LA BOTELLA: retos en data/botella.js, misma pantalla que la ruleta
   ===================================================================== */
const BOT = (window.BOTELLA_RETOS || []).filter(r => r && r.texto).map((r, i) => ({
  id: "bt" + i, texto: String(r.texto), corto: String(r.texto), categoria: String(r.categoria || "shots"), puntos: Number(r.puntos) || 0, peso: 1
}));
let rotBot = 0, girandoBot = false, ultimoBot = null;
VIEWS.botella = () => {
  nav("");
  app.innerHTML = `${cabecera()}
    <h1 class="h-lg">Gira la botella</h1>
    <p class="bt-sub">Le toca a quien apunte la boquilla</p>
    <div class="bot-wrap" id="botw"><img id="bot" src="${ASSET.botella}" alt="Botella de Palma Blanca" style="transform:rotate(${rotBot}deg)"></div>
    <button class="btn btn-gold" id="girab">Girar</button>`;
  const spin = () => {
    const img = $("#bot"); if (girandoBot || !img || !BOT.length) return; girandoBot = true; actx();
    rotBot += 360 * 5 + Math.floor(Math.random() * 360);
    img.style.transform = `rotate(${rotBot}deg)`;
    const b = $("#girab"); if (b) { b.disabled = true; b.textContent = "Girando…"; }
    vib(12); [0, .2, .45, .75, 1.15, 1.6, 2.1].forEach((d, i) => { tone(1600, .02, "square", .035, d); if (!reduce()) setTimeout(() => vib(i > 4 ? 18 : 6), d * 1000); });
    setTimeout(() => {
      girandoBot = false; const b2 = $("#girab"); if (!b2) return;
      b2.disabled = false; b2.textContent = "Girar";
      vib(45); tone(660, .14, "triangle", .12); tone(990, .22, "triangle", .1, .09);
      const fuera = bloqueados("btPartida", BOT, ultimoBot), op = BOT.filter(r => !fuera.has(r.id));
      const reto = op[Math.floor(Math.random() * op.length)]; ultimoBot = reto.id; marcarVisto("btPartida", reto);
      resultado(reto, { fuente: "Gira la botella", log: "botella", motivo: "Botella", otra: spin });
    }, reduce() ? 400 : 2450);
  };
  $("#girab").onclick = spin; $("#botw").onclick = spin;
};

/* «‹ Menú» en las pantallas del Modo Antro que no están en las pestañas de abajo */
["mesas", "barra", "botella"].forEach(v => {
  const original = VIEWS[v]; if (typeof original !== "function") return;
  VIEWS[v] = function () {
    original.apply(this, arguments);
    app.insertAdjacentHTML("afterbegin", `<button type="button" class="atras-antro">${PBI("chevron-left")}Menú</button>`);
    app.querySelector(".atras-antro").onclick = () => go("inicio");
  };
});

/* =====================================================================
   ENTRADA: +18 y selfie (luego directo a la ruleta)
   ===================================================================== */
let selfie = null;
VIEWS.edad = () => {
  // Si ya confirmó su edad al abrir la app, no se le vuelve a preguntar
  try { if (localStorage.getItem("pb.edad") === "1") { S.edad = true; save(); go("selfie"); return; } } catch (e) {}
  $("#tm-tabs").hidden = true;
  app.innerHTML = `
  <div style="min-height:calc(100dvh - 140px);display:flex;flex-direction:column">
    <img src="${ASSET.logo}" alt="Palma Blanca" style="height:64px;width:auto;align-self:flex-start">
    <div style="margin-top:auto;padding-top:40px">
      <div class="cond gold" style="font-weight:700;font-size:18px">Modo Antro</div>
      <h1 class="h-xl" style="margin-top:10px">Esta noche<br>se juega con<br><span class="gold">Palma Blanca</span></h1>
      <p style="margin-top:16px;font-size:16px;line-height:1.5;color:var(--muted)">Ruleta, retos entre mesas y el muro de fotos de la noche.</p>
      <p class="legal-antro">Solo mayores de 18 años. Disfruta con responsabilidad.</p>
      <div class="stack" style="margin-top:22px">
        <button class="btn btn-gold" id="si">Tengo 18 o más</button>
        <button class="btn btn-line" id="no">Soy menor</button>
      </div>
    </div>
  </div>`;
  $("#si").onclick = () => { S.edad = true; save(); actx(); go("selfie"); };
  $("#no").onclick = () => { app.innerHTML = `<div style="padding-top:30vh"><h1 class="h-lg">Te esperamos cuando cumplas 18.</h1></div>`; };
};
VIEWS.selfie = () => {
  $("#tm-tabs").hidden = true;
  app.innerHTML = `<img src="${ASSET.logo}" alt="Palma Blanca" style="height:44px;width:auto"><p class="legal-antro" style="margin-top:20px">Solo mayores de 18 años. Disfruta con responsabilidad.</p>`;
  camara({ titulo: "Tómate una selfie", sub: "Entrada al Modo Antro", nota: "Va al muro de la noche y se borra sola en 24 horas.", facing: "user", cancelTxt: "Entrar sin foto",
    usarTxt: "Usar esta selfie",
    onFoto: src => { entrar().then(() => { toast("Subiendo tu selfie al muro…"); publicar(src, "selfie").then(r => toast(r.ok ? "Tu selfie ya está en el muro." : "No se pudo subir tu selfie. Puedes intentarlo desde el muro.")); }); },
    onCancel: () => entrar(),
    atrasTxt: "‹ Atrás", onAtras: () => go("edad") });
};
/* Después de la selfie (o sin ella) se entra directo a la ruleta y se pide el apodo para el ranking */
async function pedirApodo() {
  if (S.nombre) return;
  const n = await avisar("<b>¿Cómo te dicen?</b><br>Así sales en el ranking.", "Listo", "Ahora no",
    `<input type="text" maxlength="15" autocomplete="nickname" placeholder="Tu apodo" aria-label="Tu apodo">`);
  if (n && n.trim()) { S.nombre = n.replace(/\s+/g, " ").trim().slice(0, 15); save(); window.pbRankingSync(); }
}
function entrar() {
  S.registrado = true; save();
  log("registro", "", { selfie: true }); flush();
  go("ruleta");
  return pedirApodo();
};
VIEWS.registro = () => {
  $("#tm-tabs").hidden = true;
  app.innerHTML = `
  <img src="${ASSET.logo}" alt="Palma Blanca" style="height:44px;width:auto">
  <div class="cond gold" style="font-weight:700;font-size:16px;margin-top:22px">Paso 2 de 2</div>
  <h1 class="h-lg" style="margin-top:6px">¿Cómo te<br>decimos?</h1>
  ${selfie ? `<div class="selfie-fila"><div class="selfie-mini" id="mini"></div><div><p class="small">Tu selfie sale en el muro con tu nickname y se borra sola en 24 horas. Puedes borrarla antes desde el muro.</p><button type="button" class="link-btn" id="repetir">Tomar otra</button></div></div>`
           : `<div class="selfie-fila"><div><p class="small">Entras sin foto. Puedes subir una cuando quieras desde el muro.</p><button type="button" class="link-btn" id="repetir">Mejor sí me tomo una selfie</button></div></div>`}
  <form id="f" autocomplete="on">
    <label for="nombre">Tu nickname (máximo 15)</label>
    <input id="nombre" type="text" required maxlength="15" placeholder="Así te van a ver en el muro" value="${esc((S.nombre || "").slice(0, 15))}" autocomplete="nickname">
    <label for="mesa">Número de mesa</label>
    <input id="mesa" type="number" inputmode="numeric" min="1" max="${CONFIG.mesas}" placeholder="Viene en el sticker de tu mesa" value="${esc(S.mesa)}">
    <label for="wa">WhatsApp (opcional)</label>
    <input id="wa" type="tel" inputmode="tel" maxlength="15" placeholder="33 0000 0000" value="${esc(S.whatsapp)}">
    <div class="check"><input id="permiso" type="checkbox" ${S.permiso ? "checked" : ""}><label for="permiso" style="margin:0;color:var(--cream);font-size:14px">Avísenme de la próxima fiesta de Palma Blanca por WhatsApp.</label></div>
    <div class="check"><input id="sobrio" type="checkbox" ${S.sobrio ? "checked" : ""}><label for="sobrio" style="margin:0;color:var(--cream);font-size:14px">Hoy no tomo. Dame retos sin alcohol.</label></div>
    <button class="btn btn-gold" style="margin-top:24px" type="submit">Entrar</button>
    <p class="legal-antro">Solo mayores de 18 años. Disfruta con responsabilidad.</p>
    <p class="small" style="margin-top:8px">Tus datos solo los usa Palma Blanca. Aviso de privacidad en tequilapalmablanca.com.</p>
  </form>`;
  if (selfie) { const m = document.createElement("canvas"); const k = 176; m.width = k; m.height = k; const x = m.getContext("2d");
    const sw = selfie.width, sh = selfie.height, s = Math.max(k / sw, k / sh); x.drawImage(selfie, (k - sw * s) / 2, (k - sh * s) / 2, sw * s, sh * s); $("#mini").appendChild(m); }
  $("#repetir").onclick = () => go("selfie");
  $("#f").onsubmit = e => {
    e.preventDefault();
    const n = $("#nombre").value.replace(/\s+/g, " ").trim().slice(0, 15); if (!n) { $("#nombre").focus(); return; }
    S.nombre = n; S.mesa = $("#mesa").value.trim(); S.permiso = $("#permiso").checked; S.sobrio = $("#sobrio").checked;
    S.whatsapp = S.permiso ? $("#wa").value.replace(/[^\d+]/g, "") : "";
    S.registrado = true; save();
    log("registro", "", { whatsapp: S.whatsapp, permiso: S.permiso, selfie: !!selfie }); flush();
    const src = selfie; selfie = null;
    go("ruleta");
    if (src) { toast("Subiendo tu selfie al muro…"); publicar(src, "selfie").then(r => toast(r.ok ? "Tu selfie ya está en el muro." : "No se pudo subir tu selfie. Puedes intentarlo desde el muro.")); }
  };
};

/* =====================================================================
   RULETA · opciones en data/ruleta.js, pickup lines en data/pickup-lines.js
   Antes de cada giro se escogen N opciones (con mínimos por categoría),
   se barajean en pantalla y luego gira. Un reto no se repite en la
   partida hasta que salgan todos los de su categoría; los shots sí se
   repiten, pero nunca el mismo dos veces seguidas.
   ===================================================================== */
/* Colores de la marca (data/ruleta.js → colores) */
const PAL = Object.assign({ azul: "#0F1D3A", hueso: "#EFE8D8", dorado: "#C9A46A" }, RD.colores || {});
/* Color de la pantalla completa del reto (data/ruleta.js → pantalla) */
const PANT = Object.assign({ shots: "#6B1E2E", hot: "#1F4A38", sinAlcohol: "#1B3470", premio: "#B8892B" }, RD.pantalla || {});
const CATS = RD.categorias || {};
const MINIMOS = RD.minimos || {};
const ME_PASO = new Set(RD.conMePaso || ["besos", "contacto", "atrevidas", "extranos", "misiones"]);
const ESPACIOS = Math.max(2, Math.min(12, Number(RD.espacios) || 8));
/* Pantalla del reto: shots en vino, hot y entre personas en verde botella,
   sin alcohol en azul profundo y premios en dorado mostaza */
const colorDe = cat => cat === "premio" ? { bg: PANT.premio, fg: PAL.azul, osc: true }
  : cat === "shots" ? (S.sobrio ? { bg: PANT.sinAlcohol, fg: PAL.hueso } : { bg: PANT.shots, fg: PAL.hueso })
  : { bg: PANT.hot, fg: PAL.hueso };
/* Dos opciones de la misma categoría nunca quedan juntas (así tampoco dos besos) */
const grupo = o => o.categoria;
const slug = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
const OPC = (RD.opciones || []).filter(o => o && o.texto).map((o, i) => ({
  id: o.id || ("o" + i + "-" + slug(o.ruleta || o.texto).slice(0, 24)),
  corto: o.ruleta || o.texto, texto: o.texto,
  categoria: String(o.categoria || "shots"), peso: o.peso == null ? 1 : Math.max(0, Number(o.peso) || 0),
  variantes: Array.isArray(o.variantes) ? o.variantes.filter(t => typeof t === "string" && t.trim()) : null,
  segundos: Number(o.segundos) || 0, foto: !!o.foto, tipo: o.tipo || "", sinAlcohol: o.sinAlcohol || "", puntos: Number(o.puntos) || 0
}));
const LINEAS = (window.PICKUP_LINES || []).filter(t => typeof t === "string" && t.trim());
const mezclar = a => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };

/* «Hoy no tomo»: los shots se vuelven agua */
function aAgua(t) {
  return String(t)
    .replace(/un shot de Palma Blanca/gi, "un drink sin alcohol")
    .replace(/doble shot/gi, "doble trago de agua")
    .replace(/\bshots\b/gi, "tragos de agua")
    .replace(/\bshot\b/gi, "trago de agua")
    .replace(/\b(toman|toma|tomas|tomo)(?=[\s.,!?)]*$)/gi, "$1 agua");
}
const conAgua = (c, t) => S.sobrio ? (c.sinAlcohol || aAgua(t)) : t;
const puntosDe = c => c.puntos || Number((CATS[c.categoria] || {}).puntos) || 10;
const conMePaso = c => ME_PASO.has(c.categoria);

/* Escoge n opciones al azar según su peso, sin repetir, sin las de «fuera»
   y sin pasar de «tope» rebanadas de la misma categoría */
function tomar(lista, n, fuera, cuenta, tope) {
  const out = [];
  while (out.length < n) {
    const pool = lista.filter(o => !fuera.has(o.id) && o.peso > 0 && (cuenta[grupo(o)] || 0) < tope);
    if (!pool.length) break;
    const tot = pool.reduce((t, o) => t + o.peso, 0); let r = Math.random() * tot, k = 0;
    for (; k < pool.length - 1; k++) { r -= pool[k].peso; if (r < 0) break; }
    const o = pool[k]; out.push(o); fuera.add(o.id); cuenta[grupo(o)] = (cuenta[grupo(o)] || 0) + 1;
  }
  return out;
}
/* Cuántas vecinas son de la misma categoría (la ruleta es circular) */
const choques = a => a.reduce((n, o, i) => n + (a.length > 1 && grupo(o) === grupo(a[(i + 1) % a.length]) ? 1 : 0), 0);
/* Intercala: la categoría más repetida va en las posiciones pares y las demás siguen en las nones.
   Si ninguna ocupa más de la mitad, nunca quedan dos iguales juntas (ni la última con la primera). */
function acomodar(el) {
  const g = {}; mezclar(el.slice()).forEach(o => { (g[grupo(o)] = g[grupo(o)] || []).push(o); });
  const orden = mezclar(Object.values(g)).sort((x, y) => y.length - x.length).flat();
  const n = el.length, pos = [];
  for (let i = 0; i < n; i += 2) pos.push(i);
  for (let i = 1; i < n; i += 2) pos.push(i);
  const res = new Array(n); orden.forEach((o, i) => { res[pos[i]] = o; });
  const k = Math.floor(Math.random() * n); const giro = res.slice(k).concat(res.slice(0, k));
  if (!choques(giro)) return giro;
  /* Respaldo (solo si los datos no alcanzan para separar categorías) */
  let mejor = giro;
  for (let i = 0; i < 60 && choques(mejor) > 0; i++) { const p = mezclar(el.slice()); if (choques(p) < choques(mejor)) mejor = p; }
  return mejor;
}
let ultimaId = S.ruletaUltima || null;
/* Partida: un reto no se repite hasta que salgan todos los de su categoría.
   Los shots sí se repiten, pero nunca el mismo dos veces seguidas. Se reinicia a las 12 h. */
function partida(k) {
  let p = S[k];
  if (!p || !p.vistos || Date.now() - (p.t || 0) > 12 * 3600e3) p = S[k] = { t: Date.now(), vistos: {} };
  return p;
}
function bloqueados(k, lista, ultimo) {
  const p = partida(k), fuera = new Set(ultimo ? [ultimo] : []), cats = {};
  lista.forEach(o => { (cats[o.categoria] = cats[o.categoria] || []).push(o); });
  Object.keys(cats).forEach(cat => {
    if (cat === "shots") return;
    const vistos = new Set(p.vistos[cat] || []);
    const quedan = cats[cat].filter(o => !vistos.has(o.id) && o.id !== ultimo && o.peso > 0);
    if (!quedan.length) { p.vistos[cat] = []; return; }   // ya salieron todos: la categoría vuelve a empezar
    vistos.forEach(id => fuera.add(id));
  });
  return fuera;
}
function marcarVisto(k, o) {
  if (o.categoria === "shots") return;
  const p = partida(k); (p.vistos[o.categoria] = p.vistos[o.categoria] || []).push(o.id); save();
}
function armarRuleta() {
  const fuera = bloqueados("rlPartida", OPC, ultimaId), cuenta = {}, tope = Math.floor(ESPACIOS / 2);
  let el = [];
  Object.keys(MINIMOS).forEach(cat => { el = el.concat(tomar(OPC.filter(o => o.categoria === cat), Number(MINIMOS[cat]) || 0, fuera, cuenta, tope)); });
  el = el.concat(tomar(OPC, ESPACIOS - el.length, fuera, cuenta, tope));
  if (el.length < ESPACIOS) el = el.concat(tomar(OPC, ESPACIOS - el.length, fuera, cuenta, Infinity));
  /* Si ya quedan pocos, se rellena con retos que ya salieron, pero esos no pueden tocar (peso 0) */
  if (el.length < ESPACIOS) {
    const ya = new Set(el.map(o => o.id));
    el = el.concat(mezclar(OPC.filter(o => !ya.has(o.id))).slice(0, ESPACIOS - el.length).map(o => Object.assign({}, o, { peso: 0 })));
  }
  return rebanadas(acomodar(el));
}
function rebanadas(lista) {
  const n = lista.length || 1, each = 360 / n;
  return lista.map((o, i) => ({ c: Object.assign({}, o, i % 2 === 0 ? { bg: PAL.azul, fg: PAL.hueso } : { bg: PAL.dorado, fg: PAL.azul }), a0: i * each, a1: (i + 1) * each }));
}
function elegir(sl) {
  const peso = s => Math.max(0, s.c.peso);
  const tot = sl.reduce((t, s) => t + peso(s), 0);
  if (tot <= 0) return sl[Math.floor(Math.random() * sl.length)];
  let r = Math.random() * tot;
  for (const s of sl) { r -= peso(s); if (r < 0) return s; }
  return sl[sl.length - 1];
}
const P = (r, a) => [160 + r * Math.sin(a * Math.PI / 180), 160 - r * Math.cos(a * Math.PI / 180)];
function contenidoRueda(sl) {
  const r = 148; let p = "", lineas = "";
  sl.forEach(s => {
    const [x0, y0] = P(r, s.a0), [x1, y1] = P(r, s.a1), mid = (s.a0 + s.a1) / 2;
    p += `<path d="M160 160 L${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${s.c.bg}"/>`;
    lineas += `<line x1="160" y1="160" x2="${x0.toFixed(2)}" y2="${y0.toFixed(2)}"/>`;
    const lbl = String(S.sobrio ? aAgua(s.c.corto) : s.c.corto).toUpperCase(), fs = lbl.length > 12 ? 11 : lbl.length > 9 ? 12.5 : 15;
    /* Mitad izquierda de la pantalla (según cómo quedó la ruleta): el texto se voltea para no verse de cabeza */
    const enPantalla = (((mid + rot) % 360) + 360) % 360, voltear = enPantalla > 180;
    const R = 90, giro = `rotate(${(mid - 90).toFixed(2)} 160 160)` + (voltear ? ` rotate(180 ${160 + R} 160)` : "");
    p += `<text x="${160 + R}" y="160" dy=".35em" text-anchor="middle" transform="${giro}" fill="${s.c.fg}" style="font:800 ${fs}px var(--f-sans);letter-spacing:.04em">${esc(lbl)}</text>`;
  });
  /* Líneas finas entre segmentos y borde delgado con puntitos dorados */
  let puntos = "";
  for (let i = 0; i < 32; i++) { const [x, y] = P(154, i * 360 / 32 + 360 / 64); puntos += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.6"/>`; }
  return p + `<g stroke="${PAL.hueso}" stroke-opacity=".35" stroke-width="1">${lineas}</g>
    <circle cx="160" cy="160" r="154" fill="none" stroke="${PAL.azul}" stroke-width="12"/>
    <circle cx="160" cy="160" r="${r}" fill="none" stroke="${PAL.dorado}" stroke-width="1"/>
    <circle cx="160" cy="160" r="159.2" fill="none" stroke="${PAL.dorado}" stroke-width="1.2"/>
    <g fill="${PAL.dorado}">${puntos}</g>`;
}
function ruedaSVG(sl) {
  return `<svg viewBox="0 0 320 320" role="img" aria-label="Ruleta de retos" id="rsvg2" text-rendering="geometricPrecision" shape-rendering="geometricPrecision">
    <g id="rueda2" style="transform:rotate(${rot}deg)">${contenidoRueda(sl)}</g>
    <defs><mask id="rlPalma" maskUnits="userSpaceOnUse" x="130" y="130" width="60" height="60"><image href="${ASSET.palm}" x="138" y="136" width="44" height="46" preserveAspectRatio="xMidYMid meet"/></mask></defs>
    <circle cx="160" cy="160" r="32" fill="${PAL.azul}" stroke="${PAL.dorado}" stroke-width="1.2"/>
    <rect x="130" y="130" width="60" height="60" fill="${PAL.hueso}" mask="url(#rlPalma)"/></svg>`;
}
let rot = 0, girando = false, rafId = 0, SL = null;
/* Para revisar la ruleta en pruebas */
window.__ruletaPrueba = { armar: () => armarRuleta().map(s => s.c), opciones: OPC, minimos: MINIMOS, espacios: ESPACIOS, setUltima: id => { ultimaId = id; }, marcar: o => marcarVisto("rlPartida", o), historial: [] };
VIEWS.ruleta = () => {
  nav("ruleta"); cancelAnimationFrame(rafId); girando = false;
  if (!SL) SL = armarRuleta();
  app.innerHTML = `${cabecera()}
    <h1 class="h-lg rl-titulo">Ruleta</h1>
    <div class="rl-wrap" id="rlWrap">
      <svg class="rl-flecha" id="flecha" viewBox="0 0 16 48" aria-hidden="true"><circle cx="8" cy="7" r="5" fill="${PAL.dorado}" stroke="${PAL.azul}" stroke-width="1.5"/><path d="M6.4 10 H9.6 L8 47 Z" fill="${PAL.dorado}" stroke="${PAL.azul}" stroke-width=".8" stroke-linejoin="round"/></svg>
      ${ruedaSVG(SL)}
    </div>
    <button class="btn btn-gold rl-girar" id="girar">Girar</button>`;
  $("#girar").onclick = girar; $("#rsvg2").onclick = girar;
};
/* Barajeo: las rebanadas cambian varias veces antes de quedar las nuevas */
function barajear(listo) {
  const g = $("#rueda2"), w = $("#rlWrap"); if (!g) { listo(); return; }
  if (w) w.classList.add("barajeo");
  const pasos = reduce() ? 2 : 6; let i = 0;
  const t = setInterval(() => {
    if (!$("#rueda2")) { clearInterval(t); return; }
    if (i < pasos - 1) {
      g.innerHTML = contenidoRueda(rebanadas(mezclar(OPC.slice()).slice(0, ESPACIOS)));
      tone(900 + i * 90, 0.05, "triangle", 0.05); vib(6);
    } else {
      clearInterval(t); SL = armarRuleta(); g.innerHTML = contenidoRueda(SL);
      tone(1500, 0.09, "triangle", 0.08);
      if (w) w.classList.remove("barajeo");
      setTimeout(listo, reduce() ? 50 : 120);
    }
    i++;
  }, 65);
}
function girar() {
  if (girando) return; girando = true; actx();
  const b0 = $("#girar"); if (b0) { b0.disabled = true; b0.textContent = "Barajeando…"; }
  barajear(() => {
    const g = $("#rueda2"), fl = $("#flecha"), b = $("#girar");
    if (!g) { girando = false; return; }
    const sl = SL, s = elegir(sl);
    window.__ruletaPrueba.historial.push({ ruleta: sl.map(x => x.c.id), categorias: sl.map(x => x.c.categoria), salio: s.c.id, anterior: ultimaId });
    if (window.__ruletaPrueba.historial.length > 200) window.__ruletaPrueba.historial.shift();
    const span = s.a1 - s.a0, theta = s.a0 + span / 2 + (Math.random() - 0.5) * span * 0.7;
    const from = rot, to = from + 360 * (reduce() ? 1 : 5) + (((-theta - from) % 360) + 360) % 360;
    const dur = reduce() ? 700 : 2300, t0 = performance.now();
    if (b) { b.disabled = true; b.textContent = "Girando…"; }
    vib(12);
    let last = -1, lastTick = 0;
    const step = now => {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4);
      rot = from + (to - from) * e;
      g.style.transform = `rotate(${rot}deg)`;
      const th = ((-rot % 360) + 360) % 360, idx = sl.findIndex(x => th >= x.a0 && th < x.a1);
      if (idx !== last) { last = idx; if (now - lastTick > 38) { lastTick = now; tone(1800, 0.02, "square", 0.035); if (fl && !reduce()) { fl.classList.remove("tic"); void fl.getBoundingClientRect(); fl.classList.add("tic"); } vib(t > 0.75 ? 18 : 6); } }
      if (t < 1 && $("#rueda2") === g) { rafId = requestAnimationFrame(step); return; }
      girando = false; rot = to % 360;
      if ($("#rueda2") !== g) return;            // salió de la pantalla a media vuelta
      g.style.transform = `rotate(${rot}deg)`; g.innerHTML = contenidoRueda(sl);   // textos al derecho donde quedaron
      if (b) { b.disabled = false; b.textContent = "Girar"; }
      ultimaId = s.c.id; S.ruletaUltima = ultimaId; marcarVisto("rlPartida", s.c); save();
      vib(45);
      tone(660, .14, "triangle", .12); tone(990, .22, "triangle", .1, .09);
      resultado(s.c);
    };
    rafId = requestAnimationFrame(step);
  });
}
function celebrar() {
  const fx = document.createElement("div"); fx.className = "oro-flash"; tm.appendChild(fx); setTimeout(() => fx.remove(), 1400);
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .35, "triangle", .12, i * .09));
  if (reduce()) return;
  const cols = ["#c9a46a", "#efe8d8", "#b9b3a4", "#c9a46a"];
  for (let i = 0; i < 90; i++) {
    const e = document.createElement("i"); e.className = "conf2";
    e.style.cssText = `left:${Math.random() * 100}vw;background:${cols[i % cols.length]};--dx:${(Math.random() - .5) * 160}px;--r:${Math.random() * 900 - 450}deg;animation-duration:${1.8 + Math.random() * 1.6}s;animation-delay:${Math.random() * .5}s`;
    tm.appendChild(e); setTimeout(() => e.remove(), 4200);
  }
}

/* Cada casilla de la ruleta suma puntos solo la primera vez. */
function cobrarRuleta(id, pts, motivo) {
  S.ruletaHechos = S.ruletaHechos || [];
  if (S.ruletaHechos.includes(id)) { toast("Esa casilla ya te había salido: no suma puntos."); return; }
  S.ruletaHechos.push(id); sumar(pts, motivo);
}
/* Pickup line al azar, sin repetir la última */
let ultimaLinea = null;
function lineaNueva() {
  if (!LINEAS.length) return "Agrega pickup lines en data/pickup-lines.js";
  const op = LINEAS.length > 1 ? LINEAS.filter(l => l !== ultimaLinea) : LINEAS;
  ultimaLinea = op[Math.floor(Math.random() * op.length)];
  return ultimaLinea;
}
const logoHTML = () => ASSET.logo ? `<img class="rl-logo" src="${ASSET.logo}" alt="Tequila Palma Blanca">` : "";
const tamTexto = t => t.length > 80 ? " muylargo" : t.length > 34 ? " largo" : "";
/* Mismo diseño para todas las pantallas grandes: logo, etiqueta y texto centrados;
   abajo un solo botón principal y, si hace falta, los secundarios (solo borde). */
function pantallaReto(o) {
  const eti = o.col ? `style="color:${o.col.fg}"` : `style="border:1px solid var(--gold);color:var(--gold)"`;
  return `<div class="rl-centro">${logoHTML()}<div class="eti rl-eti" ${eti}>${esc(o.eti)}</div>${o.centro}</div>
    <div class="acc2" id="acc"${o.ocultarBotones ? " hidden" : ""}>${o.botones}</div>`;
}
/* Pantalla completa del color del reto (cubre también las franjas de arriba y abajo del cel) */
function pintarReto(ov, col) {
  ov.classList.add("ov-reto"); ov.classList.toggle("osc", !!col.osc);
  ov.style.setProperty("--reto", col.bg); ov.style.setProperty("--fg", col.fg);
  setTimeout(() => { if (ov.isConnected) vib(15); }, reduce() ? 0 : 380);
}
/* La barra del cel toma el color del reto mientras está abierto y regresa al azul marino al cerrarlo */
const metaTema = document.querySelector('meta[name="theme-color"]');
function temaCel() {
  if (!metaTema) return;
  const ov = [...tm.querySelectorAll(".ov-reto")].pop();
  metaTema.setAttribute("content", ov ? (ov.style.getPropertyValue("--reto").trim() || "#0f1d3a") : "#0f1d3a");
}
try { new MutationObserver(temaCel).observe(tm, { childList: true }); } catch (e) {}
/* «Si no quiere, tú tomas.» sale abajo del reto, en chico */
const SI_NO = /\s*(Si no quiere, tú tomas(?: agua)?\.)\s*$/i;
function partirSiNo(t) { const m = String(t).match(SI_NO); return m ? [String(t).slice(0, m.index).trim().replace(/\.$/, ""), m[1]] : [String(t).replace(/\.$/, ""), ""]; }
const etiDe = (c, fuente) => `${(CATS[c.categoria] || {}).nombre || "Ruleta"} · ${fuente || "Ruleta"}`;
function pantallaFinal(ov, titulo, sub, fiesta) {
  ov.innerHTML = pantallaReto({ eti: "Pickup line", col: colorDe("misiones"),
    centro: `<div class="big${tamTexto(titulo)}">${esc(titulo)}</div>${sub ? `<div class="ins">${esc(sub)}</div>` : ""}`,
    botones: `<button class="btn rl-b" data-r="otra">Girar otra vez</button><div class="rl-sec"><button class="btn rl-b2" data-r="cerrar">Cerrar</button></div>` });
  if (fiesta) celebrar(); vib(fiesta ? [60, 40, 120] : 30);
}
/* opt (opcional): { fuente: texto de la etiqueta, log: nombre para estadísticas, otra: qué hace «Girar otra vez» } */
function resultado(c, opt) {
  opt = opt || {};
  const pickup = c.tipo === "pickup", mision = c.categoria === "misiones", pts = puntosDe(c);
  /* En «shots» no hay botón para no hacerlo (el reto ya es tomar); en las demás categorías el botón es «SHOT» */
  const conShot = c.categoria !== "shots";
  const completo = conAgua(c, c.variantes && c.variantes.length ? c.variantes[Math.floor(Math.random() * c.variantes.length)] : c.texto);
  const [titulo, siNo] = partirSiNo(completo);
  log(opt.log || "ruleta", c.id);
  const ov = document.createElement("div"); ov.className = "ov ov-mision"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  const col = colorDe(c.categoria); pintarReto(ov, col);
  const shot = conShot ? `<button class="btn rl-b2 rl-mepaso" data-r="mepaso">${S.sobrio ? "Agua" : "Shot"}</button>` : "";
  const otra = `<button class="btn rl-b2" data-r="otra">Girar otra vez</button>`;
  let centro, botones;
  if (pickup) {
    const linea = lineaNueva();
    centro = `<div class="rl-regla">Dile esto a la persona más guapa del antro</div>
      <div class="big rl-linea${tamTexto(linea)}" id="rlLinea">${esc(linea)}</div>
      <div class="rl-regla-chica">${S.sobrio ? "Te da su número: toda tu mesa brinda. Te rechaza: tú tomas agua." : "Te da su número: toda tu mesa toma. Te rechaza: tú tomas."}</div>`;
    botones = `<button class="btn rl-b" data-r="si">Me dio su número</button><div class="rl-sec"><button class="btn rl-b2" data-r="no">Me rechazó</button>
      <button class="btn rl-b2" data-r="linea" id="rlOtraLinea">Otra línea</button>${shot}</div>`;
  } else {
    centro = `<div class="big${tamTexto(titulo)}">${esc(titulo)}</div>${siNo ? `<div class="rl-si">${esc(siNo)}</div>` : ""}${c.segundos ? `<div class="cuenta" id="cta">${c.segundos}</div>` : ""}`;
    const prim = c.foto ? "Tomar foto" : mision ? "Misión cumplida" : "Hecho";
    botones = `<button class="btn rl-b" data-r="ok">${esc(prim)}</button><div class="rl-sec">${shot}${otra}</div>`;
  }
  ov.innerHTML = pantallaReto({ eti: etiDe(c, opt.fuente), col, centro, botones, ocultarBotones: !!c.segundos });
  tm.appendChild(ov); lock(true);
  let t = null;
  if (c.segundos) {
    let n = c.segundos; const el = ov.querySelector("#cta");
    tone(700, .1, "sine", .12);
    t = setInterval(() => {
      n--;
      if (n > 0) { el.textContent = n; vib(40); tone(700, .1, "sine", .12); }
      else { clearInterval(t); el.textContent = S.sobrio ? "Listo" : "Salud"; el.classList.add("fin"); vib(300); tone(1050, .3, "triangle", .14); ov.querySelector("#acc").hidden = false; }
    }, 1000);
  }
  let lineaUsada = false;
  const cerrar = () => { if (t) clearInterval(t); ov.remove(); lock(false); };
  ov.addEventListener("click", async e => {
    const b = e.target.closest("[data-r]"); if (!b) return; const r = b.dataset.r;
    if (r === "cerrar") { cerrar(); return; }
    if (r === "mepaso") {
      cerrar(); vib([60, 40, 60]);
      toast(S.sobrio ? "Trago de agua y seguimos." : "Salud. Te tocó shot.");
      log("me_paso", c.id); return;
    }
    if (r === "otra") { cerrar(); if (opt.otra) { setTimeout(opt.otra, 220); return; } if (!$("#rueda2")) go("ruleta"); setTimeout(girar, 220); return; }
    if (r === "linea") {
      if (lineaUsada) return; lineaUsada = true;
      const el = ov.querySelector("#rlLinea"), nueva = lineaNueva(); el.textContent = nueva; el.className = "big rl-linea" + tamTexto(nueva); el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap");
      b.disabled = true; b.textContent = "Ya usaste tu otra línea"; vib(15); return;
    }
    if (r === "si") { log("pickup", "si"); cobrarRuleta(c.id, pts, "Pickup line"); pantallaFinal(ov, S.sobrio ? "Toda la mesa brinda" : "Toda la mesa toma", "Te dio su número. Salud por eso.", true); return; }
    if (r === "no") { log("pickup", "no"); pantallaFinal(ov, S.sobrio ? "Te toca trago de agua" : "Te toca shot", "Te rechazó. A la próxima.", false); return; }
    if (r === "ok") {
      cerrar();
      if (c.foto) {
        const res = await fotoReto(titulo);
        if (res && (res.ok || res.soloCel)) cobrarRuleta(c.id, pts, res.ok ? "Foto en el mural" : "Foto del reto");
        return;
      }
      cobrarRuleta(c.id, pts, mision ? "Misión" : (opt.motivo || "Ruleta"));
    }
  });
}
/* ===== MESA VS MESA (mvm.js) ===== */
if (window.__mvmExt) { try { window.__mvmExt({ S, save, go, VIEWS, nav, cabecera, app, esc, toast, BASE, vib, tone, actx, lock, avisar, camara, pedirApodo, tm, reduce, celebrar, logoHTML }); } catch (e) { console.error(e); } }
};

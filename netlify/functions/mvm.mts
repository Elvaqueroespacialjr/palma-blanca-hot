// /api/mvm — MESA VS MESA: mesas, capitán, retos en vivo, votos, marcador,
// tragamonedas «Gana un shot» y avisos push.
//
// Todo vive en Netlify Blobs, separado por antro y por noche. La noche es fija:
// va de las 14:00 a las 14:00 del día siguiente (hora de México, UTC-6), así que
// todos los celulares caen en la misma noche sin ponerse de acuerdo.
//
// Los tiempos de cada reto los decide el SERVIDOR al lanzarlo; los celulares solo
// los siguen con la hora del servidor. Los resultados se calculan aquí al cerrar.
import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import webpush from "web-push";
import { json, CORS, sha256, huellaIP, excedeLimite, leerJSON, esStaff } from "../lib/muro.mts";

const store = () => getStore({ name: "mesa-vs-mesa", consistency: "strong" });
const DIA = 24 * 60 * 60 * 1000;
const PUNTOS = [10, 6, 3];
const MAX_MESA = 99;
/* Colores de mesa: solo de la paleta de Palma Blanca (los mismos que en public/mvm.js) */
const COLORES = ["#c9a46a", "#efe8d8", "#6B1E2E", "#1F4A38", "#1B3470", "#B8892B", "#b9b3a4", "#223765"];
const SLOT_ESPERA = 15 * 60 * 1000;
const SIMBOLOS = ["agave", "caballito", "limon", "sal", "botella", "estrella"];
const ALFA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/* ---------- Juegos: nombre y tiempos (ms) ---------- */
type Tipo = "tap" | "shake" | "categorias" | "creativa" | "selfie" | "mesero" | "outfit" | "cara" | "ppt" | "vaso";
const FOTO_VOTO = new Set(["creativa", "selfie", "outfit", "cara"]);
const JUEGOS: Record<Tipo, string> = {
  tap: "Tap battle", shake: "Shake battle", categorias: "Categorías", creativa: "Foto más creativa",
  selfie: "Selfie con desconocidos", mesero: "Foto con el mesero", outfit: "Outfit de la mesa",
  cara: "Cara de tequila", ppt: "Piedra, papel o tijera", vaso: "El vaso escondido",
};
// MVM_ESCALA solo se usa en pruebas para acelerar los juegos (en producción no se pone: vale 1)
const ESC = () => Math.min(1, Math.max(0.05, Number(Netlify.env.get("MVM_ESCALA")) || 1));
const PREVIA = 3500;          // 3-2-1 antes de empezar (no se acelera)
const GRACIA = 4000;          // tiempo para que lleguen los envíos tardíos

function tiempos(tipo: Tipo, t0: number) {
  const e = ESC(), q = (ms: number) => Math.round(ms * e);
  const PPT_RONDA = q(11000), PPT_ELEGIR = q(8000), VASO = { mostrar: q(2500), revolver: q(6000), elegir: q(10000) };
  const inicio = t0 + PREVIA;
  if (tipo === "tap" || tipo === "shake") return { inicio, fin: inicio + 10000, cierre: inicio + 10000 + GRACIA };
  if (tipo === "categorias") return { inicio, fin: inicio + q(60000), cierre: inicio + q(60000) + GRACIA };
  if (FOTO_VOTO.has(tipo)) { const fin = inicio + q(120000); return { inicio, fin, finVoto: fin + q(60000), cierre: fin + q(60000) + 1500 }; }
  if (tipo === "mesero") return { inicio, fin: inicio + q(120000), cierre: inicio + q(120000) + 1500 };
  if (tipo === "ppt") return { inicio, fin: inicio + 3 * PPT_RONDA, cierre: inicio + 3 * PPT_RONDA + 1500, ppt: { ronda: PPT_RONDA, elegir: PPT_ELEGIR } };
  const fin = inicio + VASO.mostrar + VASO.revolver + VASO.elegir;
  return { inicio, fin, cierre: fin + 1500, vasoT: VASO };
}

/* ---------- Utilidades ---------- */
const slug = (a: unknown) => String(a || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "general";
const limpiaDisp = (d: unknown) => String(d || "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
const limpiaTexto = (n: unknown, max: number) => String(n || "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const normaliza = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
const noche = (now: number) => Math.floor((now - 20 * 3600000) / DIA);  // 14:00 hora de México = 20:00 UTC
const rnd = (n: number) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const mezcla = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const k = rnd(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
const pidHash = async (pid: string) => (await sha256("pb-mvm:" + pid)).slice(0, 24);
const leer = async <T,>(k: string) => (await store().get(k, { type: "json" })) as T | null;
const escribir = (k: string, v: unknown) => store().setJSON(k, v);
const listar = async (pref: string) => (await store().list({ prefix: pref })).blobs.map(b => b.key);

type Mesa = { num: number; nombre: string; color: string; cap: string; capNick: string; ts: number };
type Reto = { id: string; tipo: Tipo; nombre: string; tema: string; t0: number; inicio: number; fin: number; finVoto?: number; cierre: number;
  ppt?: { ronda: number; elegir: number }; vasoT?: { mostrar: number; revolver: number; elegir: number };
  parejas?: number[][]; vaso?: { inicial: number; cambios: number[][] } };
type Estado = { reto: Reto | null; ultimo: string | null };
type Fila = { mesa: number; valor: number; pos: number; pts: number };
type Resultado = { id: string; tipo: Tipo; nombre: string; tema: string; ranking: Fila[]; toman: number[]; extra?: unknown; ts: number };

/* Contexto de la noche y del jugador */
async function ctx(antroDado: unknown, pidDado: unknown, now: number) {
  const antro = slug(antroDado), pid = limpiaDisp(pidDado);
  const P = `m/${antro}/${noche(now)}/`;
  const ph = pid.length >= 6 ? await pidHash(pid) : "";
  return { antro, P, ph };
}
const estadoDe = async (P: string) => (await leer<Estado>(P + "estado")) || { reto: null, ultimo: null };
async function mesasDe(P: string): Promise<Mesa[]> {
  const keys = (await listar(P + "mesa/")).filter(k => /mesa\/\d+$/.test(k));
  return (await Promise.all(keys.map(k => leer<Mesa>(k)))).filter(Boolean) as Mesa[];
}
async function miMesa(P: string, ph: string) {
  if (!ph) return null;
  const j = await leer<{ mesa: number; nick: string }>(P + "jug/" + ph);
  if (!j) return null;
  const m = await leer<Mesa>(P + "mesa/" + j.mesa);
  return m ? { mesa: m, nick: j.nick, cap: m.cap === ph } : null;
}

/* ---------- Resultados ---------- */
function rankear(valores: Map<number, { v: number; ts?: number }>, mesas: number[], asc = false): { ranking: Fila[]; toman: number[] } {
  const filas = [...valores.entries()].filter(([, x]) => x.v > 0)
    .sort((a, b) => asc ? a[1].v - b[1].v : (b[1].v - a[1].v) || ((a[1].ts || 0) - (b[1].ts || 0)));
  const ranking = filas.map(([mesa, x], i) => ({ mesa, valor: x.v, pos: i + 1, pts: PUNTOS[i] || 0 }));
  const ganan = new Set(ranking.filter(f => f.pts > 0).map(f => f.mesa));
  return { ranking, toman: mesas.filter(m => !ganan.has(m)) };
}
const pptGana = (a?: string, b?: string) => {
  if (a && !b) return 1; if (b && !a) return -1; if (!a || a === b) return 0;
  return (a === "piedra" && b === "tijera") || (a === "tijera" && b === "papel") || (a === "papel" && b === "piedra") ? 1 : -1;
};
const vasoFinal = (v: { inicial: number; cambios: number[][] }) => v.cambios.reduce((pos, [x, y]) => pos === x ? y : pos === y ? x : pos, v.inicial);

async function calcular(P: string, r: Reto): Promise<Resultado> {
  const R = P + "r/" + r.id + "/";
  const mesas = (await mesasDe(P)).map(m => m.num);
  const base = { id: r.id, tipo: r.tipo, nombre: r.nombre, tema: r.tema, ts: Date.now() };
  if (r.tipo === "tap" || r.tipo === "shake" || r.tipo === "categorias") {
    const keys = await listar(R + "s/");
    const envios = await Promise.all(keys.map(async k => ({ mesa: Number(k.split("/s/")[1].split("/")[0]), d: await leer<{ v?: number; lista?: string[] }>(k) })));
    const val = new Map<number, { v: number }>();
    if (r.tipo === "categorias") {
      const sets = new Map<number, Set<string>>();
      for (const e of envios) { const s = sets.get(e.mesa) || new Set(); (e.d?.lista || []).forEach(t => { const n = normaliza(t); if (n) s.add(n); }); sets.set(e.mesa, s); }
      sets.forEach((s, m) => val.set(m, { v: s.size }));
    } else for (const e of envios) val.set(e.mesa, { v: (val.get(e.mesa)?.v || 0) + Math.max(0, Number(e.d?.v) || 0) });
    return { ...base, ...rankear(val, mesas) };
  }
  if (FOTO_VOTO.has(r.tipo) || r.tipo === "mesero") {
    const fotos = await listar(R + "f/");
    const conFoto = await Promise.all(fotos.map(async k => ({ mesa: Number(k.split("/f/")[1]), ts: Number(((await store().getMetadata(k))?.metadata as any)?.ts) || 0 })));
    if (r.tipo === "mesero") {
      const val = new Map(conFoto.map(f => [f.mesa, { v: 1, ts: f.ts }]));
      return { ...base, ...rankear(val, mesas) };
    }
    const votos = await Promise.all((await listar(R + "v/")).map(k => leer<{ mesa: number; por: number }>(k)));
    const val = new Map<number, { v: number; ts: number }>(conFoto.map(f => [f.mesa, { v: 0, ts: f.ts }]));
    for (const v of votos) if (v && v.mesa !== v.por && val.has(v.por)) val.get(v.por)!.v++;
    // Una foto sin votos también participa: se ordena por votos y luego por quién la subió primero
    const filas = [...val.entries()].sort((a, b) => (b[1].v - a[1].v) || (a[1].ts - b[1].ts));
    const ranking = filas.map(([mesa, x], i) => ({ mesa, valor: x.v, pos: i + 1, pts: PUNTOS[i] || 0 }));
    const ganan = new Set(ranking.filter(f => f.pts > 0).map(f => f.mesa));
    return { ...base, ranking, toman: mesas.filter(m => !ganan.has(m)) };
  }
  if (r.tipo === "ppt") {
    const ranking: Fila[] = [], toman: number[] = [], duelos: unknown[] = [];
    for (const [a, b] of r.parejas || []) {
      const rondas: { a?: string; b?: string; g: number }[] = [];
      let ga = 0, gb = 0;
      for (let k = 0; k < 3 && ga < 2 && gb < 2; k++) {
        const ja = (await leer<{ j: string }>(R + `p/${a}/${k}`))?.j, jb = (await leer<{ j: string }>(R + `p/${b}/${k}`))?.j;
        const g = pptGana(ja, jb); if (g > 0) ga++; if (g < 0) gb++;
        rondas.push({ a: ja, b: jb, g });
      }
      duelos.push({ a, b, rondas, ga, gb });
      if (ga > gb) { ranking.push({ mesa: a, valor: ga, pos: 1, pts: 10 }); toman.push(b); }
      else if (gb > ga) { ranking.push({ mesa: b, valor: gb, pos: 1, pts: 10 }); toman.push(a); }
      else toman.push(a, b);
    }
    return { ...base, ranking, toman, extra: { duelos } };
  }
  // El vaso escondido: atinan los que eligieron el vaso donde quedó la pelotita
  const correcto = vasoFinal(r.vaso!);
  const elecciones = await Promise.all(mesas.map(async m => ({ m, v: (await leer<{ v: number }>(R + "c/" + m))?.v })));
  const ranking = elecciones.filter(e => e.v === correcto).map(e => ({ mesa: e.m, valor: 1, pos: 1, pts: 10 }));
  return { ...base, ranking, toman: elecciones.filter(e => e.v !== correcto).map(e => e.m), extra: { correcto } };
}

/* Marcador: suma de todos los resultados de la noche (se rehace al cerrar cada reto) */
async function rehacerMarcador(P: string) {
  const mesas = await mesasDe(P);
  const pts = new Map<number, number>(mesas.map(m => [m.num, 0]));
  const res = await Promise.all((await listar(P + "res/")).map(k => leer<Resultado>(k)));
  for (const r of res) for (const f of r?.ranking || []) pts.set(f.mesa, (pts.get(f.mesa) || 0) + f.pts);
  const ajustes = (await leer<Record<string, number>>(P + "ajustes")) || {};
  for (const [m, a] of Object.entries(ajustes)) pts.set(Number(m), (pts.get(Number(m)) || 0) + a);
  const lista = mesas.map(m => ({ num: m.num, nombre: m.nombre, color: m.color, pts: pts.get(m.num) || 0 }))
    .sort((a, b) => b.pts - a.pts || a.num - b.num).map((m, i) => ({ ...m, pos: i + 1 }));
  await escribir(P + "marcador", { mesas: lista, ts: Date.now() });
  return lista;
}

/* Si el reto activo ya terminó, se calcula su resultado una sola vez */
async function cerrarSiToca(P: string, est: Estado, now: number) {
  const r = est.reto;
  if (!r || now < r.cierre) return est;
  if (!(await leer(P + "res/" + r.id))) {
    await escribir(P + "res/" + r.id, await calcular(P, r));
    await rehacerMarcador(P);
  }
  const nuevo = { reto: null, ultimo: r.id };
  const actual = await estadoDe(P);
  if (actual.reto?.id === r.id) await escribir(P + "estado", nuevo);
  return nuevo;
}

/* ---------- Avisos push ---------- */
function pushListo() {
  const pub = Netlify.env.get("VAPID_PUBLIC_KEY") || "", priv = Netlify.env.get("VAPID_PRIVATE_KEY") || "";
  if (!pub || !priv) return false;
  webpush.setVapidDetails("https://tequilapalmablanca.com", pub, priv);
  return true;
}
async function avisarATodos(antro: string, titulo: string, cuerpo: string) {
  if (!pushListo()) return 0;
  const keys = await listar(`push/${antro}/`);
  let ok = 0;
  await Promise.all(keys.map(async k => {
    const d = await leer<{ sub: webpush.PushSubscription; ts: number }>(k);
    if (!d || Date.now() - d.ts > DIA) { await store().delete(k); return; }
    try { await webpush.sendNotification(d.sub, JSON.stringify({ titulo, cuerpo, antro }), { TTL: 120, urgency: "high" }); ok++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await store().delete(k); }
  }));
  return ok;
}

/* ---------- Respuesta del estado (lo que ve cada celular) ---------- */
async function vista(P: string, ph: string, now: number) {
  let est = await estadoDe(P);
  est = await cerrarSiToca(P, est, now);
  const yo = await miMesa(P, ph);
  const marcador = ((await leer<{ mesas: unknown[] }>(P + "marcador"))?.mesas) || [];
  const r = est.reto;
  let reto: any = null;
  if (r) {
    const R = P + "r/" + r.id + "/";
    reto = { ...r };
    if (FOTO_VOTO.has(r.tipo) || r.tipo === "mesero") {
      reto.fotos = (await listar(R + "f/")).map(k => Number(k.split("/f/")[1])).sort((a, b) => a - b);
      if (ph) reto.miVoto = (await leer<{ por: number }>(R + "v/" + ph))?.por ?? null;
    }
    if (r.tipo === "categorias" && yo) {
      const keys = await listar(R + `s/${yo.mesa.num}/`);
      const set = new Set<string>(), mostrar: string[] = [];
      for (const k of keys) for (const t of (await leer<{ lista: string[] }>(k))?.lista || []) { const n = normaliza(t); if (n && !set.has(n)) { set.add(n); mostrar.push(t); } }
      reto.respuestasMesa = mostrar;
    }
    if (r.tipo === "ppt" && yo) {
      const par = (r.parejas || []).find(p => p.includes(yo.mesa.num));
      if (par) {
        const rival = par[0] === yo.mesa.num ? par[1] : par[0];
        const rondas = [];
        for (let k = 0; k < 3; k++) {
          const cerrada = now >= r.inicio + k * r.ppt!.ronda + r.ppt!.elegir;
          const mia = (await leer<{ j: string }>(R + `p/${yo.mesa.num}/${k}`))?.j;
          const suya = cerrada ? (await leer<{ j: string }>(R + `p/${rival}/${k}`))?.j : undefined;
          rondas.push({ mia: mia || null, suya: cerrada ? (suya || null) : undefined, cerrada, g: cerrada ? pptGana(mia, suya) : null });
        }
        reto.duelo = { rival, rondas };
      } else reto.duelo = { rival: null };
    }
    if (r.tipo === "vaso" && yo) reto.miVaso = (await leer<{ v: number }>(R + "c/" + yo.mesa.num))?.v ?? null;
  }
  const ultimo = est.ultimo ? await leer<Resultado>(P + "res/" + est.ultimo) : null;
  return {
    now, reto, ultimo, marcador,
    yo: yo ? { mesa: yo.mesa, nick: yo.nick, capitan: yo.cap } : null,
  };
}

/* ---------- Manejo de las peticiones ---------- */
export default async (req: Request, context: Context) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url), a = url.searchParams.get("a") || "estado", now = Date.now();
  const s = store();

  /* Foto de un reto (la ven todos para votar) */
  if (req.method === "GET" && a === "img") {
    const { P } = await ctx(url.searchParams.get("antro"), "", now);
    const k = P + "r/" + limpiaDisp(url.searchParams.get("reto")) + "/f/" + (Number(url.searchParams.get("mesa")) || 0);
    const b = await s.get(k, { type: "arrayBuffer" });
    if (!b) return new Response("No existe", { status: 404, headers: CORS });
    return new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400, immutable", ...CORS } });
  }
  if (req.method === "GET" && a === "vapid") return json({ key: Netlify.env.get("VAPID_PUBLIC_KEY") || "" });
  if (req.method === "GET" && a === "staff") return json({ staff: esStaff(req) });
  if (req.method === "GET" && a === "codigo") {
    const c = (url.searchParams.get("c") || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
    const d = await leer<{ canjeado: boolean; canjeadoTs?: number }>("cod/" + c);
    return json(d ? { valido: true, canjeado: !!d.canjeado, canjeadoTs: d.canjeadoTs || null } : { valido: false });
  }
  if (req.method === "GET") {
    const { P, ph } = await ctx(url.searchParams.get("antro"), url.searchParams.get("yo"), now);
    return json(await vista(P, ph, now));
  }
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  /* Foto (binaria): solo el capitán, dentro del tiempo del reto */
  if (a === "foto") {
    const { P, ph } = await ctx(url.searchParams.get("antro"), req.headers.get("x-jugador"), now);
    const est = await estadoDe(P), r = est.reto, yo = await miMesa(P, ph);
    if (!r || !(FOTO_VOTO.has(r.tipo) || r.tipo === "mesero")) return json({ error: "No hay reto de foto." }, 409);
    if (!yo?.cap) return json({ error: "Solo el capitán sube la foto." }, 403);
    if (now < r.inicio || now > r.fin + 3000) return json({ error: "Se acabó el tiempo." }, 409);
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > 2_000_000) return json({ error: "La foto pesa demasiado." }, 413);
    const h = new Uint8Array(buf, 0, 3); if (h[0] !== 0xff || h[1] !== 0xd8 || h[2] !== 0xff) return json({ error: "Solo fotos JPG." }, 415);
    const k = P + "r/" + r.id + "/f/" + yo.mesa.num;
    if (r.tipo === "mesero" && await s.getMetadata(k)) return json({ ok: true, ya: true });   // cuenta la primera
    await s.set(k, buf, { metadata: { ts: now, nick: yo.nick } });
    return json({ ok: true });
  }

  let body: any = {};
  try { body = await leerJSON(req, 6000); } catch { return json({ error: "Datos inválidos." }, 400); }
  const { antro, P, ph } = await ctx(body.antro, body.jugador, now);

  /* ---------- Staff (PIN) ---------- */
  if (a === "lanzar" || a === "cancelar" || a === "canjear" || a === "ajustar") {
    if (!esStaff(req)) return json({ error: "PIN incorrecto." }, 403);
    if (a === "canjear") {
      const c = String(body.codigo || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
      const d = await leer<any>("cod/" + c);
      if (!d) return json({ error: "Código no válido." }, 404);
      if (d.canjeado) return json({ error: "Ese código ya se canjeó.", canjeadoTs: d.canjeadoTs }, 409);
      await escribir("cod/" + c, { ...d, canjeado: true, canjeadoTs: now });
      return json({ ok: true, nick: d.nick, mesa: d.mesa });
    }
    if (a === "ajustar") {
      const m = Number(body.mesa), d = Math.round(Number(body.puntos));
      if (!(m > 0) || !Number.isFinite(d) || Math.abs(d) > 100) return json({ error: "Datos inválidos." }, 400);
      const aj = (await leer<Record<string, number>>(P + "ajustes")) || {}; aj[m] = (aj[m] || 0) + d;
      await escribir(P + "ajustes", aj);
      return json({ ok: true, marcador: await rehacerMarcador(P) });
    }
    let est = await cerrarSiToca(P, await estadoDe(P), now);
    if (a === "cancelar") { await escribir(P + "estado", { reto: null, ultimo: est.ultimo }); return json({ ok: true }); }
    if (est.reto) return json({ error: "Ya hay un reto en curso." }, 409);
    const tipo = String(body.tipo) as Tipo;
    if (!JUEGOS[tipo]) return json({ error: "Juego no válido." }, 400);
    const t0 = now, id = now.toString(36) + rnd(1e6).toString(36);
    const r: Reto = { id, tipo, nombre: JUEGOS[tipo], tema: limpiaTexto(body.tema, 60), t0, ...tiempos(tipo, t0) };
    if (tipo === "ppt") {
      const nums = mezcla((await mesasDe(P)).map(m => m.num));
      r.parejas = []; for (let i = 0; i + 1 < nums.length; i += 2) r.parejas.push([nums[i], nums[i + 1]]);
      if (r.parejas.length === 0) return json({ error: "Se necesitan al menos 2 mesas." }, 409);
    }
    if (tipo === "vaso") { const cambios = []; for (let i = 0; i < 10; i++) { const x = rnd(3); let y = rnd(3); while (y === x) y = rnd(3); cambios.push([x, y]); } r.vaso = { inicial: rnd(3), cambios }; }
    await escribir(P + "estado", { reto: r, ultimo: est.ultimo });
    context.waitUntil(avisarATodos(antro, "Mesa vs Mesa: " + r.nombre, r.tema ? r.tema : "¡Nuevo reto! Abre la app."));
    return json({ ok: true, reto: r });
  }

  if (!ph) return json({ error: "Falta tu celular." }, 400);
  if (await excedeLimite("mvm/" + ph, 400, 600000) || await excedeLimite("mvm-ip/" + (await huellaIP(context.ip)), 6000, 600000)) {
    return json({ error: "Demasiados envíos. Espera un momento." }, 429);
  }

  /* Entrar a una mesa: el primero en llegar es el capitán */
  if (a === "entrar") {
    const num = Math.floor(Number(body.mesa)), nick = limpiaTexto(body.nick, 15);
    if (!(num >= 1 && num <= MAX_MESA) || !nick) return json({ error: "Datos inválidos." }, 400);
    const antes = await leer<{ mesa: number }>(P + "jug/" + ph);
    if (antes && antes.mesa !== num) {
      await s.delete(P + `miembro/${antes.mesa}/${ph}`);
      const vieja = await leer<Mesa>(P + "mesa/" + antes.mesa);
      if (vieja?.cap === ph) {   // el capitán se fue: pasa al siguiente que siga en la mesa
        const otros = await listar(P + `miembro/${antes.mesa}/`);
        if (otros.length) { const sig = otros[0].split("/").pop()!; const j = await leer<{ nick: string }>(P + "jug/" + sig); await escribir(P + "mesa/" + antes.mesa, { ...vieja, cap: sig, capNick: j?.nick || "" }); }
      }
    }
    await escribir(P + "jug/" + ph, { mesa: num, nick, ts: now });
    await escribir(P + `miembro/${num}/${ph}`, { nick, ts: now });
    let m = await leer<Mesa>(P + "mesa/" + num);
    if (!m) { m = { num, nombre: "Mesa " + num, color: COLORES[(num - 1) % COLORES.length], cap: ph, capNick: nick, ts: now }; await escribir(P + "mesa/" + num, m); await rehacerMarcador(P); }
    return json(await vista(P, ph, now));
  }

  const yo = await miMesa(P, ph);
  if (!yo) return json({ error: "Primero entra a tu mesa." }, 409);

  /* Capitán: nombre, color y pasar el rol */
  if (a === "mesa") {
    if (!yo.cap) return json({ error: "Solo el capitán puede cambiar la mesa." }, 403);
    const m = { ...yo.mesa };
    if (body.nombre !== undefined) m.nombre = limpiaTexto(body.nombre, 20) || m.nombre;
    if (body.color !== undefined && COLORES.includes(body.color)) m.color = body.color;
    if (body.capitan) {
      const sig = String(body.capitan).replace(/[^a-f0-9]/g, "").slice(0, 24);
      const j = await leer<{ mesa: number; nick: string }>(P + "jug/" + sig);
      if (!j || j.mesa !== m.num) return json({ error: "Esa persona no está en tu mesa." }, 400);
      m.cap = sig; m.capNick = j.nick;
    }
    await escribir(P + "mesa/" + m.num, m);
    await rehacerMarcador(P);
    return json(await vista(P, ph, now));
  }
  if (a === "miembros") {
    const keys = await listar(P + `miembro/${yo.mesa.num}/`);
    const lista = await Promise.all(keys.map(async k => ({ id: k.split("/").pop()!, nick: (await leer<{ nick: string }>(k))?.nick || "" })));
    return json({ miembros: lista, capitan: yo.mesa.cap });
  }

  /* Tragamonedas: el servidor decide (1 en 500) y limita a 1 tirada cada 15 min por persona */
  if (a === "slot") {
    const k = "slot/" + ph, prev = await leer<{ ts: number }>(k);
    if (prev && now - prev.ts < SLOT_ESPERA) return json({ error: "Todavía no.", proxima: prev.ts + SLOT_ESPERA, now }, 429);
    await escribir(k, { ts: now });
    const prob = Math.min(1, Math.max(0, Number(Netlify.env.get("SLOT_PROB")) || 1 / 500));
    const a32 = new Uint32Array(1); crypto.getRandomValues(a32);
    const gano = a32[0] / 4294967296 < prob;
    let simbolos: string[], codigo: string | null = null;
    if (gano) {
      const s1 = SIMBOLOS[rnd(SIMBOLOS.length)]; simbolos = [s1, s1, s1];
      do { codigo = "PB-" + Array.from({ length: 6 }, () => ALFA[rnd(ALFA.length)]).join(""); } while (await leer("cod/" + codigo));
      await escribir("cod/" + codigo, { nick: yo.nick, mesa: yo.mesa.num, antro, ts: now, canjeado: false });
    } else {
      // Pierde: 3 diferentes, o 2 iguales para que se sienta «casi»
      const pool = mezcla([...SIMBOLOS]);
      simbolos = rnd(100) < 35 ? mezcla([pool[0], pool[0], pool[1]]) : [pool[0], pool[1], pool[2]];
    }
    return json({ gano, simbolos, codigo, proxima: now + SLOT_ESPERA, now });
  }

  /* Avisos push: guardar la suscripción del celular */
  if (a === "push") {
    const sub = body.sub;
    if (!sub || typeof sub.endpoint !== "string" || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return json({ error: "Suscripción inválida." }, 400);
    await escribir(`push/${antro}/${ph}`, { sub: { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } }, ts: now });
    return json({ ok: true, activo: pushListo() });
  }

  /* ---------- Jugadas del reto activo ---------- */
  const est = await estadoDe(P), r = est.reto;
  if (!r || String(body.reto) !== r.id) return json({ error: "Ese reto ya terminó." }, 409);
  const R = P + "r/" + r.id + "/";

  if (a === "valor") {           // tap o shake: lo que juntó esta persona
    if (r.tipo !== "tap" && r.tipo !== "shake") return json({ error: "No aplica." }, 400);
    if (now < r.inicio || now > r.cierre) return json({ error: "Fuera de tiempo." }, 409);
    const max = r.tipo === "tap" ? 200 : 5000;
    await escribir(R + `s/${yo.mesa.num}/${ph}`, { v: Math.min(max, Math.max(0, Math.round(Number(body.v) || 0))) });
    return json({ ok: true });
  }
  if (a === "respuestas") {      // categorías: la lista de esta persona
    if (r.tipo !== "categorias") return json({ error: "No aplica." }, 400);
    if (now < r.inicio || now > r.fin + 3000) return json({ error: "Se acabó el tiempo." }, 409);
    const lista = (Array.isArray(body.lista) ? body.lista : []).map((t: unknown) => limpiaTexto(t, 40)).filter(Boolean).slice(0, 60);
    await escribir(R + `s/${yo.mesa.num}/${ph}`, { lista });
    return json({ ok: true });
  }
  if (a === "voto") {
    if (!FOTO_VOTO.has(r.tipo)) return json({ error: "No aplica." }, 400);
    if (now < r.fin || now > (r.finVoto || 0) + 2000) return json({ error: "No es momento de votar." }, 409);
    const por = Math.floor(Number(body.por));
    if (por === yo.mesa.num) return json({ error: "No puedes votar por tu mesa." }, 400);
    if (!(await s.getMetadata(R + "f/" + por))) return json({ error: "Esa mesa no subió foto." }, 400);
    if (await leer(R + "v/" + ph)) return json({ error: "Ya votaste." }, 409);
    await escribir(R + "v/" + ph, { mesa: yo.mesa.num, por });
    return json({ ok: true });
  }
  if (a === "ppt") {
    if (r.tipo !== "ppt") return json({ error: "No aplica." }, 400);
    if (!yo.cap) return json({ error: "Solo el capitán elige." }, 403);
    const k = Math.floor((now - r.inicio) / r.ppt!.ronda), dentro = now - r.inicio - k * r.ppt!.ronda;
    if (k < 0 || k > 2 || dentro > r.ppt!.elegir + 600) return json({ error: "Espera la siguiente ronda." }, 409);
    const j = String(body.jugada);
    if (!["piedra", "papel", "tijera"].includes(j)) return json({ error: "Jugada inválida." }, 400);
    await escribir(R + `p/${yo.mesa.num}/${k}`, { j });
    return json({ ok: true, ronda: k });
  }
  if (a === "vaso") {
    if (r.tipo !== "vaso") return json({ error: "No aplica." }, 400);
    if (!yo.cap) return json({ error: "Solo el capitán elige." }, 403);
    const desde = r.inicio + r.vasoT!.mostrar + r.vasoT!.revolver;
    if (now < desde - 300 || now > r.fin + 600) return json({ error: "No es momento de elegir." }, 409);
    const v = Math.floor(Number(body.v));
    if (!(v >= 0 && v <= 2)) return json({ error: "Vaso inválido." }, 400);
    await escribir(R + "c/" + yo.mesa.num, { v });
    return json({ ok: true });
  }
  return json({ error: "Acción desconocida." }, 400);
};

export const config: Config = {
  path: "/api/mvm",
  method: ["GET", "POST", "OPTIONS"],
};

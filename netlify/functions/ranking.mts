// /api/ranking — ranking de la noche por persona.
//   GET  ?yo=<dispositivo>  → lista ordenada por puntos (y marca cuál eres tú)
//   POST {dispositivo, nick, puntos} → guarda tus puntos de la noche
// Igual que el muro: un solo ranking para todo el sitio. Cada persona se borra
// 12 horas después de su primer punto de la noche.
import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { json, CORS, sha256, huellaIP, excedeLimite, leerJSON } from "../lib/muro.mts";

const NOCHE = 12 * 60 * 60 * 1000;
const PREFIX = "r/";
const MAX_PUNTOS = 5000;   // nadie llega a tanto en una noche normal
const MAX_LISTA = 100;
const ranking = () => getStore({ name: "ranking", consistency: "strong" });
const limpiaDisp = (d: unknown) => String(d || "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
const limpiaNick = (n: unknown) => String(n || "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 15);

type Fila = { nick: string; puntos: number; inicio: number; ts: number };

export default async (req: Request, context: Context) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const s = ranking();
  const now = Date.now();

  if (req.method === "GET") {
    const yo = limpiaDisp(new URL(req.url).searchParams.get("yo"));
    const llaveYo = yo ? PREFIX + (await sha256("pb-rk:" + yo)).slice(0, 32) : "";
    const { blobs } = await s.list({ prefix: PREFIX });
    const filas = await Promise.all(blobs.map(async (b) => ({ key: b.key, f: (await s.get(b.key, { type: "json" })) as Fila | null })));
    const vencidas = filas.filter((x) => !x.f || now - x.f.inicio >= NOCHE).map((x) => x.key);
    if (vencidas.length) context.waitUntil(Promise.all(vencidas.map((k) => s.delete(k))));
    const vivas = filas.filter((x) => x.f && now - x.f.inicio < NOCHE && x.f.puntos > 0)
      .sort((a, b) => b.f!.puntos - a.f!.puntos || a.f!.ts - b.f!.ts);
    const lista = vivas.map((x, i) => ({ pos: i + 1, nick: x.f!.nick, puntos: x.f!.puntos, tu: x.key === llaveYo }));
    const tuyo = lista.find((x) => x.tu) || null;
    return json({ ranking: lista.slice(0, MAX_LISTA), tu: tuyo, total: lista.length, now });
  }

  if (req.method === "POST") {
    let body: any = {};
    try { body = await leerJSON(req, 2000); } catch { return json({ error: "Datos inválidos." }, 400); }
    const disp = limpiaDisp(body.dispositivo), nick = limpiaNick(body.nick);
    const puntos = Math.floor(Number(body.puntos));
    if (disp.length < 6 || !nick || !Number.isFinite(puntos) || puntos < 0 || puntos > MAX_PUNTOS) return json({ error: "Datos inválidos." }, 400);
    // Límite contra abusos: 60 envíos cada 10 min por cel y 600 por red (el Wi-Fi del lugar es compartido).
    if (await excedeLimite("rk-disp/" + disp, 60, 600000) || await excedeLimite("rk-ip/" + (await huellaIP(context.ip)), 600, 600000)) {
      return json({ error: "Demasiados envíos. Espera un momento." }, 429);
    }
    // La llave es un hash del dispositivo: el ranking nunca muestra ni guarda el dispositivo tal cual.
    const key = PREFIX + (await sha256("pb-rk:" + disp)).slice(0, 32);
    const previa = (await s.get(key, { type: "json" })) as Fila | null;
    const inicio = previa && now - previa.inicio < NOCHE ? previa.inicio : now;
    await s.setJSON(key, { nick, puntos, inicio, ts: now } satisfies Fila);
    return json({ ok: true, inicio });
  }

  return json({ error: "Método no permitido." }, 405);
};

export const config: Config = {
  path: "/api/ranking",
  method: ["GET", "POST", "OPTIONS"],
};

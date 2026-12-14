// Pruebas del servidor de Mesa vs Mesa (/api/mvm).
// Uso: con el servidor local corriendo (netlify dev, STAFF_PIN y MVM_ESCALA=0.3):
//   node pruebas/mvm-servidor.mjs [http://localhost:8890] [PIN]
// Simula 4 mesas con 3 personas cada una y juega los 10 juegos.
const BASE = (process.argv[2] || "http://localhost:8890") + "/api/mvm";
const PIN = process.argv[3] || "prueba-local-123";
const ANTRO = "prueba-" + Date.now().toString(36);
let ok = 0, mal = 0;
const check = (cond, txt) => { if (cond) { ok++; console.log("  ✓ " + txt); } else { mal++; console.log("  ✗ " + txt); } };
const dormir = ms => new Promise(r => setTimeout(r, ms));
async function post(a, jugador, body = {}, headers = {}) {
  const r = await fetch(`${BASE}?a=${a}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ antro: ANTRO, jugador, ...body }) });
  return { status: r.status, d: await r.json().catch(() => ({})) };
}
const estado = async jugador => (await (await fetch(`${BASE}?antro=${ANTRO}&yo=${jugador}`)).json());
const staff = (a, body) => post(a, "staff000", body, { "x-staff-pin": PIN });
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);
const foto = (jugador) => fetch(`${BASE}?a=foto&antro=${ANTRO}`, { method: "POST", headers: { "content-type": "image/jpeg", "x-jugador": jugador }, body: JPG }).then(async r => ({ status: r.status, d: await r.json().catch(() => ({})) }));
const esperarHasta = async t => { const s = await estado("j11aaaa"); const w = t - s.now; if (w > 0) await dormir(w + 150); };
async function lanzar(tipo, tema = "") { const r = await staff("lanzar", { tipo, tema }); if (r.status !== 200) throw new Error("lanzar " + tipo + ": " + JSON.stringify(r.d)); return r.d.reto; }
async function cerrar(r) { await esperarHasta(r.cierre); return (await estado("j11aaaa")).ultimo; }

// 4 mesas × 3 personas: j<mesa><n>aaaa
const J = {}; for (let m = 1; m <= 4; m++) J[m] = [1, 2, 3].map(n => `j${m}${n}aaaa`);
const capi = m => J[m][0];

console.log(`Antro de prueba: ${ANTRO}\n\n1. Mesas y capitán`);
for (let m = 1; m <= 4; m++) for (const j of J[m]) await post("entrar", j, { mesa: m, nick: "P" + j.slice(1, 3) });
let s = await estado(capi(1));
check(s.yo && s.yo.capitan === true, "El primero en entrar a la mesa 1 es capitán");
check((await estado(J[1][1])).yo.capitan === false, "El segundo de la mesa 1 no es capitán");
check(s.marcador.length === 4, "El marcador tiene las 4 mesas");
check((await post("mesa", J[1][1], { nombre: "Hackers" })).status === 403, "Solo el capitán cambia el nombre de la mesa");
check((await post("mesa", capi(1), { nombre: "Los Reyes", color: "#1F4A38" })).d.yo.mesa.nombre === "Los Reyes", "El capitán cambia nombre y color");
check((await post("entrar", "j99zzzz", { mesa: 0, nick: "x" })).status === 400, "Mesa 0 no es válida");

console.log("\n2. Staff");
check((await post("lanzar", "staff000", { tipo: "tap" }, { "x-staff-pin": "mal-pin-123" })).status === 403, "Un PIN incorrecto no lanza retos");
check((await staff("lanzar", { tipo: "inventado" })).status === 400, "Un juego que no existe no se lanza");

console.log("\n3. Tap battle");
let r = await lanzar("tap");
check((await staff("lanzar", { tipo: "shake" })).status === 409, "No se puede lanzar otro reto con uno en curso");
check((await post("valor", capi(1), { reto: r.id, v: 50 })).status === 409, "Antes de empezar no cuenta el tap");
await esperarHasta(r.inicio);
await post("valor", capi(1), { reto: r.id, v: 99999 }); await post("valor", J[1][1], { reto: r.id, v: 30 });
await post("valor", capi(2), { reto: r.id, v: 120 }); await post("valor", capi(3), { reto: r.id, v: 60 });
let u = await cerrar(r);
const f1 = u.ranking.find(x => x.mesa === 1);
check(f1 && f1.valor === 230, "Se suman los toques de la mesa y 99999 se recorta a 200 (200 + 30)");
check(u.ranking[0].mesa === 1 && u.ranking[0].pts === 10 && u.ranking[1].pts === 6 && u.ranking[2].pts === 3, "Puntos 10 / 6 / 3");
check(u.toman.includes(4), "La mesa que no jugó toma");

console.log("\n4. Shake battle");
r = await lanzar("shake"); await esperarHasta(r.inicio);
await post("valor", capi(4), { reto: r.id, v: 9000 }); await post("valor", capi(2), { reto: r.id, v: 100 });
u = await cerrar(r);
check(u.ranking[0].mesa === 4 && u.ranking[0].valor === 5000, "Shake: gana la mesa 4 y el tope es 5000");

console.log("\n5. Categorías");
r = await lanzar("categorias", "Marcas de tequila"); await esperarHasta(r.inicio);
await post("respuestas", capi(1), { reto: r.id, lista: ["Palma Blanca", "Don Julio", "palma blanca"] });
await post("respuestas", J[1][1], { reto: r.id, lista: ["Don julio", "Herradura"] });
await post("respuestas", capi(2), { reto: r.id, lista: ["Patrón"] });
s = await estado(J[1][2]);
check(s.reto.respuestasMesa.length === 3, "La mesa ve sus respuestas sin duplicados (3)");
u = await cerrar(r);
check(u.ranking[0].mesa === 1 && u.ranking[0].valor === 3, "Gana la mesa con más respuestas distintas, sin contar acentos ni mayúsculas");

console.log("\n6. Foto más creativa y votos");
r = await lanzar("creativa", "Portada de disco"); await esperarHasta(r.inicio);
check((await foto(J[1][1])).status === 403, "Solo el capitán sube la foto");
for (const m of [1, 2, 3]) await foto(capi(m));
check((await estado(capi(4))).reto.fotos.length === 3, "Se ven las 3 fotos subidas");
check((await post("voto", J[4][1], { reto: r.id, por: 1 })).status === 409, "No se vota antes de tiempo");
await esperarHasta(r.fin);
check((await post("voto", J[1][1], { reto: r.id, por: 1 })).status === 400, "No puedes votar por tu mesa");
check((await post("voto", J[1][1], { reto: r.id, por: 4 })).status === 400, "No puedes votar por una mesa sin foto");
for (const j of [J[1][1], J[3][1], J[4][0], J[4][1]]) await post("voto", j, { reto: r.id, por: 2 });
await post("voto", J[2][1], { reto: r.id, por: 3 });
check((await post("voto", J[4][0], { reto: r.id, por: 3 })).status === 409, "Un voto por persona");
u = await cerrar(r);
check(u.ranking[0].mesa === 2 && u.ranking[0].valor === 4, "Gana la foto con más votos");
check(u.ranking.length === 3 && u.toman.includes(4), "Las fotos sin votos participan; la mesa sin foto toma");
const img = await fetch(`${BASE}?a=img&antro=${ANTRO}&reto=${r.id}&mesa=2`);
check(img.status === 200 && img.headers.get("content-type") === "image/jpeg", "La foto se puede ver para votar");

console.log("\n7. Foto con el mesero");
r = await lanzar("mesero"); await esperarHasta(r.inicio);
await foto(capi(3)); await dormir(80); await foto(capi(1));
check((await foto(capi(3))).d.ya === true, "La segunda foto de la misma mesa no cuenta");
u = await cerrar(r);
check(u.ranking[0].mesa === 3 && u.ranking[1].mesa === 1, "Gana por orden de llegada");

console.log("\n8. Piedra, papel o tijera");
r = await lanzar("ppt"); await esperarHasta(r.inicio);
check(r.parejas.length === 2, "Las 4 mesas quedan en 2 duelos");
const [a, b] = r.parejas[0];
check((await post("ppt", J[a][1], { reto: r.id, jugada: "piedra" })).status === 403, "Solo el capitán elige");
check((await post("ppt", capi(a), { reto: r.id, jugada: "lanzallamas" })).status === 400, "Una jugada inválida no cuenta");
for (let k = 0; k < 2; k++) {
  await post("ppt", capi(a), { reto: r.id, jugada: "piedra" }); await post("ppt", capi(b), { reto: r.id, jugada: "tijera" });
  await esperarHasta(r.inicio + (k + 1) * r.ppt.ronda);
}
u = await cerrar(r);
check(u.ranking.some(x => x.mesa === a && x.pts === 10) && u.toman.includes(b), "Quien gana 2 rondas gana el duelo (10 pts) y el rival toma");
const [c, d] = r.parejas[1];
check(u.toman.includes(c) && u.toman.includes(d), "Si nadie elige, el duelo empata y toman los dos");

console.log("\n9. El vaso escondido");
r = await lanzar("vaso"); await esperarHasta(r.inicio);
const correcto = r.vaso.cambios.reduce((p, [x, y]) => p === x ? y : p === y ? x : p, r.vaso.inicial);
check((await post("vaso", capi(1), { reto: r.id, v: correcto })).status === 409, "No se elige mientras se revuelven los vasos");
await esperarHasta(r.inicio + r.vasoT.mostrar + r.vasoT.revolver);
await post("vaso", capi(1), { reto: r.id, v: correcto }); await post("vaso", capi(2), { reto: r.id, v: correcto });
await post("vaso", capi(3), { reto: r.id, v: (correcto + 1) % 3 });
u = await cerrar(r);
check(u.ranking.length === 2 && u.ranking.every(x => x.pts === 10), "Todas las mesas que atinan ganan 10");
check(u.toman.includes(3) && u.toman.includes(4), "Las que fallan o no eligen toman");

console.log("\n10. Selfie, outfit y cara de tequila (se lanzan y cancelan)");
for (const t of ["selfie", "outfit", "cara"]) { const x = await lanzar(t); check(!!x.finVoto, `${t} tiene tiempo de votación`); await staff("cancelar"); }

console.log("\n11. Marcador y ajustes");
const antes = (await estado(capi(1))).marcador.find(x => x.num === 1).pts;
await staff("ajustar", { mesa: 1, puntos: 5 });
check((await estado(capi(1))).marcador.find(x => x.num === 1).pts === antes + 5, "El staff ajusta puntos");
check((await staff("ajustar", { mesa: 1, puntos: 500 })).status === 400, "No se ajustan más de 100 puntos de golpe");

console.log("\n12. Capitán al cambiar de mesa");
await post("entrar", capi(2), { mesa: 3, nick: "P21" });
const m2 = (await estado(J[2][1])).yo;
check(m2.capitan === true || (await estado(J[2][2])).yo.capitan === true, "El capitán pasa a otro de la mesa cuando se va");

console.log("\n13. Gana un shot");
let premio = null, vueltas = 0;
for (const j of [...J[1], ...J[3], ...J[4]]) { const x = await post("slot", j); vueltas++; if (x.d.gano && !premio) premio = x.d; }
check((await post("slot", capi(1))).status === 429, "Una tirada cada 15 minutos");
if (premio) {
  check(/^PB-[A-HJ-NP-Z2-9]{6}$/.test(premio.codigo) && new Set(premio.simbolos).size === 1, "Al ganar: 3 símbolos iguales y código PB-XXXXXX");
  check((await staff("canjear", { codigo: premio.codigo })).status === 200, "El staff canjea el código");
  check((await staff("canjear", { codigo: premio.codigo })).status === 409, "El código solo se usa una vez");
} else console.log(`  · Nadie ganó en ${vueltas} tiradas (con SLOT_PROB=0.4 casi nunca pasa); no se probó el canje`);

console.log(`\n${mal ? "FALLARON " + mal : "TODO BIEN"}: ${ok} de ${ok + mal} pruebas`);
process.exit(mal ? 1 : 0);

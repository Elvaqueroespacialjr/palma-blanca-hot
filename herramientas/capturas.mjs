/* Capturas de todas las pantallas en tamaño celular (390x844), para comparar antes y después.
   Uso: node herramientas/capturas.mjs <carpeta-de-salida> [url-base]
   Necesita el servidor local corriendo (netlify dev en el puerto 8890) y Google Chrome. */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] || "capturas";
const BASE = (process.argv[3] || "http://localhost:8890").replace(/\/$/, "");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
mkdirSync(OUT, { recursive: true });

const perfil = mkdtempSync(join(tmpdir(), "pb-capturas-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9333", "--no-first-run", "--no-default-browser-check",
  `--user-data-dir=${perfil}`, "--hide-scrollbars", "--use-fake-ui-for-media-stream", "about:blank"], { stdio: "ignore" });
const dormir = ms => new Promise(r => setTimeout(r, ms));

let ws, id = 0; const espera = new Map();
function cdp(method, params = {}) { return new Promise((ok, ko) => { const n = ++id; espera.set(n, { ok, ko }); ws.send(JSON.stringify({ id: n, method, params })); }); }
async function conectar() {
  for (let i = 0; i < 50; i++) {
    try { const l = await (await fetch("http://127.0.0.1:9333/json")).json(); const p = l.find(x => x.type === "page"); if (p) return p.webSocketDebuggerUrl; } catch (e) {}
    await dormir(200);
  }
  throw new Error("Chrome no arrancó");
}
async function js(expr) {
  const r = await cdp("Runtime.evaluate", { expression: `(async()=>{${expr}})()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function foto(nombre) {
  const r = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, nombre + ".png"), Buffer.from(r.data, "base64"));
  console.log("ok", nombre);
}
async function ir(url) { await cdp("Page.navigate", { url }); await dormir(1800); }

const ESTADO = `localStorage.setItem('pb.edad','1'); localStorage.setItem('lp_jugadores', JSON.stringify(['Ana','Beto','Caro','Dani']));
  const s = JSON.parse(localStorage.getItem('tomala_pb_v1')||'{}'); Object.assign(s,{edad:true,registrado:true,nombre:'Mike'}); localStorage.setItem('tomala_pb_v1', JSON.stringify(s));`;
const clic = sel => `const e=document.querySelector(${JSON.stringify(sel)}); if(!e) throw new Error('no está: '+${JSON.stringify(sel)}); e.click();`;
/* Gira hasta que salga un reto que cumpla la condición */
const girarHasta = (cond, otro = "girar") => `for(let i=0;i<40;i++){ const ov=document.querySelector('.ov-reto'); if(ov && (${cond})(ov)) return; if(ov) ov.querySelector('[data-r=\"otra\"]')?.click(); else document.getElementById('${otro}')?.click(); await new Promise(r=>setTimeout(r,1500)); }`;

const PASOS = [
  ["01-aviso-edad", async () => { await ir(BASE + "/?antro=prueba"); await js("localStorage.clear(); location.reload();").catch(() => {}); await dormir(1800); }],
  ["02-inicio", async () => { await js(ESTADO + "location.hash=''; location.reload();").catch(() => {}); await dormir(1800); }],
  ["03-privacidad", async () => { await js(clic("[data-privacidad]")); await dormir(500); }],
  ["10-peda-portada", async () => { await js("document.querySelector('.pb-x')?.click(); location.hash='peda';"); await dormir(800); }],
  ["11-peda-jugadores", async () => { await js(clic("[data-lp=\"go('players')\"]")); await dormir(500); }],
  ["12-peda-modos", async () => { await js(clic("#toModes")); await dormir(500); }],
  ["13-peda-carta-hot", async () => { await js(clic(".m-hot")); await dormir(900); }],
  ["14-peda-carta-peda", async () => { await js("document.querySelector('#game .x').click(); window.lpAtras();" + clic(".m-peda")); await dormir(900); }],
  ["15-peda-resumen", async () => { await js("for(let i=0;i<6;i++){document.querySelector('.lp-sig').click();} document.getElementById('btnTomo')?.click();" + clic("#game .x")); await dormir(700); }],
  ["20-antro-ruleta", async () => { await js("location.hash='antro';"); await dormir(1500); }],
  ["21-antro-ruleta-girando", async () => { await js(clic("#girar")); await dormir(1200); }],
  ["22-antro-reto", async () => { await dormir(3500); }],
  ["23-antro-reto-hot", async () => { await js(girarHasta("ov=>/quiere/i.test(ov.innerText)")); await dormir(900); }],
  ["24-antro-pickup", async () => { await js(girarHasta("ov=>!!ov.querySelector('#rlLinea')")); await dormir(900); }],
  ["25-antro-retos", async () => { await js("document.querySelectorAll('.ov-reto').forEach(o=>o.remove());" + clic("#tm-tabs [data-go=\"retos\"]")); await dormir(800); }],
  ["26-antro-muro", async () => { await js(clic("#tm-tabs [data-go=\"muro\"]")); await dormir(1500); }],
  ["27-antro-ranking", async () => { await js(clic("#tm-tabs [data-go=\"ranking\"]")); await dormir(1500); }],
  ["28-antro-menu", async () => { await js(clic("#tm-tabs [data-go=\"inicio\"]")); await dormir(800); }],
  ["29-antro-botella", async () => { await js(clic("[data-go=\"botella\"]")); await dormir(800); }],
  ["30-antro-botella-reto", async () => { await js(clic("#girab")); await dormir(3600); }],
  ["40-mvm-elegir", async () => { await js("document.querySelectorAll('.ov-reto').forEach(o=>o.remove()); document.querySelector('#tm-tabs [data-go=\"inicio\"]').click();"); await dormir(500); await js(clic("[data-go=\"mesas\"]")); await dormir(1800); }],
  ["41-mvm-mesa", async () => { await js("[...document.querySelectorAll('.mv-grid button')].find(b=>b.textContent.trim()==='7')?.click();"); await dormir(2200); }],
  ["42-mvm-juego", async () => {
    await js("await fetch('/api/mvm?a=lanzar&antro=prueba',{method:'POST',headers:{'content-type':'application/json','x-staff-pin':'prueba-local-123'},body:JSON.stringify({antro:'prueba',tipo:'tap'})});");
    await dormir(5500);
  }],
  ["43-mvm-resultado", async () => { await js("for(let i=0;i<20;i++){document.getElementById('mvTap')?.click(); await new Promise(r=>setTimeout(r,60));}"); await dormir(9000); }],
  ["44-mvm-marcador", async () => { await js("document.querySelector('.mv-res [data-r=\"marcador\"]')?.click();"); await dormir(1200); }],
];

(async () => {
  ws = new WebSocket(await conectar());
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); const p = espera.get(m.id); if (p) { espera.delete(m.id); m.error ? p.ko(new Error(m.error.message)) : p.ok(m.result); } });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  for (const [nombre, paso] of PASOS) {
    try { await paso(); await foto(nombre); } catch (e) { console.log("falló", nombre, e.message); }
  }
  ws.close(); chrome.kill();
})().catch(e => { console.error(e); chrome.kill(); process.exit(1); });

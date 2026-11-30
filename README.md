# Palma Blanca HOT

Versión aparte de la app de Tequila Palma Blanca, con la ruleta hot.
Es una copia de `palma-blanca-nfc`: la app normal NO se toca desde aquí.
En vivo (cuando la publiques): https://palma-blanca-hot.netlify.app

## Secciones
- **La Peda**: juego de cartas (Pre, Peda, After, Mixta y Hot).
- **Modo Antro**: selfie, **ruleta** (8 espacios que se barajean en cada giro, misiones y pickup lines), retos, muro de fotos (se borran a las 24 h), la barra y gira la botella.
- **Ranking** de la noche por persona (pestaña RANKING): suma los puntos de ruleta, retos y misiones; se actualiza cada 5 s y cada quien se borra a las 12 h. Hay un ranking por antro: el link del NFC/QR de cada antro lleva su nombre, por ejemplo `https://palma-blanca-hot.netlify.app/?antro=chapala` (sin `?antro=` va al ranking «general»). Si alguien cambia de antro, sus puntos empiezan de cero.
- **Mesa vs Mesa** (Modo Antro → menú): las mesas compiten en 10 juegos que lanza el staff (Tap battle, Shake battle, Categorías, 4 retos de foto con votos, Foto con el mesero, Piedra papel o tijera y El vaso escondido). Marcador en vivo, capitán por mesa, avisos push y el tragamonedas «Gana un shot» (1 en 500, 1 tirada cada 15 min, código de un solo uso). El staff entra con su PIN desde el enlace «Staff» al final de la pantalla.
- Estadísticas para el staff: `#estadisticas` (pide el PIN del staff).

(Sin Drinks, «¿A ver qué te toca?» ni Blind Date, a diferencia de la app normal.)

## Dónde se edita cada cosa
| Qué | Archivo |
|---|---|
| **Opciones de la ruleta** (texto, emoji, categoría, peso, mínimos) | `public/data/ruleta.js` |
| **Pickup lines** | `public/data/pickup-lines.js` |
| **Retos de la pestaña RETOS** | `public/data/retos.js` |
| **Retos de «Gira la botella»** | `public/data/botella.js` |
| **Mesa vs Mesa** (temas de los juegos y número de mesas) | `public/data/mesa-vs-mesa.js` |
| Mesa vs Mesa: pantalla y juegos / servidor | `public/mvm.js` / `netlify/functions/mvm.mts` |
| Estilos y casi toda la app | `public/index.html` |
| Código de la ruleta, selfie y muro | `public/antro.js` / `public/antro.css` |
| Cartas de La Peda (incluye el modo Hot) | `public/lapeda-data.js` |
| Aviso de privacidad, términos y bases de la rifa | `public/privacidad-data.js` |
| Fotos y logos | `public/img/` (el nombre lleva una huella; si cambias una foto, cámbiale el nombre) |
| Funciones del servidor (muro, ranking, premios, estadísticas) | `netlify/functions/` |

## Secretos (NO van en este repositorio)
En Netlify → Project configuration → Environment variables:
- `STAFF_PIN`: PIN del staff (cámbialo antes de cada evento).
- `PREMIO_SECRET`: firma de los códigos de botellas premiadas. Si cambia, los códigos ya impresos dejan de valer.
- `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`: llaves de los avisos push de Mesa vs Mesa. La pública está en `herramientas/vapid-public.txt`; la privada está solo en tu computadora en `herramientas/.vapid-private` (ignorada por git). Sin estas dos, todo funciona pero no llegan avisos con la app cerrada.
- `SLOT_PROB` (opcional): probabilidad de ganar en «Gana un shot». Si no la pones vale 1 en 500 (0.002).
- `MVM_ESCALA`: **no la pongas en Netlify**. Solo sirve en pruebas para acelerar los juegos.

Para generar códigos de botellas premiadas: copia el secreto a `herramientas/.premio-secret` (está ignorado por git) y corre `node herramientas/generar-codigos.mjs`.

## Funciona sin señal
`public/sw.js` guarda la app, las fotos y las fuentes en el cel la primera vez que se abre. El muro, los premios y las estadísticas siempre necesitan internet; los datos de uso esperan guardados y se mandan cuando vuelve la señal.

**Antes de publicar cambios**, corre `node herramientas/actualizar-sw.mjs` para que la lista de archivos y la versión del `sw.js` se actualicen (si no, los celulares siguen usando la copia anterior hasta que vuelvan a tener señal).

## Publicar (sitio aparte)
Este proyecto es un sitio de Netlify DISTINTO al de la app normal: su muro, premios y estadísticas son suyos.
Netlify publica la carpeta `public/` y las funciones de `netlify/functions/` (ver `netlify.toml`).

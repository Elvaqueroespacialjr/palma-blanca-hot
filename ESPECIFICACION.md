# Especificación completa · Palma Blanca HOT

**Para:** Mario y Dylan · **Versión del código:** rama `main`, commit `00e406c` («Pulido parte 4») · **Sitio:** palma-blanca-hot.netlify.app

Este documento se sacó leyendo el código, archivo por archivo. Todos los textos entre comillas «» son exactos, y todos los retos, cartas y opciones se generaron directo de los archivos de datos, así que están completos. Donde el código hace algo raro, roto o que solo se ve pero no funciona, se dice claramente (sección 9).

**Cómo leer las referencias:** `archivo:línea` apunta al código de la versión `00e406c`.

---

## Índice

1. Resumen
2. Mapa de pantallas
3. Modos y juegos: reglas exactas
4. Catálogo completo de retos, cartas y preguntas
5. Ruletas: opciones, probabilidades, tiempos, sonido y vibración
6. Lógica: no repetir, barajeo, contadores, tiempos, estadísticas, resumen y lo que se guarda en el cel
7. Diseño
8. Textos legales y avisos
9. Lo que hoy es solo visual, falso o incompleto, y cómo debería funcionar
10. Estructura de archivos y servidor

---

## 1. Resumen

**Qué es.** Una app web (PWA, se puede «agregar a inicio») de Tequila Palma Blanca para tomar y jugar en grupo. Es la versión «HOT» de la app Palma Blanca NFC: más atrevida (besos, contacto, coqueteo) y solo con dos secciones:

- **La Peda:** juego de cartas para un grupo de amigos en una casa o mesa. Un solo cel pasa de mano en mano.
- **Modo Antro:** para el antro o bar. Cada persona usa su propio cel. Tiene una ruleta de retos, retos entre mesas, un muro de fotos de la noche, un ranking por persona, «Gira la botella», «La barra» (drinks de la casa) y **Mesa vs Mesa** (las mesas compiten en juegos que lanza el staff, con marcador en vivo y un tragamonedas «Gana un shot»).

**Para quién.** Mayores de 18 años, en México (textos en español de México). Lo opera la marca y el staff del lugar (con un PIN).

**Cuándo se usa.**
- **La Peda:** antes de salir (modo Pre), en la fiesta (Peda), al final (After), o en plan atrevido (Hot).
- **Modo Antro:** dentro del antro. La gente entra tocando con el cel el **NFC de la botella** (o un QR), que abre la app con parámetros como `?antro=chapala&mesa=12`. Todo debe entenderse en 2 segundos: textos cortos, botones grandes, pantallas a todo color.
- **Botellas premiadas:** el NFC de una botella especial abre la app con `?premio=PB-BL-0001-ABCD` y muestra un boleto de premio.

**Tecnología actual.**
- **Frontend:** HTML, CSS y JavaScript sin frameworks, en `public/`.
- **Backend:** funciones de Netlify (`netlify/functions/*.mts`) que guardan en Netlify Blobs.
- **Funciona sin señal:** un *service worker* (`public/sw.js`) guarda la app en el cel. Lo que va al servidor (muro, ranking, Mesa vs Mesa, premios, estadísticas) sí necesita internet.

---

## 2. Mapa de pantallas

### 2.0 Entrada a la app y parámetros del link

| Parámetro | Ejemplo | Qué hace |
|---|---|---|
| `#peda` | `/#peda` | Abre directo La Peda. |
| `#antro` | `/#antro` | Abre directo el Modo Antro. |
| `#estadisticas` | `/#estadisticas` | Abre el panel de estadísticas del staff (pide PIN). |
| `?antro=` | `?antro=chapala` | Nombre del antro. Separa el ranking y Mesa vs Mesa por antro. Se limpia: minúsculas, sin acentos, solo letras, números y guiones, máximo 30. Si la persona cambia de antro, sus puntos vuelven a 0. Sin este parámetro el antro es «general». |
| `?mesa=` | `?mesa=12` | Número de mesa. Solo se usa si la persona aún no tenía mesa. En Mesa vs Mesa aparece como botón sugerido. |
| `?premio=` o `#premio-` | `?premio=PB-BL-0001-ABCD` | Abre el boleto de botella premiada (2.7). El parámetro se borra de la barra de direcciones al leerlo. |
| `?mvm=1` | lo pone el aviso push | Si ya entró al Modo Antro, salta a Mesa vs Mesa. |
| `?src=` | `?src=nfc` | Origen del tráfico, solo para estadísticas. Por defecto «directo». |

**Orden al abrir:**
1. Si el cel nunca confirmó la edad, sale el aviso +18 a pantalla completa (2.1), encima de todo.
2. Se muestra la pantalla según el `#`: Inicio (2.2), La Peda (2.4) o Modo Antro (2.5).
3. Si hay `?premio=`, el boleto del premio sale encima (2.7).

### 2.1 Aviso de mayor de edad (`general.js:96-118`)

Se pregunta **una sola vez por cel**. Al confirmar se guarda `pb.edad = "1"` en el cel y no vuelve a salir, ni al cambiar de sección ni al reabrir la app.

- **Diseño:** pantalla completa en azul marino; logo grande arriba (hasta 280 px de ancho).
- **Textos:**
  - Título: «Solo para mayores de 18»
  - Texto: «Disfruta con responsabilidad. Si tomas, no manejes.»
- **Botones:**
  - «Soy mayor de 18» (dorado, principal) → guarda la confirmación, cierra el aviso y avisa al Modo Antro (evento `pb-edad-ok`) para que siga.
  - «Salir» (solo borde) → cambia el contenido a «Te esperamos cuando cumplas 18» / «Esta app es solo para mayores de edad.» No hay manera de seguir; hay que recargar.
  - Ligas «Aviso de privacidad» · «Términos» → abren los textos legales (2.8).

### 2.2 Inicio (`index.html:396-416`)

- Logo de Palma Blanca (imagen `img/hero.08e956b9.png`).
- «Tequila 100% agave · NOM 1438»
- Frase en cursiva: «“Los momentos buenos se pueden pasar con gente que no conocemos.”»
- **Dos puertas** (botones grandes, con ícono a la izquierda y flecha a la derecha):

| Puerta | Ícono | Título | Subtítulo | Lleva a |
|---|---|---|---|---|
| 1 | `users` | «La Peda» | «Cartas peda y hot para tu grupo» | `#peda` (2.4) |
| 2 | `music` | «Modo Antro» | «Ruleta, retos y muro de fotos» | `#antro` (2.5) |

- **«Mis premios»:** solo aparece si el cel tiene premios guardados. Es una lista con el tipo de premio, el código y «· canjeado» si ya se usó. Al tocar uno se abre su boleto (2.7) y se vuelve a verificar en el servidor.
- **Pie legal:** «Solo mayores de 18. Evita el exceso. Si tomas, no manejes.» y las ligas «Aviso de privacidad» · «Términos y condiciones».

### 2.3 Barra superior fija (`general.js:184-249`)

Solo se ve dentro de La Peda y del Modo Antro.

- **«Atrás»** (con flecha): cierra lo que esté abierto encima, o regresa un nivel. El botón de atrás del cel hace lo mismo.
- **Logo** en el centro: lleva al Inicio.
- **Casita** a la derecha: lleva al Inicio.
- Durante la partida de La Peda, la barra se vuelve transparente.

### 2.4 La Peda (`index.html:419-513` y `816-1170`)

La Peda vive dentro de un contenedor de pantalla completa (`#lp-app`), con su propio botón «Inicio» arriba a la izquierda.

**2.4.1 Portada (`#intro`)**
- Logo pequeño.
- «+18 · Juego para tomar»
- Título grande en Bebas Neue: «La» y abajo «Peda» en dorado.
- «Agrega a tus amigos, elige un modo y que las cartas decidan.»
- Botón «Empezar» → Jugadores.
- «Bebe con responsabilidad · No manejes»
- Ligas «Aviso de privacidad» y «Términos y condiciones».

**2.4.2 Jugadores (`#players`)**
- «Paso 1» / «¿Quién juega?» / «Mínimo 2 jugadores.»
- Campo «Nombre» (máximo 14 letras) y botón «+». Enter también agrega.
- Lista de jugadores como etiquetas con una «x» para quitar. Vacía: «Todavía no hay nadie».
- Si hay más de 8: «Son N. Mejor jueguen por equipos: lo activas en el siguiente paso.»
- Botón «Elegir modo»: apagado (transparente y sin responder) hasta que haya 2 o más → Modos.

**2.4.3 Modos (`#modes`)**
- «Paso 2» / «Modos»
- Interruptor «Hoy no tomamos alcohol» con «Los tragos y shots se vuelven agua». Se guarda en el cel.
- Interruptor «Jugar por equipos»: solo aparece con 6 o más jugadores. Texto: «N jugadores en E equipos. Te toca más seguido.»
- **Cinco modos** (tarjetas). Al tocar una empieza la partida:

| Modo | Texto de la tarjeta | Mazo |
|---|---|---|
| «Hot» (ancho completo, borde dorado) | «Besos, confesiones y retos atrevidos. Siempre puedes pasar.» | cartas `hot` |
| «Pre» | «Para calentar. Nadie ha empezado a tomar.» | cartas `pre` |
| «Peda» | «Saquen los shots. Vida rockstar.» | cartas `peda` |
| «After» | «Ya están bien pedos. A confesar.» | cartas `after` |
| «Mixta» | «Pre, peda y after revueltos.» | `pre` + `peda` + `after` |

- Botón «Jugadores» (con flecha) → regresa a Jugadores.

**2.4.4 Partida (`#game`)**
- **Fondo:** la pantalla completa se pinta de un color que sube de abajo hacia arriba en 0.42 s:
  - Modo Hot: verde botella `#1F4A38`.
  - Pre, Peda, After y Mixta: vino `#6B1E2E`.
  - Con «Hoy no tomamos alcohol» (en cualquier modo menos Hot): azul profundo `#1B3470`.
  - La barra de color del cel (`theme-color`) toma el mismo color.
- **Arriba:**
  - Etiqueta con el modo, más « · sin alcohol» y « · equipos» si aplican.
  - Botón «x» → Terminar partida.
- **Centro:**
  - «CARTA N». En Mixta se agrega « · PRE», « · PEDA» o « · AFTER».
  - El texto de la carta en Bebas Neue, en mayúsculas, sin punto final. El tamaño baja según el largo: 72 px, 56 px (más de 48 letras) o 40 px (más de 90). Los nombres de jugadores y los números de tragos salen en dorado.
  - Si la carta termina en «Si no quiere, tú tomas.», esa frase sale abajo en chico. Sin alcohol dice «Si no quiere, tú tomas agua.».
  - Por equipos: abajo salen los integrantes del equipo nombrado, por ejemplo «Equipo 1: Ana, Luis».
  - Sin alcohol: «Sin alcohol: los tragos son de agua».
- **Botones:**
  - «Lo tomó» (solo borde): solo sale si la carta le pone tragos a alguien. Al tocarlo cambia a «Anotado» con palomita y se desactiva.
  - «Siguiente» (principal, hueso) → otra carta.
  - «Anterior» (desactivado si es la primera) y «Paso».
- Cada carta nueva vibra 15 ms y el texto entra subiendo (0.32 s).

**2.4.5 Resumen (`#resumen`)**
- «Fin de la partida» / «Resumen de la peda»
- Tres cuadros: cartas jugadas, minutos, cartas «para todos».
- **Premios** (solo los que apliquen):
  - «El más castigado»: más tragos marcados con «Lo tomó».
  - «Protagonista»: le salieron más cartas.
  - «El más salvado»: menos tragos; solo si hay 2 o más.
- Tabla: cada jugador con «N cartas · N tragos · N pasos».
- «Los tragos solo cuentan cuando tocaron «Lo tomó». Sin contar las cartas para todos.»
- **Botones:**
  - «Compartir resumen» → arma una imagen de 1080×1920 y abre el menú de compartir del cel. Si no se puede, muestra la imagen con «Descargar» y «Cerrar».
  - «o copiarlo como texto» → copia el texto y dice «Copiado. Pégalo en tu grupo de WhatsApp.»
  - «Jugar otra» → Modos (con los mismos jugadores).

### 2.5 Modo Antro (`index.html:517-532`, `antro.js`, `mvm.js`)

Arriba del todo hay un botón «Inicio» (con flecha) que regresa al Inicio de la app.

**Cómo se entra** (`index.html:708`):
1. Si en el estado del Modo Antro no está marcada la edad → pantalla `edad`. Esta no muestra nada: si el cel ya confirmó en 2.1 sigue directo a la selfie; si no, espera a que confirme.
2. Si nunca entró → **Selfie** (2.5.1).
3. Si ya entró antes → directo a la **Ruleta** (2.5.3).

**Barra de pestañas abajo** (fija): «Ruleta», «Retos», «Muro», «Ranking», «Menú». Íconos Lucide: `loader-pinwheel`, `zap`, `images`, `trophy` y `layout-grid`. La pestaña activa sale en dorado.

**Cabecera de cada pantalla:** logo a la izquierda y una etiqueta dorada a la derecha con «N pts» (los puntos de la persona esta noche).

**2.5.1 Selfie de entrada** (`antro.js:492-513`)
- Detrás, en la pantalla: logo y «Solo mayores de 18 años. Disfruta con responsabilidad.»
- Se abre la cámara frontal a pantalla completa.
  - Arriba: «Atrás» (regresa al Inicio de la app), «Entrada al Modo Antro» (dorado), «Tómate una selfie» y «Va al muro de la noche y se borra sola en 24 horas.»
- **Botones con la cámara viva:** «Tomar foto»; «Voltear»; «Entrar sin foto».
- **Botones con la foto tomada:** «Usar esta selfie»; «Repetir»; «Entrar sin foto».
- **Si la cámara no abre**, sale uno de estos mensajes:
  - «Este navegador no deja abrir la cámara aquí. No pasa nada: puedes seguir sin foto.»
  - «No nos diste permiso de usar la cámara. No pasa nada: puedes seguir sin foto, o darle permiso desde los ajustes de tu navegador.»
  - «No pudimos abrir la cámara de este cel. No pasa nada: puedes seguir sin foto.»
  - Con los botones «Entrar sin foto» e «Intentar con la cámara del cel» (abre la cámara nativa del cel por un campo de archivo).
- **Al usar la selfie:** entra a la Ruleta, pide el apodo y sube la selfie al muro en segundo plano. Avisos: «Subiendo tu selfie al muro…», y luego «Tu selfie ya está en el muro.» o «No se pudo subir tu selfie. Puedes intentarlo desde el muro.».
- **«Entrar sin foto»:** entra a la Ruleta y pide el apodo.
- **Ventana del apodo:** «**¿Cómo te dicen?** Así sales en el ranking.», con campo «Tu apodo» (máximo 15) y botones «Listo» / «Ahora no».

**2.5.2 Menú del Modo Antro** (pestaña «Menú», `index.html:638-656`)
- Título «Hola, [apodo]», o «Modo Antro» si no tiene apodo.
- «Saca retos, gira la ruleta y sube tus fotos al muro.» Si está activo el modo sin alcohol, agrega « Modo sin alcohol activado.».
- Botón dorado «Saca un reto» → pestaña Retos.
- **Lista numerada** (cada fila con flecha):

| # | Título | Descripción | Lleva a |
|---|---|---|---|
| 01 | «Ruleta» | «Shots, besos, retos y misiones.» | Ruleta |
| 02 | «Mesa vs mesa» | «Tu mesa contra las demás. Gana un shot.» | Mesa vs Mesa |
| 03 | «El muro» | «Las fotos de la noche. Duran 24 h.» | Muro |
| 04 | «La barra» | «Los drinks de la casa.» | La barra |
| 05 | «Gira la botella» | «Besos, shots y retos.» | Gira la botella |

- Casilla «Hoy no tomo (retos sin alcohol)»: activa el modo sin alcohol de todo el Modo Antro.
- **Pie del Modo Antro** (también sale en La barra):
  - «EVITE EL EXCESO»
  - «Si tomas, no manejes. Pide tu agua en la barra.»
  - «Aviso de privacidad» · «Términos»
  - «Hecho por [logo] AsterTap»

**2.5.3 Ruleta** (pestaña «Ruleta», `antro.js:709-773`)
- Título «Ruleta».
- La ruleta (detalle en la sección 5), con la aguja dorada arriba.
- Botón dorado «Girar». Tocar la ruleta también gira.
- Mientras baraja, el botón dice «Barajeando…»; mientras gira, «Girando…».
- Al detenerse se abre la **pantalla del reto** (2.5.4).

**2.5.4 Pantalla del reto** (`antro.js:804-899`)

Es la misma para la ruleta y para la botella.

- **Fondo:** pantalla completa de un color que sube de abajo hacia arriba en 0.42 s y cubre también las franjas de arriba y abajo del cel. La barra del cel toma ese color mientras está abierta y regresa a `#0f1d3a` al cerrar.
  - Shots: vino `#6B1E2E`. Con «Hoy no tomo», azul profundo `#1B3470`.
  - Besos, contacto, atrevidas, extraños y misiones: verde botella `#1F4A38`.
  - Premios (solo en Mesa vs Mesa): dorado mostaza `#B8892B`, con texto azul marino.
- **Contenido** (entra a los 0.34 s):
  - Logo.
  - Etiqueta con borde: «[Categoría] · Ruleta» o «[Categoría] · Gira la botella», por ejemplo «Besos · Ruleta».
  - El texto en Bebas Neue, en mayúsculas: 72 px, 56 px (más de 34 letras) o 40 px (más de 80).
  - Si el reto termina en «Si no quiere, tú tomas.», esa frase sale abajo en chico.
  - Vibración de 15 ms al aparecer.
- **Botones:**

| Caso | Botón principal (hueso) | Botones secundarios (solo borde) |
|---|---|---|
| Categoría **shots** | «Hecho» | «Girar otra vez» (sin botón de Shot) |
| Otras categorías | «Hecho»; en misiones «Misión cumplida» | «Shot» (o «Agua» sin alcohol) · «Girar otra vez» |
| Reto con foto (`foto: true`) | «Tomar foto» | «Shot» · «Girar otra vez» |
| Shot de 10 segundos | Los botones están escondidos hasta que acaba la cuenta | — |
| Pickup line | «Me dio su número» | «Me rechazó» · «Otra línea» · «Shot» |

- **Qué hace cada botón:**
  - «Hecho» / «Misión cumplida» → cierra y suma los puntos (5.3). Si esa casilla ya le había salido esta noche: «Esa casilla ya te había salido: no suma puntos.»
  - «Shot» / «Agua» → cierra, vibra y avisa «Salud. Te tocó shot.» o «Trago de agua y seguimos.». No suma puntos.
  - «Girar otra vez» → cierra y vuelve a girar a los 0.22 s. En la botella vuelve a girar la botella.
  - «Tomar foto» → flujo de foto del reto (2.5.6). Suma puntos si la sube o si la guarda solo en el cel.
- **Shot de 10 segundos:** número gigante que baja de 10 a 1. Cada segundo vibra 40 ms y suena. Al final dice «Salud» («Listo» sin alcohol), vibra 300 ms y aparecen los botones.
- **Pickup line** (opción R35):
  - Arriba: «Dile esto a la persona más guapa del antro».
  - Al centro la línea, al azar sin repetir la última.
  - Abajo en chico: «Te da su número: toda tu mesa toma. Te rechaza: tú tomas.» Sin alcohol: «Te da su número: toda tu mesa brinda. Te rechaza: tú tomas agua.».
  - «Otra línea» funciona una sola vez; luego queda desactivado con «Ya usaste tu otra línea».
  - «Me dio su número» → suma puntos. Pantalla final «Toda la mesa toma» («Toda la mesa brinda»), con «Te dio su número. Salud por eso.», celebración (destello dorado y confeti) y botones «Girar otra vez» / «Cerrar».
  - «Me rechazó» → pantalla final «Te toca shot» («Te toca trago de agua»), con «Te rechazó. A la próxima.» y los mismos botones.

**2.5.5 Retos** (pestaña «Retos», `index.html:658-687`)
- Una tarjeta con «Reto», el texto del reto, la frase «Si no quiere, tú tomas.» aparte (si la tiene) y «+N» puntos.
- **Botones:**
  - «Hecho +N» (dorado) → suma los puntos y pasa al siguiente. Un mismo reto solo suma una vez cada 12 h: «Ese ya lo hiciste hoy: no suma puntos.»
  - «Shot» / «Agua» → «Salud. Te tocó shot.» o «Trago de agua y seguimos.», y pasa al siguiente.
  - «Otro reto» → pasa al siguiente sin sumar.

**2.5.6 Foto de un reto de la ruleta** (`antro.js:341-380`)
1. Se abre la cámara trasera, con arriba «Reto de la ruleta» y el texto del reto. Botón «Usar esta foto».
2. Pantalla verde: «Reto de la ruleta» / «¿Subimos tu foto al mural?», una miniatura de la foto y «Solo si todos en la foto están de acuerdo.». Botones «Sí, súbela» y «No».
3. **Sí:** si no tiene apodo, pregunta «¿Con qué apodo firmamos tu foto?» («Listo» / «Sin apodo»). Luego «Poniéndole el marco y subiéndola al muro…» y el resultado:
   - Si subió: la foto con su marco, «**Ya está en el mural.** Se borra sola en 24 horas, o antes si tú la borras.» y los botones «Compartir en tu historia», «Ver el mural» y «Cerrar».
   - Si falló: «No se pudo subir al muro. Revisa tu señal e inténtalo otra vez. Mientras, puedes compartirla desde tu cel.» y los botones «Compartir en tu historia», «Guardar» y «Cerrar».
4. **No:** «**Tu foto NO se subió al mural.** Solo queda en tu cel: guárdala aquí.», con «Guardar en mi cel» y «Cerrar».

**2.5.7 El muro** (pestaña «Muro», `antro.js:382-399`; `VIEWS.foto` es otro nombre de esta misma pantalla)
- «El muro» / «Las fotos de la noche. Duran 24 horas.»
- «Registramos datos anónimos de uso (sin nombres ni teléfonos).» con las ligas «Aviso de privacidad» · «Reglas del muro».
- Botón «Subir foto»:
  1. Primero pregunta «**Asegúrate de que todos en la foto estén de acuerdo** antes de subirla. El muro lo ve toda la gente del lugar.» («Todos están de acuerdo» / «Mejor no»).
  2. Luego se abre la cámara trasera con «Se borra sola en 24 h» / «Foto para el muro» y el botón «Subir al muro».
- **Lista de fotos**, de la más nueva a la más vieja (máximo 150). Cada foto muestra:
  - El apodo, o «Foto de la noche» / «Selfie de la noche» / «Reto de la ruleta» si no tiene.
  - La etiqueta «Reto de la ruleta» si viene de la ruleta.
  - «ahora», «hace N min» o «hace N h».
  - «se borra en N h», «se borra en N min» o «se está borrando».
  - Botón «Quitar foto».
- **Estados vacíos y errores:**
  - Sin fotos: «Todavía no hay fotos» / «Sube la primera.»
  - Cargando: «Cargando fotos…»
  - Error: «No se pudo cargar el muro» / «Revisa tu señal. Volvemos a intentar en un momento.»
- **«Quitar foto»:**
  - Si es tuya: «¿Quitar tu foto del mural? Se borra para siempre.» («Sí, quitarla» / «Cancelar»).
  - Si es de otro: «Esta foto la subió otra persona: solo ella o el staff la pueden quitar. **Si sales en la foto y quieres que la quiten, pídeselo al staff.** Staff: escribe el PIN.», con campo de PIN y botones «Quitar foto» / «Cancelar».
  - Resultados: «Foto borrada.», «PIN incorrecto.» o «No se pudo borrar. Intenta otra vez.».
- **Botón chico «Staff: moderar el muro»:** pide el PIN («Modo staff: escribe el PIN para poder quitar fotos del muro.»). Con el PIN correcto, el staff puede borrar cualquier foto sin volver a escribirlo, y el botón cambia a «Salir del modo staff».
- **Actualización:** la lista se recarga cada 45 s (solo con la pantalla visible) y los tiempos se recalculan cada 60 s.

**2.5.8 Ranking** (pestaña «Ranking», `antro.js:402-435`)
- «Ranking», y abajo el nombre del antro si no es «general».
- Si no tiene apodo, aparece un formulario «Tu apodo» + «Entrar».
- La lista se ve así: posición · apodo (« · tú» si eres tú) · puntos. Los 3 primeros resaltados.
  - Si tú estás fuera del top 100, sales al final después de «···».
- **Estados:**
  - «Cargando…»
  - «Sin señal. Reintentando…»
  - «Nadie tiene puntos todavía. Gira la ruleta.»
- Se actualiza solo cada 5 s mientras la pantalla está visible.

**2.5.9 La barra** (`index.html:691-699`)
- Botón «Menú» (con flecha) arriba.
- «La barra» / «Los drinks de la casa. Pregunta en la barra cuáles se sirven hoy.»
- **5 drinks** (foto, base, nombre, descripción):

| Nombre | Base | Descripción |
|---|---|---|
| Palmita | Con Cristalino | «Arándano, limón y agua mineral. El de la casa.» |
| El Abuelo | Con Blanco | «Toronja natural, limón, pizca de sal y refresco de toronja.» |
| Margarita | Con Blanco | «Limón, licor de naranja y un toque de jarabe de agave.» |
| Fresa Palma | Con Cristalino | «Fresa machacada, limón y agua mineral.» |
| Cristalino Tonic | Con Cristalino | «Agua tónica y cáscara de naranja.» |

- Abajo, el pie del Modo Antro.

**2.5.10 Gira la botella** (`antro.js:437-467`)
- Botón «Menú» arriba.
- «Gira la botella» / «Le toca a quien apunte la boquilla»
- Foto de la botella dentro de un círculo punteado dorado.
- Botón «Girar». Tocar la botella también gira. Detalle en 5.5.

**2.5.11 Mesa vs Mesa** (`mvm.js`) → reglas completas en 3.6.

- **Arriba:** botón «Menú» y la cabecera.
- **Si todavía no está en una mesa:**
  - «Mesa vs Mesa» / «¿Qué número de mesa?»
  - Si el link trajo `?mesa=`, un botón dorado «Mesa N».
  - Una cuadrícula de 40 botones (1 a 40, 5 por fila).
  - Si no tiene apodo se lo pide antes de entrar. Si no lo pone: «Escribe tu apodo para jugar.».
- **Ya en una mesa:**
  - Arriba: chip de color con el número y nombre de la mesa, «#posición» y «N pts», y «Eres el capitán» o «Capitán: [apodo]». Sin conexión: «Sin señal · reconectando…».
  - **Acciones** (se esconden mientras hay un reto en juego):
    - «Marcador en vivo» (dorado).
    - «Mi mesa» (solo el capitán) o «Cambiar mesa» (los demás).
    - «Activar avisos». Si ya están activos: «Avisos activos», desactivado.
  - **Zona del reto:** sin reto, «Mesa vs Mesa» / «Esperando el próximo reto», con el resumen del último («+N pts · lugar N» o «Su mesa toma un shot») y el botón «Ver resultados de [juego]».
  - Botón chico «Staff» → panel del staff (3.6.6).
  - **Botón fijo abajo, encima de las pestañas:** «**Gana un shot**». Cuando aún no puede volver a tirar, dice «Siguiente tirada en M:SS» y está desactivado. Se esconde mientras hay un reto en juego.
- **Aviso dentro de la app** si sale un reto nuevo y la persona está en otra pantalla del Modo Antro: un cartel con «Mesa vs Mesa», el nombre del juego y «Toca para jugar», que dura 12 s y lleva a Mesa vs Mesa.

### 2.6 Estadísticas del staff (`#estadisticas`, `general.js:122-175`)

- «Estadísticas» / «Solo para el staff de Palma Blanca. Datos anónimos.»
- Campo «PIN del staff», periodo («Hoy», «7 días» o «30 días») y botón «Ver».
- **Muestra:**
  - El total por tipo de evento, con nombres en español (lista en 6.8).
  - «Por día»: cada fecha con «N eventos · N aperturas».
- **Errores:**
  - «Escribe el PIN.»
  - «PIN incorrecto.»
  - «Todavía no hay datos en este periodo.»
  - «No se pudo conectar.»

### 2.7 Boleto de botella premiada (`index.html:712-798`)

Pantalla completa dorado mostaza `#B8892B` con un boleto color hueso:

- **Texto del boleto, de arriba abajo:**
  - «PALMA BLANCA»
  - «Botella premiada» (la primera vez) o «Tu premio».
  - Nombre del premio y su descripción:
    - `BL` «Barra libre gratis» — «Barra libre gratis en el próximo evento de Palma Blanca.»
    - `CV` «Cover gratis» — «Tu entrada gratis al próximo evento de Palma Blanca.»
    - `DS` «10% de descuento» — «10% de descuento en tu boleto del próximo evento de Palma Blanca.»
  - **Sello de estado:**
    - «Verificado · válido» (verde).
    - «Ya canjeado · [fecha, hora]» (vino).
    - «No pudimos verificarlo ahora (sin conexión)».
  - Línea punteada de corte; «Tu código» y el código en letra monoespaciada.
  - **Reglas:**
    - «**Enséñale esta pantalla al staff** en la entrada del próximo evento.»
    - «**Es de un solo uso:** el staff lo canjea con su PIN y queda registrado.»
- **«Canjear (solo staff)»** (desplegable): campo «PIN del staff» y botón «Canjear».
  - Mensajes: «Escribe el PIN.», «Canjeando…», «PIN incorrecto.», «No se pudo canjear. Revisa la conexión.».
- Botón «Listo» → cierra.
- **Código inválido:** «Código no válido» / «Este premio no existe» / «El código [X] no es de una botella premiada. Si crees que es un error, pregúntale al staff.» y el botón «Cerrar».
- **Celebración:** si es nuevo y válido, vibra y sale confeti (40 piezas).

### 2.8 Textos legales (ventanas)

«Aviso de privacidad» y «Términos y condiciones» se abren en una ventana con «x», el título, «Actualizado: …», las secciones y el botón «Entendido». Textos completos en la sección 8.

### 2.9 Mensajes de conexión

- Al perder la señal: «Sin señal: las recetas y los juegos siguen funcionando.»
- Al volver: «Volvió la señal.»

---

## 3. Modos y juegos: reglas exactas

### 3.1 La Peda

- **Jugadores:**
  - De 2 a 20. Nombre de máximo 14 letras.
  - Si se repite un nombre, el nuevo queda como «Nombre 2», «Nombre 3», etc., con el aviso «Ya hay un «X». Queda como «X 2».».
  - Con 20: «Máximo 20 jugadores.»
  - La lista se guarda en el cel para la próxima vez.
- **Equipos:**
  - La opción solo aparece con 6 o más jugadores.
  - Número de equipos: `max(2, redondear(jugadores ÷ 3))`.
  - Los jugadores se revuelven al azar y se reparten uno por uno («Equipo 1», «Equipo 2»…).
  - Las cartas nombran al equipo y abajo salen sus integrantes.
- **Turnos (a quién le toca, `{j}`):**
  - Al empezar cada vuelta se revuelve la lista de jugadores (o equipos) y se va sacando uno por uno: a todos les toca una vez por vuelta, en orden al azar distinto cada vuelta.
  - `{j2}` es otro jugador al azar, distinto de `{j}`; si solo hay una unidad, es el mismo.
- **Cartas:**
  - Sin repetir: una carta no vuelve a salir hasta que salgan todas las del mazo.
  - Al rebarajar, la primera del mazo nuevo no puede ser la última que salió.
- **«Paso» (si alguien no quiere cumplir):**
  - Se descarta la carta (no cuenta en el resumen) y **a la misma persona** le sale otra carta.
  - Se le suma un «paso» en el resumen.
  - Avisa «Paso: sin presión, [nombre]. Sale otra carta.».
  - No hay castigo automático: en las cartas, la penalización está escrita en el texto («o toma 1», «Si no quiere, tú tomas.»).
- **«Anterior»:** regresa a la carta de antes y deshace lo que la actual sumó al resumen. La carta actual regresa al mazo y el jugador regresa a la fila.
- **«Lo tomó»:** marca que los tragos de esa carta sí se tomaron. Solo así cuentan en el resumen.
- **Cuándo termina:** no hay fin automático; termina cuando tocan la «x». Si no se jugó ninguna carta, regresa a Modos sin resumen. Se guardan las últimas 60 cartas para «Anterior».
- **Sin alcohol:** se cambian palabras del texto (lista exacta en 6.4).

### 3.2 Ruleta del Modo Antro

- **Jugadores:** cada quien en su cel, sin límite. El reto le toca a quien giró, salvo que el texto diga otra cosa.
- **Cómo funciona:** ver la sección 5.
- **Si alguien no quiere:**
  - Botón «Shot» (o «Agua»), en todas las categorías menos shots.
  - En retos con otra persona, «Si no quiere, tú tomas.».
  - En la pickup line: «Te rechaza: tú tomas».
- **Cuándo termina:** no termina. La «partida» (para no repetir retos) se reinicia sola 12 h después de empezar.

### 3.3 Retos entre mesas (pestaña Retos)

- Los 9 retos salen uno a la vez, sin repetir hasta que salgan todos. Al rebarajar, no se repite el último.
- Cada reto suma sus puntos una vez cada 12 h.
- Si no lo cumple: «Shot» o «Otro reto».

### 3.4 Gira la botella

- Un cel en la mesa. Alguien gira; le toca a quien apunte la boquilla.
- **Ojo:** el reto se elige al azar en el código, **sin relación** con el ángulo donde para la botella (la botella solo sirve para elegir a la persona en la vida real).
- No repite retos de una categoría hasta que salgan todos los de esa categoría. Los shots sí pueden repetirse, pero nunca el mismo dos veces seguidas.
- La pantalla del reto es igual a la de la ruleta, con «[Categoría] · Gira la botella». «Girar otra vez» vuelve a girar la botella.

### 3.5 Muro y Ranking

**Muro**
- Fotos que duran 24 h.
- Límite: 10 fotos por hora por cel y 120 por hora por red. Si se pasa: «Subiste muchas fotos seguidas. Espera un rato.».
- Solo el dueño (con su llave guardada en el cel) o el staff (con PIN) puede borrar.

**Ranking**
- Por persona y por antro. Ordena por puntos y, si empatan, va primero quien llegó antes a esos puntos.
- Cada persona se borra 12 h después de su primer punto de la noche.
- **Puntos que suben al ranking:**
  - Ruleta y botella: los de la categoría (tabla de 5.3); se cobra una vez por casilla por noche.
  - Retos: los de cada reto.
  - Pickup line: los de misiones (30) si «Me dio su número».
  - Los puntos de Mesa vs Mesa son **de la mesa**, no de la persona: no suben a este ranking.

### 3.6 Mesa vs Mesa (`mvm.js`, `netlify/functions/mvm.mts`)

**3.6.1 Mesas y capitán**
- **Entrar a una mesa:** cada persona elige su número de mesa (1 a 40 en pantalla; el servidor acepta de 1 a 99).
- **Capitán:** el primero en entrar a una mesa la crea y queda como capitán.
  - Nombre por defecto: «Mesa N».
  - Color por defecto: el de la lista, según el número (3.6.7).
- **Si el capitán se cambia de mesa**, el rol pasa a otra persona que siga en la mesa: la primera de la lista de miembros, en el orden en que la devuelve el servidor.
- **El capitán, en «Mi mesa», puede:**
  - Cambiar el nombre (máximo 20 letras) y el color (8 de la paleta), y tocar «Guardar» → «Mesa actualizada.».
  - «Pasar capitán» → «¿A quién le pasas el capitán?» con la lista de miembros → «Listo: ya no eres el capitán.». Si está solo: «Todavía no hay nadie más en tu mesa.».
- **Solo el capitán:** sube las fotos, elige en piedra, papel o tijera y elige el vaso.
- **Todos:** pican (tap), agitan (shake), escriben en Categorías y votan.
- **La noche:** va de las 14:00 a las 14:00 del día siguiente, hora de México: `noche = floor((ahora − 20 h UTC) / 24 h)`. Todo se separa por antro y por noche.

**3.6.2 Lanzamiento y tiempos (los decide el servidor)**
- Solo el staff lanza retos, y no puede haber dos a la vez («Ya hay un reto en curso.»).
- Al lanzar se manda un aviso push a todos los suscritos del antro: título «Mesa vs Mesa: [juego]», cuerpo = el tema o «¡Nuevo reto! Abre la app.».
- **Previa:** 3.5 s con cuenta regresiva y la instrucción del juego. Al llegar el reto, el cel vibra [200,100,200,100,400] y suenan 3 notas.

| Juego | Tiempo de juego | Votación | Cierre (resultado) |
|---|---|---|---|
| Tap battle | 10 s | — | fin + 4 s |
| Shake battle | 10 s | — | fin + 4 s |
| Categorías | 60 s | — | fin + 4 s |
| Foto más creativa / Selfie con desconocidos / Outfit / Cara de tequila | 120 s para subir | 60 s | fin del voto + 1.5 s |
| Foto con el mesero | 120 s | — | fin + 1.5 s |
| Piedra, papel o tijera | 3 rondas de 11 s (8 s para elegir + 3 s para revelar) | — | fin + 1.5 s |
| El vaso escondido | 2.5 s mostrar + 6 s revolver + 10 s elegir | — | fin + 1.5 s |

**3.6.3 Los 10 juegos**

| # | Juego | Reglas exactas | Cómo se gana |
|---|---|---|---|
| 1 | **Tap battle** | Botón redondo gigante dorado con el contador y «Pícale». Cada toque suma 1; vibra cada 4 toques. El cel manda su cuenta cada 2.5 s y al final. | Se suman los toques de todos en la mesa (tope de 200 por persona). Gana la mesa con más. |
| 2 | **Shake battle** | Barra y número con «Agita el cel». En iPhone hay que tocar «Activar movimiento» (pide permiso). Cada movimiento fuerte suma: si el cambio de aceleración es mayor a 1.2, suma `min(cambio, 40)/4`. | Suma de la mesa (tope de 5000 por persona). |
| 3 | **Categorías** | Muestra el tema. Campo «Escribe una respuesta» + «Agregar». Se ve «N respuesta(s) de tu mesa» y la lista de toda la mesa, sin duplicados. | Respuestas **distintas** de la mesa, comparadas sin acentos, mayúsculas ni signos. Más respuestas gana. El servidor **no revisa si son correctas**. |
| 4 | **Foto más creativa** | Con el tema (ej. «Portada de disco»). El capitán: «Tomar la foto»; luego puede «Cambiar la foto». Los demás ven «Tu capitán sube la foto». Contador «N mesa(s) ya subieron». | Votación (3.6.4). |
| 5 | **Selfie con desconocidos** | Igual, con la cámara frontal. | Votación. |
| 6 | **Foto con el mesero** | El capitán sube una foto. No se puede cambiar: cuenta la primera. | Gana por orden de llegada: las primeras 3 mesas. |
| 7 | **Outfit de la mesa** | Igual que creativa. | Votación. |
| 8 | **Cara de tequila** | Igual que creativa. | Votación. |
| 9 | **Piedra, papel o tijera** | Al lanzar, el servidor revuelve las mesas y las empareja. Si son impares, una descansa: «Esta ronda tu mesa descansa». Marcador del duelo: «[Mesa] 1 - 0 [Rival]». En «Ronda N de 3», el capitán elige «piedra», «papel» o «tijera»; los demás ven «Tu capitán elige…» o «Tu capitán elige: listo». Luego se revela: «Ustedes [jugada] · Ellos [jugada]» y «Ganaron la ronda», «Perdieron la ronda» o «Empate». | Al mejor de 3. Si una mesa no elige y la otra sí, gana la que eligió. Gana el duelo quien gane más rondas → 10 pts. Si empatan, toman los dos. |
| 10 | **El vaso escondido** | Tres vasos. «Mira dónde está la pelotita» (2.5 s, el vaso se levanta) → «Síguela» (10 intercambios en 6 s, iguales en todos los cels) → «¿En qué vaso está? Toca uno» (solo el capitán; los demás «Tu capitán elige el vaso»). Al final se levanta el vaso correcto: «Atinaron», «Fallaron» o «Su mesa no eligió». | **Todas** las mesas que atinan ganan 10. |

**3.6.4 Votación de fotos**
- Cuando acaba el tiempo de subir, durante 60 s se muestra la galería: «Vota · N s».
- Cada foto lleva el nombre de la mesa o «Tu mesa».
- «Toca la foto que más te guste (no la de tu mesa)».
- **1 voto por persona, nunca por su propia mesa**, solo por mesas que subieron foto.
  - Mensajes: «Voto registrado.», «Ya votaste», «No puedes votar por tu mesa.», «Ninguna mesa subió foto».
- **Ganadores:** se ordena por votos y, si empatan, va primero quien subió antes. Una foto sin votos también participa.

**3.6.5 Puntos y resultado**
- **Puntos:** 1er lugar 10, 2do 6, 3ro 3. Solo cuentan las mesas con valor mayor que 0. Piedra, papel o tijera y el vaso dan 10 a cada ganador.
- **Las mesas que no ganan puntos «toman»** (incluidas las que no jugaron). Excepciones: en piedra, papel o tijera toman solo las que perdieron o empataron su duelo (la que descansó no gana ni toma); en el vaso toman todas las que fallaron o no eligieron.
- **Al cerrar** sale una pantalla a cada quien:
  - **Ganaron:** fondo dorado mostaza, «+N pts», «Lugar N · [Mesa]», celebración y vibración [300,100,300].
  - **Les toca tomar:** fondo vino, «Su mesa toma un shot», vibración [200,80,200].
  - **Otro caso:** «Sin puntos esta vez».
  - **Siempre:** el podio con los 3 primeros (con su foto, en juegos de foto) o «Nadie ganó puntos», y los botones «Ver marcador» / «Cerrar».
- **Marcador en vivo:** suma de los resultados de la noche más los ajustes del staff. Ordena por puntos y, si empatan, por número de mesa. Ventana «Marcador en vivo» que se recarga cada 3 s («Todavía no hay mesas.» si está vacío).
- **Resultado perezoso:** el servidor no tiene reloj; calcula el resultado la primera vez que alguien pregunta después del cierre.

**3.6.6 Panel del staff**
- Se abre con el botón «Staff» y pide el PIN: «Staff: escribe tu PIN.». Con el PIN correcto se recuerda mientras la pestaña siga abierta.
- **Contenido:**
  - «Panel del staff» / «Antro: [antro]»
  - «En curso: [juego]» + «Cancelar reto», o «Sin reto en curso».
  - Los 10 juegos, cada uno con «Lanzar» (desactivado si hay un reto). Categorías y Foto más creativa tienen un selector de tema («Tema al azar» o uno de la lista).
  - «Ajustar puntos»: campos Mesa y «+/- pts» (máximo ±100 por ajuste) y el botón «Aplicar».
  - «Canjear código de shot»: campo «PB-XXXXXX» y «Canjear» → «Canjeado: [apodo] · mesa N».
  - «Cerrar».
- **Mensajes:**
  - «Reto lanzado.», «Reto cancelado.», «Puntos ajustados.».
  - Errores: «PIN incorrecto.», «Código no válido.», «Ese código ya se canjeó.», «Se necesitan al menos 2 mesas.».

**3.6.7 Colores de mesa:** `#c9a46a`, `#efe8d8`, `#6B1E2E`, `#1F4A38`, `#1B3470`, `#B8892B`, `#b9b3a4`, `#223765`. La mesa N toma el color `(N−1) mod 8` de esta lista.

**3.6.8 «Gana un shot» (tragamonedas)**
- **Quién decide:** el servidor. Probabilidad de ganar: **1 en 500** (variable `SLOT_PROB`).
- **Límite:** **1 tirada cada 15 minutos por persona**, controlado en el servidor. Si intenta antes: «Espera tu siguiente tirada».
- **Al tocar:**
  1. Se abre la pantalla con el logo, «Gana un shot» y 3 rodillos girando.
  2. Los rodillos tienen 6 símbolos de línea dorada: agave, caballito, limón, sal, botella y estrella. Se cambian cada 70–90 ms con un clic de sonido.
  3. Paran uno por uno: a los 0.9 s, 0.5 s después y 0.6 s después (1.2 s si los dos primeros son iguales, para crear tensión). Cada uno vibra 25 ms y suena.
- **Pierde:** 3 símbolos distintos (65 %) o 2 iguales (35 %) → «Casi. Esta vez no» o «Esta vez no», y «Vuelve a intentar en 15 minutos».
- **Gana:** 3 iguales, fondo dorado mostaza, «Ganaste un shot», celebración, vibración [500,120,500,120,900] y el bloque:
  - «Enséñale este código al mesero»
  - Código `PB-XXXXXX`: 6 caracteres sin O, 0, I ni 1.
  - «Sin canjear · solo se usa una vez»
- **Botones al ganar:**
  - «Entregar (solo staff)»: pide el PIN, marca el código como canjeado («Canjeado» / «Salud. Shot entregado.»).
  - «Cerrar».
- **Lo que guarda el cel:** los últimos 5 códigos ganados.

**3.6.9 Avisos push**
- **Al tocar «Activar avisos»:**
  - Pide permiso y suscribe el cel al antro. Éxito: «Listo: te avisamos cuando haya reto.».
  - En iPhone sin la app agregada a inicio: «**En iPhone, los avisos solo llegan si agregas la app a tu inicio.** Toca Compartir y luego «Agregar a inicio». Ábrela desde ahí y activa los avisos.».
- **Otros mensajes:**
  - «Este celular no permite avisos. Con la app abierta te llegan igual.»
  - «Los avisos todavía no están configurados.» (faltan las llaves VAPID)
  - «Sin permiso no te podemos avisar. Con la app abierta te llegan igual.»
  - «No se pudieron activar los avisos.»
- **La notificación:** vibra [200,100,200] y al tocarla abre `./?antro=X&mvm=1#antro`. Las suscripciones caducan a las 24 h.

**3.6.10 Cada cuánto pregunta el cel al servidor**

| Situación | Cada cuánto |
|---|---|
| En la pantalla de Mesa vs Mesa con reto activo | 2 s |
| En la pantalla de Mesa vs Mesa sin reto | 5 s |
| En otra pantalla, si ya entró a una mesa en las últimas 12 h | 12 s |
| Con la app en segundo plano | 30 s |

Los relojes de la pantalla se actualizan cada 250 ms con la hora del servidor (se corrige el desfase del cel).

---

## 4. Catálogo completo de retos, cartas y preguntas

Generado directo de los archivos de datos. La numeración (R, B, A, M y los números de cada modo) es de este documento, para poder hablar de cada uno.

Convenciones en los textos:
- **La Peda:** `{j}` es el jugador o equipo al que le toca; `{j2}` es otro jugador o equipo al azar.
- **Ruleta y botella:** «quien giró» es quien giró la botella o la ruleta.
- **«Si no quiere, tú tomas.»:** al final de un reto, en la pantalla sale aparte, en chico.

### 4.1 La Peda: 154 cartas (`public/lapeda-data.js`)

#### Modo Pre (`pre`) · 40 cartas

1. El que tenga el cumpleaños más cercano toma 1.
2. {j}, elige a alguien para que tome contigo. Si no quiere, tú tomas.
3. Todos los que traen tenis toman 1.
4. {j} y {j2}: piedra, papel o tijera. El que pierde toma 1.
5. El último en tocar el piso toma 1.
6. {j} dice una categoría. El que no responda en 5 segundos, toma.
7. Todos los que vinieron en coche toman 1. Y hoy no manejan.
8. {j}, cuenta algo random de ti o toma 1.
9. El más alto de la mesa reparte 2 tragos.
10. {j} arranca un «Yo nunca». Quien sí lo haya hecho, toma 1.
11. El que revisó su cel en los últimos 5 minutos toma 1.
12. Brindis grupal con Palma Blanca: ¡por esta noche!
13. {j} imita a {j2}. Si nadie adivina quién es, {j} toma.
14. El que tenga menos batería en el cel toma 1.
15. Todos los zurdos toman 1.
16. {j}, di un trabalenguas sin equivocarte o toma 1.
17. El de la ropa más clara reparte 2 tragos.
18. {j} dice 3 cosas que tiene en común con {j2}. Si no puede, los dos toman.
19. El que haya llegado al último toma 1.
20. {j} cuenta cómo conoció a {j2}. Si {j2} lo corrige, {j} toma.
21. Todos los que tengan hermanos mayores toman 1.
22. {j} elige una canción. El primero que adivine el artista reparte 1.
23. El que tenga la foto de perfil más vieja toma 1.
24. {j}, haz tu mejor paso de baile o toma 1.
25. Los que nacieron en la misma estación del año que {j} brindan juntos.
26. {j} dice el nombre de todos en la mesa en 10 segundos. Si falla, toma 1.
27. El último que haya viajado en avión reparte 1.
28. {j} y {j2} intercambian lugar hasta la siguiente ronda. Si no quiere, tú tomas.
29. Todos los que traigan algo negro toman 1.
30. {j}, adivina el signo zodiacal de {j2}. Si fallas, tomas 1.
31. El que tenga más apps abiertas en el cel toma 1.
32. {j} inventa un brindis de 10 segundos. Todos brindan con Palma Blanca.
33. Los que prefieren playa sobre ciudad toman 1.
34. {j} dice su peor canción favorita. Quien la conozca, toma 1.
35. El que haya dormido menos anoche reparte 1.
36. {j} habla con acento de otro país hasta su próximo turno.
37. Todos los que tengan mascota toman 1.
38. {j} y {j2}: el primero que diga 5 marcas de carros gana. El otro toma 1.
39. El que más se haya reído hasta ahora toma 1.
40. {j} elige a quién de la mesa llevaría a una isla desierta y explica por qué.

#### Modo Peda (`peda`) · 40 cartas

1. Shot grupal de Palma Blanca. ¡Salud!
2. {j} se echa un shot.
3. {j} y {j2} se echan un shot juntos. Si no quiere, tú tomas.
4. El que perdió el último juego toma 2.
5. Cascada: empieza {j}. Nadie para hasta que el de antes pare.
6. {j} elige: shot o reto que le ponga la mesa.
7. Todos toman 1. Sin preguntas.
8. {j} reparte 2 tragos como quiera.
9. El que traiga algo rojo se salva. Los demás toman 1.
10. {j} dice el abecedario al revés o toma 1.
11. {j}, termínate tu bebida. Si es grande, con la mitad basta.
12. {j} elige a alguien. Esa persona toma 1. Si no quiere, tú tomas.
13. Aguanten la risa 10 segundos. El primero que se ría toma.
14. {j} y {j2} intercambian bebidas por una ronda. Si no quiere, tú tomas.
15. {j} lanza una moneda. Cara toma 1, cruz reparte 1.
16. Los últimos 2 en levantar la mano toman 1.
17. {j} inventa una regla para la mesa. El que la rompa, toma.
18. Categorías: {j} empieza con «tipos de tequila». El que se trabe, toma.
19. {j} canta el coro de una canción. Si la mesa no la reconoce, toma 1.
20. Todos los que tengan algo de mezclilla toman 1.
21. {j} y {j2}: duelo de miradas. El primero que parpadee, toma.
22. El que tenga la bebida más llena toma 1.
23. {j} es el rey de los pulgares: cuando ponga el pulgar en la mesa, el último en copiarlo toma.
24. Brindis con Palma Blanca por {j2}. {j} dice por qué.
25. {j} dice 3 palabras que rimen con «palma». Si no puede, toma 1.
26. Ronda de agua para todos. Sí cuenta, y mañana lo agradecen.
27. {j} elige un compañero de shot para el resto de la ronda: {j2} o quien quiera. Si no quiere, tú tomas.
28. El que haya dicho «ya me voy» hoy toma 1.
29. {j} narra lo que pasa en la mesa como partido de futbol. Si se ríe, toma.
30. Todos los que ya mandaron una historia hoy toman 1.
31. {j} reta a {j2} a piedra, papel o tijera. El que pierda, toma 2.
32. Silencio total por 15 segundos. El primero que hable, toma.
33. {j} pide una canción y toda la mesa canta el coro.
34. El que tenga el nombre más largo reparte 2.
35. {j}, haz una porra para la mesa o toma 1.
36. Todos los que estén sentados a la derecha de {j} toman 1.
37. {j} y {j2} brindan con los brazos entrelazados. Si no quiere, tú tomas.
38. El que tenga más fotos de comida en el cel toma 1.
39. {j} dice algo que nunca ha hecho. Quien sí lo haya hecho, toma 1.
40. Shot de la amistad: {j} elige con quién se lo toma. Si no quiere, tú tomas.

#### Modo After (`after`) · 40 cartas

1. {j}, lee tu último mensaje enviado en voz alta o toma 2.
2. Voten al más fiestero de la mesa. Esa persona toma 1.
3. {j} confiesa algo que nadie en la mesa sabe o toma 2.
4. Todos los que ya se arrepienten de algo hoy toman 1.
5. {j} le dice algo bonito a {j2} sin reírse. Si se ríe, toma.
6. {j} cuenta cuál es su plan perfecto de domingo.
7. {j}, enseña la última foto de tu galería o toma 2.
8. {j} y {j2} se dicen un cumplido. El que se ría, toma.
9. El que haya llorado viendo una película este año toma 1.
10. Voten: ¿quién va a estar más cansado mañana? Esa persona toma 1.
11. {j}, cuenta tu recuerdo favorito con alguien de la mesa.
12. {j} cuenta la anécdota más chistosa de una fiesta o toma 2.
13. El que se haya tomado una selfie hoy toma 1.
14. {j} elige a quién le confiaría las llaves de su casa y le explica por qué.
15. {j}, ¿cuál es tu sueño más grande? Si no quieres contestar, toma 1.
16. Todos dicen qué es lo que más valoran de {j}.
17. {j} cuenta qué le enseñaron sus papás que nunca se le va a olvidar.
18. {j} y {j2}: ¿quién es más probable que se haga famoso? La mesa vota y el elegido toma 1.
19. {j}, ¿qué canción te recuerda a esta noche? Pónganla.
20. El que haya mandado un audio de más de 2 minutos hoy toma 1.
21. {j} cuenta el momento más vergonzoso de su semana o toma 2.
22. {j} le da las gracias a {j2} por algo, en serio.
23. Todos los que quieran que esta noche no se acabe toman 1.
24. {j}, ¿qué es lo que más te gusta de tu ciudad?
25. {j} dice a dónde se iría de viaje mañana y con quién de la mesa.
26. Ronda de agua para todos. Los campeones se hidratan.
27. {j}, ¿cuál fue tu primera impresión de {j2}? Sé honesto.
28. {j} cuenta qué es lo que más disfruta de su trabajo o de lo que estudia.
29. El que haya cantado en voz alta hoy reparte 1.
30. {j} elige: contar un secreto inofensivo o tomar 2.
31. Brindis con Palma Blanca por los amigos que están y los que faltan.
32. {j}, ¿qué te hace muy feliz y casi nadie sabe?
33. {j} y {j2} cuentan juntos la historia de cómo se hicieron amigos.
34. Voten al que da los mejores consejos. Esa persona reparte 2.
35. {j}, ¿qué le dirías a tu yo de hace 5 años?
36. El último que haya dicho «te quiero» a alguien de la mesa, que lo diga ahorita.
37. {j} cuenta la mejor noche de su vida en 30 segundos.
38. {j}, elige a alguien de la mesa y dile por qué es importante para ti.
39. Todos los que ya tienen sueño toman agua y siguen jugando.
40. {j} propone el plan para la próxima vez que se junten. La mesa vota si va.

#### Modo Hot (`hot`) · 34 cartas

1. {j}, dale un beso en el cachete a quien tú elijas o toma 1. Si no quiere, tú tomas.
2. {j}, ¿a quién de la mesa besarías? Dilo o toma 2.
3. {j} y {j2}: 10 segundos de contacto visual. El primero que se ría toma 1.
4. {j}, susúrrale algo atrevido al oído a {j2} o toma 1. Si no quiere, tú tomas.
5. {j}, dile a {j2} qué es lo que más te gusta de su físico o toma 1.
6. Todos los que tengan crush en esta mesa toman 1. Sin decir quién.
7. {j}, baila pegadito con {j2} durante una canción o toma 2. Si no quiere, tú tomas.
8. {j}, elige a alguien para que se siente en tus piernas una ronda o toma 1. Si no quiere, tú tomas.
9. {j}, cuenta tu peor beso o toma 2.
10. {j}, ¿quién de la mesa tiene los labios más bonitos? Dilo o toma 1.
11. Yo nunca he besado a alguien de esta mesa. Quien sí, toma 1.
12. Yo nunca he mandado un mensaje del que me arrepentí. Quien sí, toma 1.
13. {j}, abraza a {j2} por 10 segundos o toma 1. Si no quiere, tú tomas.
14. {j}, enséñale a la mesa el último emoji que le mandaste a tu crush o toma 2.
15. Voten: ¿quién de la mesa liga más? Esa persona toma 1.
16. {j}, haz tu mejor cara de seductor/a. Si alguien se ríe, todos toman 1.
17. {j}, dale tu mejor línea para ligar a {j2}. Si {j2} sonríe, {j2} toma 1.
18. {j}, ¿beso o shot? Elige y cúmplelo con quien tú quieras. Si no quiere, tú tomas.
19. {j} y {j2}: piedra, papel o tijera. El que gane elige: beso en el cachete o shot para el que perdió. Si no quiere, tú tomas.
20. {j}, confiesa quién te parece más guapo/a de la mesa o toma 2.
21. {j}, tómale la mano a {j2} hasta tu próximo turno o toma 1. Si no quiere, tú tomas.
22. Todos los solteros toman 1. Los que «están saliendo con alguien», toman 2.
23. {j}, cuenta en dónde fue tu beso más random o toma 2.
24. {j}, cambia de lugar y siéntate junto a quien te guste o toma 1. Si no quiere, tú tomas.
25. {j}, ¿a quién de la mesa llevarías a una cita? Dilo o toma 2.
26. {j}, dale un masaje de hombros de 20 segundos a {j2} o toma 1. Si no quiere, tú tomas.
27. {j}, imita cómo coqueteas. Si a la mesa no le convence, toma 1.
28. {j}, lee en voz alta el último mensaje que le mandaste a tu crush o toma 3.
29. {j} elige a dos personas de la mesa para que brinden con los brazos entrelazados. Si no quiere, tú tomas.
30. Kiss or slap: {j} elige a alguien. Esa persona decide: beso en el cachete o palmadita en la mano. Si nadie se anima, los dos toman 1.
31. {j}, ¿qué es lo primero que te fijas en alguien? Contesta o toma 1.
32. {j}, dile un piropo a cada persona de la mesa. Si te trabas, toma 1.
33. {j}, ¿tu crush está en esta mesa? Sí o no. Si no contestas, toma 2.
34. Shot de la tensión: {j} elige con quién se lo toma, mirándose a los ojos. Si no quiere, tú tomas.

Total de cartas de La Peda: **154** (la Mixta usa las 120 de Pre, Peda y After).

### 4.2 Ruleta del Modo Antro: 35 opciones (`public/data/ruleta.js`)

Las columnas de probabilidad se explican en 5.2.

#### Shots (`shots`) · 6 opciones · 10 puntos

| # | Texto en la rebanada | Texto en grande | Peso | Extras | Aparece en la ruleta | Le toca |
|---|---|---|---|---|---|---|
| R1 | SHOT PARA TI | Shot para ti | 1 | — | 45.7 % | 5.8 % |
| R2 | SHOT DERECHA | Shot para el de tu derecha. Si no quiere, tú tomas. | 1 | — | 45.7 % | 5.7 % |
| R3 | TOMA CONMIGO | Elige a alguien para que tome contigo. Si no quiere, tú tomas. | 1 | — | 45.7 % | 5.8 % |
| R4 | ELLOS / ELLAS | Todos los hombres toman | 1 | variantes: «Todos los hombres toman» / «Todas las mujeres toman» | 45.9 % | 5.8 % |
| R5 | MENOS PILA | Shot para quien tenga el celular con menos pila | 1 | — | 45.8 % | 5.8 % |
| R6 | SHOT 10 SEG | Shot de 10 segundos | 0.3 | cuenta de 10 s | 15.9 % | 0.7 % |

#### Besos (`besos`) · 7 opciones · 25 puntos

| # | Texto en la rebanada | Texto en grande | Peso | Extras | Aparece en la ruleta | Le toca |
|---|---|---|---|---|---|---|
| R7 | BESO BOCA | Beso en la boca a quien tú elijas. Si no quiere, tú tomas. | 1 | — | 25.6 % | 3.2 % |
| R8 | BESO CACHETE | Beso en el cachete a quien tú elijas. Si no quiere, tú tomas. | 1 | — | 25.7 % | 3.3 % |
| R9 | LA MESA ELIGE | La mesa elige a quién le das un beso. Si no quiere, tú tomas. | 1 | — | 25.7 % | 3.2 % |
| R10 | GIRA DE NUEVO | Gira otra vez: a quien salga, te besa el cachete. Si no quiere, tú tomas. | 1 | — | 25.7 % | 3.3 % |
| R11 | MÁS GUAPA | Besa a quien te parezca más guapa (o shot). Si no quiere, tú tomas. | 1 | — | 25.7 % | 3.3 % |
| R12 | BESO O SHOT | Beso o shot: la persona que elijas decide. Si no quiere, tú tomas. | 1 | — | 25.7 % | 3.2 % |
| R13 | KISS OR SLAP | Kiss or slap. Si no quiere, tú tomas. | 1 | — | 25.7 % | 3.3 % |

#### Contacto (`contacto`) · 4 opciones · 15 puntos

| # | Texto en la rebanada | Texto en grande | Peso | Extras | Aparece en la ruleta | Le toca |
|---|---|---|---|---|---|---|
| R14 | BAILE | Baile pegadito. Si no quiere, tú tomas. | 1 | — | 13.2 % | 1.7 % |
| R15 | DE LA MANO | Toma de la mano a alguien hasta tu próximo turno. Si no quiere, tú tomas. | 1 | — | 13.2 % | 1.7 % |
| R16 | BAILE MESA | Baila con la persona que elija la mesa. Si no quiere, tú tomas. | 1 | — | 13.2 % | 1.6 % |
| R17 | CAMBIA LUGAR | Cambia de lugar y siéntate junto a quien te guste. Si no quiere, tú tomas. | 1 | — | 13.3 % | 1.7 % |

#### Atrevidas (`atrevidas`) · 2 opciones · 15 puntos

| # | Texto en la rebanada | Texto en grande | Peso | Extras | Aparece en la ruleta | Le toca |
|---|---|---|---|---|---|---|
| R18 | SUSURRO | Susúrrale algo atrevido al oído a alguien. Si no quiere, tú tomas. | 1 | — | 13.2 % | 1.7 % |
| R19 | CONFIESA | Confiesa quién de la mesa te parece más guapo/a | 1 | — | 13.1 % | 1.7 % |

#### Con extraños (`extranos`) · 4 opciones · 20 puntos

| # | Texto en la rebanada | Texto en grande | Peso | Extras | Aparece en la ruleta | Le toca |
|---|---|---|---|---|---|---|
| R20 | SHOT VECINOS | Shot con alguien de la mesa de al lado. Si no quiere, tú tomas. | 1 | — | 13.2 % | 1.7 % |
| R21 | SHOT EXTRAÑO | Shot con un extraño del antro. Si no quiere, tú tomas. | 1 | — | 13.2 % | 1.7 % |
| R22 | FOTO EXTRAÑO | Foto con un extraño. Si no quiere, tú tomas. | 1 | abre la cámara | 13.1 % | 1.7 % |
| R23 | FOTO VECINOS | Foto con la mesa de al lado. Si no quiere, tú tomas. | 1 | abre la cámara | 13.2 % | 1.7 % |

#### Misión (`misiones`) · 12 opciones · 30 puntos

| # | Texto en la rebanada | Texto en grande | Peso | Extras | Aparece en la ruleta | Le toca |
|---|---|---|---|---|---|---|
| R24 | INVÍTALE | «La ruleta me obligó a invitarte un shot» Si no quiere, tú tomas. | 1 | sin alcohol: ««La ruleta me obligó a invitarte un drink» Si no quiere, tú tomas agua.» | 20.2 % | 2.5 % |
| R25 | SHOT GUAPA | Shot con la persona más guapa del antro. Si no quiere, tú tomas. | 1 | — | 20.3 % | 2.6 % |
| R26 | FOTO GUAPA | Foto con la persona más guapa del antro. Si no quiere, tú tomas. | 1 | abre la cámara | 20.4 % | 2.5 % |
| R27 | INSTAGRAM | Pide su Instagram a quien te gusta (o shot). Si no quiere, tú tomas. | 1 | — | 20.4 % | 2.6 % |
| R28 | CUMPLIDO | Dile un cumplido a tu crush | 1 | — | 20.4 % | 2.6 % |
| R29 | TRÁELA | Trae a quien te gusta a girar la ruleta. Si no quiere, tú tomas. | 1 | — | 20.4 % | 2.6 % |
| R30 | TU NOMBRE | «Adivino tu nombre. Si fallo, tomo shot. ¿Eres...?» | 1 | — | 20.3 % | 2.5 % |
| R31 | GIRA JUNTOS | Gira con quien te gusta: lo que salga, juntos. Si no quiere, tú tomas. | 1 | — | 20.3 % | 2.6 % |
| R32 | PIEDRA PAPEL | Piedra, papel o tijera con tu crush: quien gane elige. Si no quiere, tú tomas. | 1 | — | 20.3 % | 2.6 % |
| R33 | SU NÚMERO | «La ruleta me pidió tu número. ¿Me lo das?» Si no quiere, tú tomas. | 1 | — | 20.3 % | 2.6 % |
| R34 | INVÍTALE PB | Invítale un Palma Blanca a quien te gusta. Si no quiere, tú tomas. | 1 | sin alcohol: «Invítale un drink sin alcohol a quien te gusta. Si no quiere, tú tomas agua.» | 20.2 % | 2.6 % |
| R35 | PICKUP LINE | Pickup line a la persona más guapa del antro | 1 | tipo: pickup | 20.3 % | 2.5 % |

Total de opciones de la ruleta: **35**.

### 4.3 Pickup lines: 11 (`public/data/pickup-lines.js`)

Salen en la opción R35 de la ruleta, al azar, sin repetir la última.

1. «¿Tienes nombre o te puedo llamar mía?»
2. «No te conozco, pero quiero conocerte»
3. «Te vi y no me gusta que no nos conozcamos»
4. «¿Crees en el amor a primera vista o vuelvo a pasar?»
5. «¿Qué es lo que hace que una noche normal se vuelva una noche que nunca olvidas?»
6. «Vengo a presentarme porque si no lo hago, me voy a arrepentir toda la noche»
7. «Te vi y tenía que venir a conocerte»
8. «Oye, disculpa, estás guapísima y tenía que hablarte»
9. «Vi que eras muy penosa para saludarme, entonces yo te ayudo»
10. Lee su palma y dile: «Te veo en un futuro… conmigo»
11. «Si me haces reír, te doy mi número»

Total: **11**.

### 4.4 Retos entre mesas: 9 (`public/data/retos.js`)

| # | Reto | Puntos |
|---|---|---|
| A1 | Brinda a lo lejos con otra mesa. Si no quiere, tú tomas. | 10 |
| A2 | Haz que otra mesa levante sus vasos. Si no quiere, tú tomas. | 20 |
| A3 | Choca la mano con alguien de otra mesa. Si no quiere, tú tomas. | 10 |
| A4 | Foto de tu mesa con la mesa de al lado. Si no quiere, tú tomas. | 30 |
| A5 | Toda tu mesa baila 15 segundos parados | 20 |
| A6 | Consigue que otra mesa te salude. Si no quiere, tú tomas. | 10 |
| A7 | Intercambia un shot con otra mesa. Si no quiere, tú tomas. | 30 |
| A8 | Que alguien de otra mesa gire tu ruleta. Si no quiere, tú tomas. | 20 |
| A9 | Toda tu mesa toma al mismo tiempo | 10 |

Total: **9**.

### 4.5 Gira la botella: 24 retos (`public/data/botella.js`)

Los puntos son los de la categoría (tabla de 5.3).

#### Shots (`shots`) · 5 retos · 10 puntos

- **B1.** Shot con quien giró la botella. Si no quiere, tú tomas.
- **B2.** Shot con brazos cruzados con quien giró. Si no quiere, tú tomas.
- **B3.** Elige a alguien para tomar contigo. Si no quiere, tú tomas.
- **B4.** Tú y tus dos vecinos: shot. Si no quiere, tú tomas.
- **B5.** Quien giró elige quién toma contigo. Si no quiere, tú tomas.

#### Besos (`besos`) · 6 retos · 25 puntos

- **B6.** Beso en el cachete a quien giró. Si no quiere, tú tomas.
- **B7.** Beso en la boca a quien tú elijas. Si no quiere, tú tomas.
- **B8.** La mesa elige a quién besas. Si no quiere, tú tomas.
- **B9.** Kiss or slap con quien giró. Si no quiere, tú tomas.
- **B10.** Beso o shot: quien giró decide. Si no quiere, tú tomas.
- **B11.** Beso en la mano a quien te guste. Si no quiere, tú tomas.

#### Contacto (`contacto`) · 5 retos · 15 puntos

- **B12.** Baile pegadito con quien giró. Si no quiere, tú tomas.
- **B13.** Siéntate en las piernas de quien giró. Si no quiere, tú tomas.
- **B14.** Abrazo de 10 segundos a quien elijas. Si no quiere, tú tomas.
- **B15.** Toma la mano de quien giró hasta tu turno. Si no quiere, tú tomas.
- **B16.** Masaje de hombros a quien giró. Si no quiere, tú tomas.

#### Atrevidas (`atrevidas`) · 6 retos · 15 puntos

- **B17.** Susúrrale algo atrevido a quien giró. Si no quiere, tú tomas.
- **B18.** Confiesa quién de la mesa te gusta
- **B19.** Tu mejor piropo a quien giró. Si no quiere, tú tomas.
- **B20.** 10 segundos mirando a quien giró sin reírte. Si no quiere, tú tomas.
- **B21.** Enseña la última foto de tu galería
- **B22.** Imita cómo coqueteas con alguien de la mesa

#### Misión (`misiones`) · 2 retos · 30 puntos

- **B23.** Trae a alguien de otra mesa a girar. Si no quiere, tú tomas.
- **B24.** Pide su Instagram a alguien de otra mesa. Si no quiere, tú tomas.

Total: **24**.

### 4.6 Mesa vs Mesa: 10 juegos y sus temas (`public/data/mesa-vs-mesa.js`)

| # | Tipo interno | Nombre | Instrucción que se ve |
|---|---|---|---|
| M1 | `tap` | Tap battle | Pícale lo más rápido que puedas |
| M2 | `shake` | Shake battle | Agita tu cel lo más fuerte que puedas |
| M3 | `categorias` | Categorías | Escriban todas las que puedan en 1 minuto |
| M4 | `creativa` | Foto más creativa | El capitán sube una foto en 2 minutos |
| M5 | `selfie` | Selfie con desconocidos | Selfie con la mayor cantidad de gente de otras mesas |
| M6 | `mesero` | Foto con el mesero | Las primeras 3 mesas en subirla ganan |
| M7 | `outfit` | Outfit de la mesa | Foto grupal: gana el mejor look |
| M8 | `cara` | Cara de tequila | Foto justo después del shot |
| M9 | `ppt` | Piedra, papel o tijera | Duelo contra otra mesa, al mejor de 3 |
| M10 | `vaso` | El vaso escondido | Sigue la pelotita y elige el vaso |

**Temas de Categorías (10):**

1. Marcas de tequila
2. Canciones de banda
3. Antros de Guadalajara
4. Cosas que hay en una peda
5. Canciones de Bad Bunny
6. Bebidas con tequila
7. Pretextos para no ir a trabajar
8. Equipos de futbol
9. Cosas que se pierden en el antro
10. Palabras que riman con shot

**Temas de Foto más creativa (8):**

1. Portada de disco
2. Foto de boda
3. Anuncio de tequila
4. Póster de película
5. Foto de graduación
6. Portada de revista
7. Banda de rock
8. Foto familiar de los 90

---

## 5. Ruletas

### 5.1 Ruleta del Modo Antro: armado (`antro.js:551-668`, `data/ruleta.js`)

- **8 espacios** (`espacios: 8`; se acepta de 2 a 12), todos del mismo tamaño en pantalla.
- **Antes de cada giro se arma una ruleta nueva:**
  1. Se quitan las opciones bloqueadas: la última que salió, y las que ya salieron en esta partida (5.4).
  2. **Mínimos por categoría:** al menos 2 de shots, 1 de besos y 1 de misiones.
  3. Se rellena hasta 8, al azar según el **peso** de cada opción.
  4. **Tope:** máximo 4 (la mitad) de una misma categoría.
  5. Si no alcanzan las opciones nuevas, se rellena con opciones que ya salieron, pero con peso 0: se ven en la ruleta pero no pueden tocar.
  6. **Acomodo:** dos rebanadas de la misma categoría nunca quedan juntas (contando la última con la primera). La categoría más repetida va en las posiciones pares, las demás en las nones, y luego se gira todo un número de lugares al azar.
- **Colores:** las rebanadas se alternan azul marino `#0F1D3A` con texto hueso y dorado mate `#C9A46A` con texto azul marino.
- **Texto de cada rebanada:**
  - Plus Jakarta Sans 800, en mayúsculas, a lo largo del radio.
  - Tamaño: 15 px; 12.5 px si tiene más de 9 letras; 11 px si tiene más de 12.
  - El texto que quedaría de cabeza (en la mitad izquierda) se voltea.
- **Trazos:**
  - Líneas finas hueso (35 % de opacidad) entre rebanadas.
  - Anillo azul marino de 12 px con un filete dorado por dentro y otro por fuera.
  - 32 puntitos dorados alrededor.
- **Centro:** círculo azul marino con borde dorado y la palma de Palma Blanca en hueso.
- **Aguja:** delgada, dorada, arriba, con un circulito en la punta de arriba.

### 5.2 Ruleta: probabilidad de cada opción

- **Cuál toca:** **no depende del ángulo**. Se elige una de las 8 rebanadas al azar según su peso, y después la ruleta se anima para caer en esa rebanada (en un punto al azar dentro del 70 % central de la rebanada).
- **Pesos:** todas pesan 1, menos «SHOT 10 SEG» (0.3).
- **Columnas de la tabla 4.2** (simulación de 300 000 primeros giros, sin historial):
  - «Aparece en la ruleta»: qué tan seguido la opción sale entre las 8 rebanadas.
  - «Le toca»: la probabilidad de que caiga en ella.
- **Cómo cambian durante una partida:** por la regla de no repetir (5.4), las que ya salieron dejan de aparecer hasta que salga toda su categoría.
- **Por categoría, en el primer giro:** shots ≈ 29.6 %, besos ≈ 22.8 %, misiones ≈ 30.8 %, contacto ≈ 6.7 %, extraños ≈ 6.8 %, atrevidas ≈ 3.4 %.
  - Los mínimos de 2 shots, 1 beso y 1 misión hacen que esas categorías salgan más que su proporción en la lista.

### 5.3 Puntos por categoría (`data/ruleta.js → categorias`)

| Categoría | Nombre en la etiqueta | Puntos | Color de la pantalla | ¿Tiene botón «Shot»? |
|---|---|---|---|---|
| `shots` | Shots | 10 | vino `#6B1E2E` (azul `#1B3470` sin alcohol) | No |
| `besos` | Besos | 25 | verde `#1F4A38` | Sí |
| `contacto` | Contacto | 15 | verde | Sí |
| `atrevidas` | Atrevidas | 15 | verde | Sí |
| `extranos` | Con extraños | 20 | verde | Sí |
| `misiones` | Misión | 30 | verde | Sí |

- Una opción puede traer sus propios `puntos`; hoy ninguna los trae.
- **Cada casilla suma una sola vez por noche.** Si vuelve a salir: «Esa casilla ya te había salido: no suma puntos.».

### 5.4 No repetir en la ruleta y en la botella (`antro.js:628-651`)

- **Partida:** dura 12 h desde el primer giro. Ruleta y botella tienen partidas separadas.
- **Categorías que no son shots:** una opción que ya salió no vuelve a salir hasta que hayan salido **todas** las de su categoría. Entonces esa categoría se vacía y vuelve a empezar.
- **Shots:** sí se repiten, pero **nunca la misma dos veces seguidas** (la última siempre queda bloqueada).
- **Lo que se guarda:** la última opción y lo visto en la partida quedan en el cel, así que se respeta aunque cierre la app.

### 5.5 Tiempos, animación, sonido y vibración de la ruleta

| Momento | Qué pasa | Sonido | Vibración |
|---|---|---|---|
| Tocar «Girar» | El botón cambia a «Barajeando…» y la ruleta palpita (escala 0.98↔1.02 cada 0.17 s) | — | — |
| Barajeo | 5 cambios rápidos de rebanadas al azar, cada 65 ms; luego queda la ruleta real y espera 120 ms | Clic de triángulo de 900, 990, 1080… Hz por cambio; al final un tono de 1500 Hz | 6 ms por cambio |
| Arranque | El botón cambia a «Girando…» | — | 12 ms |
| Giro | **2.3 s**, 5 vueltas completas más lo necesario para caer; frena poco a poco (`1 − (1 − t)^4`) | Tic de 1800 Hz cada vez que la aguja pasa una rebanada (máximo uno cada 38 ms) | 6 ms por rebanada; 18 ms en el último 25 % del giro |
| Aguja | Da un golpecito (gira −12° y regresa, 0.12 s) en cada rebanada | — | — |
| Al detenerse | Los textos se vuelven a acomodar al derecho | Dos notas: 660 Hz y 990 Hz | 45 ms |
| Sale el reto | La pantalla de color se llena (0.42 s) y entra el texto (desde los 0.34 s) | — | 15 ms a los 0.38 s |

- **Duración total:** del toque al reto son unos 0.5 s de barajeo más 2.3 s de giro.
- **«Reducir movimiento» del sistema:**
  - Barajeo de 2 pasos y giro de 0.7 s con 1 vuelta.
  - Sin golpecito de aguja ni vibraciones de paso.
  - El color del reto aparece sin animación.
- **Sonidos:** se generan con el sintetizador del navegador (Web Audio); no hay archivos de audio.
- **Botones del reto:**
  - «SHOT» sale como «Shot» (o «Agua»); no sale en la categoría shots.
  - «Girar otra vez» sale en todos los retos.
  - Detalle completo en 2.5.4.
- **Regla de «15 minutos sin alcohol»: ya no existe.** Antes había una configuración `minutosEntreShots: 15` que no se usaba; se eliminó en el pulido. Hoy **no hay ningún límite de tiempo entre shots** en la ruleta. El único límite de 15 minutos es el del tragamonedas «Gana un shot» (3.6.8).

### 5.6 Gira la botella: tiempos

- **Giro de la imagen:** 5 vueltas más un ángulo al azar, en **2.4 s** (CSS `cubic-bezier(.12,.67,.1,1)`). El reto sale a los 2.45 s.
- **Mientras gira:** el botón dice «Girando…». Tics de 1600 Hz a los 0, 0.2, 0.45, 0.75, 1.15, 1.6 y 2.1 s, con vibración de 6 ms (18 ms en los dos últimos).
- **Al parar:** vibración de 45 ms y dos notas (660 y 990 Hz).
- **«Reducir movimiento»:** gira en 0.3 s y el reto sale a los 0.4 s.

### 5.7 Tragamonedas

Ver 3.6.8.

---

## 6. Lógica

### 6.1 No repetir y barajeo (resumen)

| Juego | Regla |
|---|---|
| La Peda | Mazo barajado (Fisher-Yates). No se repite ninguna carta hasta acabar el mazo; al rebarajar, no se repite la última. Turnos: vuelta barajada, todos una vez por vuelta. |
| Ruleta | 5.4. Partida de 12 h guardada en el cel. |
| Botella | 5.4, con su propia partida. |
| Retos | Bolsa barajada; no se repite hasta acabar; no se repite el último al rebarajar. Esto vive en memoria, así que se reinicia al recargar. |
| Pickup lines | Al azar, sin repetir la última. |
| Mesa vs Mesa | El staff elige el juego; el tema lo elige el staff o sale al azar (puede repetirse). |

### 6.2 Contadores y puntos del Modo Antro

- **Puntos de la persona** (`S.puntos`): se suman en Ruleta, Retos y Botella con el aviso «+N pts · [motivo]». Los motivos son «Ruleta», «Botella», «Misión», «Reto», «Pickup line», «Foto en el mural» y «Foto del reto».
- **Nueva noche:** al abrir el Modo Antro, si pasaron más de 12 h desde que empezó la noche, los puntos, las casillas cobradas y los retos hechos vuelven a 0. También vuelven a 0 al cambiar de antro (`?antro=`).
- **Envío al ranking:** se manda 1.2 s después de cada suma, solo si tiene apodo y más de 0 puntos.
- **El servidor:**
  - Acepta de 0 a 5000 puntos.
  - Límite: 60 envíos cada 10 min por cel y 600 por red.
  - Guarda a la persona con un hash de su identificador (nunca el identificador tal cual).

### 6.3 Tiempos que importan

| Qué | Tiempo |
|---|---|
| Fotos del muro | Se borran a las 24 h. El servidor las borra al pedir la lista y cada 10 min. |
| Ranking | Cada persona dura 12 h desde su primer punto |
| Puntos y casillas en el cel | 12 h |
| Partida de ruleta y botella | 12 h |
| Retos que suman | 1 vez cada 12 h por reto |
| Noche de Mesa vs Mesa | 14:00–14:00, hora de México |
| Tragamonedas | 1 tirada cada 15 min |
| Suscripción push | 24 h |
| Estadísticas | Se envían cada 30 s, o cada 20 eventos, o al salir de la app; se borran a los 90 días |
| Cola de Modo Antro (`tomala_pb_q`) | Se envía cada 45 s, al volver la señal y al salir de la app |

### 6.4 Modo sin alcohol

**La Peda** («Hoy no tomamos alcohol»), cambios exactos en el texto (`index.html:947-959`):

| Texto original | Se cambia por |
|---|---|
| «Shot grupal de Palma Blanca» | «Brindis grupal con agua» |
| «Shot de la amistad» | «Brindis de la amistad» |
| «se echan un shot juntos» | «brindan juntos con agua» |
| «se echa un shot» | «se toma un vaso de agua» |
| «compañero de shot» | «compañero de brindis» |
| «shot o reto» | «trago de agua o reto» |
| «un shot» | «un trago de agua» |
| «termínate tu bebida» | «termínate tu vaso de agua» |
| «toma/toman/tomas/tomar/reparte N» | «… N trago(s) de agua» |
| «con Palma Blanca» | «con lo que estén tomando» |

**Modo Antro** («Hoy no tomo»), cambios exactos (`antro.js:585-593`):

| Texto original | Se cambia por |
|---|---|
| «un shot de Palma Blanca» | «un drink sin alcohol» |
| «doble shot» | «doble trago de agua» |
| «shots» | «tragos de agua» |
| «shot» | «trago de agua» |
| «toman», «toma», «tomas» o «tomo» al final del texto | se le agrega « agua» |

- Si la opción trae `sinAlcohol`, se usa ese texto en lugar de los cambios.
- También cambian los textos de las rebanadas, el botón «Shot» (pasa a «Agua»), los textos de la pickup line y el color de los retos de shots (azul `#1B3470`).

### 6.5 Resumen final de La Peda (`index.html:1035-1139`)

- **Cuenta de tragos de una carta** (`tragosDe`):
  - Si dice «toma/toman/tomas/tomar N» → N.
  - Si dice «shot» o «termínate tu bebida» → 1.
  - Si dice «toma/tomar/tomen/tomas» → 1.
  - Si no → 0.
- **A quién se le cuenta:**
  - Cartas sin `{j}`: cuentan como «para todos».
  - Cartas con `{j}`: suman una carta a `{j}` con esos tragos pendientes.
  - Si también tienen `{j2}` y dicen «juntos», «se echan», «los dos», «intercambian» o «brindan», a `{j2}` también se le cuentan los tragos. Si no, a `{j2}` solo se le cuenta la carta.
- **Solo con «Lo tomó»** los tragos pendientes pasan a contarse.
- **Premios del resumen:**
  - «El más castigado»: más tragos; si empatan, más cartas.
  - «Protagonista»: más cartas.
  - «El más salvado»: menos tragos.
  - En el código también se calcula «el más valiente» (menos pasos), pero **no se muestra**.
- **Texto para copiar:**
  ```
  Resumen de La Peda · Palma Blanca
  N cartas · N min
  El más castigado: X (N tragos)
  Protagonista: X (N cartas)
  El más salvado: X

  Nombre: N cartas · N tragos
  ```
- **Imagen (1080×1920, PNG):**
  - Fondo azul marino.
  - «LA PEDA · RESUMEN» (dorado) y «ASÍ NOS FUE» (Bebas Neue, 128 px), con una línea dorada.
  - «[día] [mes] [año] · N cartas · N min».
  - Los premios en grande.
  - La tabla de jugadores (hasta 6, con «y N más»).
  - El logo y «TOMA CON RESPONSABILIDAD».

### 6.6 Lo que se guarda en el cel

**localStorage**

| Llave | Qué guarda |
|---|---|
| `pb.edad` | `"1"` si confirmó la edad. |
| `pb.dev` | Identificador anónimo al azar del navegador (estadísticas). |
| `pb.cola` | Estadísticas que no se han enviado (últimas 300). |
| `pb.premios` | Premios de botella: `[{code, type, ts, canjeado}]`. |
| `pb_muro_tokens` | Llave de borrado de cada foto que subió esta persona (`{id: llave}`); se limpian a las 24 h. |
| `lp_jugadores` | Jugadores de La Peda (máximo 20). |
| `lp_sinalcohol` | `"1"` si La Peda está sin alcohol. |
| `tomala_pb_q` | Cola de eventos del Modo Antro. |
| `tomala_pb_v1` | Estado del Modo Antro (objeto `S`, abajo). |

**Objeto `S` (`tomala_pb_v1`):**

| Campo | Qué es |
|---|---|
| `edad` | Pasó por la pantalla de edad. |
| `registrado` | Ya entró al Modo Antro (selfie o sin foto). |
| `nombre` | Apodo (máximo 15). |
| `mesa` | Número de mesa. |
| `device` | Identificador al azar del cel para Modo Antro, ranking y Mesa vs Mesa. |
| `sobrio` | «Hoy no tomo». |
| `puntos` | Puntos de la noche. |
| `nocheInicio` | Cuándo empezó la noche. |
| `antro` | Antro actual. |
| `ruletaHechos` | Casillas ya cobradas. |
| `retosHechos` | `{id: fecha}`. |
| `ruletaUltima` | Última opción de la ruleta. |
| `rlPartida`, `btPartida` | `{t, vistos: {categoria: [ids]}}`. |
| `mvmNoche` | Última vez que vio Mesa vs Mesa estando en una mesa. |
| `mvmPush` | Activó avisos. |
| `mvmMov` | Dio permiso de movimiento. |
| `slotProx` | Cuándo puede volver a tirar. |
| `slotCodigos` | Últimos 5 códigos ganados. |
| `whatsapp`, `permiso`, `hechos`, `premios`, `fotos` | Existen pero no se usan (ver 9). |

**sessionStorage** (dura mientras la pestaña esté abierta)

| Llave | Qué guarda |
|---|---|
| `pb_staff` | PIN del staff, para no volverlo a pedir. |
| `tomala_open`, `pb.abierta` | Marcan que ya se registró la apertura. |

### 6.7 Qué guarda el servidor (Netlify Blobs)

| Almacén | Llaves | Qué guarda |
|---|---|---|
| `muro-fotos` | `f/<ts>-<12hex>` | JPG con metadatos `nick`, `tipo` (selfie, ruleta o muro) y `th` (hash de la llave de borrado). |
| `ranking` | `r/<antro>/<hash>` | `{nick, puntos, inicio, ts}` |
| `mesa-vs-mesa` | `m/<antro>/<noche>/…` | `estado` `{reto, ultimo}`; `mesa/<n>`; `miembro/<n>/<jugador>`; `jug/<jugador>`; `r/<reto>/s/<mesa>/<jugador>` (tap, shake y categorías); `r/<reto>/f/<mesa>` (foto); `r/<reto>/v/<jugador>` (voto); `r/<reto>/p/<mesa>/<ronda>` (ppt); `r/<reto>/c/<mesa>` (vaso); `res/<reto>` (resultado); `marcador`; `ajustes`. |
| `mesa-vs-mesa` (globales) | `slot/<jugador>`, `cod/<código>`, `push/<antro>/<jugador>` | Última tirada, códigos de shot y suscripciones push. |
| `premios` | `canje/<código>`, `regalo/…`, `lim/<día>/…` | Canjes de botellas premiadas, regalos (sin uso, ver 9) y contadores de límites. |
| `eventos` | `ev/<día>/<ts>` | Lotes de estadísticas, solo con los campos `tipo`, `detalle`, `sobrio`, `src`, `device` y `ts`. |

### 6.8 Estadísticas: eventos que se registran

| Evento | Nombre en el panel |
|---|---|
| `app_abrir` | Aperturas de la app |
| `seccion` | Secciones abiertas |
| `edad_ok` | Confirmaron +18 |
| `edad_menor` | Dijeron ser menores |
| `peda_modo` | Partidas de La Peda (detalle: el modo) |
| `peda_fin` | Partidas terminadas |
| `peda_compartir` | Resúmenes compartidos |
| `apertura` | Modo Antro abierto |
| `registro` | Entradas al Modo Antro |
| `ruleta` | Giros de la ruleta del Antro (detalle: id de la opción) |
| `me_paso` | «Me paso» en la ruleta (botón Shot) |
| `pickup` | Pickup lines (si = número, no = rechazo) |
| `reto` | Retos hechos |
| `reto_shot` | Shot en Retos (sin nombre en el panel) |
| `botella` | Retos de la botella |
| `foto_muro` | Fotos subidas al muro |
| `foto_solo_cel` | Foto de reto guardada solo en el cel (sin nombre en el panel) |
| `foto_borrada` | Fotos borradas |
| `modo_sobrio` | Cambios a sin alcohol |
| `privacidad_abrir` | Aviso de privacidad abierto |
| `terminos_abrir` | Términos y bases abiertos |

- **Nombres en el panel que ya no se usan:** `paso`, `premio`, `mesa_vs_mesa` y `certificado` todavía tienen nombre, pero nada los registra.
- **Mesa vs Mesa:** **no** registra estadísticas.

### 6.9 Seguridad y límites del servidor

| Regla | Detalle |
|---|---|
| PIN del staff | Variable `STAFF_PIN` (mínimo 8 caracteres), comparado en el servidor sin revelar el tiempo. |
| Botellas premiadas | Firmadas con HMAC-SHA256 (`PREMIO_SECRET`, mínimo 16 caracteres). No se pueden inventar. |
| Llave de borrado del muro | Solo se guarda su hash. |
| IPs | Nunca se guarda la IP, solo un hash. |
| Mesa vs Mesa | 400 acciones cada 10 min por jugador y 6000 por red. |
| Eventos | 600 lotes por hora por red. |
| Tamaños máximos | Foto del muro 3.5 MB, foto de Mesa vs Mesa 2 MB; solo JPG, revisado por los primeros bytes. |

---

## 7. Diseño

### 7.1 Colores (una sola paleta)

| Uso | Hex |
|---|---|
| Fondo (azul marino) | `#0f1d3a` |
| Superficie 1 | `#18294d` |
| Superficie 2 | `#223765` |
| Texto (hueso) | `#efe8d8` |
| Texto secundario | `#b9b3a4` |
| Acento (dorado) | `#c9a46a` |
| Líneas | `rgba(239,232,216,.16)` |
| Reto de shots (vino) | `#6B1E2E` |
| Reto hot / entre personas (verde botella) | `#1F4A38` |
| Sin alcohol (azul profundo) | `#1B3470` |
| Premios (dorado mostaza) | `#B8892B` |

- **Fuera de la paleta:** los símbolos del tragamonedas usan `#D4AF6A` y el confeti del boleto de premio usa `#2f5bd3` y `#4573ff` (ver 9).
- **Sin degradados en la interfaz.** Solo el marco de las fotos lleva un degradado suave por dentro.

### 7.2 Tipografías (guardadas dentro de la app, funcionan sin señal)

| Letra | Archivo | Uso |
|---|---|---|
| **Plus Jakarta Sans** (variable 200–800) | `fonts/plus-jakarta-sans-var.cd8db90c.woff2` | Toda la interfaz |
| **Bebas Neue** 400 | `fonts/bebas-neue-400.441b026d.woff2` | Texto grande de retos y cartas, título «La Peda», números del resumen, código del premio |

- **Escala de tamaños:** 12, 14, 16, 20, 28 y 40 px.
- **Excepciones para el texto gigante de los retos:** 72 y 56 px (Bebas Neue), 96 px en el título de La Peda, 64 px en el número de mesa.

### 7.3 Espacios, esquinas, sombras y botones

- **Espacios:** múltiplos de 8 (8, 16, 24, 32, 48).
- **Esquinas:** un solo radio de **12 px**. Solo los círculos (ruleta, botón de tap, puntitos) son redondos.
- **Sombras:** casi ninguna.
- **Botones:**
  - Planos, de mínimo 56 px de alto.
  - **Principal:** dorado con texto azul marino, o hueso con texto azul marino sobre los fondos de color.
  - **Secundario:** transparente con borde hueso al 50 %.
  - Al tocar, bajan a 85 % de opacidad.

### 7.4 Logo, íconos e imágenes

| Archivo | Qué es |
|---|---|
| `img/hero.08e956b9.png` | Logo, el mismo en toda la app |
| `img/palm.3b6a6a7b.png` | Palma del centro de la ruleta, pintada en hueso con máscara |
| `img/botella.313afcd4.png` | Botella para Gira la botella |
| `img/astertap.55d52eb5.png` | Logo de AsterTap en el pie |
| `img/drink-*.jpg` | Fotos de La barra |
| `img/margarita…jpg`, `img/paloma…jpg` | Están en `ASSET` pero no se muestran en ninguna pantalla |
| `icons/icono-192.png`, `icono-512.png`, `apple-touch-icon.png` | Íconos de la app instalada |

- **Íconos de interfaz:** Lucide de línea delgada (grosor 1.5), guardados en `iconos.js` y `icons/lucide/`.
  - Se usan: `check`, `chevron-left`, `chevron-right`, `house`, `images`, `layout-grid`, `loader-pinwheel`, `music`, `plus`, `trophy`, `users`, `x` y `zap`.
  - En HTML: `<i data-i="nombre">`. En JS: `PBI("nombre")`.
- **No hay emojis** en la interfaz.

### 7.5 Animaciones y transiciones

| Animación | Detalle |
|---|---|
| Color del reto | `retoLlena`: de abajo hacia arriba, escala Y de 0 a 1, 0.42 s, `cubic-bezier(.22,.8,.3,1)` |
| Entrada del texto del reto | `retoEntra`: sube 16 px y aparece, 0.32 s, con 0.34 s de retraso |
| Carta de La Peda | `lpswap`: sube 16 px, 0.32 s |
| Pantallas de La Peda | `lpfade`: 0.3 s |
| Jugador agregado | `lppop`: escala 0.9 → 1, 0.2 s |
| Barajeo de la ruleta | `rlbaraja`: escala 0.98 ↔ 1.02, cada 0.17 s |
| Aguja | `rltic`: −12°, 0.12 s |
| Celebración | `oroflash` (destello dorado de 1 s) + 90 piezas de confeti (`caer`, de 1.8 a 3.4 s), más 5 notas (523, 659, 784, 1047 y 1319 Hz) |
| Boleto de premio | `tk`: sube 24 px, 0.4 s |
| Vasos | Se deslizan en 0.5 s con `cubic-bezier(.45,.05,.4,1)` |
| Ventanas | `pop`: escala 1.05 → 1, 0.22 s |

- **«Reducir movimiento»:** se respeta en todas (se quitan o se acortan).

### 7.6 Pantalla completa y barra del cel

- `viewport-fit=cover`; los fondos de los retos cubren el *safe area* de arriba y de abajo.
- `meta theme-color`: `#0f1d3a`. Cambia al color del reto mientras está abierto y regresa al cerrar. Se aplica en La Peda y en la ruleta y botella.
- **Manifest:**
  - Nombre «Palma Blanca HOT», nombre corto «PB Hot».
  - Descripción: «La Peda y Modo Antro con la ruleta hot de Tequila Palma Blanca. Solo mayores de 18 años.»
  - `display: standalone`, idioma `es-MX`.

---

## 8. Textos legales y avisos

### 8.1 Avisos en pantalla (textos exactos)

| Dónde | Texto |
|---|---|
| Aviso de edad | «Solo para mayores de 18» · «Disfruta con responsabilidad. Si tomas, no manejes.» · «Soy mayor de 18» · «Salir» · al salir: «Te esperamos cuando cumplas 18» / «Esta app es solo para mayores de edad.» |
| Inicio | «Solo mayores de 18. Evita el exceso. Si tomas, no manejes.» |
| La Peda, portada | «+18 · Juego para tomar» · «Bebe con responsabilidad · No manejes» |
| Modo Antro, pie | «EVITE EL EXCESO» · «Si tomas, no manejes. Pide tu agua en la barra.» |
| Selfie de entrada | «Solo mayores de 18 años. Disfruta con responsabilidad.» |
| Muro | «Registramos datos anónimos de uso (sin nombres ni teléfonos).» · «**Asegúrate de que todos en la foto estén de acuerdo** antes de subirla. El muro lo ve toda la gente del lugar.» |
| Foto de reto | «Solo si todos en la foto están de acuerdo.» |
| Marco de las fotos | «MODO ANTRO · EVITE EL EXCESO» |
| Imagen del resumen de La Peda | «TOMA CON RESPONSABILIDAD» |
| Modo Hot de La Peda | «Siempre puedes pasar.» |
| Retos con otra persona | «Si no quiere, tú tomas.» |
| Mensajes de «Paso» del Antro | Definidos en `antro.js:54` pero **no se usan**: «Sin presión: pasar también se vale.» / «Paso aceptado. Un trago de agua y seguimos.» / «Nadie está obligado a tomar. Siguiente.» |

### 8.2 Aviso de privacidad y Términos y condiciones (`public/privacidad-data.js`)

Textos completos tal como están. Las palabras entre llaves se reemplazan:

| Marcador | Se reemplaza por |
|---|---|
| `{responsable}` | `LEGAL.responsable` |
| `{domicilio}` | `LEGAL.domicilio`, o «el que aparece en tequilapalmablanca.com» |
| `{contacto}` | Un correo, o «los canales de contacto de tequilapalmablanca.com» |
| `{instagram}` | `LEGAL.instagram` |
| `{permiso}` | «Permiso: …» o nada |

**Datos que se insertan en los textos (`window.LEGAL`):**

- `responsable`: «Tequila Palma Blanca»
- `domicilio`: *(vacío: hay que llenarlo)*
- `contacto`: *(vacío: hay que llenarlo)*
- `sitio`: «tequilapalmablanca.com»
- `instagram`: «@palma_blanca_tequila»
- `permisoRifa`: *(vacío: hay que llenarlo)*

#### Aviso de privacidad (actualizado: 26 de noviembre de 2026)

**Quién es responsable de tus datos**

> {responsable}, con domicilio en {domicilio}, es responsable del uso y protección de los datos que se generan al usar esta app, conforme a la legislación mexicana de protección de datos personales.
>

**Qué datos usamos**

> Fotos del muro: solo las fotos que tú decides subir en el Modo Antro, con su marco, fecha y hora. Se publican en el muro del evento y se borran solas 24 horas después. Puedes borrar las tuyas antes.
>
> Nombre o apodo del certificado de bartender: se guarda solo en tu cel y solo aparece en la imagen que tú decides compartir.
>
> Datos anónimos de uso: qué secciones abres, giros, juegos, certificados y premios canjeados, con un identificador al azar de tu navegador. No pedimos tu teléfono, correo ni ubicación. Se borran solos a los 90 días.
>
> Datos que se quedan en tu cel: nombres de jugadores, favoritos, tu drink del día, recetas preparadas, logros y premios. No salen de tu cel, salvo el código de un premio cuando el staff lo verifica.
>
> Cámara: solo se usa cuando tú la abres para tomar una foto. No grabamos audio ni video.
>
> No pedimos datos sensibles (salud, religión, origen, etc.).
>

**Para qué los usamos**

> Finalidades necesarias: que funcionen los juegos, el muro y los certificados; validar premios y regalos; evitar abusos (por ejemplo, demasiadas fotos desde un mismo cel).
>
> Finalidad adicional: hacer estadísticas generales para mejorar la app y los eventos. Si no quieres que tus datos anónimos se usen para esto, escríbenos a {contacto}.
>
> No vendemos tus datos ni los usamos para publicidad de terceros.
>

**Con quién se comparten**

> Los datos se guardan en los servidores de nuestro proveedor de hosting (Netlify, que puede almacenarlos fuera de México), que actúa solo por nuestra cuenta. No los transferimos a terceros, salvo cuando una autoridad lo pida conforme a la ley.
>

**Almacenamiento en tu navegador**

> La app usa el almacenamiento local de tu navegador (no cookies de publicidad) para recordar tus preferencias y tu identificador anónimo. Puedes borrarlo en cualquier momento desde los ajustes de tu navegador.
>

**Tus derechos (ARCO) y cómo retirar tu consentimiento**

> Puedes pedir acceso, rectificación, cancelación u oposición al uso de tus datos, retirar tu consentimiento o pedir que borremos una foto escribiendo a {contacto}. Indica qué pides y, si es una foto, la fecha y hora aproximadas. Te responderemos en un máximo de 20 días hábiles.
>

**Solo mayores de edad**

> Esta app es solo para mayores de 18 años. Si nos enteramos de que un menor subió una foto, la borramos.
>

**Cambios a este aviso**

> Si cambiamos este aviso, lo publicaremos en esta misma app con su nueva fecha de actualización.
>


#### Términos y condiciones (actualizado: 26 de noviembre de 2026)

**Uso de la app**

> Esta app de {responsable} ofrece recetas, juegos y dinámicas para eventos. Al usarla aceptas estos términos. Es gratuita y su uso es voluntario.
>

**Solo mayores de 18 años y consumo responsable**

> La app y sus contenidos son exclusivamente para mayores de 18 años.
>
> Todos los juegos y retos son voluntarios. En cualquier carta o reto puedes decir «Paso» y nadie está obligado a tomar. También puedes jugar con la opción sin alcohol.
>
> Evita el exceso. Si tomas, no manejes. No participes si estás embarazada, tomando medicamentos o si no te sientes bien.
>

**Botellas premiadas**

> Cada código de botella premiada es de un solo uso, personal e intransferible, y se valida en el servidor. El premio se entrega en el evento indicado, sujeto a disponibilidad, y no se puede cambiar por dinero. Un código alterado, copiado o ya canjeado no es válido.
>

**Regalo de la ruleta del Modo Antro**

> El shot de regalo es solo para mayores de 18 años, se reclama al mesero el mismo día y en el mismo lugar, y no se puede cambiar por dinero. El staff puede no entregarlo si la persona no está en condiciones de seguir tomando, o pedir identificación.
>

**Muro de fotos**

> Solo sube fotos en las que tú y quienes salen estén de acuerdo. No se permiten fotos de menores, desnudos, violencia, ni contenido ofensivo o que dañe a alguien. El staff puede borrar cualquier foto. Todas se borran solas 24 horas después.
>

**Certificados y logros**

> Los certificados de bartender y los logros son recreativos: reconocen las recetas que preparaste, no la cantidad que tomas. No tienen valor monetario.
>

**Bases de la rifa de cover** (ancla `#legal-rifa`)

> Organiza: {responsable}. {permiso}
>
> Quién participa: personas mayores de 18 años que residan en México, con perfil de Instagram público.
>
> Cómo participar: durante el evento de Palma Blanca y hasta las 23:59 de ese día, publica en tu historia de Instagram tu certificado o tu drink de la app etiquetando a {instagram}. Una participación por persona por evento.
>
> Premio: un cover gratis (entrada sin costo) para el siguiente evento de Palma Blanca. Hay un ganador por evento. El premio es personal e intransferible y no se puede cambiar por dinero.
>
> Cómo se elige: al azar entre las participaciones válidas, dentro de los 3 días siguientes al evento. Contactamos al ganador por mensaje directo desde {instagram}. Si no responde en 7 días, se elige a otra persona.
>
> No es necesario comprar nada para participar. Podemos descalificar participaciones falsas o que no cumplan estas bases.
>
> Instagram no patrocina, avala ni administra esta promoción y queda liberado de cualquier responsabilidad. Usamos tu usuario de Instagram solo para contactarte si ganas.
>
> Dudas: {contacto}.
>

**Propiedad intelectual**

> La marca Palma Blanca, su logo, fotos, recetas y textos son de {responsable}. Puedes compartir las imágenes que genera la app en tus redes, pero no usarlas con fines comerciales.
>

**Responsabilidad**

> La app se ofrece «tal cual». Hacemos lo posible para que funcione bien, pero puede tener fallas o dejar de estar disponible. Cada persona es responsable de lo que decide tomar y de su comportamiento en el evento.
>

**Cambios y ley aplicable**

> Podemos actualizar estos términos; la versión vigente es la que aparece en la app. Se rigen por las leyes de los Estados Unidos Mexicanos.
>

---

## 9. Lo que hoy es solo visual, falso o incompleto, y cómo debería funcionar

| # | Qué | Cómo está hoy | Cómo debería funcionar |
|---|---|---|---|
| 1 | **QR / NFC por mesa** | La app **no genera ni lee QR**. Solo lee los parámetros del link (`?antro=`, `?mesa=`, `?premio=`). El texto del código dice «número de mesas con sticker / QR», pero no hay stickers ni QR generados. | Generar un link por antro y por mesa (`https://palma-blanca-hot.netlify.app/?antro=<antro>&mesa=<n>&src=nfc#antro`) y grabarlo en el NFC de la botella o en un QR impreso por mesa. Con `mesa` en el link, Mesa vs Mesa debería meter a la persona directo a esa mesa (hoy solo la sugiere). Hace falta un script o pantalla de staff que genere la lista de links y QR para imprimir. |
| 2 | **Puntos personales (ranking)** | Los calcula el cel y el servidor **confía** en lo que manda (acepta de 0 a 5000). Cualquiera puede mandar 5000 desde la consola. | Que el servidor registre cada reto cumplido (id de la opción + dispositivo) y sume él los puntos, con las mismas reglas (una vez por casilla por noche). |
| 3 | **«Hecho» / «Misión cumplida»** | Se marcan por honor: nada verifica que el reto se hizo. | Es aceptable para el juego. Si hay premios por ranking, pedir foto como prueba en los retos que valgan más. |
| 4 | **WhatsApp y «Avísenme de la próxima fiesta»** | Están en la pantalla `registro` (`antro.js:514-549`), pero esa pantalla **no se puede abrir**: la entrada siempre va a la selfie. Además, aunque se abriera, el servidor de estadísticas **descarta** los campos `whatsapp`, `nombre` y `mesa`, así que el número nunca se guardaría. | Si se quiere captar WhatsApp: una pantalla opcional con consentimiento explícito, un endpoint propio que guarde número y consentimiento, y actualizar el aviso de privacidad (hoy dice que no se piden teléfonos). Si no se quiere: borrar esa pantalla y los campos. |
| 5 | **Regalo de la ruleta (`/api/regalo`)** | El servidor sortea un regalo (1 de cada 100 giros, un ticket por cel cada 12 h), pero **ninguna pantalla lo llama**. Los Términos todavía hablan del «Regalo de la ruleta del Modo Antro». | Decidir: quitarlo (y su sección de Términos) o conectarlo a la ruleta. Hoy el único premio del Antro es «Gana un shot». |
| 6 | **Rifa de cover** | Solo existe en los Términos (publicar en Instagram con el certificado o drink de la app). La app hot **no tiene certificados** ni nada para participar. | Quitar la sección o crear la dinámica (botón para compartir con la etiqueta y un registro de participaciones). |
| 7 | **Certificados de bartender, recetas, favoritos, logros** | Se mencionan en el Aviso de privacidad, los Términos y las estadísticas, pero no existen en esta versión. | Limpiar los textos legales para que solo hablen de lo que hay. |
| 8 | **Datos legales vacíos** | `domicilio`, `contacto` y `permisoRifa` están vacíos y la app pone frases genéricas. | Llenarlos con los datos reales y pasarlos por el área legal. |
| 9 | **Avisos push** | Funcionan solo si en Netlify están `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`. En iPhone solo llegan con la app agregada a inicio. | Poner las llaves. Sin ellas, la app avisa solo cuando está abierta (sonido, vibración y cartel). |
| 10 | **Tiempo real de Mesa vs Mesa** | Los cels **preguntan** al servidor cada 2–5 s (no es tiempo real). Con mucha gente son muchas peticiones (aprox. 1 millón por noche llena), lo que puede agotar los créditos de Netlify; ya pasó. | Pasar el estado en vivo a WebSockets (por ejemplo Supabase Realtime o Firebase). Los resultados y el tragamonedas se quedan en el servidor. |
| 11 | **Resultado de Mesa vs Mesa** | No hay reloj en el servidor: el resultado se calcula cuando alguien pregunta después del cierre. Si nadie pregunta, nadie lo ve. | Con un backend con tareas programadas, cerrar cada reto a su hora exacta y notificar el resultado. |
| 12 | **Categorías** | No revisa si las respuestas son correctas: cuenta cualquier texto distinto. | Que el staff o las demás mesas puedan invalidar respuestas, o una lista de respuestas válidas por tema. |
| 13 | **Gira la botella** | El reto **no depende** de dónde apunta la botella (es al azar). Está bien así, pero es bueno saberlo. | Igual. |
| 14 | **Tragamonedas con «Hoy no tomo»** | No cambia: siempre promete un shot. | Si está sin alcohol, ofrecer «un drink sin alcohol». |
| 15 | **Botellas premiadas: fecha del evento** | El premio dice «próximo evento», sin fecha ni lugar, y no caduca. | Agregar caducidad y evento al código o al servidor. |
| 16 | **Panel de estadísticas** | Cuenta eventos por día; los de Mesa vs Mesa no se registran. Hay nombres de eventos sin uso (6.8). | Registrar lanzamientos, participación por mesa, tiradas y códigos ganados y canjeados. |
| 17 | **Código sin uso** | `emph()`, `rival()`, `modoRetos`, `CONFIG.evento`, `CONFIG.fechaCorta`, `ASSET.paloma` y `ASSET.margarita`; los campos `hechos`, `premios` y `fotos` de `S`; los mensajes `PASO`; el cálculo de «el más valiente»; la consulta `GET /api/mvm?a=codigo`. El service worker todavía tiene una regla para Google Fonts que ya no se usa. | Borrar o conectar. |
| 18 | **Colores fuera de la paleta** | El confeti del premio usa `#2f5bd3` y `#4573ff`; los símbolos del tragamonedas usan `#D4AF6A` en vez de `#c9a46a`. | Cambiar a la paleta. |
| 19 | **La barra** | Lista fija de 5 drinks; no dice cuáles hay hoy. | Si se quiere, editable por el staff. |
| 20 | **Número de mesas** | Fijo en 40 en pantalla (`data/mesa-vs-mesa.js`); el servidor acepta hasta 99. | Configurable por antro. |

---

## 10. Estructura de archivos

```
palma-blanca-hot/
├── public/                     ← lo que se publica (la app)
│   ├── index.html              ← todo el HTML; estilos base; Inicio; La Peda (lógica completa);
│   │                              estado y pantallas base del Modo Antro (Menú, Retos, La barra);
│   │                              botellas premiadas; router (#peda, #antro)
│   ├── antro.js / antro.css    ← Modo Antro: cámara, marco de fotos, muro, ranking, botella,
│   │                              entrada (edad/selfie/apodo), ruleta y pantalla del reto
│   ├── mvm.js / mvm.css        ← Mesa vs Mesa (cliente): mesas, capitán, 10 juegos, votos,
│   │                              marcador, push, tragamonedas, panel del staff
│   ├── general.js / general.css← Aviso +18, textos legales, estadísticas (#estadisticas),
│   │                              barra superior y botón atrás, cola de eventos, service worker
│   ├── iconos.js               ← Íconos Lucide (PBI)
│   ├── lapeda-data.js          ← Cartas de La Peda (pre, peda, after, hot)
│   ├── privacidad-data.js      ← Aviso de privacidad y Términos
│   ├── data/
│   │   ├── ruleta.js           ← Opciones, pesos, mínimos, colores y puntos de la ruleta
│   │   ├── retos.js            ← Retos entre mesas
│   │   ├── botella.js          ← Retos de Gira la botella
│   │   ├── pickup-lines.js     ← Pickup lines
│   │   └── mesa-vs-mesa.js     ← Juegos y temas de Mesa vs Mesa, número de mesas
│   ├── sw.js                   ← Service worker (sin señal + avisos push)
│   ├── manifest.webmanifest    ← App instalable
│   ├── fonts/                  ← Plus Jakarta Sans y Bebas Neue (woff2)
│   ├── icons/                  ← Íconos de la app y Lucide (con licencia)
│   └── img/                    ← Logo, palma, botella, drinks, AsterTap
├── netlify/
│   ├── lib/muro.mts            ← Utilidades compartidas: CORS, PIN, hashes, límites, firmas, limpieza
│   └── functions/
│       ├── fotos.mts           ← /api/fotos: listar, subir y borrar fotos del muro
│       ├── foto.mts            ← /api/foto/:id: sirve la imagen
│       ├── ranking.mts         ← /api/ranking
│       ├── mvm.mts             ← /api/mvm: todo Mesa vs Mesa
│       ├── premio.mts          ← /api/premio: verificar y canjear botellas premiadas
│       ├── regalo.mts          ← /api/regalo: sin uso (ver 9)
│       ├── eventos.mts         ← /api/eventos: estadísticas
│       └── limpieza-muro.mts   ← Tarea cada 10 min: borra fotos, ranking y contadores vencidos
├── herramientas/
│   ├── actualizar-sw.mjs       ← Actualiza la lista y versión del service worker (correr antes de publicar)
│   ├── generar-codigos.mjs     ← Genera códigos firmados de botellas premiadas (CSV con links para NFC)
│   └── vapid-public.txt        ← Llave pública para push (la privada NO está en el repo)
├── pruebas/                    ← Scripts de prueba y simulación (ruletas, abuso de regalos, reporte)
├── respaldos/                  ← Scripts viejos de prueba
├── netlify.toml                ← Publicación, encabezados de caché
├── package.json                ← @netlify/blobs, @netlify/functions, web-push
└── README.md
```

### 10.1 API del servidor

| Ruta | Método | Para qué | Seguridad |
|---|---|---|---|
| `/api/fotos` | GET | Lista de fotos vivas (y `?staff=1` revisa el PIN) | — |
| `/api/fotos` | POST | Subir foto (JPG). Encabezados `x-token`, `x-nick`, `x-tipo`, `x-device` | Límites por cel y por red |
| `/api/fotos?id=` | DELETE | Borrar | Llave del dueño o PIN |
| `/api/foto/:id` | GET | La imagen | — |
| `/api/ranking?antro=&yo=` | GET | Ranking | — |
| `/api/ranking` | POST | `{antro, dispositivo, nick, puntos}` | Límites |
| `/api/mvm?antro=&yo=` | GET | Estado: reto, último resultado, marcador, mi mesa | — |
| `/api/mvm?a=img&antro=&reto=&mesa=` | GET | Foto de un reto | — |
| `/api/mvm?a=vapid` | GET | Llave pública push | — |
| `/api/mvm?a=staff` | GET | Revisa el PIN | PIN |
| `/api/mvm?a=codigo&c=` | GET | Estado de un código de shot (sin uso en la app) | — |
| `/api/mvm?a=foto&antro=` | POST | Foto del reto (binario, `x-jugador`) | Solo el capitán, en tiempo |
| `/api/mvm?a=entrar` | POST | `{mesa, nick}` | — |
| `/api/mvm?a=mesa` | POST | `{nombre?, color?, capitan?}` | Solo el capitán |
| `/api/mvm?a=miembros` | POST | Lista de la mesa | En la mesa |
| `/api/mvm?a=slot` | POST | Tragamonedas | 15 min por persona |
| `/api/mvm?a=push` | POST | `{sub}` | — |
| `/api/mvm?a=valor` | POST | `{reto, v}` (tap y shake) | En tiempo |
| `/api/mvm?a=respuestas` | POST | `{reto, lista}` | En tiempo |
| `/api/mvm?a=voto` | POST | `{reto, por}` | 1 por persona, no tu mesa |
| `/api/mvm?a=ppt` | POST | `{reto, jugada}` | Solo el capitán |
| `/api/mvm?a=vaso` | POST | `{reto, v}` | Solo el capitán |
| `/api/mvm?a=lanzar` | POST | `{tipo, tema}` | PIN |
| `/api/mvm?a=cancelar` | POST | Cancelar el reto | PIN |
| `/api/mvm?a=ajustar` | POST | `{mesa, puntos}` | PIN |
| `/api/mvm?a=canjear` | POST | `{codigo}` | PIN |
| `/api/premio?code=` | GET | Verificar botella | Firma |
| `/api/premio?code=` | POST | Canjear | PIN |
| `/api/regalo` | GET / POST | Regalo de la ruleta (sin uso) | — |
| `/api/eventos` | POST | Lote de estadísticas | Límite |
| `/api/eventos?dias=` | GET | Conteos | PIN |

Todos los POST de Mesa vs Mesa llevan en el cuerpo `antro` y `jugador` (el `device` del cel).

### 10.2 Variables de entorno (Netlify)

| Variable | Para qué | Obligatoria |
|---|---|---|
| `STAFF_PIN` | PIN del staff (mínimo 8 caracteres) | Sí |
| `PREMIO_SECRET` | Firma de botellas premiadas (mínimo 16) | Para premios |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Avisos push | Para push |
| `SLOT_PROB` | Probabilidad del tragamonedas (por defecto 0.002 = 1/500) | No |
| `REGALO_PROB` | Probabilidad del regalo (sin uso) | No |
| `MVM_ESCALA` | **Solo para pruebas**: acelera los juegos. No ponerla en producción. | No |

### 10.3 Cómo correrla en local

```bash
npm install
npx -y netlify-cli@27.21.0 dev --offline --port 8890
```
Para probar, pon `STAFF_PIN` (mínimo 8) en el entorno. Antes de publicar, corre `node herramientas/actualizar-sw.mjs`.

---

## Revisión final contra el código

Después de escribir el documento, un script volvió a leer los archivos del código y comprobó que todo esté aquí, texto por texto:

| Qué se revisó | Cuántos | Faltan |
|---|---|---|
| La Peda pre | 40 | 0 |
| La Peda peda | 40 | 0 |
| La Peda after | 40 | 0 |
| La Peda hot | 34 | 0 |
| Ruleta | 35 | 0 |
| Ruleta (rebanada) | 35 | 0 |
| Ruleta (variante) | 2 | 0 |
| Ruleta (sin alcohol) | 2 | 0 |
| Retos | 9 | 0 |
| Botella | 24 | 0 |
| Pickup | 11 | 0 |
| Mesa vs Mesa (juego) | 10 | 0 |
| Mesa vs Mesa (instrucción) | 10 | 0 |
| Temas Categorías | 10 | 0 |
| Temas Creativa | 8 | 0 |
| Legal (título) | 18 | 0 |
| Legal (párrafo) | 34 | 0 |
| Pantallas del Modo Antro (`VIEWS`): inicio, retos, barra, muro, foto, ranking, botella, edad, selfie, registro, ruleta, mesas | 12 | 0 |
| Acciones del servidor de Mesa vs Mesa | 19 | 0 |
| Eventos de estadísticas que registra la app | 18 | 0 |

**Resultado:** no falta ningún reto, carta, pregunta, opción, tema, texto legal, pantalla, acción del servidor ni evento.

Totales: La Peda 154 cartas (Pre 40, Peda 40, After 40, Hot 34) · Ruleta 35 opciones · Pickup lines 11 · Retos 9 · Botella 24 · Mesa vs Mesa 10 juegos, 10 temas de Categorías y 8 de Foto creativa.

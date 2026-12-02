/* =====================================================================
   PALMA BLANCA HOT · OPCIONES DE LA RULETA
   ---------------------------------------------------------------------
   Este es el ÚNICO archivo que tienes que tocar para cambiar la ruleta.
   Para agregar una opción, copia una línea { ... }, pégala y cambia los
   textos. Para quitarla, bórrala completa (con todo y su coma).

   Cómo funciona: antes de cada giro la app escoge «espacios» opciones al
   azar de esta lista (respetando los «minimos» por categoría y los pesos),
   las baraja y gira. Un reto no se repite en la partida hasta que hayan
   salido todos los de su categoría. Los shots sí pueden repetirse, pero
   nunca el mismo dos veces seguidas. La partida se reinicia a las 12 horas.

   Retos con otra persona: terminan con «Si no quiere, tú tomas.». En la
   pantalla esa frase sale abajo, en chico.

   Cada opción:
     ruleta      Texto corto de la rebanada (máx. ~13 letras).
     texto       Lo que sale en grande cuando cae ahí (máximo 10 palabras).
     categoria   shots | besos | contacto | atrevidas | extranos | misiones
     peso        Qué tan seguido sale: 1 = normal, 2 = el doble,
                 0.3 = poco. Todas las rebanadas se ven del mismo tamaño.

   Opcionales:
     variantes   Lista de textos: la app elige uno al azar al salir.
     segundos    Cuenta regresiva en pantalla (ej. shot de 10 segundos).
     foto        true = abre la cámara; después pregunta si la foto sale en el
                 mural (Sí: se sube con el marco · No: solo se guarda en el cel).
     tipo        "pickup" = pantalla de pickup lines (data/pickup-lines.js).
     sinAlcohol  Texto para cuando activaron «Hoy no tomo». Si no lo pones,
                 la app cambia sola «shot» por «trago de agua».
     puntos      Puntos al hacerlo (si no, se usan los de su categoría).
   ===================================================================== */

window.RULETA = {

  /* Cuántos espacios tiene la ruleta */
  espacios: 8,

  /* Mínimo de cada categoría en cada ruleta */
  minimos: { shots: 2, besos: 1, misiones: 1 },

  /* En estas categorías aparece el botón «Shot» (para no hacer el reto) */
  conMePaso: ["besos", "contacto", "atrevidas", "extranos", "misiones"],

  /* Colores de la ruleta: los espacios se alternan en azul marino (texto
     hueso) y dorado mate (texto azul marino). Líneas, borde y aguja en dorado. */
  colores: { azul: "#0F1D3A", hueso: "#EFE8D8", dorado: "#C9A46A" },

  /* Color de la pantalla completa del reto, según el tipo */
  pantalla: {
    shots:      "#6B1E2E",   // vino: retos de shots
    hot:        "#1F4A38",   // verde botella: besos, contacto, atrevidas, extraños y misiones
    sinAlcohol: "#1B3470",   // azul profundo: con «Hoy no tomo»
    premio:     "#B8892B"    // dorado mostaza: premios
  },

  /* Nombre y puntos de cada categoría. Dos opciones de la misma categoría
     nunca quedan juntas en la ruleta. */
  categorias: {
    shots:     { nombre: "Shots",        puntos: 10 },
    besos:     { nombre: "Besos",        puntos: 25 },
    contacto:  { nombre: "Contacto",     puntos: 15 },
    atrevidas: { nombre: "Atrevidas",    puntos: 15 },
    extranos:  { nombre: "Con extraños", puntos: 20 },
    misiones:  { nombre: "Misión",       puntos: 30 }
  },

  opciones: [
    /* ---------- SHOTS ---------- */
    { ruleta: "SHOT PARA TI", texto: "Shot para ti", categoria: "shots", peso: 1 },
    { ruleta: "SHOT DERECHA", texto: "Shot para el de tu derecha. Si no quiere, tú tomas.", categoria: "shots", peso: 1 },
    { ruleta: "TOMA CONMIGO", texto: "Elige a alguien para que tome contigo. Si no quiere, tú tomas.", categoria: "shots", peso: 1 },
    { ruleta: "ELLOS / ELLAS", texto: "Todos los hombres toman", categoria: "shots", peso: 1,
      variantes: ["Todos los hombres toman", "Todas las mujeres toman"] },
    { ruleta: "MENOS PILA", texto: "Shot para quien tenga el celular con menos pila", categoria: "shots", peso: 1 },
    { ruleta: "SHOT 10 SEG", texto: "Shot de 10 segundos", categoria: "shots", peso: 0.3, segundos: 10 },

    /* ---------- BESOS ---------- */
    { ruleta: "BESO BOCA", texto: "Beso en la boca a quien tú elijas. Si no quiere, tú tomas.", categoria: "besos", peso: 1 },
    { ruleta: "BESO CACHETE", texto: "Beso en el cachete a quien tú elijas. Si no quiere, tú tomas.", categoria: "besos", peso: 1 },
    { ruleta: "LA MESA ELIGE", texto: "La mesa elige a quién le das un beso. Si no quiere, tú tomas.", categoria: "besos", peso: 1 },
    { ruleta: "GIRA DE NUEVO", texto: "Gira otra vez: a quien salga, te besa el cachete. Si no quiere, tú tomas.", categoria: "besos", peso: 1 },
    { ruleta: "MÁS GUAPA", texto: "Besa a quien te parezca más guapa (o shot). Si no quiere, tú tomas.", categoria: "besos", peso: 1 },
    { ruleta: "BESO O SHOT", texto: "Beso o shot: la persona que elijas decide. Si no quiere, tú tomas.", categoria: "besos", peso: 1 },
    { ruleta: "KISS OR SLAP", texto: "Kiss or slap. Si no quiere, tú tomas.", categoria: "besos", peso: 1 },

    /* ---------- CONTACTO ---------- */
    { ruleta: "BAILE", texto: "Baile pegadito. Si no quiere, tú tomas.", categoria: "contacto", peso: 1 },
    { ruleta: "DE LA MANO", texto: "Toma de la mano a alguien hasta tu próximo turno. Si no quiere, tú tomas.", categoria: "contacto", peso: 1 },
    { ruleta: "BAILE MESA", texto: "Baila con la persona que elija la mesa. Si no quiere, tú tomas.", categoria: "contacto", peso: 1 },
    { ruleta: "CAMBIA LUGAR", texto: "Cambia de lugar y siéntate junto a quien te guste. Si no quiere, tú tomas.", categoria: "contacto", peso: 1 },

    /* ---------- ATREVIDAS ---------- */
    { ruleta: "SUSURRO", texto: "Susúrrale algo atrevido al oído a alguien. Si no quiere, tú tomas.", categoria: "atrevidas", peso: 1 },
    { ruleta: "CONFIESA", texto: "Confiesa quién de la mesa te parece más guapo/a", categoria: "atrevidas", peso: 1 },

    /* ---------- CON EXTRAÑOS ---------- */
    { ruleta: "SHOT VECINOS", texto: "Shot con alguien de la mesa de al lado. Si no quiere, tú tomas.", categoria: "extranos", peso: 1 },
    { ruleta: "SHOT EXTRAÑO", texto: "Shot con un extraño del antro. Si no quiere, tú tomas.", categoria: "extranos", peso: 1 },
    { ruleta: "FOTO EXTRAÑO", texto: "Foto con un extraño. Si no quiere, tú tomas.", categoria: "extranos", peso: 1, foto: true },
    { ruleta: "FOTO VECINOS", texto: "Foto con la mesa de al lado. Si no quiere, tú tomas.", categoria: "extranos", peso: 1, foto: true },

    /* ---------- MISIONES (salen en pantalla grande con el logo, para enseñarlas) ---------- */
    { ruleta: "INVÍTALE", texto: "«La ruleta me obligó a invitarte un shot» Si no quiere, tú tomas.", categoria: "misiones", peso: 1,
      sinAlcohol: "«La ruleta me obligó a invitarte un drink» Si no quiere, tú tomas agua." },
    { ruleta: "SHOT GUAPA", texto: "Shot con la persona más guapa del antro. Si no quiere, tú tomas.", categoria: "misiones", peso: 1 },
    { ruleta: "FOTO GUAPA", texto: "Foto con la persona más guapa del antro. Si no quiere, tú tomas.", categoria: "misiones", peso: 1, foto: true },
    { ruleta: "INSTAGRAM", texto: "Pide su Instagram a quien te gusta (o shot). Si no quiere, tú tomas.", categoria: "misiones", peso: 1 },
    { ruleta: "CUMPLIDO", texto: "Dile un cumplido a tu crush", categoria: "misiones", peso: 1 },
    { ruleta: "TRÁELA", texto: "Trae a quien te gusta a girar la ruleta. Si no quiere, tú tomas.", categoria: "misiones", peso: 1 },
    { ruleta: "TU NOMBRE", texto: "«Adivino tu nombre. Si fallo, tomo shot. ¿Eres...?»", categoria: "misiones", peso: 1 },
    { ruleta: "GIRA JUNTOS", texto: "Gira con quien te gusta: lo que salga, juntos. Si no quiere, tú tomas.", categoria: "misiones", peso: 1 },
    { ruleta: "PIEDRA PAPEL", texto: "Piedra, papel o tijera con tu crush: quien gane elige. Si no quiere, tú tomas.", categoria: "misiones", peso: 1 },
    { ruleta: "SU NÚMERO", texto: "«La ruleta me pidió tu número. ¿Me lo das?» Si no quiere, tú tomas.", categoria: "misiones", peso: 1 },
    { ruleta: "INVÍTALE PB", texto: "Invítale un Palma Blanca a quien te gusta. Si no quiere, tú tomas.", categoria: "misiones", peso: 1,
      sinAlcohol: "Invítale un drink sin alcohol a quien te gusta. Si no quiere, tú tomas agua." },
    { ruleta: "PICKUP LINE", texto: "Pickup line a la persona más guapa del antro", categoria: "misiones", peso: 1, tipo: "pickup" }
  ]
};

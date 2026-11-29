/* =====================================================================
   PALMA BLANCA HOT · OPCIONES DE LA RULETA
   ---------------------------------------------------------------------
   Este es el ÚNICO archivo que tienes que tocar para cambiar la ruleta.
   Para agregar una opción, copia una línea { ... }, pégala y cambia los
   textos. Para quitarla, bórrala completa (con todo y su coma).

   Cómo funciona: antes de cada giro la app escoge «espacios» opciones al
   azar de esta lista (respetando los «minimos» por categoría y los pesos),
   las baraja y gira. La opción que salió no puede volver a salir en el
   giro siguiente.

   Cada opción:
     ruleta      Texto corto de la rebanada (máx. ~13 letras).
     texto       Lo que sale en grande cuando cae ahí.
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

  /* En estas categorías aparece el botón «Me paso → tomo shot» */
  conMePaso: ["besos", "contacto", "atrevidas", "extranos", "misiones"],

  /* Nombre, puntos, colores e ícono de cada categoría (colores de la marca:
     azul marino #0F1D3A, blanco hueso #EFE8D8, kraft #C9A46A).
     color = fondo de la rebanada · texto = color de las letras.
     Los mismos colores se usan en la etiqueta y el ícono de la pantalla del reto.
     icono = ícono dorado de la pantalla del reto:
             shot | labios | corazon | llama | personas | diana | camara
             (las opciones con foto: true usan siempre «camara»).
     Dos rebanadas vecinas nunca son del mismo color (contacto y atrevidas
     comparten color, así que tampoco quedan juntas entre ellas).        */
  categorias: {
    shots:     { nombre: "Shots",        puntos: 10, color: "#C9A46A", texto: "#0F1D3A", icono: "shot" },
    besos:     { nombre: "Besos",        puntos: 25, color: "#B3202E", texto: "#EFE8D8", icono: "labios" },
    contacto:  { nombre: "Contacto",     puntos: 15, color: "#6B1626", texto: "#EFE8D8", icono: "corazon" },
    atrevidas: { nombre: "Atrevidas",    puntos: 15, color: "#6B1626", texto: "#EFE8D8", icono: "llama" },
    extranos:  { nombre: "Con extraños", puntos: 20, color: "#EFE8D8", texto: "#0F1D3A", icono: "personas" },
    misiones:  { nombre: "Misión",       puntos: 30, color: "#2350A8", texto: "#EFE8D8", icono: "diana" }
  },

  opciones: [
    /* ---------- SHOTS ---------- */
    { ruleta: "SHOT PARA TI", texto: "Shot para ti", categoria: "shots", peso: 1 },
    { ruleta: "SHOT DERECHA", texto: "Shot para el de tu derecha", categoria: "shots", peso: 1 },
    { ruleta: "TOMA CONMIGO", texto: "Elige a alguien para que tome contigo", categoria: "shots", peso: 1 },
    { ruleta: "ELLOS / ELLAS", texto: "Todos los hombres toman", categoria: "shots", peso: 1,
      variantes: ["Todos los hombres toman", "Todas las mujeres toman"] },
    { ruleta: "MENOS PILA", texto: "Shot para quien tenga el celular con menos pila", categoria: "shots", peso: 1 },
    { ruleta: "SHOT 10 SEG", texto: "Shot de 10 segundos", categoria: "shots", peso: 0.3, segundos: 10 },

    /* ---------- BESOS ---------- */
    { ruleta: "BESO BOCA", texto: "Beso en la boca a quien tú elijas", categoria: "besos", peso: 1 },
    { ruleta: "BESO CACHETE", texto: "Beso en el cachete a quien tú elijas", categoria: "besos", peso: 1 },
    { ruleta: "LA MESA ELIGE", texto: "La mesa elige a quién le das un beso", categoria: "besos", peso: 1 },
    { ruleta: "GIRA DE NUEVO", texto: "Gira de nuevo: a quien le toque, te da un beso en el cachete", categoria: "besos", peso: 1 },
    { ruleta: "MÁS GUAPA", texto: "Beso a la persona que te parezca más guapa (o shot)", categoria: "besos", peso: 1 },
    { ruleta: "BESO O SHOT", texto: "Beso o shot: la persona que elijas decide", categoria: "besos", peso: 1 },
    { ruleta: "KISS OR SLAP", texto: "Kiss or slap", categoria: "besos", peso: 1 },

    /* ---------- CONTACTO ---------- */
    { ruleta: "BAILE", texto: "Baile pegadito", categoria: "contacto", peso: 1 },
    { ruleta: "DE LA MANO", texto: "Toma de la mano a alguien hasta tu próximo turno", categoria: "contacto", peso: 1 },
    { ruleta: "BAILE MESA", texto: "Baila con la persona que elija la mesa", categoria: "contacto", peso: 1 },
    { ruleta: "CAMBIA LUGAR", texto: "Cambia de lugar y siéntate junto a quien te guste", categoria: "contacto", peso: 1 },

    /* ---------- ATREVIDAS ---------- */
    { ruleta: "SUSURRO", texto: "Susúrrale algo atrevido al oído a alguien", categoria: "atrevidas", peso: 1 },
    { ruleta: "CONFIESA", texto: "Confiesa quién de la mesa te parece más guapo/a", categoria: "atrevidas", peso: 1 },

    /* ---------- CON EXTRAÑOS ---------- */
    { ruleta: "SHOT VECINOS", texto: "Shot con alguien de la mesa de al lado", categoria: "extranos", peso: 1 },
    { ruleta: "SHOT EXTRAÑO", texto: "Shot con un extraño del antro", categoria: "extranos", peso: 1 },
    { ruleta: "FOTO EXTRAÑO", texto: "Foto con un extraño", categoria: "extranos", peso: 1, foto: true },
    { ruleta: "FOTO VECINOS", texto: "Foto con la mesa de al lado", categoria: "extranos", peso: 1, foto: true },

    /* ---------- MISIONES (salen en pantalla grande con el logo, para enseñarlas) ---------- */
    { ruleta: "INVÍTALE", texto: "«La ruleta me obligó a invitarte un shot»", categoria: "misiones", peso: 1,
      sinAlcohol: "«La ruleta me obligó a invitarte un drink»" },
    { ruleta: "SHOT GUAPA", texto: "Shot con la persona más guapa del antro", categoria: "misiones", peso: 1 },
    { ruleta: "FOTO GUAPA", texto: "Foto con la persona más guapa del antro", categoria: "misiones", peso: 1, foto: true },
    { ruleta: "INSTAGRAM", texto: "Pídele su Instagram a la persona que te gusta (si no vas, shot)", categoria: "misiones", peso: 1 },
    { ruleta: "CUMPLIDO", texto: "Dile un cumplido a tu crush", categoria: "misiones", peso: 1 },
    { ruleta: "TRÁELA", texto: "Lleva a la persona que te gusta a tu mesa para que gire la ruleta", categoria: "misiones", peso: 1 },
    { ruleta: "TU NOMBRE", texto: "«Me tocó adivinar tu nombre. Si no le atino, me tomo un shot. ¿Eres...?»", categoria: "misiones", peso: 1 },
    { ruleta: "GIRA JUNTOS", texto: "Gira la ruleta con la persona que te gusta: lo que salga lo hacen juntos", categoria: "misiones", peso: 1 },
    { ruleta: "PIEDRA PAPEL", texto: "Piedra, papel o tijera con tu crush: el que gane decide si beso o shot", categoria: "misiones", peso: 1 },
    { ruleta: "SU NÚMERO", texto: "«La ruleta me dijo que le pidiera su número a la persona más guapa del antro... ¿me lo das?»", categoria: "misiones", peso: 1 },
    { ruleta: "INVÍTALE PB", texto: "Invítale un shot de Palma Blanca a la persona que te gusta", categoria: "misiones", peso: 1,
      sinAlcohol: "Invítale un drink sin alcohol a la persona que te gusta" },
    { ruleta: "PICKUP LINE", texto: "Usa esta pickup line con la persona más guapa del antro. Si te da su número, toda tu mesa toma. Si te rechaza, tú tomas.", categoria: "misiones", peso: 1, tipo: "pickup" }
  ]
};

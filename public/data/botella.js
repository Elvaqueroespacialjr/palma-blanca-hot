/* =====================================================================
   PALMA BLANCA HOT · RETOS DE «GIRA LA BOTELLA»
   ---------------------------------------------------------------------
   Le toca a quien apunte la boquilla. «Quien giró» es quien giró la botella.
   Mismo estilo que la ruleta: cortos (máximo 10 palabras) y con el botón
   «Shot» para no hacerlo (menos en la categoría shots).

   Cada reto:
     texto      Lo que sale en grande.
     categoria  shots | besos | contacto | atrevidas | misiones
                (mismos nombres, colores y puntos que en data/ruleta.js)
     puntos     (opcional) Si no lo pones, usa los de su categoría.

   Para agregar uno, copia una línea y deja la coma. Para quitarlo, bórralo.
   ===================================================================== */

window.BOTELLA_RETOS = [
  /* ---------- SHOTS ---------- */
  { texto: "Shot con quien giró la botella", categoria: "shots" },
  { texto: "Shot con brazos cruzados con quien giró", categoria: "shots" },
  { texto: "Elige a alguien para tomar contigo", categoria: "shots" },
  { texto: "Tú y tus dos vecinos: shot", categoria: "shots" },
  { texto: "Quien giró elige quién toma contigo", categoria: "shots" },

  /* ---------- BESOS ---------- */
  { texto: "Beso en el cachete a quien giró", categoria: "besos" },
  { texto: "Beso en la boca a quien tú elijas", categoria: "besos" },
  { texto: "La mesa elige a quién besas", categoria: "besos" },
  { texto: "Kiss or slap con quien giró", categoria: "besos" },
  { texto: "Beso o shot: quien giró decide", categoria: "besos" },
  { texto: "Beso en la mano a quien te guste", categoria: "besos" },

  /* ---------- CONTACTO ---------- */
  { texto: "Baile pegadito con quien giró", categoria: "contacto" },
  { texto: "Siéntate en las piernas de quien giró", categoria: "contacto" },
  { texto: "Abrazo de 10 segundos a quien elijas", categoria: "contacto" },
  { texto: "Toma la mano de quien giró hasta tu turno", categoria: "contacto" },
  { texto: "Masaje de hombros a quien giró", categoria: "contacto" },

  /* ---------- ATREVIDAS ---------- */
  { texto: "Susúrrale algo atrevido a quien giró", categoria: "atrevidas" },
  { texto: "Confiesa quién de la mesa te gusta", categoria: "atrevidas" },
  { texto: "Tu mejor piropo a quien giró", categoria: "atrevidas" },
  { texto: "10 segundos mirando a quien giró sin reírte", categoria: "atrevidas" },
  { texto: "Enseña la última foto de tu galería", categoria: "atrevidas" },
  { texto: "Imita cómo coqueteas con alguien de la mesa", categoria: "atrevidas" },

  /* ---------- MISIONES ---------- */
  { texto: "Trae a alguien de otra mesa a girar", categoria: "misiones" },
  { texto: "Pide su Instagram a alguien de otra mesa", categoria: "misiones" }
];

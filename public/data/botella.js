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

   Retos con otra persona: terminan con «Si no quiere, tú tomas.».
   Un reto no se repite hasta que salgan todos los de su categoría
   (los shots sí, pero nunca el mismo dos veces seguidas).

   Para agregar uno, copia una línea y deja la coma. Para quitarlo, bórralo.
   ===================================================================== */

window.BOTELLA_RETOS = [
  /* ---------- SHOTS ---------- */
  { texto: "Shot con quien giró la botella. Si no quiere, tú tomas.", categoria: "shots" },
  { texto: "Shot con brazos cruzados con quien giró. Si no quiere, tú tomas.", categoria: "shots" },
  { texto: "Elige a alguien para tomar contigo. Si no quiere, tú tomas.", categoria: "shots" },
  { texto: "Tú y tus dos vecinos: shot. Si no quiere, tú tomas.", categoria: "shots" },
  { texto: "Quien giró elige quién toma contigo. Si no quiere, tú tomas.", categoria: "shots" },

  /* ---------- BESOS ---------- */
  { texto: "Beso en el cachete a quien giró. Si no quiere, tú tomas.", categoria: "besos" },
  { texto: "Beso en la boca a quien tú elijas. Si no quiere, tú tomas.", categoria: "besos" },
  { texto: "La mesa elige a quién besas. Si no quiere, tú tomas.", categoria: "besos" },
  { texto: "Kiss or slap con quien giró. Si no quiere, tú tomas.", categoria: "besos" },
  { texto: "Beso o shot: quien giró decide. Si no quiere, tú tomas.", categoria: "besos" },
  { texto: "Beso en la mano a quien te guste. Si no quiere, tú tomas.", categoria: "besos" },

  /* ---------- CONTACTO ---------- */
  { texto: "Baile pegadito con quien giró. Si no quiere, tú tomas.", categoria: "contacto" },
  { texto: "Siéntate en las piernas de quien giró. Si no quiere, tú tomas.", categoria: "contacto" },
  { texto: "Abrazo de 10 segundos a quien elijas. Si no quiere, tú tomas.", categoria: "contacto" },
  { texto: "Toma la mano de quien giró hasta tu turno. Si no quiere, tú tomas.", categoria: "contacto" },
  { texto: "Masaje de hombros a quien giró. Si no quiere, tú tomas.", categoria: "contacto" },

  /* ---------- ATREVIDAS ---------- */
  { texto: "Susúrrale algo atrevido a quien giró. Si no quiere, tú tomas.", categoria: "atrevidas" },
  { texto: "Confiesa quién de la mesa te gusta", categoria: "atrevidas" },
  { texto: "Tu mejor piropo a quien giró. Si no quiere, tú tomas.", categoria: "atrevidas" },
  { texto: "10 segundos mirando a quien giró sin reírte. Si no quiere, tú tomas.", categoria: "atrevidas" },
  { texto: "Enseña la última foto de tu galería", categoria: "atrevidas" },
  { texto: "Imita cómo coqueteas con alguien de la mesa", categoria: "atrevidas" },

  /* ---------- MISIONES ---------- */
  { texto: "Trae a alguien de otra mesa a girar. Si no quiere, tú tomas.", categoria: "misiones" },
  { texto: "Pide su Instagram a alguien de otra mesa. Si no quiere, tú tomas.", categoria: "misiones" }
];

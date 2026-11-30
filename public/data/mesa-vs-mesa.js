/* =====================================================================
   PALMA BLANCA HOT · MESA VS MESA
   ---------------------------------------------------------------------
   Los juegos los lanza el staff desde la app (Mesa vs Mesa → Staff).
   Aquí cambias los temas que salen en cada juego. El staff puede elegir
   uno o dejar que salga uno al azar.

   Puntos por juego: 1er lugar 10, 2do 6, 3ro 3. Las demás mesas toman.
   ===================================================================== */

window.MVM_DATA = {

  /* Número de mesas que se ven en la pantalla para elegir tu mesa */
  mesas: 40,

  /* Los 10 juegos (el orden es el del panel del staff) */
  juegos: [
    { tipo: "tap",        nombre: "Tap battle",              como: "Pícale lo más rápido que puedas" },
    { tipo: "shake",      nombre: "Shake battle",            como: "Agita tu cel lo más fuerte que puedas" },
    { tipo: "categorias", nombre: "Categorías",              como: "Escriban todas las que puedan en 1 minuto" },
    { tipo: "creativa",   nombre: "Foto más creativa",       como: "El capitán sube una foto en 2 minutos" },
    { tipo: "selfie",     nombre: "Selfie con desconocidos", como: "Selfie con la mayor cantidad de gente de otras mesas" },
    { tipo: "mesero",     nombre: "Foto con el mesero",      como: "Las primeras 3 mesas en subirla ganan" },
    { tipo: "outfit",     nombre: "Outfit de la mesa",       como: "Foto grupal: gana el mejor look" },
    { tipo: "cara",       nombre: "Cara de tequila",         como: "Foto justo después del shot" },
    { tipo: "ppt",        nombre: "Piedra, papel o tijera",  como: "Duelo contra otra mesa, al mejor de 3" },
    { tipo: "vaso",       nombre: "El vaso escondido",       como: "Sigue la pelotita y elige el vaso" }
  ],

  /* Temas de Categorías */
  categorias: [
    "Marcas de tequila", "Canciones de banda", "Antros de Guadalajara", "Cosas que hay en una peda",
    "Canciones de Bad Bunny", "Bebidas con tequila", "Pretextos para no ir a trabajar", "Equipos de futbol",
    "Cosas que se pierden en el antro", "Palabras que riman con shot"
  ],

  /* Temas de Foto más creativa */
  creativa: [
    "Portada de disco", "Foto de boda", "Anuncio de tequila", "Póster de película",
    "Foto de graduación", "Portada de revista", "Banda de rock", "Foto familiar de los 90"
  ]
};

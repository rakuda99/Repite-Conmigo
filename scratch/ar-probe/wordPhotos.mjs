/* =========================================================================
   wordPhotos.js — real photographs for the picture exercise.

   Files live in public/img/words/<slug>.jpg (420px, JPEG q78, ~40–90 KB) and
   were sourced from Wikipedia/Wikimedia lead images; see docs/PHOTO_CREDITS.md.
   photoFor('perro') → '/img/words/perro.jpg'
   ========================================================================= */

/* Vite injects BASE_URL at build time; the guard keeps plain-node probes happy */
const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';

/* accent-free slug → the Spanish word as it appears in the curriculum */
const SLUGS = {
  agua: 'agua',
  arbol: 'árbol',
  arroz: 'arroz',
  autobus: 'autobús',
  avion: 'avión',
  cafe: 'café',
  calle: 'calle',
  cama: 'cama',
  casa: 'casa',
  coche: 'coche',
  dinero: 'dinero',
  escuela: 'escuela',
  flor: 'flor',
  fruta: 'fruta',
  gato: 'gato',
  hospital: 'hospital',
  huevo: 'huevo',
  leche: 'leche',
  libro: 'libro',
  llave: 'llave',
  luna: 'luna',
  manzana: 'manzana',
  mar: 'mar',
  pan: 'pan',
  perro: 'perro',
  pescado: 'pescado',
  playa: 'playa',
  pollo: 'pollo',
  puerta: 'puerta',
  queso: 'queso',
  reloj: 'reloj',
  silla: 'silla',
  sol: 'sol',
  telefono: 'teléfono',
  tren: 'tren',
  ventana: 'ventana',
};

const byWord = {};
Object.entries(SLUGS).forEach(([slug, word]) => {
  byWord[word.toLowerCase()] = `${BASE}img/words/${slug}.jpg`;
});

export const HAS_PHOTO = Object.keys(byWord);

/** The photo URL for a Spanish word, or '' when none is bundled. */
export function photoFor(word) {
  const key = String(word || '').trim().toLowerCase();
  if (!key) return '';
  if (byWord[key]) return byWord[key];
  /* tolerate a plural or a trailing article */
  const bare = key.replace(/^(el|la|los|las)\s+/, '');
  return byWord[bare] || '';
}


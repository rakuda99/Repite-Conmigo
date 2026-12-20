import maps from './maps.json';

/** All visual maps, ordered inside each level. */
const MAPS = maps
  .slice()
  .sort((a, b) => String(a.level || '').localeCompare(String(b.level || '')) || (a.order || 0) - (b.order || 0));

export default MAPS;

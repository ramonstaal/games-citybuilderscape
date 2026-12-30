// Languages. The English text is the key and lang/<code>.js holds the translations; a missing entry shows in English.
// Text from sim.js and data.js stays English (it is saved, and names double as ids) and is translated here when drawn.
import { store } from './saves.js';
import nl from './lang/nl.js';

export const LANGS = { en: ['English', {}], nl: ['Nederlands', nl] }; // code: [own name, translations]
const saved = store.get('civ-lang'), wanted = (globalThis.navigator?.languages || []).map(l => l.slice(0, 2));
export let lang = LANGS[saved] ? saved : wanted.find(l => LANGS[l]) || 'en';
export const setLang = l => { lang = l; store.set('civ-lang', l); };
export const num = n => n.toLocaleString(lang);
const low = s => lang === 'en' ? s.toLowerCase() : s.charAt(0).toLowerCase() + s.slice(1); // other languages keep capitals for names inside the text

// tr('Store {n} {x|low}', { n: 10, x: 'Stone' }), or tr(message) with a message from msg() in sim.js.
// Values are translated too, numbers are formatted, |low starts them in lower case. 'Show@task' tells apart two uses of one English word.
export function tr(key, vals) {
  if (Array.isArray(key)) [key, vals] = key;
  const s = LANGS[lang][1][key] ?? (key || '').replace(/@\w+$/, '');
  return vals ? s.replace(/\{(\w+)(\|low)?\}/g, (_, k, l) => { const v = vals[k], x = typeof v === 'number' ? num(v) : tr(v); return l ? low(x) : x; }) : s;
}

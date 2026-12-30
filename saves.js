// Saved cities, kept in this browser. Each city has one save of yours and one autosave, so neither overwrites the other.
export const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return 1; } catch { return 0; } }, del: k => { try { localStorage.removeItem(k); } catch { } } };
const parse = (s, or) => { try { return JSON.parse(s) ?? or; } catch { return or; } };
export const saves = () => parse(store.get('civ-saves'), []).filter(m => m?.key).sort((a, b) => b.at - a.at); // newest first
export function write(S, auto, info) { // 1 on success, 0 when the browser refuses
  S.sid ||= Date.now().toString(36) + Math.random().toString(36).slice(2, 6); const key = `civ-city:${S.sid}:${auto ? 'auto' : 'own'}`;
  if (!store.set(key, JSON.stringify(S))) return 0;
  return store.set('civ-saves', JSON.stringify([{ key, auto: !!auto, at: Date.now(), mission: S.mission, diff: S.diff, money: Math.round(S.money), ...info }, ...saves().filter(m => m.key !== key)]));
}
export const read = key => store.get(key);
export function remove(key) { store.set('civ-saves', JSON.stringify(saves().filter(m => m.key !== key))); store.del(key); }
export function adopt(info) { // bring in the single save older versions kept; the old copy goes only once the new one is safe
  const S = parse(store.get('civ-save'), null); if (S?.b && write(S, 0, info(S))) store.del('civ-save');
}

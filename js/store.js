// localStorage: save, settings, backup copy, one active tab at a time.
import { serialize, deserialize, newGame } from './engine.js';
const SAVE = 'carapace.save', PREF = 'carapace.prefs', TAB = 'carapace.tab', BAD = 'carapace.damaged';
const id = Math.random().toString(36).slice(2);
export let available = true;
const get = k => { try { return localStorage.getItem(k); } catch { available = false; return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { available = false; return false; } };

export function load() {
  set(TAB, id);
  const text = get(SAVE); if (!text) return { state: newGame(), fresh: true };
  try { return { state: deserialize(text) }; }
  catch { set(BAD, text); return { state: newGame(), fresh: true, damaged: true }; }
}
export const save = s => set(SAVE, serialize(s));
export function wipe() { try { localStorage.removeItem(SAVE); } catch { /* storage blocked */ } }
export const claim = () => set(TAB, id);
export const onOtherTab = f => addEventListener('storage', e => { if (e.key === TAB && e.newValue && e.newValue !== id) f(); });
export function prefs() {
  const d = { lang: (navigator.language || 'en').toLowerCase().startsWith('it') ? 0 : 1, music: .5, sfx: .6, low: null, buy: '1' };
  try { return { ...d, ...JSON.parse(get(PREF) || '{}') }; } catch { return d; }
}
export const savePrefs = p => set(PREF, JSON.stringify(p));
// Exported saves are base64 text, so they survive chats and notes.
export const encode = s => 'CARAPACE1:' + btoa(String.fromCharCode(...new TextEncoder().encode(serialize(s))));
export function decode(text) {
  const m = text.trim().match(/^CARAPACE1:([A-Za-z0-9+/=\s]+)$/); if (!m) throw new Error('not a save');
  return deserialize(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/\s/g, '')), c => c.charCodeAt(0))));
}

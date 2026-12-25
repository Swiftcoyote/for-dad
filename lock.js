// Keeps the letter and the secret phrase private on a public website. The file online holds only scrambled text.
// The key travels in the private link, after the #, which browsers never send to a server.
export const KEY_STORE = 'for-dad-key';
const to64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const load = key => crypto.subtle.importKey('raw', from64(key), 'AES-GCM', false, ['encrypt', 'decrypt']);

export const newKey = () => to64(crypto.getRandomValues(new Uint8Array(32)));
export const keyFrom = text => (String(text).match(/#k=([\w-]{43})/) || String(text).trim().match(/^([\w-]{43})$/) || [])[1] || '';

export async function lock(letter, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await load(key), new TextEncoder().encode(JSON.stringify(letter)));
  return { locked: `${to64(iv)}.${to64(new Uint8Array(data))}` };
}
// A recording is locked with the same key, as plain bytes: 12 to start it off, then the scrambled sound.
export async function lockBytes(bytes, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await load(key), bytes));
  const all = new Uint8Array(12 + data.length); all.set(iv); all.set(data, 12);
  return all;
}
export const unlockBytes = async (bytes, key) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, await load(key), bytes.slice(12));
// Returns what was locked, or null if the key is missing or wrong.
export async function unlock(letter, key) {
  if (!letter?.locked) return letter;
  try {
    const [iv, data] = letter.locked.split('.');
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: from64(iv) }, await load(key), from64(data))));
  } catch { return null; }
}

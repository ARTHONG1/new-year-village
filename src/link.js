// 카드 한 장 → 주소의 # 뒤. 서버로 보내지지 않는다
import { deflateSync, inflateSync, strToU8, strFromU8 } from 'fflate';
import { WORDS } from './words.js';

export const MAX = { name: 12, text: 200, wish: 30, items: 24 };
export const KINDS = 10, TONES = 6, SIZES = 3, SKIES = 2, LOOKS = 640;
const seg = globalThis.Intl?.Segmenter && new Intl.Segmenter('ko', { granularity: 'grapheme' });
export const chars = s => seg ? Array.from(seg.segment(s), x => x.segment) : Array.from(s);
const clean = s => String(s ?? '').normalize('NFC').replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ');
const cut = (s, max) => { let out = '', n = 0; for (const c of chars(s)) { if (++n > max || out.length + c.length > max * 5) break; out += c; } return out; };
/** 한 줄짜리 글. 이름과 소원 */
export const tidy = (s, max = MAX.name) => cut(clean(s).replace(/\s+/g, ' ').trim(), max).trim();
/** 메시지. 줄바꿈은 살리되 열 줄까지, 빈 줄은 하나까지만 */
export const letter = s => { let n = 0; return cut(clean(s).replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().replace(/\n/g, () => ++n > 9 ? ' ' : '\n'), MAX.text).trim(); };
/** 눈에 보이는 글자가 하나라도 있는가 */
export const inked = s => /[^\s\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0]/.test(s);

/** 받는 사람 이름 뒤에 붙는 말. 윗사람에게는 '께' */
export const dear = s => /(에게|께|한테)$/.test(s) ? '' : /(님|어머니|아버지|할머니|할아버지|어머님|아버님)$/.test(s) ? '께' : '에게';

// 놓은 자리는 0.5m 남짓한 칸으로 적는다
export const toX = x => Math.min(255, Math.max(0, Math.round((x + 64) * 2))), fromX = q => q / 2 - 64, toZ = z => Math.min(255, Math.max(0, Math.round((z + 60) * 1.8))), fromZ = q => q / 1.8 - 60;
const int = (v, n) => { v = Math.trunc(Number(v)) || 0; return v < 0 || v >= n ? 0 : v; };
/** 마을 꾸밈. items는 [종류, 색, x, z, 방향(16), 크기] */
export const tidyTown = t => ({ sky: int(t?.sky, SKIES), items: (Array.isArray(t?.items) ? t.items : []).filter(i => Array.isArray(i) && i[0] >= 0 && i[0] < KINDS).slice(0, MAX.items).map(i => [int(i[0], KINDS), int(i[1], TONES), int(i[2], 256), int(i[3], 256), int(i[4], 16), int(i[5], SIZES)]) });
const KEY = /^[a-z0-9]{6}$/;
/** 같은 카드를 연 사람끼리 만나는 방의 이름 */
export const newKey = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return Array.from(a, v => (v % 36).toString(36)).join(''); };

const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sum = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1296; return h.toString(36).padStart(2, '0'); };

let words; const dictionary = () => words ??= strToU8(WORDS);
/** 끝 두 글자로 주소가 잘렸는지 알아낸다. 첫 글자는 줄인 방식(c 그냥, d 안 줄임, e 말 모음), 첫 숫자는 형식 번호 */
export function encode({ to, from, text, wish, look, town, key }) {
  const t = tidyTown(town), l = int(look, LOOKS), raw = new Uint8Array([1, l & 255, l >> 8, t.sky, t.items.length, ...t.items.flatMap(([k, c, x, z, turn, size]) => [k | c << 4, x, z, turn | size << 4]), ...strToU8([KEY.test(key) ? key : newKey(), tidy(to), tidy(from), tidy(wish, MAX.wish), letter(text)].join('\n'))]);
  const z = deflateSync(raw, { level: 9, dictionary: dictionary() }), body = z.length < raw.length ? 'e' + b64(z) : 'd' + b64(raw); return body + sum(body);
}
/** 잘못된 주소면 null */
export function decode(hash) {
  try {
    const h = String(hash).replace(/^#/, ''), body = h.slice(0, -2); if (h.length < 6 || h.length > 6000 || !/^[cde][\w-]+$/.test(body) || sum(body) !== h.slice(-2)) return null;
    const bytes = un64(body.slice(1)), raw = body[0] === 'd' ? bytes : inflateSync(bytes, { out: new Uint8Array(6000), dictionary: body[0] === 'e' ? dictionary() : undefined }); let at = 0; const get = () => { if (at >= raw.length) throw 0; return raw[at++]; };
    if (get() !== 1) return null; const look = get() | get() << 8, sky = get(), items = Array.from({ length: get() }, () => { const [k, x, z, t] = [get(), get(), get(), get()]; return [k & 15, k >> 4, x, z, t & 15, t >> 4]; });
    const a = strFromU8(raw.subarray(at)).split('\n'), text = letter(a.slice(4).join('\n')); return text && KEY.test(a[0]) ? { key: a[0], to: tidy(a[1]), from: tidy(a[2]), wish: tidy(a[3], MAX.wish), text, look: int(look, LOOKS), town: tidyTown({ sky, items }) } : null;
  } catch { return null; }
}

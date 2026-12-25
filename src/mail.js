// 받은 카드를 글로 펼친 화면. 3D를 기다리지 않는다
import { chars, dear } from './link.js';
import { paint } from './art.js';

const $ = id => document.getElementById(id);
export function fill(c) {
  const put = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; }, n = chars(c.text).length + c.text.split('\n').length * 6;
  put('who', c.from ? `${c.from}님이 보낸 카드` : '새해 카드가 도착했어요'); put('mto', c.to && c.to + dear(c.to)); put('mtext', c.text); put('mby', c.from && c.from + ' 드림'); put('mwish', c.wish);
  $('mto').hidden = !c.to; $('mfrom').hidden = !c.from; $('mhang').hidden = !c.wish; $('letter').dataset.size = n < 50 ? 'l' : n < 130 ? 'm' : 's';
  const cv = $('art'); if (cv.dataset.on) return; cv.dataset.on = 1; cv.width = 908; cv.height = 372; try { paint(cv.getContext('2d'), 0, 0, 908, 372); } catch { cv.hidden = true; }
}

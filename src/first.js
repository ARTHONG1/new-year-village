// 가장 먼저 도는 작은 갈래. 카드 링크로 왔으면 마을(main.js)보다 앞서 글부터 보여 준다.
// 마을이 열리지 않는 기기에서도 카드는 읽을 수 있다
import { decode } from './link.js';
import { fill } from './mail.js';

const $ = id => document.getElementById(id), app = $('app');
let at = ''; try { at = history.state && history.state.at; } catch { /* 기록을 막아 둔 앱 속 브라우저 */ }
const c = location.hash.length > 1 && at !== 'visit' && decode(location.hash);
if (c) {
  fill(c); app.dataset.at = 'mail'; app.classList.add('soon'); $('mail').classList.add('on'); $('wait').classList.add('off');
  addEventListener('load', () => { if (!app.dataset.ok) $('mail').querySelector('.pair').hidden = true; });
}

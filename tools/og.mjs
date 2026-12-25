// node tools/og.mjs → og.jpg (링크 미리보기 1200×630). 정자에서 해가 뜬 순간을 글자 없이 찍는다
import { launch, URL0 } from './pw.mjs'; const b = await launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.goto(URL0 + '?solo&q=0'); await p.waitForFunction(() => window.village && document.getElementById('wait').classList.contains('off'), null, { timeout: 60000 });
await p.click('#roam'); await p.waitForTimeout(700); await p.click('#go'); await p.click('#where button:has-text("정자")'); await p.waitForTimeout(700); await p.click('#act'); await p.waitForFunction(() => village.screen === 'dawn'); await p.addStyleTag({ content: '.layer,#mute,#toast,#over{display:none!important}' });
await p.waitForTimeout(+(process.argv[2] ?? 9200)); await p.screenshot({ path: 'og.jpg', type: 'jpeg', quality: 88 }); await b.close();

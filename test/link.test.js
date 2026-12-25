import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { encode, decode, dear, letter, chars, MAX } from '../src/link.js';
import { WORDS, PHRASES } from '../src/words.js';

const CARD = { key: 'abc123', to: '민지', from: '지은', wish: '우리 모두 건강하기', text: '새해 복 많이 받아!\n올해도 자주 보자.', look: 77, town: { sky: 1, items: [[0, 1, 130, 125, 0, 1]] } };
// 이미 보낸 카드의 주소. 앞으로도 계속 열려야 한다
const SENT = {
  c: 'cY_RlYOQSaKoVEGyqFRRqqhUSbqoVFmmqFRFtqhUVa6oVE2-qFZdoqpWQbKqVTExKNjQy5nq9fs-b5Q1cQPxmLpCateH1sjUKr1eteD1xgsKrjVtebZj6duqMVzs2cL1p7ng7dYvC681bFV4v73szF8jcMPvN1BZFhTcz1gBlXve3KLyZN-HN4j1ANVuALD2Fka0FAAo7',
  d: 'dAU0AAQEQgn0QYWJjMTIzCuuvvOyngArsp4DsnYAK7Jqw66asIOuqqOuRkCDqsbTqsJXtlZjquLAK7IOI7ZW0IOuztSDrp47snbQg67Cb7JWEIQrsmKztlbTrj4Qg7J6Q7KO8IOuztOyekC4jh',
  e: 'eY_RlYGQUaKoVSExKNjQy5nq9fg8wlLiAGBiUXOS4ngs5PSK7HAAj0'
};
test('이미 보낸 주소가 그대로 열린다', () => { assert.deepEqual(decode(SENT.d), CARD); assert.deepEqual(decode('#' + SENT.e), CARD); const c = decode(SENT.c); assert.equal(c.to, '민지'); assert.equal(c.text, '새해 복 많이 받아! 올해도 자주 보자. '.repeat(6).trim()); assert.equal(c.town.items.length, 10); });
test('말 모음은 바뀌지 않았다. 바꾸면 보낸 카드가 깨지므로 새 첫 글자를 쓴다', () => assert.equal(createHash('sha256').update(WORDS).digest('hex'), '52f2d76b393f99ff02fe5c162856f9f1eeaae4020515caee72919f78be6539cd'));
test('쓴 그대로 열린다', () => { for (const text of ['ㅋ', '👨‍👩‍👧‍👦 가족', '가'.repeat(200), '𓀀Ω漢字العربية', ...PHRASES.map(p => p[1])]) { const c = { ...CARD, text }; assert.deepEqual(decode(encode(c)), c); } });
test('적어 둔 글은 한도 안이고 정리해도 그대로다', () => { for (const [, s] of PHRASES) { assert.ok(chars(s).length <= MAX.text); assert.equal(letter(s), s); } });
test('적어 둔 글로 쓴 카드는 카톡에서 접히지 않을 만큼 짧다', () => { for (const [, text] of PHRASES) assert.ok(('https://arthong1.github.io/new-year-village/#' + encode({ ...CARD, text })).length < 300); });
test('한 글자라도 잘리거나 바뀐 주소는 열지 않는다', () => { const h = encode(CARD); for (let i = 1; i < h.length; i++) assert.equal(decode(h.slice(0, i)), null, `${i}자에서 잘림`); assert.equal(decode(h + 'x'), null); assert.equal(decode(''), null); assert.equal(decode('#%%%'), null); });
test('받는 사람 뒤에 붙는 말', () => { for (const [s, w] of [['민지', '에게'], ['어머니', '께'], ['김 선생님', '께'], ['할아버지', '께'], ['엄마께', ''], ['민지에게', '']]) assert.equal(dear(s), w, s); });

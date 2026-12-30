import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, monthNum, expected, priceAt, sensitivity, damage, bestSplit, bestTrade } from '../js/engine.js';
import { readPrices, readTarget, explain } from '../js/market.js';
import { readCandles, makeCoin, coinPicks, info } from '../js/coins.js';
import { events, coinEvents } from '../js/world.js';
import { starter } from '../js/starter.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not near ${b}`);
const wavy = Array.from({ length: 72 }, (_, i) => 100 * 1.01 ** i * (i % 2 ? 1.04 : .97));
const A = { from: '2021-01', px: wavy, target: { avg: 1.2 } };
const B = { from: '2021-01', px: wavy.map((v, i) => 5000 / v + i) };
const run = o => simulate({ holdings: [{ stock: A, amount: 600 }, { stock: B, amount: 400 }], start: monthNum('2024-01'), years: 1, source: 'analysts', seed: 1, ...o });

test('past values follow real prices', () => {
  const r = run();
  near(r.total[0], 1000);
  near(r.values[0][r.pastLen - 1], 600 * A.px[71] / A.px[36]);
  assert.equal(r.total.length, 36 + 12);
});
test('middle of the futures lands on the analyst target', () => {
  const r = run({ holdings: [{ stock: A, amount: 1000 }], start: monthNum('2026-12') });
  near(r.mid[12] / 1000, 1.2, .04);
  assert.ok(r.low[12] < r.mid[12] && r.mid[12] < r.high[12]);
});
test('forecast source changes the growth, and falls back without a target', () => {
  near(expected(A, 12, 'analysts'), 1.2);
  near(expected(A, 24, 'analysts'), 1.2 * 1.06);
  near(expected(A, 12, 'longrun'), 1.06);
  near(expected(B, 12, 'analysts'), 1.06);
});
test('a new seed changes the one shown future but not the range', () => {
  const a = run(), b = run({ seed: 2 });
  assert.notEqual(a.total.at(-1), b.total.at(-1));
  assert.deepEqual(a.mid, b.mid);
  assert.deepEqual(a.total.slice(0, 36), b.total.slice(0, 36));
});
test('a stock listed after the start waits as cash', () => {
  const late = { from: '2025-01', px: wavy.slice(0, 24) };
  assert.equal(priceAt(late, monthNum('2024-06')), null);
  const r = run({ holdings: [{ stock: A, amount: 500 }, { stock: late, amount: 500 }] });
  assert.equal(r.values[1][3], 500);
  assert.equal(r.values[1][12], 500);
});
test('starting today leaves only the future', () => {
  const r = run({ start: monthNum('2030-01') });
  assert.equal(r.pastLen, 1);
  assert.equal(r.total[0], 1000);
});
test('weekly prices become month-end prices', () => {
  const s = {};
  for (let m = 1; m <= 12; m++) for (const d of ['05', '26']) s[`2025-${String(m).padStart(2, 0)}-${d}`] = { '4. close': '10', '5. adjusted close': String(m + (d === '26' ? .5 : 0)) };
  s['2026-01-02'] = { '4. close': '14', '5. adjusted close': '13' };
  const p = readPrices({ 'Weekly Adjusted Time Series': s });
  assert.equal(p.from, '2025-01'); assert.equal(p.px.length, 13);
  assert.equal(p.px[0], 1.5); assert.equal(p.px[12], 13); assert.equal(p.price, 14);
});
test('targets and refusals from the price service', () => {
  near(readTarget({ AnalystTargetPrice: '276.35', AnalystRatingBuy: '10', AnalystRatingHold: '11' }, 200, 'x').avg, 1.38175);
  assert.equal(readTarget({ AnalystTargetPrice: 'None' }, 200), null);
  assert.match(explain({ Information: 'rate limit is 25 requests per day' }), /tomorrow/);
  assert.match(explain({ 'Error Message': 'Invalid API call. Please retry or visit the documentation' }), /ticker/);
});
test('starter prices are complete', () => {
  for (const s of Object.values(starter)) assert.ok(s.px.length > 60 && s.px.every(v => v > 0));
});
const shock = { id: 'x', from: '2027-02', to: '2027-02', chance: 1, hit: .2, left: .05, heal: 3 };
test('a certain event lowers every future by its size, then heals', () => {
  const a = run(), b = run({ events: [shock] });
  near(b.total[36] / a.total[36], 1); // January, before it strikes
  near(b.total[37] / a.total[37], .8); near(b.total[40] / a.total[40], .95); near(b.mid[12] / a.mid[12], .95);
  assert.deepEqual(b.struck.map(x => x.i), [37]);
  near(damage(shock, 0), .2); near(damage(shock, 9), .05); assert.equal(damage(shock, -1), 0);
});
test('an event with no chance, or whose window has passed, changes nothing', () => {
  assert.deepEqual(run({ events: [{ ...shock, chance: 0 }] }).mid, run().mid);
  assert.deepEqual(run({ events: [{ ...shock, from: '2026-01', to: '2026-06' }] }).mid, run().mid);
});
test('events strike about as often as their odds say', () => {
  let n = 0; for (let seed = 1; seed <= 400; seed++) n += run({ seed, events: [{ ...shock, chance: .3 }] }).struck.length;
  near(n / 400, .3, .08);
});
test('sensitivity compares a stock with the market', () => {
  const m = { from: '2021-01', px: wavy.map((v, i) => v * (1 + .1 * Math.sin(i))) }, twice = { from: '2021-01', px: m.px.map(v => v ** 2) };
  near(sensitivity(m, m), 1); near(sensitivity(twice, m), 2); near(sensitivity({ from: '2026-01', px: wavy.slice(0, 12) }, m), 1);
});
test('every world event is complete', () => {
  for (const e of events) assert.ok(e.chance > 0 && e.chance <= 1 && e.hit > e.left && e.from <= e.to && e.links.every(l => l[1].startsWith('https://')));
});
test('best split picks the winners, respects the limit, and keeps cash when everything loses', () => {
  assert.deepEqual(bestSplit([1.1, 2, .5], 1000), { amounts: [0, 1000, 0], cash: 0, value: 2000 });
  const c = bestSplit([1.1, 2, .5], 1000, .4);
  assert.deepEqual(c.amounts, [400, 400, 0]); near(c.cash, 200); near(c.value, 200 + 440 + 800);
  assert.deepEqual(bestSplit([.9, .5], 1000), { amounts: [0, 0], cash: 1000, value: 1000 });
});
const H = 498000, hourly = (from, n, f) => ({ from, px: Array.from({ length: n }, (_, i) => f(i)) });
const coin = hourly(H, 900, i => 100 + 5 * Math.sin(i / 7)), other = hourly(H, 900, i => 50 + 2 * Math.cos(i / 5));
const barRun = o => simulate({ holdings: [{ id: 'BTC', stock: coin, amount: 600 }, { id: 'X', stock: other, amount: 400 }], start: H + 899 - 168, ahead: 72, per: 8760, look: 720, longRun: 1, source: 'analysts', seed: 1, ...o });
test('coins run hour by hour, and fees come off both trades', () => {
  const r = barRun(), f = barRun({ fee: .006 });
  assert.equal(r.pastLen, 169); assert.equal(r.total.length, 169 + 72); near(r.total[0], 1000);
  near(r.values[0][168], 600 * coin.px[899] / coin.px[731]);
  near(f.total[100] / r.total[100], .994 ** 2);
});
test('coins without a target stay level, and yearly targets shrink to the hours ahead', () => {
  near(expected(coin, 72, 'analysts', 8760, 1), 1);
  near(expected({ target: { avg: 2 } }, 8760, 'analysts', 8760, 1), 2);
  near(expected({ target: { avg: 2 } }, 72, 'analysts', 8760, 1), 2 ** (72 / 8760));
});
test('a forced shock strikes inside the forecast, and yearly odds barely touch three days', () => {
  const now = H + 899, r = barRun({ market: coin, events: [{ ...shock, from: now + 2, to: now + 24 }] });
  assert.equal(r.struck.length, 1); assert.ok(r.struck[0].m >= 2 && r.struck[0].m <= 24);
  let n = 0; for (let seed = 1; seed <= 300; seed++) n += barRun({ seed, market: coin, events: [{ ...shock, from: now, to: now + 8760 }] }).struck.length;
  assert.ok(n < 15, `${n} of 300`);
});
test('best trade buys before it sells and counts fees', () => {
  assert.deepEqual(bestTrade([10, 8, 12, 6, 7]), { buy: 1, sell: 2, gain: .5 });
  assert.equal(bestTrade([5, 4, 3]), null); assert.equal(bestTrade([100, 101], .006), null);
});
test('Coinbase rows become hourly closes with gaps filled', () => {
  const rows = []; for (let i = 59; i >= 0; i--) if (i !== 10) rows.push([(H + i) * 3600, 1, 9, 2, 100 + i, 5]);
  const p = readCandles(rows); assert.equal(p.from, H); assert.equal(p.px.length, 60); assert.equal(p.px[10], 109); assert.equal(p.px[59], 159);
  assert.throws(() => readCandles(rows.slice(0, 5)), /two days/);
});
test('coin targets become multiples of the latest price', () => {
  const c = makeCoin('ETH', { from: H, px: [1000, 2000] }); near(c.target.avg, 2516 / 2000); assert.equal(makeCoin('DOGE', { from: H, px: [1, 2] }).target, undefined);
  for (const id of Object.keys(coinPicks)) assert.ok(info[id]);
  for (const e of coinEvents) assert.ok(e.from < e.to && e.hit > e.left && e.links.every(l => l[1].startsWith('https://')));
});

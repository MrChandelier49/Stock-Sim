// Live prices and analyst targets from Alpha Vantage, using the visitor's own free key.
import { monthNum, monthKey } from './engine.js';
const API = 'https://www.alphavantage.co/query';
const wait = ms => new Promise(r => setTimeout(r, ms));

// Weekly rows become one price a month: the last one in that month.
export function readPrices(json) {
  const rows = json['Weekly Adjusted Time Series'];
  if (!rows) throw new Error(explain(json));
  const days = Object.keys(rows).sort(), month = {};
  for (const d of days) month[d.slice(0, 7)] = +rows[d]['5. adjusted close'];
  const asOf = days[days.length - 1], end = monthNum(asOf);
  let from = end;
  while (month[monthKey(from - 1)] > 0 && end - from < 143) from--;
  const px = [];
  for (let m = from; m <= end; m++) px.push(month[monthKey(m)]);
  if (px.length < 13) throw new Error('That stock has less than a year of prices, which is too little to simulate.');
  return { from: monthKey(from), asOf, px, price: +rows[asOf]['4. close'] };
}

export function readTarget(json, price, today) {
  const avg = +json?.AnalystTargetPrice;
  if (!(avg > 0) || !(price > 0)) return null;
  const n = ['StrongBuy', 'Buy', 'Hold', 'Sell', 'StrongSell'].map(k => +json['AnalystRating' + k] || 0);
  const total = n.reduce((a, b) => a + b, 0);
  return {
    avg: avg / price, n: total, who: 'analysts', asOf: today, src: 'Alpha Vantage', url: 'https://www.alphavantage.co/documentation/',
    rating: total ? `${n[0] + n[1]} buy, ${n[2]} hold, ${n[3] + n[4]} sell` : '',
  };
}

export function explain(json) {
  const text = String(json?.Information || json?.Note || json?.['Error Message'] || '');
  if (/demo/i.test(text)) return 'Without a key only IBM can be loaded. Get a free key first.';
  if (/per day|rate limit|frequency/i.test(text)) return "Today's 25 free lookups are used up. Try again tomorrow.";
  if (/invalid api call/i.test(text)) return "That ticker wasn't found. Use the short code, such as AAPL for Apple.";
  if (/api ?key/i.test(text)) return "The key wasn't accepted. Check that it was copied in full.";
  return 'No prices came back for that ticker.';
}

export async function loadStock(symbol, key, today) {
  const get = async fn => {
    const r = await fetch(`${API}?function=${fn}&symbol=${encodeURIComponent(symbol)}&apikey=${encodeURIComponent(key || 'demo')}`);
    if (!r.ok) throw new Error('The price service did not answer. Try again in a minute.');
    return r.json();
  };
  const p = readPrices(await get('TIME_SERIES_WEEKLY_ADJUSTED'));
  await wait(1300); // the free plan allows about one lookup a second
  let info = null;
  try { info = await get('OVERVIEW'); } catch { /* the price still works without a target */ }
  const { price, ...rest } = p;
  return {
    name: info?.Name || symbol, ...rest, target: readTarget(info, price, today) || undefined,
    priceSrc: 'Alpha Vantage', priceUrl: 'https://www.alphavantage.co/',
  };
}

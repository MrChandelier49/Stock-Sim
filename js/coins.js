// Coins for the bar. Prices are one close per hour; `from` counts hours since 1970.
import { prices } from './coin-prices.js';
const API = 'https://api.exchange.coinbase.com/products/', HOUR = 3600;
const btc = { list: [150000, 104038, 100000, 99532, 87000], n: 5, who: 'banks and brokers', asOf: '2026-12-11', src: 'CryptoTicker roundup', url: 'https://cryptoticker.io/en/bitcoin-2027-bank-price-targets/' };
const eth = { list: [2453, 2579], n: 2, who: 'banks', asOf: '2026-12-18', src: 'CryptoRank, on Citi and TD Cowen', url: 'https://cryptorank.io/news/feed/d9056-ethereum-price-prediction-2027-citi-sees-eth-recovering-to-2-453' };
const old = (price, url) => ({ text: `Standard Chartered's $${price} target is from February 2026, before coins fell much further, so it isn't used.`, url });
export const info = {
  BTC: { name: 'Bitcoin', goal: btc }, ETH: { name: 'Ethereum', goal: eth },
  SOL: { name: 'Solana', old: old(400, 'https://www.cryptotimes.io/insights/solana-sol-price-prediction-2027/') },
  XRP: { name: 'XRP', old: old(7, 'https://247wallst.com/investing/cryptocurrency/2026/11/17/xrp-price-prediction-what-is-the-most-likely-scenario-for-2027/') },
  DOGE: { name: 'Dogecoin' }, ADA: { name: 'Cardano' }, LINK: { name: 'Chainlink' }, LTC: { name: 'Litecoin' }, AVAX: { name: 'Avalanche' }, SUI: { name: 'Sui' },
};
export const coinPicks = { BTC: 3000, ETH: 2000, SOL: 1500, XRP: 1000, DOGE: 1000, ADA: 500, LINK: 500, LTC: 500 };

export function makeCoin(id, { from, px }) {
  const i = info[id] || {}, last = px[px.length - 1], g = i.goal, d = new Date((from + px.length - 1) * HOUR * 1e3);
  return {
    name: i.name || id, from, px, old: i.old, priceSrc: 'Coinbase', priceUrl: `https://www.coinbase.com/advanced-trade/spot/${id}-USD`,
    asOf: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`,
    target: g && { low: Math.min(...g.list) / last, avg: g.list.reduce((a, b) => a + b, 0) / g.list.length / last, high: Math.max(...g.list) / last, n: g.n, who: g.who, asOf: g.asOf, src: g.src, url: g.url },
  };
}
export const coins = Object.fromEntries(Object.entries(prices).map(([id, p]) => [id, makeCoin(id, p)]));

// Coinbase rows are [time, low, high, open, close, volume], newest first. Hours without a trade keep the last price.
export function readCandles(rows) {
  const close = new Map(rows.map(r => [Math.floor(r[0] / HOUR), +r[4]])), hours = [...close.keys()];
  if (hours.length < 48) throw new Error('That coin has less than two days of prices.');
  const from = Math.min(...hours), end = Math.max(...hours), px = [];
  for (let h = from; h <= end; h++) px.push(close.get(h) ?? px[px.length - 1]);
  return { from, px };
}
// The last 37 days, hour by hour. Public prices, no key.
export async function loadCoin(id) {
  const now = Math.floor(Date.now() / 1e3 / HOUR), iso = h => new Date(h * HOUR * 1e3).toISOString();
  const pages = await Promise.all([0, 1, 2].map(async k => {
    const end = now - k * 299, r = await fetch(`${API}${encodeURIComponent(id)}-USD/candles?granularity=${HOUR}&start=${iso(end - 298)}&end=${iso(end)}`);
    if (r.status === 404) throw new Error(`Coinbase doesn't list ${id} in dollars.`);
    if (!r.ok) throw new Error('Coinbase did not answer. Try again in a minute.');
    return r.json();
  }));
  return makeCoin(id, readCandles(pages.flat()));
}

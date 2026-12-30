// The sums behind the simulator. No page code here, so it can be tested on its own.

export const LONG_RUN = 1.06; // Vanguard's 10-year range for US shares is 5% to 7% a year; this is the middle.
const RUNS = 800;

export const monthNum = k => +k.slice(0, 4) * 12 + +k.slice(5, 7) - 1;
export const monthKey = n => `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, '0')}`;

// Small seeded random generator, so the same seed always gives the same future.
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Stocks count time in months, written "2026-12". Coins count it in hours, written as a number.
export const at = v => typeof v === 'number' ? v : monthNum(v);

// Price in month (or hour) m. Before the first listed month: null. After the last one: the latest price.
export function priceAt(stock, m) {
  const i = m - at(stock.from);
  return i < 0 ? null : stock.px[Math.min(i, stock.px.length - 1)];
}

export const lastMonth = stocks => Math.max(...stocks.map(s => at(s.from) + s.px.length - 1));

// Growth multiple expected after k steps, with `per` steps in a year. Without a target it grows by `longRun` a year.
export function expected(stock, k, source, per = 12, longRun = LONG_RUN) {
  if (source === 'analysts' && stock.target) {
    return stock.target.avg ** (Math.min(k, per) / per) * longRun ** (Math.max(k - per, 0) / per);
  }
  return longRun ** (k / per);
}

const quantile = (sorted, q) => {
  const p = (sorted.length - 1) * q, i = Math.floor(p);
  return sorted[i] + (sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (p - i);
};

// How far a stock usually moves when the market moves 1%, from overlapping three-month moves over five years.
export function sensitivity(stock, market, gap = 3, look = 60) {
  if (!market || stock === market) return 1;
  const now = Math.min(lastMonth([stock]), lastMonth([market])), from = Math.max(at(stock.from), at(market.from), now - look) + gap, a = [], b = [];
  for (let m = from; m <= now; m++) { a.push(Math.log(priceAt(stock, m) / priceAt(stock, m - gap))); b.push(Math.log(priceAt(market, m) / priceAt(market, m - gap))); }
  if (a.length < 24) return 1;
  const mean = x => x.reduce((p, q) => p + q, 0) / x.length, ma = mean(a), mb = mean(b);
  let up = 0, down = 0; a.forEach((v, i) => { up += (v - ma) * (b[i] - mb); down += (b[i] - mb) ** 2; });
  return down ? Math.max(.2, Math.min(2.5, up / down)) : 1;
}

// Share of the market's value an event is taking away, j months after it began.
export const damage = (e, j) => j < 0 ? 0 : e.hit - (e.hit - e.left) * Math.min(j / e.heal, 1);

/* holdings: [{id, stock, amount}], start: month number, years: how far ahead, source: 'analysts' | 'longrun',
   events: possible world events (see world.js), market: the stock that stands for the whole market.
   For coins: per = steps a year, look = steps of history to shuffle, longRun, and fee = share of each trade the exchange keeps.
   Past: real prices. Future: each run shuffles real past months (the same month for every stock, so they
   still move together), then shifts them so that the middle follows the forecast. */
export function simulate({ holdings, start, years, ahead = years * 12, source, seed, events = [], market, per = 12, look = 120, longRun = LONG_RUN, fee = 0 }) {
  const invested = holdings.reduce((t, h) => t + h.amount, 0);
  const now = lastMonth(holdings.map(h => h.stock));
  start = Math.min(start, now);
  const pastLen = now - start + 1, kept = (1 - fee) ** 2; // kept: what is left after buying and selling once

  const past = holdings.map(({ stock, amount }) => {
    // A stock not listed yet waits as cash until its first month.
    const buy = priceAt(stock, Math.max(start, at(stock.from)));
    return Array.from({ length: pastLen }, (_, i) => {
      const p = priceAt(stock, start + i);
      return p === null ? amount : amount * kept * p / buy;
    });
  });

  // Monthly moves with each stock's own average taken out. Only months that every stock has.
  const first = Math.max(...holdings.map(h => at(h.stock.from)));
  const from = Math.max(first, now - look);
  const moves = holdings.map(({ stock }) => {
    const r = [];
    for (let m = from + 1; m <= now; m++) r.push(Math.log(priceAt(stock, m) / priceAt(stock, m - 1)));
    const mean = r.reduce((a, b) => a + b, 0) / (r.length || 1);
    return r.length ? r.map(x => x - mean) : [0];
  });

  const drift = holdings.map(h => Array.from({ length: ahead + 1 }, (_, k) => expected(h.stock, k, source, per, longRun)));
  const nowValue = past.map(p => p[pastLen - 1]);
  const usual = holdings.map(h => sensitivity(h.stock, market, ...(per === 12 ? [] : [24, look])));
  const force = events.map(e => holdings.map((h, s) => e.times?.[h.id] ?? usual[s]));
  // Which events strike in one future, and how many months from now.
  const strikes = rnd => events.map(e => {
    const a = Math.max(1, at(e.from) - now), b = at(e.to) - now, luck = rnd(), when = rnd();
    return b >= a && luck < e.chance ? a + Math.floor(when * (b - a + 1)) : null;
  });
  const sample = (rnd, hits) => {
    const run = holdings.map((_, s) => [nowValue[s]]), noise = holdings.map(() => 0);
    for (let k = 1; k <= ahead; k++) {
      const pick = Math.floor(rnd() * moves[0].length);
      holdings.forEach((_, s) => {
        noise[s] += moves[s][pick];
        const world = hits.reduce((f, m, e) => m === null ? f : f * (1 - Math.min(.9, damage(events[e], k - m) * force[e][s])), 1);
        run[s][k] = nowValue[s] * drift[s][k] * Math.exp(noise[s]) * world;
      });
    }
    return run;
  };

  const all = Array.from({ length: ahead + 1 }, () => []);
  const own = holdings.map(() => []);
  const rnd = random(2027), news = random(1941); // separate, so that events don't change the everyday ups and downs
  for (let i = 0; i < RUNS; i++) {
    const run = sample(rnd, strikes(news));
    for (let k = 0; k <= ahead; k++) all[k].push(run.reduce((t, r) => t + r[k], 0));
    run.forEach((r, s) => own[s].push(r[ahead]));
  }
  all.forEach(a => a.sort((x, y) => x - y));
  own.forEach(a => a.sort((x, y) => x - y));
  const band = q => all.map(a => quantile(a, q));

  const struck = strikes(random(seed + 77)), path = sample(random(seed), struck);
  const values = past.map((p, s) => p.concat(path[s].slice(1)));
  const end = all[ahead];
  return {
    start, now, pastLen, ahead, invested, values,
    struck: struck.map((m, e) => ({ event: events[e], i: pastLen - 1 + m, m })).filter(x => x.m !== null && x.m <= ahead).sort((a, b) => a.m - b.m),
    total: values[0].map((_, i) => values.reduce((t, v) => t + v[i], 0)),
    low: band(.1), mid: band(.5), high: band(.9),
    ownRange: own.map(a => [quantile(a, .1), quantile(a, .5), quantile(a, .9)]),
    lossChance: end.filter(v => v < invested).length / end.length,
    dropChance: end.filter(v => v < all[0][0]).length / end.length,
  };
}

/* Looking back: the split of the same money that would have earned the most. growth: end value per dollar for each
   stock. cap: largest share allowed in one stock. Stocks that lost money get nothing; money left over stays as cash. */
export function bestSplit(growth, total, cap = 1) {
  const amounts = growth.map(() => 0);
  let left = total;
  growth.map((g, i) => [g, i]).filter(([g]) => g > 1).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { amounts[i] = Math.min(left, total * cap); left -= amounts[i]; });
  return { amounts, cash: left, value: left + amounts.reduce((t, a, i) => t + a * growth[i], 0) };
}

/* Looking back at one coin: the hour to buy and the later hour to sell that would have earned the most, after fees.
   Null when no trade made money. */
export function bestTrade(values, fee = 0) {
  let low = 0, best = null;
  values.forEach((v, i) => {
    const gain = v / values[low] * (1 - fee) ** 2 - 1;
    if (gain > (best?.gain ?? 1e-9)) best = { buy: low, sell: i, gain };
    if (v < values[low]) low = i;
  });
  return best;
}

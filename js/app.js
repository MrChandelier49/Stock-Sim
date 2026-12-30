import { simulate, bestSplit, bestTrade, monthNum, monthKey, lastMonth, LONG_RUN } from './engine.js';
import { drawChart, money, signed, percent, monthName } from './chart.js';
import { loadStock } from './market.js';
import { starter, picks, live } from './starter.js';
import { events, coinEvents, checked } from './world.js';
import { coins, coinPicks, loadCoin } from './coins.js';
import { makeKitchen, dishName, drinkName, tone, GAIN, LOSS } from './kitchen.js';

const $ = id => document.getElementById(id), panel = $('panel');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('stockcity.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('stockcity.' + k, JSON.stringify(v)); } catch { /* the page works without saving */ } },
};
// Small element builder. Text always goes in as text.
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k in e && k !== 'list' && k !== 'style' ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.flat().filter(c => c != null && c !== false)); return e;
}
const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
const MAX = 8;

let stocks = { ...starter, ...store.get('stocks', {}) };
let state = store.get('state', null);
if (!state || !Object.keys(state.picks || {}).length || Object.keys(state.picks).some(s => !stocks[s])) state = { picks: { ...picks }, start: '2024-01', years: 1, source: 'analysts' };
state.world ??= true;
let sim, quiet, ids, seed = 1, t = 0, playing = false, stopAt = null, view = null, charts = [], looks = {};

// The two rooms run on the same code. The dining room counts months, the bar counts hours.
let bar = false;
const FEE = .006, HOURS = 8760, clock = n => new Date(n * 36e5).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric' });
const SPOTS = {
  dining: { stocks, state, market: starter.SPY ?? starter['S&P 500'], events, key: 'state', w: { one: 'stock', many: 'stocks', head: 'Head chef', go: 'Start service', now: 'Today', plate: 'plate', dish: dishName } },
  bar: { stocks: coins, state: store.get('bar', null), events: coinEvents, key: 'bar', w: { one: 'coin', many: 'coins', head: 'Head bartender', go: 'Open the bar', now: 'Now', plate: 'gold coin', dish: drinkName } },
};
const spot = () => bar ? SPOTS.bar : SPOTS.dining, w = k => spot().w[k];
const label = n => bar ? clock(n) : monthName(n), startAt = () => bar ? lastMonth(Object.values(stocks)) - state.start : monthNum(state.start);
const PAST = [[24, '24 hours ago'], [72, '3 days ago'], [168, '7 days ago'], [720, '30 days ago'], [0, 'Now']], AHEAD = [[24, '1 day'], [72, '3 days'], [168, '7 days']];

let room;
function make3D(id, isBar) {
  try { return makeKitchen($(id), { calm, bar: isBar, onPick: id => id === 'door' ? enter(!bar) : open(id === 'all' ? 'all' : 'stock:' + id) }); }
  catch { // No 3D on this device: the graphs still work
  $('change').textContent = 'This browser can\'t draw the 3D restaurant. The graphs still work.';
  return { setTowers() {}, update() {}, focus() {}, home() {}, setPad() {}, screens() {}, place: () => null, frame() {} };
  }
}
SPOTS.dining.room = room = make3D('room', false);

function run(keepTime) {
  const was = sim && t >= sim.pastLen - 1 ? 'now' : t;
  ids = Object.keys(state.picks);
  const plan = { holdings: ids.map(id => ({ id, stock: stocks[id], amount: state.picks[id] })), start: startAt(), source: state.source, seed, ...(bar ? { ahead: state.ahead, per: HOURS, look: 720, longRun: 1, fee: state.fee ? FEE : 0 } : { years: state.years }) };
  quiet = simulate(plan); // "Test this shock" makes one event certain, three hours from now
  const news = spot().events, now = sim => sim.now, shock = news.find(e => e.id === state.world);
  const list = shock ? [{ ...shock, chance: 1, from: now(quiet) + 3, to: now(quiet) + 3 }] : news;
  sim = state.world ? simulate({ ...plan, events: list, market: bar ? stocks.BTC : spot().market }) : quiet;
  if (keepTime) t = was === 'now' ? sim.pastLen - 1 : Math.min(was, sim.total.length - 1);
  store.set(spot().key, state);
  const n = sim.total.length - 1, cut = (sim.pastLen - 1) / n * 100;
  $('scrub').max = n; $('scrub').style.setProperty('--fill', `linear-gradient(90deg,#cbb59b ${cut}%,#9887ef ${cut}%)`);
  const tight = bar && innerWidth < 821; // hour labels are long
  const mark = (p, text, a) => h('span', { style: `${a}` }, text);
  $('ticks').replaceChildren(...(cut > (tight ? 48 : 18) ? [mark(0, label(sim.start), 'left:0')] : []), mark(cut, w('now'), cut > 82 ? `right:${100 - cut}%` : cut < 8 ? 'left:0' : `left:${cut}%;transform:translateX(-50%)`), ...(cut < (tight ? 52 : 72) ? [mark(100, label(sim.now + sim.ahead), 'right:0')] : []));
}
let shownTowers = '';
const plateWorth = () => Math.max(...ids.map(i => state.picks[i])) / 8;
function build() {
  ids.forEach(id => { looks[id] ??= Object.keys(looks).length; });
  const key = ids.join();
  if (key !== shownTowers) {
    shownTowers = key; room.setTowers([{ id: 'all', look: 0 }, ...ids.map(id => ({ id, look: looks[id] }))]);
    $('labels').replaceChildren(...['all', ...ids].map(id => h('button', { id: 'lab-' + id, onclick: () => open(id === 'all' ? 'all' : 'stock:' + id) }, h('b'), h('span'))));
  }
}
// The world event that struck in the last three months of the shown future, if any.
const latest = () => sim.struck.findLast(x => t >= x.i - .5 && t < x.i + (bar ? 18 : 2.5))?.event.short;
const since = () => bar ? `on ${clock(sim.start)}` : `in ${monthName(sim.start)}`;
const at = (a, x) => { const i = Math.min(Math.floor(x), a.length - 1), n = a[i + 1] ?? a[i]; return a[i] + (n - a[i]) * (x - i); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function show() {
  const total = at(sim.total, t), gain = total - sim.invested, pct = gain / sim.invested, k = t - sim.pastLen + 1, m = sim.start + Math.round(t);
  $('total').textContent = money(total);
  $('change').textContent = `${signed(gain)} (${percent(pct)})`; $('change').className = gain < -.5 ? 'down' : gain > .5 ? 'up' : '';
  $('when').textContent = k > .001 ? `${label(m)}, ${latest() ?? 'one possible future'}` : k > -.01 ? `${bar ? clock(sim.now) : 'Today'}, if you had put in ${money(sim.invested)}${sim.pastLen > 1 ? ` ${since()}` : ''}` : label(m);
  const unit = plateWorth(), out = { all: { plates: total / unit, pct } };
  const text = (id, name, v, p) => { const b = $('lab-' + id); b.children[0].textContent = name; b.children[1].innerHTML = `<span class="v">${money(v)} </span><span class="${p < -.0005 ? 'down' : p > .0005 ? 'up' : ''}">${percent(p)}</span>`; };
  text('all', w('head'), total, pct);
  ids.forEach((id, s) => {
    const v = at(sim.values[s], t), c = state.picks[id], p = v / c - 1;
    out[id] = { plates: v / unit, pct: p }; text(id, id, v, p);
  });
  room.update(out); $('scrub').value = t;
  charts.forEach(c => c.setCursor(t));
}

// ---- Panels ----
let when = 'end', spread = false; // choices in the Best split panel
const head = (title, sub) => h('div', { className: 'head' }, h('div', {}, h('h2', {}, title), sub && h('p', { className: 'soft' }, sub)), h('button', { className: 'x', ariaLabel: 'Close', onclick: () => open(null) }, '✕'));
const seg = (opts, value, pickOne) => h('div', { className: 'seg' }, opts.map(([v, text]) => h('button', { ariaPressed: String(v === value), onclick: () => pickOne(v) }, text)));
const nums = list => h('div', { className: 'nums' }, list.map(([label, v, cls]) => h('div', {}, label, h('b', { className: cls || '' }, v))));
const changed = () => { run(true); build(); show(); };
const key = future => h('div', { className: 'key' }, ...[['#0fae9a', 'Profit'], ['#e8573f', 'Loss'], ['#fbf1e0', 'Value', 'l'], ...(future ? [['#9887ef', 'Middle forecast', 'l'], ['#5b4a94', 'Likely range']] : []), ...(sim.struck.length ? [['#e9a63f', 'World event']] : [])].map(([c, text, l]) => h('span', {}, h('i', { className: l || '', style: 'background:' + c }), text)));

function table(values, base, band) {
  const every = values.length > 400 ? 12 : values.length > 120 ? 4 : 1; // long hourly tables skip rows
  const rows = values.map((v, i) => i % every && i !== values.length - 1 ? null : h('tr', {}, h('td', {}, label(sim.start + i)), h('td', {}, money(v)), h('td', {}, signed(v - base)), band && h('td', {}, i >= sim.pastLen ? `${money(sim.low[i - sim.pastLen + 1])} to ${money(sim.high[i - sim.pastLen + 1])}` : ''))).filter(Boolean);
  return h('details', {}, h('summary', {}, every > 1 ? `Every ${every} hours as a table` : bar ? 'Every hour as a table' : 'Every month as a table'), h('div', { className: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, [bar ? 'Time' : 'Month', 'Value', 'Profit or loss', band && 'Likely range'].filter(Boolean).map(x => h('th', {}, x)))), h('tbody', {}, rows))));
}

const views = {
  invest() {
    const amounts = ids.map(id => h('div', { className: 'pick' },
      h('div', {}, h('b', {}, id), h('small', {}, `${stocks[id].name}, ${w('dish')(id, looks[id])}`)),
      h('input', { id: 'amt-' + id.replace(/\W/g, ''), type: 'number', min: 1, step: 100, inputMode: 'numeric', value: state.picks[id], ariaLabel: `Dollars in ${id}`, onchange: e => { const v = clamp(Math.round(+e.target.value) || 1, 1, 1e8); e.target.value = v; state.picks[id] = v; sum(); changed(); } }),
      h('button', { ariaLabel: `Remove ${id}`, disabled: ids.length < 2, onclick: () => { delete state.picks[id]; changed(); render(); } }, '✕')));
    const total = h('b'), sum = () => { total.textContent = money(Object.values(state.picks).reduce((a, b) => a + b, 0)); };
    sum();
    const rest = Object.keys(stocks).filter(s => !state.picks[s]);
    const add = h('select', { id: 'add', ariaLabel: 'Add an investment', disabled: ids.length >= MAX, onchange: e => { if (e.target.value) { state.picks[e.target.value] = 1000; changed(); render(); } } },
      h('option', { value: '' }, ids.length >= MAX ? `The ${bar ? 'bar' : 'kitchen'} holds ${MAX} stations. Remove one first.` : rest.length ? `Add another ${bar ? 'coin' : 'investment'}` : `Everything loaded is in your ${bar ? 'bar' : 'kitchen'}`), rest.map(s => h('option', { value: s }, `${stocks[s].name} (${s})`)));
    const months = [];
    if (bar) months.push(...PAST.map(([v, text]) => h('option', { value: v, selected: v === state.start }, text)));
    else for (let now = lastMonth(Object.values(stocks)), first = Math.min(...ids.map(id => monthNum(stocks[id].from))), m = now; m >= first; m--) months.push(h('option', { value: monthKey(m), selected: monthKey(m) === state.start }, m === now ? 'Today' : monthName(m)));
    return [bar ? head('Stock the bar', `Each coin is a bar station. The money is pretend. Prices up to ${clock(lastMonth(Object.values(stocks)))}.`) : head('Stock your stations', 'Each stock is a chef station. The money is pretend.'),
      h('div', { className: 'two' }, h('label', {}, 'Put it in', h('select', { id: 'start', onchange: e => { state.start = bar ? +e.target.value : e.target.value; t = 0; changed(); t = sim.pastLen - 1; show(); } }, months)), h('label', {}, bar ? 'Look ahead' : 'Years ahead', bar ? seg(AHEAD, state.ahead, v => { state.ahead = v; changed(); render(); }) : seg([[1, '1'], [3, '3'], [5, '5']], state.years, v => { state.years = v; changed(); render(); }))),
      h('div', {}, amounts), h('p', {}, 'Total put in: ', total), add, bar && fees(), h('p', { className: 'note' }, `Each ${w('plate')} in a station's stack is worth about ${money(plateWorth())}. The fire grows with profit and shrinks with loss, and smoke means a station is losing money.${bar ? ' Short moves are small, so the bar shows them ten times stronger than the dining room.' : ''}`),
      h('div', { className: 'row' }, h('button', { onclick: () => { const all = Object.values(state.picks).reduce((a, b) => a + b, 0); ids.forEach(id => { state.picks[id] = Math.round(all / ids.length); }); changed(); render(); } }, 'Split evenly'), h('button', { className: 'go', onclick: () => { open(null); t = 0; stopAt = null; play(true); } }, w('go'))),
      live ? bar ? coinBox() : liveBox() : h('p', { className: 'note' }, `Want a ${w('one')} that isn't in the list${bar ? ', or newer prices' : ''}? Ask Claude in your project to add ${bar ? 'them' : 'it'}.`)];
  },
  results() { return [head(bar ? 'The tab' : 'The check', sim.pastLen > 1 ? `${money(sim.invested)} put in ${label(sim.start)}` : `${money(sim.invested)} put in ${bar ? 'now' : 'today'}`), ...totals()]; },
  all() { return views.results(); },
  best() {
    const i = when === 'end' ? sim.total.length - 1 : sim.pastLen - 1, date = label(sim.start + i), growth = ids.map((id, s) => sim.values[s][i] / state.picks[id]);
    const b = bestSplit(growth, sim.invested, spread ? .4 : 1), mine = sim.total[i] - sim.invested, best = b.value - sim.invested;
    const order = ids.map((_, s) => s).sort((x, y) => growth[y] - growth[x]), top = order[0], cls = v => v < -.5 ? 'down' : v > .5 ? 'up' : '';
    const row = (name, a, c, g) => h('tr', { className: c > .5 ? 'win' : '' }, h('td', {}, name), h('td', {}, money(a)), h('td', {}, money(c)), h('td', {}, g));
    return [head('Best split', `The same ${money(sim.invested)}, put in ${sim.pastLen > 1 ? label(sim.start) : bar ? 'now' : 'today'} with perfect hindsight`),
      sim.pastLen > 1 && seg([['end', `End, ${label(sim.start + sim.total.length - 1)}`], ['now', `${w('now')}, real prices`]], when, v => { when = v; render(); }),
      seg([[false, 'No limit'], [true, 'At most 40% each']], spread, v => { spread = v; render(); }),
      h('p', {}, best < .5 ? `Every ${w('one')} lost money by ${date}${bar && state.fee ? ' after fees' : ''}, so the best choice was to invest nothing.` : spread ? `Splitting your money as below would have earned the most by ${date}.` : `Putting all ${money(sim.invested)} in ${stocks[ids[top]].name} (${ids[top]}) would have earned the most by ${date}.`),
      nums([['Your profit', signed(mine), cls(mine)], ['Best profit', signed(best), cls(best)], ['You missed', money(Math.max(0, Math.round(best) - Math.round(mine)))]]),
      h('table', {}, h('thead', {}, h('tr', {}, [bar ? 'Coin' : 'Stock', 'You put in', 'Best amount', 'Change'].map(x => h('th', {}, x)))), h('tbody', {}, order.map(s => row(ids[s], state.picks[ids[s]], b.amounts[s], percent(growth[s] - 1))), b.cash > .5 && row('Kept as cash', 0, b.cash, '+0%'))),
      ...(bar ? trades(i) : []),
      h('p', { className: 'note' }, when === 'end' || sim.pastLen < 2 ? 'This looks back at the one random future on screen. Another future can have a different winner, so it isn\'t a prediction.' : 'This uses real past prices. The past winner may not win again.'),
      h('p', { className: 'note' }, `Your total stays the same because a winning split always earns more with more money. It only compares the ${w('many')} in your ${bar ? 'bar' : 'kitchen'}.${spread ? '' : ` Putting everything in one ${w('one')} is also the riskiest choice, so try the 40% limit too.`}`),
      h('div', { className: 'row' }, h('button', { className: 'go', onclick: () => { seed = 1 + Math.floor(Math.random() * 1e9); run(true); t = sim.pastLen - 1; stopAt = null; open(null); play(true); } }, 'Try another future'))];
  },
  forecast() {
    const f = sim.ahead, [lo, mid, hi] = [sim.low[f], sim.mid[f], sim.high[f]];
    if (bar) return barForecast(lo, mid, hi);
    return [head('Reservations', `What could happen by ${monthName(sim.now + f)}, starting from ${money(sim.total[sim.pastLen - 1])} today`),
      h('div', {}, h('h3', {}, 'Whose forecast to use'), h('div', { style: 'margin-top:8px' }, seg([['analysts', 'Wall Street analysts'], ['longrun', 'Vanguard, cautious']], state.source, v => { state.source = v; changed(); render(); }))),
      h('p', { className: 'note' }, state.source === 'analysts' ? ['The first year aims at the average price target published for each stock. After that, everything grows 6% a year, the middle of ', link('https://corporate.vanguard.com/content/corporatesite/us/en/corp/vemo/vemo-return-forecasts.html', 'Vanguard\'s 5% to 7% range'), ' for US shares.'] : ['Everything grows 6% a year, the middle of ', link('https://corporate.vanguard.com/content/corporatesite/us/en/corp/vemo/vemo-return-forecasts.html', 'Vanguard\'s 5% to 7% range'), ' for US shares over ten years (October 2026). Analyst targets are ignored.']),
      nums([['Unlucky', money(lo)], ['Middle', money(mid)], ['Lucky', money(hi)]]),
      h('p', {}, `${Math.round(sim.dropChance * 100)} in 100 simulated futures end below today's value.`),
      ...world(),
      h('div', { className: 'row' }, h('button', { className: 'go', onclick: () => { seed = 1 + Math.floor(Math.random() * 1e9); run(true); t = sim.pastLen - 1; stopAt = null; render(); play(true); } }, 'Try another future'), h('small', {}, 'Plays a new random path')),
      state.world && h('p', { className: 'note' }, sim.struck.length ? `In the future on screen now: ${sim.struck.map(x => `${x.event.short} (${monthName(sim.start + x.i)})`).join(', ')}.` : 'In the future on screen now, none of these events happen.'),
      h('h3', {}, 'Price targets for the next 12 months'), ...ids.map(target),
      h('details', {}, h('summary', {}, 'How this works, and how far to trust it'), h('p', { className: 'note' }, 'The app makes 800 futures. Each one shuffles real monthly ups and downs from these same stocks, then shifts them so that the middle future follows the forecast above. World events, when counted, then pull some futures lower. "Unlucky" and "lucky" are the 10th and 90th of every 100. Real results can land outside that range.'),
        h('p', { className: 'note', style: 'margin-top:10px' }, 'Analysts tend to be too hopeful. ', link('https://business.columbia.edu/sites/default/files-efs/imce-uploads/ADP/Spring%202025/Joshua%20Livnat%20Feb%202025.pdf', 'One 2025 study'), ' found that targets sat 21% above the current price on average, and real gains fell short of what they implied. ', link('https://eprints.lancs.ac.uk/71029/1/Analyst_TP_accuracy_Feb2012.pdf', 'An older study'), ' found that 55% of US targets were touched at any point in the year.'),
        h('p', { className: 'note', style: 'margin-top:10px' }, 'Leaves out taxes, fees and future dividends. This is a game for learning, not advice on what to buy.'))];
  },
};
function totals() {
  const now = sim.total[sim.pastLen - 1], gain = now - sim.invested, chart = h('div'), f = sim.ahead;
  charts = [drawChart(chart, { values: sim.total, pastLen: sim.pastLen, start: sim.start, base: sim.invested, events: sim.struck, low: sim.low, mid: sim.mid, high: sim.high, ...axis() })];
  const res = ids.map((id, s) => ({ id, v: sim.values[s][sim.pastLen - 1] - state.picks[id] })).sort((a, b) => b.v - a.v);
  const lo = Math.min(0, ...res.map(r => r.v)), hi = Math.max(0, ...res.map(r => r.v)), span = hi - lo || 1, z = -lo / span * 100;
  return [nums([[bar ? 'Worth now' : 'Worth today', money(now)], ['Profit or loss', signed(gain), gain < -.5 ? 'down' : gain > .5 ? 'up' : ''], [`Middle, ${label(sim.now + f)}`, money(sim.mid[f])]]),
    chart, key(true),
    sim.pastLen > 1 && h('div', {}, h('h3', {}, 'Who made it, who lost it'), h('div', { className: 'bars' }, res.map(r => h('button', { onclick: () => open('stock:' + r.id) }, h('b', {}, r.id), h('span', { className: 'bar', style: `--z:${z}%` }, h('i', { style: `background:${r.v < 0 ? LOSS : GAIN};width:${Math.max(.8, Math.abs(r.v) / span * 100)}%;left:${r.v < 0 ? z - Math.abs(r.v) / span * 100 : z}%;border-radius:${r.v < 0 ? '4px 0 0 4px' : '0 4px 4px 0'}` })), h('span', {}, signed(r.v)))))),
    table(sim.total, sim.invested, true)];
}
function world() {
  const f = sim.ahead, cost = quiet.mid[f] - sim.mid[f], low = quiet.low[f] - sim.low[f], dip = Math.max(...quiet.mid.map((v, i) => v - sim.mid[i]));
  const shock = typeof state.world === 'string';
  return [h('h3', {}, 'World events'), seg([[true, 'Count them'], [false, 'Leave them out']], state.world, v => { state.world = v; changed(); render(); }),
    shock ? h('p', {}, `Testing a shock: "${spot().events.find(e => e.id === state.world).name}" strikes three hours from now in every future. At its worst it takes ${money(dip)} off the middle future, and ${money(cost)} is still missing at the end.`) : bar && state.world ? h('p', {}, `The odds below are for all of 2027, so little of that falls in the next ${AHEAD.find(a => a[0] === state.ahead)[1]}. They lower the middle future by ${money(cost)}. To see what one would do, open it and press "Test this shock".`) :
    state.world ? h('p', {}, `They lower the middle future by ${money(cost)} and the unlucky one by ${money(low)}.`) : h('p', { className: 'note' }, 'The futures now ignore the events below.'),
    ...spot().events.map(e => h('details', { className: 'event' }, h('summary', {}, h('span', {}, e.name, h('small', {}, `${Math.round(e.chance * 100)} in 100 chance${e.guess ? ' (a guess)' : ''}, ${bar ? 'bitcoin' : 'market'} falls ${Math.round(e.hit * 100)}%`))),
      h('p', { className: 'note' }, e.why), h('p', { className: 'note' }, e.basis), h('p', { className: 'note' }, 'Sources: ', e.links.flatMap(([text, href], i) => [i ? ', ' : '', link(href, text)])), bar && h('p', {}, h('button', { onclick: () => { state.world = state.world === e.id ? true : e.id; changed(); render(); } }, state.world === e.id ? 'Stop testing' : 'Test this shock')))),
    h('details', {}, h('summary', {}, 'What this counts and what it misses'),
      h('p', { className: 'note' }, `Checked ${day(checked)}. This list doesn't update itself. Each future rolls dice for each event, so some futures have none and some have several.`),
      bar ? h('p', { className: 'note' }, 'A coin falls more or less than bitcoin depending on how it moved with bitcoin over the last 30 days, or how it moved in April 2025 for the tariff event.') : h('p', { className: 'note' }, 'A stock falls more or less than the market depending on how it moved with the market over five years, or how it moved in April 2025 for the tariff event. Oil and defense companies can rise in a conflict, and the app doesn\'t know that.'),
      !bar && h('p', { className: 'note' }, 'Analysts may have already lowered their targets for some of this, so the drop may be partly counted twice. The new limits on selling AI chips to China, which start January 1, are left out because ', link('https://247wallst.com/investing/2026/12/29/nvidia-already-took-a-4-5-billion-hit-from-china-restrictions-anyone-investing-in-the-stock-needs-to-watch-jan-1/', 'Nvidia\'s own sales forecast already assumes no data center chip sales there'), '.'))];
}
function target(id) {
  const s = stocks[id], g = s.target;
  if (!g) return h('div', { className: 'fc' }, h('h3', {}, `${s.name} (${id})`), h('p', { className: 'note' }, bar ? s.old ? [`${s.old.text} `, link(s.old.url, 'Source'), '. The middle future stays level.'] : 'No bank target found, so the middle future stays level.' : 'No published target found, so Vanguard\'s 6% a year is used.'));
  const pts = [g.low ?? g.avg, g.avg, g.high ?? g.avg, 1], a = Math.min(...pts), b = Math.max(...pts), p = v => (v - a) / (b - a || 1) * 100;
  const edge = (v, text, y) => h('span', { style: `top:${y}px;${p(v) > 70 ? `right:${100 - p(v)}%` : p(v) < 30 ? `left:${p(v)}%` : `left:${p(v)}%;transform:translateX(-50%)`}` }, text);
  return h('div', { className: 'fc' }, h('h3', {}, `${s.name} (${id}): ${percent(g.avg - 1)} on average`),
    h('div', { className: 'range' }, g.low && h('i', { className: 'line', style: `left:${p(g.low)}%;width:${p(g.high) - p(g.low)}%` }), h('i', { className: 'now', style: `left:${p(1)}%` }), h('i', { className: 'dot', style: `left:${p(g.avg)}%` }),
      edge(1, 'Now', 0), g.low && edge(g.low, `Lowest ${percent(g.low - 1)}`, 46), g.low && edge(g.high, `Highest ${percent(g.high - 1)}`, 46)),
    h('p', { className: 'note' }, `${g.n ? `${g.n} ${g.who}` : 'Analysts'}${g.rating ? `, overall "${g.rating}"` : ''}, ${day(g.asOf)}. `, link(g.url, g.src), '. Price: ', link(s.priceUrl, s.priceSrc), `, ${day(s.asOf)}.`));
}
const day = d => d.length < 10 ? monthName(monthNum(d)) : `${+d.slice(8)} ${monthName(monthNum(d))}`;

function stockPanel(id) {
  const s = ids.indexOf(id), st = stocks[id], v = sim.values[s], c = state.picks[id], now = v[sim.pastLen - 1], g = st.target, chart = h('div'), i = sim.pastLen + 11;
  const marks = g && !bar ? [[g.high, 'High'], [g.avg, 'Average'], [g.low, 'Low']].filter(m => m[0]).map(([m, text]) => ({ i, v: now * m, text })) : [];
  charts = [drawChart(chart, { values: v, pastLen: sim.pastLen, start: sim.start, base: c, marks, events: sim.struck, ...axis() })];
  return [head(st.name, `${id}, ${w('dish')(id, looks[id])}. ${money(c)} put in ${sim.pastLen > 1 ? label(sim.start) : bar ? 'now' : 'today'}`),
    nums([[bar ? 'Worth now' : 'Worth today', money(now)], ['Profit or loss', signed(now - c), now < c ? 'down' : 'up'], ['Change', percent(now / c - 1)]]), chart, key(false),
    marks.length ? h('p', { className: 'note' }, 'Purple dots show where the lowest, average and highest analyst targets would leave your money in a year. The line after "Today" is one possible future.') : null,
    bar && h('p', { className: 'note' }, 'The line after "Now" is one possible future. The targets below are for the end of 2027, so they barely move a forecast this short.'),
    target(id), table(v, c, false)];
}

const axis = () => bar ? { label: clock, hours: true, now: 'Now' } : {};
const fees = () => h('div', {}, h('b', {}, 'Trading fees'), h('div', { style: 'margin-top:6px' }, seg([[true, 'Count 0.6%'], [false, 'Ignore']], state.fee, v => { state.fee = v; changed(); render(); })), h('p', { className: 'note', style: 'margin-top:6px' }, 'Taken when you buy and again when you sell. It\'s Coinbase Advanced\'s starting rate for instant orders, ', link('https://www.datawallet.com/crypto/coinbase-fees', 'as listed in August 2026'), '. Your value always shows what you\'d have after selling.'));
function barForecast(lo, mid, hi) {
  const f = sim.ahead;
  return [head('Reservations', `What could happen by ${clock(sim.now + f)}, starting from ${money(sim.total[sim.pastLen - 1])} now`),
    h('div', {}, h('h3', {}, 'Whose forecast to use'), h('div', { style: 'margin-top:8px' }, seg([['analysts', 'Bank targets'], ['longrun', 'No growth']], state.source, v => { state.source = v; changed(); render(); }))),
    h('p', { className: 'note' }, state.source === 'analysts' ? 'Bitcoin and Ethereum head toward the average bank target for the end of 2027, one hour at a time. Coins without a current target stay level in the middle future.' : 'Every coin stays level in the middle future. Bank targets are ignored.'),
    nums([['Unlucky', money(lo)], ['Middle', money(mid)], ['Lucky', money(hi)]]),
    h('p', {}, `${Math.round(sim.dropChance * 100)} in 100 simulated futures end below the value now.`),
    ...world(),
    h('div', { className: 'row' }, h('button', { className: 'go', onclick: () => { seed = 1 + Math.floor(Math.random() * 1e9); run(true); t = sim.pastLen - 1; stopAt = null; render(); play(true); } }, 'Try another future'), h('small', {}, 'Plays a new random path')),
    state.world && sim.struck.length > 0 && h('p', { className: 'note' }, `In the future on screen now: ${sim.struck.map(x => `${x.event.short} (${clock(sim.start + x.i)})`).join(', ')}.`),
    h('h3', {}, 'Price targets for the end of 2027'), ...ids.map(target),
    h('details', {}, h('summary', {}, 'How this works, and how far to trust it'), h('p', { className: 'note' }, 'The app makes 800 futures. Each one shuffles real hourly ups and downs from the last 30 days of these same coins, using the same hour for every coin. "Unlucky" and "lucky" are the 10th and 90th of every 100. Real results can land outside that range, and coins often move in bursts that shuffling misses.'),
      h('p', { className: 'note', style: 'margin-top:10px' }, 'Nobody can reliably predict the next few days. ', link('https://ideas.repec.org/p/fgv/eesptd/525.html', 'One study'), ' followed people who day traded Brazilian stock futures for at least 300 days, and 97% lost money.'),
      h('p', { className: 'note', style: 'margin-top:10px' }, 'Leaves out taxes and the gap between buying and selling prices. This is a game for learning, not advice on what to buy.'))];
}
// The best single buy and sell for each coin, looking back
function trades(end) {
  const rows = ids.map((id, s) => ({ id, b: bestTrade(sim.values[s].slice(0, end + 1), state.fee ? FEE : 0) })).sort((a, b) => (b.b?.gain ?? 0) - (a.b?.gain ?? 0));
  return [h('h3', {}, 'Best moment to trade'), h('table', {}, h('thead', {}, h('tr', {}, ['Coin', 'Buy', 'Sell', 'Gain'].map(x => h('th', {}, x)))), h('tbody', {}, rows.map(({ id, b }) => h('tr', {}, h('td', {}, id), ...(b ? [clock(sim.start + b.buy), clock(sim.start + b.sell), percent(b.gain)] : ['No trade', '', '']).map(x => h('td', {}, x)))))),
    h('p', { className: 'note' }, `One buy and one sell per coin${state.fee ? ', after fees' : ''}. Nobody could have known these hours in advance.`)];
}
let coinNote = '';
function coinBox() {
  const msg = h('p', { className: 'note', role: 'status' }, coinNote), sym = h('input', { id: 'coin', placeholder: 'Coin code, such as DOT', ariaLabel: 'Coin code', autocomplete: 'off' });
  const go = async (codes, button) => {
    button.disabled = true; msg.className = 'note'; msg.textContent = 'Getting prices...';
    try { for (const c of codes) { stocks[c] = await loadCoin(c); if (Object.keys(state.picks).length < MAX) state.picks[c] ??= 1000; }
      coinNote = codes.every(c => state.picks[c]) ? `Prices are up to ${clock(lastMonth(Object.values(stocks)))}.` : `${codes[0]} is loaded, but the bar is full. Remove a coin, then add ${codes[0]} from the list.`; changed(); if (bar && view === 'invest') render(); }
    catch (e) { msg.className = 'note err'; msg.textContent = e.message === 'Failed to fetch' ? 'Couldn\'t reach Coinbase. Check your internet connection.' : e.message; }
    button.disabled = false;
  };
  return h('div', { className: 'fc' }, h('h3', {}, 'Load any coin'), h('p', { className: 'note' }, 'Prices come from Coinbase. No key or account needed.'),
    h('div', { className: 'two', style: 'margin-top:10px' }, sym, h('button', { className: 'go', onclick: e => { const c = sym.value.trim().toUpperCase(); if (c) go([c], e.currentTarget); } }, 'Load')),
    h('div', { className: 'row', style: 'margin-top:10px' }, h('button', { onclick: e => go([...ids], e.currentTarget) }, 'Get the latest prices'), msg));
}

// ---- Walking between the rooms ----
let walking = false;
async function enter(toBar) {
  if (walking || toBar === bar) return;
  const button = $('door'); play(false);
  if (toBar && !Object.keys(coins).length) { // the public version has no saved prices, so it asks Coinbase first
    walking = true; button.disabled = true; button.textContent = 'Loading prices';
    const got = await Promise.allSettled(Object.keys(coinPicks).map(async id => { coins[id] = await loadCoin(id); }));
    walking = false; button.disabled = false; button.textContent = 'Coin bar';
    if (!coins.BTC) { $('when').textContent = `The bar couldn't get coin prices. ${got[0].reason?.message === 'Failed to fetch' ? 'Check your internet connection.' : got[0].reason?.message ?? ''}`; return; }
  }
  open(null); Object.assign(spot(), { state, seed, t, looks, room });
  bar = toBar; const n = spot(); document.body.classList.toggle('night', bar); $('room').hidden = bar; $('bar').hidden = !bar;
  stocks = n.stocks; state = n.state; looks = n.looks ?? {}; seed = n.seed ?? 1; const first = !n.room;
  if (bar && (!state?.picks || !Object.keys(state.picks).length || Object.keys(state.picks).some(c => !stocks[c]))) state = { picks: Object.fromEntries(Object.entries(coinPicks).filter(([c]) => stocks[c])), start: 168, ahead: 72, source: 'analysts', world: true, fee: true };
  room = n.room ??= make3D('bar', true); button.textContent = bar ? 'Dining room' : 'Coin bar'; $('play').textContent = w('go');
  t = 0; run(); t = first && !calm ? 0 : Math.min(n.t ?? sim.pastLen - 1, sim.total.length - 1); shownTowers = ''; drawn = ''; when = 'end'; build(); pad(); room.home(); show();
  if (first && !calm) { stopAt = sim.pastLen - 1; play(true); }
}
$('door').onclick = () => enter(!bar);

function liveBox() {
  const msg = h('p', { className: 'note', role: 'status' }), sym = h('input', { id: 'ticker', placeholder: 'Ticker, such as AAPL', ariaLabel: 'Ticker', autocomplete: 'off' });
  const k = h('input', { id: 'api-key', type: 'password', placeholder: 'Paste your free key', ariaLabel: 'Alpha Vantage key', value: store.get('key', ''), autocomplete: 'off', onchange: () => store.set('key', k.value.trim()) });
  const go = h('button', { className: 'go', onclick: async () => {
    const s = sym.value.trim().toUpperCase(); if (!s) return;
    store.set('key', k.value.trim()); go.disabled = true; msg.className = 'note'; msg.textContent = `Getting ${s}...`;
    try {
      const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`;
      stocks[s] = await loadStock(s, k.value.trim(), today);
      const saved = store.get('stocks', {}); saved[s] = stocks[s]; store.set('stocks', saved);
      if (ids.length < MAX || state.picks[s]) state.picks[s] ??= 1000;
      changed(); if (view === 'invest') render();
    } catch (e) { msg.className = 'note err'; msg.textContent = e.message === 'Failed to fetch' ? 'Couldn\'t reach the price service. Check your internet connection.' : e.message; }
    go.disabled = false;
  } }, 'Load');
  return h('div', { className: 'fc' }, h('h3', {}, 'Load any US stock'), h('p', { className: 'note' }, 'IBM works without a key. For others, get a free key from ', link('https://www.alphavantage.co/support/api-key', 'Alpha Vantage'), ' and paste it here. It stays in this browser and allows about 12 stocks a day.'),
    h('div', { className: 'two', style: 'margin-top:10px' }, k, sym), h('div', { className: 'row', style: 'margin-top:10px' }, go, msg));
}

function render() {
  charts = [];
  const top = panel.scrollTop;
  panel.replaceChildren(...(view.startsWith('stock:') ? stockPanel(view.slice(6)) : views[view]()).filter(Boolean));
  panel.scrollTop = top; charts.forEach(c => c.setCursor(t));
}
function open(v) {
  if (v?.startsWith('stock:') && !ids.includes(v.slice(6))) v = null;
  view = v; panel.hidden = !v; document.body.classList.toggle('open', !!v);
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === v)));
  const desk = v === 'all' ? 'all' : v?.startsWith('stock:') ? v.slice(6) : null;
  document.body.classList.toggle('desk', !!desk);
  desk ? room.focus(desk) : room.home();
  if (v) { panel.scrollTop = 0; render(); panel.scrollTop = 0; panel.focus({ preventScroll: true }); }
  pad(); drawn = '';
}
const wide = () => matchMedia('(min-width:821px)').matches || innerHeight <= 520;
function pad() { const b = panel.getBoundingClientRect(); panel.hidden ? room.setPad(0, wide() ? 110 : 60) : wide() ? room.setPad(b.width + 18, view === 'all' || view.startsWith('stock:') ? 70 : 110) : room.setPad(0, b.height); }
addEventListener('resize', pad);
document.querySelector('nav').addEventListener('click', e => { const p = e.target.dataset.p; if (p) open(p === 'home' || p === view ? null : p); });
addEventListener('keydown', e => { if (e.key === 'Escape' && view) open(null); });

// ---- The trader's screens ----
let drawn = '';
function drawScreens() {
  if (!view || !(view === 'all' || view.startsWith('stock:'))) return;
  const stamp = view + t.toFixed(1) + seed + state.source + state.world + state.fee; if (stamp === drawn) return; drawn = stamp;
  const id = view === 'all' ? null : view.slice(6), s = ids.indexOf(id), v = id ? sim.values[s] : sim.total, base = id ? state.picks[id] : sim.invested, cur = at(v, t), p = cur / base - 1, col = tone(bar ? p * 10 : p);
  room.screens((n, g, W, H) => {
    const text = (str, x, y, size, c = '#fbf1e0', w = 600, a = 'left') => { g.font = `${w} ${size}px Figtree, sans-serif`; g.fillStyle = c; g.textAlign = a; g.fillText(str, x, y); };
    g.fillStyle = '#150d08'; g.fillRect(0, 0, W, H);
    if (n === 3) { text(id || w('head'), 34, 74, bar && !id ? 44 : 52); text(percent(p), 34, 196, 118, col); text(`${signed(cur - base)}`, 34, 268, 48, '#cbb59b', 500); }
    if (n === 1) {
      text('Value over time', 26, 44, 28, '#cbb59b', 500);
      const lo = Math.min(...v, base) * .96, hi = Math.max(...v, base) * 1.03, X = i => 26 + i / (v.length - 1) * (W - 52), Y = q => H - 24 - (q - lo) / (hi - lo) * (H - 96), upto = Math.floor(t);
      g.beginPath(); g.moveTo(X(0), Y(base)); for (let i = 0; i <= upto; i++) g.lineTo(X(i), Y(v[i])); g.lineTo(X(t), Y(cur)); g.lineTo(X(t), Y(base)); g.closePath(); g.globalAlpha = .4; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
      g.beginPath(); for (let i = 0; i <= upto; i++) g.lineTo(X(i), Y(v[i])); g.lineTo(X(t), Y(cur)); g.lineWidth = 5; g.strokeStyle = col; g.stroke();
      g.setLineDash([12, 8]); g.lineWidth = 2; g.strokeStyle = '#cbb59b'; g.beginPath(); g.moveTo(26, Y(base)); g.lineTo(W - 26, Y(base)); g.stroke(); g.setLineDash([]);
    }
    if (n === 4) {
      text(`Last 24 ${bar ? 'hours' : 'months'}, up or down`, 26, 44, 28, '#cbb59b', 500);
      const end = Math.max(1, Math.round(t)), from = Math.max(1, end - 23), r = []; for (let i = from; i <= end && i < v.length; i++) r.push(v[i] / v[i - 1] - 1);
      const m = Math.max(bar ? .002 : .03, ...r.map(Math.abs)), mid = (H + 50) / 2, bw = (W - 52) / 24;
      r.forEach((q, i) => { g.fillStyle = q < 0 ? LOSS : GAIN; const b = Math.abs(q) / m * (H / 2 - 50); g.fillRect(26 + i * bw + 2, q < 0 ? mid : mid - b, bw - 4, b); }); g.fillStyle = '#80664c'; g.fillRect(26, mid - 1, W - 52, 2);
    }
    if (n === 0) [['Put in', money(base)], ['Worth', money(cur)], [bar ? 'Time' : 'Month', label(sim.start + Math.round(t))], ['Type', t > sim.pastLen - 1 ? 'Possible future' : 'Real prices']].forEach(([a, b], i) => { text(a, 30, 78 + i * 92, 38, '#cbb59b', 500); text(b, W - 30, 78 + i * 92, 42, '#fbf1e0', 600, 'right'); });
    if (n === 2) {
      const f = sim.ahead, r = id ? sim.ownRange[s] : [sim.low[f], sim.mid[f], sim.high[f]];
      text(`By ${label(sim.now + f)}`, 30, 60, 36, '#cbb59b', 500);
      [['Lucky', r[2]], ['Middle', r[1]], ['Unlucky', r[0]]].forEach(([a, q], i) => { const y = 116 + i * 92; g.fillStyle = '#5b4a94'; g.fillRect(30, y, (W - 60) * q / r[2], 66); text(a, 46, y + 46, 34); text(money(q), W - 40, y + 46, 38, '#fbf1e0', 600, 'right'); });
    }
  });
}

// ---- Time ----
function play(on) { playing = on; if (on && t >= sim.total.length - 1.001) t = 0; $('play').textContent = on ? 'Pause' : w('go'); }
$('play').onclick = () => { if (!playing) stopAt = null; play(!playing); };
$('scrub').oninput = e => { play(false); t = +e.target.value; if (Math.abs(t - sim.pastLen + 1) < Math.max(.35, sim.total.length / 150)) t = sim.pastLen - 1; show(); };

function labels() {
  const top = document.querySelector('header').getBoundingClientRect(), put = [[top.left, 0, top.width, top.bottom]], W = innerWidth - (view && wide() ? panel.offsetWidth + 24 : 0), H = view && !wide() ? innerHeight * .44 : innerHeight - 118, full = !view || (wide() && !(view === 'all' || view.startsWith('stock:')));
  const list = ['all', ...ids].map(id => ({ b: $('lab-' + id), p: full ? room.place(id) : null })).filter(l => l.b);
  for (const l of list) if (!l.p) l.b.hidden = true;
  for (const { b, p } of list.filter(l => l.p).sort((a, c) => a.p.d - c.p.d)) {
    b.hidden = false; const w = b.offsetWidth, k = b.offsetHeight, x = clamp(p.x - w / 2, 6, W - w - 6); let y = p.y - k; if (b.id === 'lab-all') y = Math.max(6, y);
    for (let n = 0; n < 9; n++) { const o = put.find(o => x < o[0] + o[2] + 4 && x + w + 4 > o[0] && y < o[1] + o[3] + 4 && y + k + 4 > o[1]); if (!o) break; y = o === put[0] ? o[1] + o[3] + 5 : o[1] - k - 5; }
    b.hidden = p.x < 0 || p.x > W || y > H || y < 4 || put.some(o => x < o[0] + o[2] && x + w > o[0] && y < o[1] + o[3] && y + k > o[1]); if (!b.hidden) put.push([x, y, w, k]); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
}
let last = 0;
function loop(ms) {
  const dt = Math.min(.1, (ms - last) / 1000); last = ms;
  if (playing) {
    const end = stopAt ?? sim.total.length - 1; t = Math.min(end, t + dt * Math.max(3, (sim.total.length - 1) / 13));
    const done = t >= end, full = done && stopAt === null; if (done) play(false); show(); if (full) { when = 'end'; open('best'); }
  }
  room.frame(ms); labels(); drawScreens(); requestAnimationFrame(loop);
}

run(); build(); pad();
if (calm) t = sim.pastLen - 1; else { stopAt = sim.pastLen - 1; play(true); }
show(); document.fonts?.ready.then(() => { drawn = ''; }); requestAnimationFrame(loop);


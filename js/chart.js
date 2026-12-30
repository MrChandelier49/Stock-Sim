// Profit and loss graph: value over time against the money put in, real past then possible future.
import { monthKey } from './engine.js';
let ids = 0;
export const money = v => (v < 0 ? '-' : '') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US');
export const signed = v => (v < 0 ? '−' : '+') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US');
export const percent = p => (p < 0 ? '−' : '+') + (Math.abs(p) * 100).toFixed(Math.abs(p) < .1 ? 1 : 0) + '%';
const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthName = n => { const k = monthKey(n); return `${NAMES[+k.slice(5) - 1]} ${k.slice(0, 4)}`; };

const compact = v => v >= 1e6 ? `$${+(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `$${+(v / 1e3).toFixed(1)}K` : `$${v.toLocaleString('en-US')}`;
export function ticks(lo, hi, n = 4) {
  const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(s => s * p >= raw) * p, out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(+v.toFixed(6));
  return out;
}

/* d: {values, pastLen, start, base, low?, mid?, high?, marks?: [{i, v, text}], events?: [{i, event}],
   label?: names a step, hours?: steps are hours, now?: name of the last real step} */
export function drawChart(el, d) {
  const id = 'c' + ++ids, box = document.createElement('div'), tip = document.createElement('div');
  box.className = 'chart'; tip.className = 'tip'; tip.hidden = true; el.replaceChildren(box, tip); el.classList.add('chart');
  const label = d.label || monthName;
  const N = d.values.length, P = d.pastLen, all = [...d.values, d.base, ...(d.low || []), ...(d.high || []), ...(d.marks || []).map(m => m.v)];
  let lo = Math.min(...all), hi = Math.max(...all); const room = (hi - lo) * .07 || 1; lo = Math.max(0, lo - room); hi += room;
  let W = 0, x, y, cursor = 0; const H = 270, L = 50, R = 12, T = 22, B = 26;

  function draw() {
    W = el.clientWidth; if (!W) return;
    const right = d.marks?.length ? 78 : R;
    x = i => L + (W - L - right) * (N > 1 ? i / (N - 1) : 0); y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const f = n => n.toFixed(1), line = (a, o = 0) => a.map((v, i) => `${i ? 'L' : 'M'}${f(x(i + o))} ${f(y(v))}`).join('');
    const now = P - 1, past = d.values.slice(0, P), next = d.values.slice(now), by = y(d.base);
    const area = `${line(past)}L${f(x(now))} ${f(by)}L${f(x(0))} ${f(by)}Z`;
    const years = []; for (let i = 0; i < N; i++) if (d.hours ? new Date((d.start + i) * 36e5).getHours() === 0 : (d.start + i) % 12 === 0) years.push(i);
    const every = Math.ceil(years.length / Math.max(2, Math.floor((W - 60) / 58)));
    let s = `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Value over time. The table below has every number."><defs><clipPath id="${id}a"><rect x="0" y="0" width="${W}" height="${f(by)}"/></clipPath><clipPath id="${id}b"><rect x="0" y="${f(by)}" width="${W}" height="${H}"/></clipPath></defs>`;
    for (const v of ticks(lo, hi)) s += `<path d="M${L} ${f(y(v))}H${f(x(N - 1))}" stroke="#3b2b20"/><text x="${L - 7}" y="${f(y(v) + 4)}" text-anchor="end">${compact(v)}</text>`;
    years.forEach((i, k) => { if (k % every === 0) s += `<text x="${f(x(i))}" y="${H - 6}" text-anchor="middle">${d.hours ? label(d.start + i).split(',')[0] : monthKey(d.start + i).slice(0, 4)}</text>`; });
    if (d.low && N > P) s += `<path d="${line(d.high, now)}${d.low.map((v, i) => `L${f(x(now + d.low.length - 1 - i))} ${f(y(d.low[d.low.length - 1 - i]))}`).join('')}Z" fill="#9887ef" opacity=".24"/><path d="${line(d.mid, now)}" fill="none" stroke="#9887ef" stroke-width="2" stroke-linejoin="round"/>`;
    if (P > 1) s += `<path d="${area}" fill="#0fae9a" opacity=".42" clip-path="url(#${id}a)"/><path d="${area}" fill="#e8573f" opacity=".5" clip-path="url(#${id}b)"/>`;
    s += `<path d="M${L} ${f(by)}H${f(x(N - 1))}" stroke="#cbb59b" stroke-width="1.5" stroke-dasharray="6 4"/>`;
    s += `<path d="${line(past)}" fill="none" stroke="#fbf1e0" stroke-width="2" stroke-linejoin="round"/>`;
    if (N > P) s += `<path d="${line(next, now)}" fill="none" stroke="#fbf1e0" stroke-width="1.5" stroke-linejoin="round" opacity=".75"/><path d="M${f(x(now))} ${T - 6}V${H - B}" stroke="#80664c"/><text x="${f(x(now))}" y="${T - 9}" text-anchor="${now < N * .12 ? 'start' : now > N * .88 ? 'end' : 'middle'}" class="ink">${d.now || 'Today'}</text>`;
    for (const e of d.events || []) s += `<path d="M${f(x(e.i))} ${T}V${H - B}" stroke="#e9a63f" stroke-width="1.5" stroke-dasharray="2 4"/><path d="M${f(x(e.i))} ${H - B - 11}l6 11h-12z" fill="#e9a63f"/>`;
    const placed = [];
    for (const m of [...(d.marks || [])].sort((a, b) => b.v - a.v)) {
      let ty = y(m.v) + 4; if (placed.length) ty = Math.max(ty, placed.at(-1) + 15); placed.push(ty);
      s += `<circle cx="${f(x(m.i))}" cy="${f(y(m.v))}" r="5" fill="#9887ef" stroke="#1c1410" stroke-width="2"/><text x="${f(x(N - 1) + 9)}" y="${f(ty)}">${m.text}</text>`;
    }
    s += `<path id="${id}h" stroke="#fbf1e0" opacity=".6"/><circle id="${id}p" r="5" fill="#fbf1e0" stroke="#1c1410" stroke-width="2"/></svg>`;
    box.innerHTML = s; setCursor(cursor);
  }
  function setCursor(t) {
    cursor = t; if (!x) return; const i = Math.min(Math.floor(t), N - 1), v = d.values[i] + ((d.values[i + 1] ?? d.values[i]) - d.values[i]) * (t - i), c = document.getElementById(id + 'p');
    c?.setAttribute('cx', x(t)); c?.setAttribute('cy', y(v));
  }
  function hover(e) {
    const b = el.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.round((e.clientX - b.left - x(0)) / ((x(N - 1) - x(0)) || 1) * (N - 1)))), k = i - P + 1;
    document.getElementById(id + 'h')?.setAttribute('d', `M${x(i)} ${T}V${H - B}`);
    const row = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };
    tip.replaceChildren(row('b', money(d.values[i])), row('div', `${signed(d.values[i] - d.base)}, ${label(d.start + i)}`));
    if (k > 0) { tip.append(row('div', 'one possible future')); if (d.low) tip.append(row('div', `likely ${money(d.low[k])} to ${money(d.high[k])}`)); }
    for (const e of d.events || []) if (e.i === i) tip.append(row('div', e.event.short));
    tip.hidden = false; tip.style.left = Math.max(0, Math.min(el.clientWidth - tip.offsetWidth, x(i) + (x(i) > el.clientWidth / 2 ? -tip.offsetWidth - 12 : 12))) + 'px';
  }
  box.addEventListener('pointermove', hover); box.addEventListener('pointerdown', hover);
  box.addEventListener('pointerleave', () => { tip.hidden = true; document.getElementById(id + 'h')?.removeAttribute('d'); });
  const ro = new ResizeObserver(() => { if (el.clientWidth !== W) draw(); }); ro.observe(el); draw();
  return { setCursor };
}

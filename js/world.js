// World events that could hit stocks in the coming year. A hand-made snapshot: refresh it when the news moves on.
// chance: odds that it happens inside the window. hit: fall of the whole market when it does. left: part of the fall
// that stays. heal: months to climb back. times: stocks known to move more than their usual share of a market fall.
export const checked = '2026-12-29';
export const events = [
  { id: 'iran', name: 'Iran conflict flares up again', short: 'Iran conflict flares up', from: '2027-01', to: '2027-12', chance: .6, hit: .09, left: .06, heal: 2,
    why: 'Tankers were attacked near the Strait of Hormuz this week, and US-Iran talks are stuck. Oil is near $89 a barrel, up almost 50% this year.',
    basis: 'The odds are BCA Research\'s, from June. The size is the market\'s 9% fall in March 2026. Allianz expects US stocks to end 2027 about 6 points lower if the calm fails (a draft figure), so that part stays.',
    links: [['Oil and attacks', 'https://www.marinelink.com/news/oil-prices-remain-steady-despite-renewed-545391?_fcb=1798561413'], ['Odds', 'https://au.investing.com/news/economy-news/why-hormuz-and-trade-tensions-could-revive-in-2027-4496687'], ['March fall', 'https://www.lpl.com/research/weekly-market-commentary/lessons-from-past-conflicts-for-todays-stock-market.html'], ['Allianz', 'https://www.allianz.com/content/dam/onemarketing/azcom/Allianz_com/economic-research/publications/specials/en/2026/december/Global-Economic-Outlook-Q4-2026-presentation.pdf']] },
  { id: 'tariffs', name: 'New US tariffs take effect', short: 'New US tariffs start', from: '2027-02', to: '2027-04', chance: .5, guess: true, hit: .05, left: 0, heal: 1, times: { NKE: 2.9, AAPL: 1.9, AMZN: 1.9 },
    why: 'The US has proposed tariffs on 14 economies, up to 35% on Vietnam and 20% on most goods from China. Hearings start January 25.',
    basis: 'The size is April 3, 2025, when new tariffs sank the market about 5% in a day, Nike 14%, and Apple and Amazon 9%. The market had won that back by the end of the month. No published odds were found, so 50% is this app\'s guess.',
    links: [['Proposed rates', 'https://www.troutman.com/insights/section-301-overcapacity-tariffs-ustr-puts-numbers-on-proposed-duties-for-14-economies/'], ['April 2025 falls', 'https://www.npr.org/2025/04/03/nx-s1-5350576/u-s-stocks-fall-tariffs-global-trade-war'], ['Recovery', 'https://www.bis.org/publications/understanding-swift-market-recovery-after-april-2025-tariff-shock']] },
  { id: 'taiwan', name: 'China moves against Taiwan', short: 'China moves against Taiwan', from: '2027-01', to: '2027-12', chance: .1, hit: .2, left: 0, heal: 10,
    why: 'Most advanced chips are made in Taiwan. US foreign policy experts rate a severe crisis there in 2027 as an even chance, but an actual invasion or blockade as much less likely.',
    basis: 'The odds follow a betting market on an invasion by the end of 2027 (10%) and forecasters on a blockade by mid-2027 (9%). Nobody knows the size, so it copies the worst case in LPL\'s list since 1941: a 20% fall that took ten months to recover.',
    links: [['Expert survey', 'https://www.cfr.org/reports/conflicts-to-watch-in-2027'], ['Betting odds', 'https://polymarket.com/event/will-china-invade-taiwan-by-december-31-2027'], ['Forecasters', 'https://swiftcentre.org/publicforecasts/china-taiwan-and-tsmc-risks-to-2027'], ['LPL\'s list', 'https://www.lpl.com/research/blog/iran-escalation-how-markets-have-reacted-to-geopolitical-events.html']] },
];

// The same events as they hit coins. Times are hours since 1970, because the bar runs hour by hour.
const hour = d => Date.parse(d + 'T00:00Z') / 36e5, base = Object.fromEntries(events.map(e => [e.id, e]));
export const coinEvents = [
  { ...base.iran, from: hour('2026-12-30'), to: hour('2027-12-31'), hit: .04, left: 0, heal: 48,
    basis: 'The odds are BCA Research\'s, from June. The size is bitcoin\'s 4% fall when the US struck Iran in February 2026. It had more than recovered two days later.',
    links: [['Oil and attacks', base.iran.links[0][1]], ['Odds', base.iran.links[1][1]], ['Bitcoin in February', 'https://fortune.com/2026/03/02/a-brief-collapse-in-bitcoin-price-echoes-earlier-geopolitical-conflicts/']] },
  { ...base.tariffs, from: hour('2027-02-01'), to: hour('2027-04-30'), hit: .12, left: 0, heal: 168, times: { ETH: .83, XRP: .75, SOL: .58 },
    basis: 'The size is April 2025, when bitcoin fell 12% in the days after new tariffs, Ethereum 10%, XRP 9% and Solana 7%. The one-week recovery and the 50% odds are this app\'s guesses.',
    links: [['Proposed rates', base.tariffs.links[0][1]], ['April 2025 falls', 'https://fortune.com/crypto/2025/04/07/bitcoin-plunges-trump-tariff-announcement-stock-market-downturn/']] },
  { ...base.taiwan, from: hour('2026-12-30'), to: hour('2027-12-31'), hit: .3, left: 0, heal: 7200,
    basis: 'The odds follow a betting market on an invasion by the end of 2027 (10%). Nobody knows the size. The 30% fall is this app\'s guess: one and a half times the stock market fall used in the dining room.',
    links: base.taiwan.links.slice(0, 3) },
];

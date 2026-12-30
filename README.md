# Stock Sim

Put pretend money into real stocks and watch it grow or shrink in an upscale Filipino restaurant. Each chef station is one stock, and every station sends its tickets to the head chef at the pass, who holds the total.

- **Plates:** a station's stack grows with what its stock is worth.
- **Fire:** tall when the stock is in profit, low when it's in loss. Smoke means it's losing money.
- **Star lantern (parol):** its ring shows whether you're up or down overall.

## The coin bar

A door leads from the dining room to a cocktail bar for coins and short trades. It has the same panels, graphs and forecasts, but counts hours instead of months.

- **Time:** buy up to 30 days ago, and look 1, 3 or 7 days ahead.
- **Fees:** each buy and sell costs 0.6%, which can be switched off.
- **Best split** also shows the best hour to buy and sell each coin, looking back.
- **World events** use sizes from how bitcoin reacted before, and any of them can be tested as a shock.
- **Forecasts:** bitcoin and Ethereum use bank targets for the end of 2027. Other coins stay level in the middle future.

## How it works


- **Past:** real month-end prices, adjusted for splits and dividends.
- **Future:** 800 simulated futures. Each shuffles real past monthly moves, shifted so the middle follows a published forecast: Wall Street price targets for the first year, or Vanguard's long-run range.
- **World events:** three possible shocks for 2027 (Iran conflict, new US tariffs, Taiwan), each with odds, a size and sources in `js/world.js`. They strike some of the futures at random and can be switched off. It's a snapshot from December 29, 2026.
- **Best split:** when a simulation ends, it shows how the same money should have been split to earn the most, with or without a 40% limit per stock.
- **Graphs:** profit and loss over time, profit by stock, each stock's targets, and a table of every month.

No real money, no trading account, and not advice on what to buy.

## Data

Coin prices load from Coinbase's public price feed when the bar opens. No key is needed.

The code comes with S&P 500 history from [Robert Shiller's public dataset](https://github.com/datasets/s-and-p-500). Other US stocks load with a free [Alpha Vantage](https://www.alphavantage.co/support/api-key) key, which stays in the browser. Never put a key in this repository.

Paul's private copy also has 10 starter investments. That price file (`js/starter.js` there) isn't in this repository, because the sites it was read from may not allow republishing.

## For developers

No build step. `npm start` serves the page and `npm test` checks the sums.

- `js/engine.js`: the simulation
- `js/coins.js`: coins, their targets, and prices from Coinbase
- `js/world.js`: the world events and their sources
- `js/market.js`: live prices and targets
- `js/kitchen.js`: the 3D restaurant, chefs and kitchen screens
- `js/chart.js`: the graphs
- `js/app.js`: panels, playback and saving
- `vendor/three.min.js`: the parts of three.js 0.188.0 used here (MIT)

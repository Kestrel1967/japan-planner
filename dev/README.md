# Developer tools (not used by the app)

- `sheet/` — the Google Sheet script source. `Code.tpl.gs` + `def.json` (tabs, columns, dropdown lists) → `python3 gen.py` → `Code.gs` (copy to repo root).
  Tests run in Node with an in-memory imitation of Google Sheets (`mock3.js`):
  `node test_migrate.js` (old layout → new, automatic Itinerary, hotels, Maps names), `node test_adopt.js`, `node test_backup.js`.
  `node mock4.js 8767` serves the script over HTTP for phone tests (`node mock4.js 8767 old` starts from the v2.7 layout; `/ctl?upgrade=1`, `/ctl?timer=1`, `/ctl?dump=1`).
- `excel/build.py` — builds the Excel template (Japan_Trip_Planner_April_2027.xlsx). Its base64 goes into `template.js` (used by "Download an Excel copy").
- `phone_test.py` — Playwright walk-through of the app at 360×740 / 390×763 against `mock4.js`, app served from a folder whose `config.js` has PREVIEW_API_URL = http://localhost:8767/ (path must contain /preview/).
- `phone_test_30.py`: the 3.0 features (driver, quick view, tap outside, Undo, offline). Start `node sheet/mock4.js 8767 v29 > mock4.log` and `python3 serve.py 8771`, then run it from the folder with `mock4.log`.
- `update_test.py`: replays old versions from the git history on one simulated phone, live and preview side by side, then opens the app offline and on a slow network.
- `phone_test_31.py`: the 3.1 features (Now, map, offline maps, price, staff, bags, emergency, tickets, archive, dark). First `python3 maps_test.py /tmp/jp-maps` (made-up cities in the real map format; needs `pip install pmtiles mapbox-vector-tile`), then `node sheet/mock4.js 8767 > mock4.log` and `python3 serve.py 8771`. Needs any `ticket.png` beside `mock4.log`.
- `sheet/test_v31.js`: a 3.0 sheet (`Code_v30.gs`) upgraded to 3.1.
- `sheet/test_v30.js`: a 2.9 sheet (`Code_v29.gs`) upgraded to 3.0.

**Every release:** give `BUILD` in `app.js` and `sw.js` the same new value, or the phones will not see the update. `update_test.py` checks that they match.

// The 3.0 sheet -> script 3.1: one hidden column more, the archive, and the small services for the phones. Nothing may be lost.
const { SS, load, post, pages } = require('./mock3'), assert = require('assert');
const ss = new SS(), old = load(ss, __dirname + '/Code_v30.gs'); old.setup();
const key = ss.getSheetByName('_App').getRange('B1').getDisplayValue(), T = n => ss.getSheetByName(n), R = (n, id) => T(n).rows().find(r => r._id === id);
const push = (c, ...ops) => post(c, { key, action: 'push', ops });
push(old, { sheet: 'Places', rid: 'p1', isNew: true, v: { 'Place name': 'Park', City: 'Tokyo', 'Planned day': '2027-04-10', 'Planned time': '10:00' } },
  { sheet: 'Places', rid: 'p2', isNew: true, v: { 'Place name': 'Tower' } }, { sheet: 'Itinerary', rid: 'i1', isNew: true, v: { Name: 'Own', Date: '2027-04-10', Part: 'Morning', Type: 'Own' } },
  { sheet: 'Hotels', rid: 'h1', isNew: true, v: { 'Hotel name': 'Inn', 'Check-in': '2027-04-09', 'Check-out': '2027-04-11' } },
  { sheet: 'Expenses', rid: 'e1', isNew: true, v: { Name: 'Tea', Price: '500', Currency: 'JPY' } });
const snap = () => JSON.stringify(ss.sheets.filter(s => s.name !== 'Lists').map(s => [s.name, s.rows()])), before = snap();
const ctx = load(ss, __dirname + '/Code.gs'); ctx.setup(); assert.strictEqual(snap(), before, 'the update changes no data'); ctx.setup(); assert.strictEqual(snap(), before);
['Places', 'Food', 'Hotels', 'Ideas', 'Packing', 'Phrases', 'Flights', 'To-Do & Docs', 'Important Info'].forEach(n => assert(T(n).heads().includes('Archived'), n));
['Days', 'Itinerary', 'Expenses'].forEach(n => assert(!T(n).heads().includes('Archived'), n));
assert.strictEqual(post(ctx, { key, action: 'pull' }).script, '3.1');
const it = () => T('Itinerary').rows().map(r => r.Name).sort();
assert.deepStrictEqual(it(), ['Own', 'Park']);
push(ctx, { sheet: 'Places', rid: 'p1', v: { Archived: 'Yes' } }, { sheet: 'Hotels', rid: 'h1', v: { Archived: 'Yes' } });
assert.deepStrictEqual(it(), ['Own'], 'archived: off the day'); assert.strictEqual(R('Places', 'p1')['Planned day'], '2027-04-10', 'its day is kept'); assert(!T('Days').rows().some(r => r['End hotel']));
assert.strictEqual(post(ctx, { key, action: 'pull' }).data.sheets.Places.length, 2, 'still sent to the phones');
ctx.timer(); assert.deepStrictEqual(it(), ['Own']);
push(ctx, { sheet: 'Places', rid: 'p1', v: { Archived: '' } }, { sheet: 'Hotels', rid: 'h1', v: { Archived: '' } });
assert.deepStrictEqual(it(), ['Own', 'Park'], 'brought back'); assert.strictEqual(T('Days').rows().filter(r => r['End hotel'] === 'Inn').length, 2);
// services
const w = post(ctx, { key, action: 'where', lat: 35.7, lng: 139.7 }); assert(/東京都/.test(w.ja) && /EN$/.test(w.en), JSON.stringify(w));
assert.deepStrictEqual(post(ctx, { key, action: 'where', lat: 'x' }), { ja: '', en: '' });
assert.strictEqual(post(ctx, { key, action: 'translate', text: 'Hello' }).ja, 'ja:Hello');
pages['https://open.er-api.com/v6/latest/JPY'] = JSON.stringify({ rates: { ILS: 0.02, USD: 0.006, EUR: 0.005, GBP: 1 } });
assert.deepStrictEqual(post(ctx, { key, action: 'rate' }).rate, { ILS: 0.02, USD: 0.006, EUR: 0.005 });
assert.strictEqual(post(ctx, { key: 'WRONG-KEY-1', action: 'where', lat: 1, lng: 1 }).error, 'key', 'never without the passcode');
console.log('V3.1 SHEET TESTS PASSED');

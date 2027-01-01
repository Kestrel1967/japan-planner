// The 2.9 sheet -> script 3.0: columns, moved links, shopping categories, positions and Japanese addresses. Nothing may be lost.
const { SS, load, post, redirects, pages, places } = require('./mock3'), assert = require('assert');
const ss = new SS(), old = load(ss, __dirname + '/Code_v29.gs'); old.setup();
const key = ss.getSheetByName('_App').getRange('B1').getDisplayValue(), M = 'https://maps.app.goo.gl/';
const add = (c, sheet, rid, v) => post(c, { key, action: 'push', ops: [{ sheet, rid, isNew: true, v }] });
add(old, 'Shopping', 's1', { Item: 'Camera shop', Category: 'Gifts', Notes: M + 'cam' });
add(old, 'Shopping', 's2', { Item: 'Chili oil', Category: 'Food & snacks', Notes: 'Three shops ' + M + 'a1 and ' + M + 'a2' });
add(old, 'Shopping', 's3', { Item: 'Bowl', Category: 'Souvenirs', Notes: 'Nice one ' + M + 'bowl', 'Planned day': '2027-04-10', 'Planned time': '11:00' });
add(old, 'Shopping', 's4', { Item: 'My own type', Category: 'Tools' });
add(old, 'Attractions', 'a1', { What: 'teamLab', 'Visit date': '2027-04-10', Time: '17:30', 'Where to book (link)': M + 'team', Status: 'To book' });
add(old, 'Attractions', 'a2', { What: 'Boat', 'Where to book (link)': 'https://boat.example/book', Notes: 'Pier ' + M + 'pier' });
add(old, 'Transport', 't1', { From: 'Paris CDG', To: 'Haneda', Notes: M + 'cdg' });
add(old, 'Hotels', 'h1', { 'Hotel name': 'hot1', 'Map link': M + 'hot1', 'Address (Japanese)': '〒100-0001 自分で書いた住所' });
add(old, 'Places', 'p1', { 'Place name': 'Ueno Park', 'Map link': M + 'ueno', 'Planned day': '2027-04-10' });
add(old, 'Food', 'f1', { Name: 'Insta place', 'Map link': 'https://www.instagram.com/x' });
add(old, 'Food', 'f2', { Name: 'Soba', 'Map link': M + 'soba' });
add(old, 'Food', 'f3', { Name: 'Down', 'Map link': M + 'down' });
add(old, 'Emergency', 'e1', { Name: 'Embassy', 'Email / website': 'https://embassies.gov.il/tokyo' });
const lists0 = ss.getSheetByName('Lists'); { const c = lists0.cells[0].indexOf('Shopping category') + 1; for (let r = 2; r < 60; r++) if (!lists0._get(r, c)) { lists0._set(r, c, 'Tools'); break; } }
var count = () => Object.fromEntries(ss.sheets.map(s => [s.name, s.rows().length])), before;
const G = 'https://www.google.com/maps/place/';
redirects[M + 'cam'] = G + 'Cam/@35.10,139.10,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d35.111111!4d139.222222!16s';
redirects[M + 'bowl'] = 'https://maps.google.com/?q=35.5,139.5';
redirects[M + 'team'] = 'https://maps.google.com?q=teamLab+Planets,+6+Chome-1-16+Toyosu&ftid=0x1'; places['teamLab Planets, 6 Chome-1-16 Toyosu'] = [35.649, 139.789, '日本、〒135-0061 東京都江東区豊洲６丁目１−１６'];
redirects[M + 'pier'] = G + 'Pier/data=!4m2!3m1!1s0x5'; pages[G + 'Pier/data=!4m2!3m1!1s0x5'] = '<meta content="https://maps.google.com/maps/api/staticmap?center=35.0123%2C135.6789&zoom=15">';
redirects[M + 'cdg'] = G + 'CDG/data=!8m2!3d49.0097!4d2.5479';
redirects[M + 'hot1'] = G + 'hot1/data=!8m2!3d35.67!4d139.76';
redirects[M + 'ueno'] = 'https://consent.google.com/ml?continue=' + encodeURIComponent(G + 'Ueno/@35.7,139.7,15z/data=!8m2!3d35.7123!4d139.7711') + '&gl=DE';
// a link shared from a phone set to Hebrew: name and address, no position; Google refuses to show the page to scripts
{ const long = G + 'Test+Park,+2+Chome-1-30+Yutakacho,+Tokyo+142-0042,+%D7%99%D7%A4%D7%9F%E2%80%AD/data=!4m2!3m1!1s0x1:0x2!18m1!1e1?utm_source=mstt_1&entry=gps';
  redirects[M + 'park'] = long; pages[long] = 429; places['Test Park, 2 Chome-1-30 Yutakacho, Tokyo 142-0042, Japan'] = [35.61, 139.72, '日本、〒142-0042 東京都品川区豊町２丁目１−３０']; }
add(old, 'Places', 'p2', { 'Place name': 'Test Park', 'Map link': M + 'park' });
// Google's search echoes half of the address in English: the address of that spot is used instead
redirects[M + 'inn'] = G + 'Inn,+1,+5-chome-1-25+Minamiaoyama,+Tokyo+107-0062/data=!4m2'; places['Inn, 1, 5-chome-1-25 Minamiaoyama, Tokyo 107-0062'] = [35.66, 139.71, '日本、〒107-0062 Tokyo, 港区Minamiaoyama, 5-chome−１−２５ １'];
// items typed into a day: one with its Maps link in Website (from before 2.9), one with a normal website
add(old, 'Itinerary', 'i1', { Date: '2027-04-09', Time: '13:00', Part: 'Afternoon', Name: 'Own walk', Type: 'Own', Website: M + 'cam' });
add(old, 'Itinerary', 'i2', { Date: '2027-04-09', Part: 'Evening', Name: 'Own bar', Type: 'Own', Website: 'https://bar.example/' });
add(old, 'Hotels', 'h2', { 'Hotel name': 'Inn', 'Map link': M + 'inn' });
redirects[M + 'soba'] = G + 'Nowhere+Soba/data=!4m2'; redirects[M + 'down'] = 'DOWN';

{ const p = ss.getSheetByName('Places'), c = p.cells[0].indexOf('Planned day') + 1; p.fmt[c] = 'date'; p.cells[1][c - 1] = { serial: '46487', shown: '2027-04-10' }; }   // typed in the sheet: a real date
before = count();
const ctx = load(ss, __dirname + '/Code.gs'); ctx.setup(); ctx.setup();
assert.strictEqual(ss.getSheetByName('Places').rows().find(r => r._id === 'p2')['Address (Japanese)'], '〒142-0042 東京都品川区豊町２丁目１−３０', 'shared from a phone');
assert(!ctx._fetched.some(u => /google\.com\/maps\/place\/Test/.test(u)), 'the Google page itself is not opened');
assert(/1 left \(Address unavailable\)/.test(ss.getSheetByName('_App').getRange('B4').getDisplayValue()), ss.getSheetByName('_App').getRange('B4').getDisplayValue());
assert.strictEqual(ss.getSheetByName('Places').rows()[0]['Planned day'], '2027-04-10', 'a real date still reads the same');
assert.deepStrictEqual(count(), Object.assign({}, before, { Lists: count().Lists }), 'no row lost or added');
const T = n => ss.getSheetByName(n), R = (n, id) => T(n).rows().find(r => r._id === id);
assert.deepStrictEqual(T('Shopping').heads().slice(0, 10), ['Item', 'Shop category', 'Product type', 'For whom', 'Shop / brand', 'City', 'District / ward', 'Neighbourhood', 'Map link', 'Address (Japanese)']);
assert.deepStrictEqual(T('Shopping').heads().slice(-4), ['Notes', '_geo', 'Archived', '_id']);
let s1 = R('Shopping', 's1'); assert.strictEqual(s1['Shop category'], 'Gift'); assert(!s1['Product type'] && !s1.Notes); assert.strictEqual(s1['Map link'], M + 'cam');
let s2 = R('Shopping', 's2'); assert(!s2['Map link'] && /Three shops/.test(s2.Notes)); assert.strictEqual(s2['Product type'], 'Food & snacks');
let s3 = R('Shopping', 's3'); assert.strictEqual(s3['Shop category'], 'Souvenirs'); assert.strictEqual(s3['Map link'], M + 'bowl'); assert.strictEqual(s3.Notes, 'Nice one ' + M + 'bowl');
let a1 = R('Attractions', 'a1'); assert.strictEqual(a1['Map link'], M + 'team'); assert(!a1['Where to book (link)']);
let a2 = R('Attractions', 'a2'); assert.strictEqual(a2['Where to book (link)'], 'https://boat.example/book'); assert.strictEqual(a2['Map link'], M + 'pier');
assert.strictEqual(R('Emergency', 'e1')['Email / website'], 'https://embassies.gov.il/tokyo');
['Gate'].forEach(h => assert(T('Flights').heads().includes(h))); assert(T('Transport').heads().includes('Car / seat'));
// lists
const L = post(ctx, { key, action: 'pull' }).data.lists;
assert(!L['Shopping category']); assert.deepStrictEqual(L['Shop category'], ['Idea', 'Souvenirs', 'For me', 'Gift']);
assert(!L['Product type'].includes('Gifts') && !L['Product type'].includes('Souvenirs') && L['Product type'].includes('Tools') && L['Product type'].includes('Electronics'));
// positions and addresses
assert(/^35\.111111,139\.222222 \| /.test(s1._geo)); assert.strictEqual(s1['Address (Japanese)'], '〒100-0001 東京都千代田区テスト35.11');
assert.strictEqual(a1['Address (Japanese)'], '〒135-0061 東京都江東区豊洲６丁目１−１６'); assert(/35\.01/.test(a2['Address (Japanese)']));
assert(!R('Transport', 't1')['Address (Japanese)'] && /^49\.0/.test(R('Transport', 't1')._geo), 'Paris: position only');
assert.strictEqual(R('Hotels', 'h1')['Address (Japanese)'], '〒100-0001 自分で書いた住所', 'typed address kept');
assert(/35\.71/.test(R('Places', 'p1')['Address (Japanese)']), 'cookie page');
assert(!R('Food', 'f1')._geo); assert(/^\?/.test(R('Food', 'f2')._geo) && !R('Food', 'f2')['Address (Japanese)']); assert(!R('Food', 'f3')._geo);
// itinerary: map and web links from the new columns; attractions' booking page still under Web
const it = () => T('Itinerary').rows(); assert.strictEqual(it().find(r => r.Name === 'Bowl')['Map link'], M + 'bowl'); assert.strictEqual(it().find(r => r.Name === 'teamLab')['Map link'], M + 'team');
// nothing is fetched twice; a new link is read again and replaces only the script's own address
ctx._fetched.length = 0; ctx.timer(); assert.deepStrictEqual(ctx._fetched, [M + 'down']);
redirects[M + 'new'] = G + 'N/data=!8m2!3d34.5!4d135.5'; redirects[M + 'down'] = G + 'D/data=!8m2!3d34.9!4d135.9';
post(ctx, { key, action: 'push', ops: [{ sheet: 'Places', rid: 'p1', v: { 'Map link': M + 'new' } }, { sheet: 'Hotels', rid: 'h1', v: { 'Map link': M + 'new' } }] }); ctx.timer();
assert(/34\.50/.test(R('Places', 'p1')['Address (Japanese)'])); assert.strictEqual(R('Hotels', 'h1')['Address (Japanese)'], '〒100-0001 自分で書いた住所'); assert(/34\.90/.test(R('Food', 'f3')['Address (Japanese)']));
// a corrected address survives a later round
post(ctx, { key, action: 'push', ops: [{ sheet: 'Places', rid: 'p1', v: { 'Address (Japanese)': '直した住所' } }] }); ctx.timer(); assert.strictEqual(R('Places', 'p1')['Address (Japanese)'], '直した住所');
// a phone that still runs 2.9 sends Category
post(ctx, { key, action: 'push', ops: [{ sheet: 'Shopping', rid: 's9', isNew: true, v: { Item: 'Old phone', Category: 'Gifts' } }, { sheet: 'Shopping', rid: 's4', v: { Category: 'Clothes' } }] });
assert.strictEqual(R('Shopping', 's9')['Shop category'], 'Gift'); assert.strictEqual(R('Shopping', 's4')['Product type'], 'Clothes');
// a row emptied by hand is gone even though its hidden position is still there
post(ctx, { key, action: 'push', ops: [{ sheet: 'Food', rid: 'f2', v: { Name: '', 'Map link': '' } }] }); assert(!post(ctx, { key, action: 'pull' }).data.sheets.Food.some(r => r.id === 'f2'));
assert.strictEqual(R('Hotels', 'h2')['Address (Japanese)'], '〒100-0001 東京都千代田区テスト35.66');
// a half-English address from an earlier reading is read once more; good ones are not
{ const t = T('Hotels'), i = t.cells.findIndex(r => r && r.includes('h2')) + 1, half = '〒107-0062 Tokyo, 港区Minamiaoyama'; t._set(i, t.heads().indexOf('Address (Japanese)') + 1, half); t._set(i, t.heads().indexOf('_geo') + 1, '35.66,139.71 | ' + M + 'inn | ' + half); }
ctx._fetched.length = 0; ctx.timer(); assert.deepStrictEqual(ctx._fetched, [M + 'inn']); assert(/東京都/.test(R('Hotels', 'h2')['Address (Japanese)'])); ctx._fetched.length = 0; ctx.timer(); assert.strictEqual(ctx._fetched.length, 0);
['東京都中野区', '〒142-0042 東京都品川区豊町２丁目１−３０ 品川区立戸越公園', '〒542-0074 大阪府大阪市中央区千日前１丁目９−２０ 千日前ビル 1F', '北海道札幌市', '神奈川県横浜市', '〒144-0041 東京都大田区羽田空港羽田空港 (HND)'].forEach(a => assert(ctx.jpGood_(a), a));
{ const a = R('Itinerary', 'i1'), b = R('Itinerary', 'i2'); assert(a['Map link'] === M + 'cam' && !a.Website && /35\.11/.test(a['Address (Japanese)'])); assert(b.Website === 'https://bar.example/' && !b['Map link'] && !b['Address (Japanese)']); }
assert(it().filter(r => r.Source).every(r => !r['Address (Japanese)'] && !r._geo), 'automatic rows keep their place in their own tab');
console.log('V3.0 SHEET TESTS PASSED');

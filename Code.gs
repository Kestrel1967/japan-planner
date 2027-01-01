/**
 * Japan Planner - the data service that lives inside your Google Sheet.
 * The phone app sends changes here; this script writes them into the sheet and sends the sheet back.
 * It also keeps the Itinerary tab filled from the other tabs, and the hotels of each day from the Hotels tab.
 * It can only touch THIS spreadsheet (and, to read a place's name and address, open its Google Maps link).
 *
 * @OnlyCurrentDoc
 */

// What tabs and columns the planner has: [header, t = text / n = number, dropdown list, width]
var DEF = {"sheets": [{"name": "Days", "color": "#F4CCCC", "cols": [["Day", "n", "", 70], ["Date", "t", "", 110], ["Weekday", "t", "", 90], ["Day type", "t", "Day type", 140], ["Starts in", "t", "Cities (type yours)", 130], ["Start hotel", "t", "", 170], ["Ends in", "t", "Cities (type yours)", 130], ["End hotel", "t", "", 170], ["Est. cost", "n", "", 100], ["Actual cost", "n", "", 100], ["Currency", "t", "Currency", 140], ["Notes", "t", "", 280]]}, {"name": "Itinerary", "color": "#F4CCCC", "cols": [["Date", "t", "Days!Date", 110], ["Time", "t", "", 70], ["Part", "t", "Day part", 110], ["Name", "t", "", 240], ["Type", "t", "", 100], ["Map link", "t", "", 220], ["Address (Japanese)", "t", "", 220], ["Website", "t", "", 220], ["Notes", "t", "", 280], ["Source", "t", "", 150], ["_geo", "t", "", 120]]}, {"name": "Places", "color": "#C9E7EC", "cols": [["Place name", "t", "", 150], ["Category", "t", "Place category", 140], ["City", "t", "Cities (type yours)", 140], ["District / ward", "t", "", 150], ["Neighbourhood", "t", "", 150], ["Nearest station", "t", "", 150], ["Priority", "t", "Priority", 140], ["Planned day", "t", "Days!Date", 140], ["Planned time", "t", "", 90], ["Time needed", "t", "", 150], ["Best time to go", "t", "", 150], ["Opening hours", "t", "", 150], ["Closed on", "t", "", 150], ["Entry fee", "n", "", 100], ["Currency", "t", "Currency", 140], ["Booking needed?", "t", "Yes / No", 140], ["Recommended by / source", "t", "", 150], ["Map link", "t", "", 180], ["Address (Japanese)", "t", "", 220], ["Visited?", "t", "Yes / No", 140], ["Our rating", "t", "Rating", 140], ["Notes", "t", "", 280], ["_geo", "t", "", 120], ["Archived", "t", "", 90]]}, {"name": "Food", "color": "#FCE0C5", "cols": [["Name", "t", "", 150], ["Type", "t", "Food type", 140], ["Cuisine / must-try dish", "t", "", 150], ["City", "t", "Cities (type yours)", 140], ["District / ward", "t", "", 150], ["Neighbourhood", "t", "", 150], ["Nearest station", "t", "", 150], ["Price range", "t", "Price range", 140], ["Priority", "t", "Priority", 140], ["Planned day", "t", "Days!Date", 140], ["Planned time", "t", "", 90], ["Reservation needed?", "t", "Yes / No", 140], ["Reserved?", "t", "Yes / No", 140], ["Opening hours", "t", "", 150], ["Closed on", "t", "", 150], ["Cash only?", "t", "Yes / No", 140], ["Dietary notes", "t", "", 150], ["Recommended by / source", "t", "", 150], ["Map link", "t", "", 180], ["Address (Japanese)", "t", "", 220], ["Visited?", "t", "Yes / No", 140], ["Our rating", "t", "Rating", 140], ["Notes", "t", "", 280], ["_geo", "t", "", 120], ["Archived", "t", "", 90]]}, {"name": "Expenses", "color": "#D5E8C8", "cols": [["Name", "t", "", 180], ["Category", "t", "Budget category", 170], ["Other category", "t", "", 140], ["Price", "n", "", 90], ["Currency", "t", "Currency", 90], ["Paid by", "t", "Travellers", 110], ["City", "t", "Cities (type yours)", 120], ["Place", "t", "", 150], ["Date", "t", "", 100], ["Time", "t", "", 70], ["Notes", "t", "", 280]]}, {"name": "Ideas", "color": "#FFF2CC", "cols": [["Idea", "t", "", 280], ["Link", "t", "", 260], ["Added", "t", "", 110], ["Added by", "t", "Travellers", 120], ["Notes", "t", "", 280], ["Archived", "t", "", 90]]}, {"name": "Flights", "color": "#BDD7EE", "cols": [["Leg #", "n", "", 70], ["Leg type", "t", "Flight leg type", 140], ["Departure date", "t", "", 110], ["Airline", "t", "", 150], ["Flight no.", "t", "", 150], ["From (airport)", "t", "", 150], ["To (airport)", "t", "", 150], ["Departs (local)", "t", "", 80], ["Arrival date", "t", "", 110], ["Arrives (local)", "t", "", 80], ["Duration", "t", "", 150], ["Terminal", "t", "", 150], ["Gate", "t", "", 90], ["Booking ref (PNR)", "t", "", 150], ["Booked via", "t", "", 150], ["Seats", "t", "", 150], ["Baggage allowance", "t", "", 150], ["Price (total)", "n", "", 100], ["Currency", "t", "Currency", 140], ["Online check-in opens", "t", "", 110], ["Status", "t", "Booking status", 140], ["Notes", "t", "", 280], ["Archived", "t", "", 90]]}, {"name": "Hotels", "color": "#D5E8C8", "cols": [["Stay #", "n", "", 70], ["City", "t", "Cities (type yours)", 140], ["Hotel name", "t", "", 150], ["Check-in", "t", "", 110], ["Check-out", "t", "", 110], ["District / ward", "t", "", 150], ["Neighbourhood", "t", "", 150], ["Address (English)", "t", "", 260], ["Address (Japanese)", "t", "", 260], ["Nearest station", "t", "", 150], ["Check-in from", "t", "", 80], ["Check-out by", "t", "", 80], ["Booked via", "t", "", 150], ["Confirmation #", "t", "", 150], ["Price (total)", "n", "", 100], ["Currency", "t", "Currency", 140], ["Paid?", "t", "Yes / No", 140], ["Free cancellation until", "t", "", 110], ["Breakfast incl.?", "t", "Yes / No", 140], ["Room type", "t", "", 150], ["Phone", "t", "", 150], ["Map link", "t", "", 200], ["Booking link", "t", "", 200], ["Status", "t", "Booking status", 140], ["Notes", "t", "", 280], ["_geo", "t", "", 120], ["Archived", "t", "", 90]]}, {"name": "Transport", "color": "#D9D2E9", "cols": [["#", "n", "", 70], ["Date", "t", "", 110], ["Type", "t", "Transport type", 140], ["From", "t", "", 150], ["To", "t", "", 150], ["Origin city", "t", "Cities (type yours)", 130], ["Destination city", "t", "Cities (type yours)", 130], ["Map link", "t", "", 220], ["Address (Japanese)", "t", "", 220], ["Departs", "t", "", 80], ["Arrives", "t", "", 80], ["Duration", "t", "", 150], ["Operator / line", "t", "", 150], ["Train name / no.", "t", "", 150], ["Car / seat", "t", "", 120], ["Seat reservation needed?", "t", "Yes / No", 140], ["Reserved?", "t", "Yes / No", 140], ["Covered by pass?", "t", "Yes / No", 140], ["Cost", "n", "", 100], ["Currency", "t", "Currency", 140], ["Booking ref", "t", "", 150], ["Luggage note", "t", "", 150], ["Status", "t", "Booking status", 140], ["Notes", "t", "", 280], ["_geo", "t", "", 120], ["Archived", "t", "", 90]]}, {"name": "Attractions", "color": "#BDD7EE", "cols": [["What", "t", "", 150], ["Type", "t", "Booking type", 140], ["City", "t", "Cities (type yours)", 140], ["Visit date", "t", "", 110], ["Time", "t", "", 80], ["Booking opens", "t", "", 110], ["Book by (deadline)", "t", "", 110], ["Where to book (link)", "t", "", 180], ["Map link", "t", "", 220], ["Address (Japanese)", "t", "", 220], ["Price (total)", "n", "", 100], ["Currency", "t", "Currency", 140], ["Booked by", "t", "Travellers", 140], ["Confirmation #", "t", "", 150], ["Tickets saved where", "t", "", 150], ["Status", "t", "Booking status", 140], ["Notes", "t", "", 280], ["_geo", "t", "", 120], ["Archived", "t", "", 90]]}, {"name": "Packing", "color": "#D9D2E9", "cols": [["Item", "t", "", 150], ["Category", "t", "Packing category", 140], ["Person", "t", "Travellers", 140], ["Bag", "t", "Bag", 140], ["Qty", "n", "", 70], ["Weight each (kg)", "n", "", 100], ["Need to buy?", "t", "Yes / No", 140], ["Packed?", "t", "Yes / No", 140], ["Notes", "t", "", 280], ["Archived", "t", "", 90]]}, {"name": "To-Do & Docs", "color": "#C9E7EC", "cols": [["Task / document", "t", "", 150], ["Category", "t", "To-do category", 140], ["Owner", "t", "Travellers", 140], ["Due date", "t", "", 110], ["Priority", "t", "Priority", 140], ["Status", "t", "Task status", 140], ["Link", "t", "", 180], ["Where it is saved", "t", "", 150], ["Notes", "t", "", 280], ["Archived", "t", "", 90]]}, {"name": "Apps", "color": "#FCE0C5", "cols": [["App name", "t", "", 150], ["Category", "t", "App category", 140], ["What we use it for", "t", "", 260], ["Platform", "t", "Platform", 140], ["Cost", "t", "App cost", 140], ["Works offline?", "t", "Yes / No", 140], ["Needs account / setup before trip?", "t", "Yes / No", 140], ["Priority", "t", "Priority", 140], ["Installed – traveller 1", "t", "Yes / No", 140], ["Installed – traveller 2", "t", "Yes / No", 140], ["iPhone download", "t", "", 200], ["Android download", "t", "", 200], ["Other link", "t", "", 200], ["Notes", "t", "", 280], ["Archived", "t", "", 90]]}, {"name": "Shopping", "color": "#F4CCCC", "cols": [["Item", "t", "", 150], ["Shop category", "t", "Shop category", 130], ["Product type", "t", "Product type", 140], ["For whom", "t", "", 150], ["Shop / brand", "t", "", 150], ["City", "t", "Cities (type yours)", 140], ["District / ward", "t", "", 150], ["Neighbourhood", "t", "", 150], ["Map link", "t", "", 220], ["Address (Japanese)", "t", "", 220], ["Est. price", "n", "", 100], ["Currency", "t", "Currency", 140], ["Tax-free eligible?", "t", "Yes / No", 140], ["Priority", "t", "Priority", 140], ["Planned day", "t", "Days!Date", 110], ["Planned time", "t", "", 90], ["Bought?", "t", "Yes / No", 140], ["Actual price", "n", "", 100], ["Notes", "t", "", 280], ["_geo", "t", "", 120], ["Archived", "t", "", 90]]}, {"name": "Important Info", "color": "#BDD7EE", "cols": [["Topic", "t", "Info topic", 140], ["Title", "t", "", 150], ["Details", "t", "", 280], ["Source / link", "t", "", 180], ["Checked on", "t", "", 110], ["Important?", "t", "Yes / No", 140], ["Notes", "t", "", 280], ["Archived", "t", "", 90]]}, {"name": "Phrases", "color": "#D5E8C8", "cols": [["Category", "t", "Phrase category", 140], ["English", "t", "", 150], ["Japanese (to show)", "t", "", 150], ["Pronunciation (romaji)", "t", "", 150], ["Notes", "t", "", 280], ["Archived", "t", "", 90]]}, {"name": "Emergency", "color": "#F4CCCC", "cols": [["Type", "t", "Contact type", 140], ["Name", "t", "", 150], ["Phone", "t", "", 150], ["Address", "t", "", 260], ["Map link", "t", "", 220], ["Address (Japanese)", "t", "", 220], ["Email / website", "t", "", 180], ["When to use", "t", "", 150], ["Policy / reference no.", "t", "", 150], ["Notes", "t", "", 280], ["_geo", "t", "", 120], ["Archived", "t", "", 90]]}], "lists": [["Travellers", ["Kuti", "Partner", "Both"]], ["Cities (type yours)", []], ["Yes / No", ["Yes", "No"]], ["Booking status", ["To book", "Pending", "Booked", "Paid", "Cancelled"]], ["Task status", ["Not started", "In progress", "Done"]], ["Priority", ["Must", "Want", "If time"]], ["Flight leg type", ["Outbound", "Connection", "Return", "Domestic"]], ["Day type", ["Arrival", "Sightseeing", "Day trip", "Travel day", "Rest / flex", "Departure"]], ["Transport type", ["Shinkansen", "Train", "Subway / metro", "Bus", "Airport transfer", "Taxi", "Ferry", "Domestic flight", "Car rental", "Pass / IC card", "Luggage forwarding", "Other"]], ["Place category", ["Temple / shrine", "Castle / historic", "Museum / art", "Garden / park", "Nature / hike", "Viewpoint", "Neighbourhood / street", "Market", "Shopping", "Onsen", "Theme park / fun", "Experience / workshop", "Nightlife", "Day trip", "Other"]], ["Food type", ["Restaurant", "Izakaya", "Ramen / noodles", "Sushi", "Street food", "Café", "Bakery / dessert", "Bar", "Market / food hall", "Konbini / quick", "Other"]], ["Price range", ["¥", "¥¥", "¥¥¥", "¥¥¥¥"]], ["Booking type", ["Attraction", "Restaurant", "Experience / tour", "Show / event", "Transport", "Other"]], ["Budget category", ["Flights", "Accommodation", "Transport in Japan", "Food & drink", "Attractions & activities", "Shopping", "Insurance", "Connectivity (eSIM / Wi-Fi)", "Other"]], ["Currency", ["JPY", "ILS", "EUR", "USD"]], ["Payment method", ["Credit card", "Cash", "IC card", "Mobile pay", "Other"]], ["Packing category", ["Clothes", "Shoes", "Toiletries", "Medicine & health", "Electronics", "Documents & money", "Comfort / flight", "Other"]], ["Bag", ["Checked (23 kg)", "Carry-on", "Personal item", "Wear on flight"]], ["To-do category", ["Documents", "Insurance", "Money", "Connectivity", "Health", "Bookings", "Home prep", "Other"]], ["App category", ["Navigation & maps", "Trains & transit", "Translation", "Payments", "Food & reservations", "Accommodation", "Flights", "Connectivity", "Weather & safety", "Tickets & attractions", "Taxi & rides", "Shopping", "Other"]], ["Platform", ["Android", "iPhone", "Both"]], ["App cost", ["Free", "Paid", "Free + in-app"]], ["Product type", ["Food & snacks", "Clothes", "Electronics", "Cosmetics", "Kitchen / knives", "Stationery", "Anime / games", "Other"]], ["Info topic", ["Entry & documents", "Money & payments", "Connectivity", "Etiquette & customs", "Safety & health", "Weather", "Holidays & closures", "Luggage", "Getting around", "Other"]], ["Phrase category", ["Basics", "Restaurant", "Transport", "Shopping", "Hotel", "Emergency", "Other"]], ["Contact type", ["Emergency service", "Embassy / consulate", "Insurance", "Hotel", "Airline", "Bank / card", "Family / home", "Doctor / pharmacy", "Other"]], ["Rating", ["★", "★★", "★★★", "★★★★", "★★★★★"]], ["Day part", ["Morning", "Afternoon", "Evening", "Food", "Transport"]], ["Shop category", ["Idea", "Souvenirs", "For me", "Gift"]]]};

var ID = '_id';            // hidden column that gives every row a permanent name
var GEO = '_geo';          // hidden column: where a place is (made from its Map link)
var ARCH = 'Archived';     // hidden column: starts with "Yes" when an item was put in the archive
var VERSION = '3.1';       // the phones look at this to know what this script can do
var APP_TAB = '_App';      // holds the passcode
var TRIP_START = [2027, 4, 8], TRIP_DAYS = 23;
var REPLACE_LISTS = ['Day part'];
var SHOP_FOR = { 'Souvenirs': 'Souvenirs', 'Gifts': 'Gift' };   // old Shopping categories that are now a Shop category

// Tabs whose dated rows appear in the Itinerary by themselves.
//   date / time: the columns that place a row on a day; part: fixed part of the day (otherwise by hour)
var SOURCES = [
  { sheet: 'Flights', type: 'Flight', part: 'Transport', date: 'Departure date', time: 'Departs (local)',
    name: function (v) { return join_([join_([v['From (airport)'], v['To (airport)']], ' → '), v['Flight no.']], ' · '); } },
  { sheet: 'Transport', type: 'Transport', part: intercity_, date: 'Date', time: 'Departs', links: ['Map link'],
    name: function (v) { return join_([join_([v.From, v.To], ' → '), v.Type], ' · '); } },
  { sheet: 'Attractions', type: 'Attraction', date: 'Visit date', time: 'Time', name: function (v) { return v.What || ''; }, links: ['Map link', 'Where to book (link)'] },
  { sheet: 'Food', type: 'Food', part: 'Food', date: 'Planned day', time: 'Planned time', name: function (v) { return v.Name || ''; }, links: ['Map link'] },
  { sheet: 'Places', type: 'Place', date: 'Planned day', time: 'Planned time', name: function (v) { return v['Place name'] || ''; }, links: ['Map link'] },
  { sheet: 'Shopping', type: 'Shopping', date: 'Planned day', time: 'Planned time', links: ['Map link'],
    name: function (v) { return (v.Item || '') + (v['Shop / brand'] ? ' (' + v['Shop / brand'] + ')' : ''); } }
];
// a trip between two cities goes in the day's Transport box; inside one city it is placed by its hour like any other item
function intercity_(v) { var a = v['Origin city'] || '', b = v['Destination city'] || ''; return a && b && a === b ? '' : 'Transport'; }
var FREE = ['Morning', 'Afternoon', 'Evening'];          // an item without an hour stays in one of these (Evening when none was chosen)
var WATCH = SOURCES.map(function (s) { return s.sheet; }).concat(['Hotels', 'Days']);

/** Run this once (and again any time - it never deletes your data). Builds or updates the tabs and the passcode. */
function setup() {
  // Google lets people tick permissions one by one. If one is missing, this stops here and asks again (all boxes must be ticked).
  if (ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  migrate_(ss);

  // 1. Lists (the dropdown options)
  var lists = ss.getSheetByName('Lists') || ss.insertSheet('Lists');
  var lh = headers_(lists);
  if (lists.getMaxColumns() < DEF.lists.length + 2) lists.insertColumnsAfter(lists.getMaxColumns(), DEF.lists.length + 2 - lists.getMaxColumns());
  DEF.lists.forEach(function (l) {
    var c = lh.indexOf(l[0]) + 1;
    if (!c) {
      c = lh.length + 1; lh.push(l[0]);
      lists.getRange(1, c).setValue(l[0]);
      lists.getRange(2, c, lists.getMaxRows() - 1, 1).setNumberFormat('@');
      lists.setColumnWidth(c, 170);
    }
    var have = lists.getRange(2, c, 300, 1).getDisplayValues().map(function (x) { return x[0]; }).filter(String);
    if (REPLACE_LISTS.indexOf(l[0]) >= 0 && have.join('|') !== l[1].join('|')) {   // the app's own list: set exactly
      lists.getRange(2, c, 300, 1).setValue('');
      lists.getRange(2, c, l[1].length, 1).setValues(l[1].map(function (x) { return [x]; }));
      return;
    }
    var add = l[1].filter(function (x) { return have.indexOf(x) < 0; });          // new options are added below, nothing is removed
    if (add.length) lists.getRange(have.length + 2, c, add.length, 1).setValues(add.map(function (x) { return [x]; }));
  });
  styleHeader_(lists, lh.length, '#E0E0E0');

  // 2. One tab per section; a missing column is inserted where it belongs
  DEF.sheets.forEach(function (d) {
    var sh = ss.getSheetByName(d.name) || ss.insertSheet(d.name);
    var want = d.cols.map(function (c) { return c[0]; }).concat([ID]);
    if (sh.getMaxColumns() < want.length + 1) sh.insertColumnsAfter(sh.getMaxColumns(), want.length + 1 - sh.getMaxColumns());
    want.forEach(function (h, i) {
      var hs = headers_(sh);
      if (hs.indexOf(h) >= 0) return;
      var after = 0;
      for (var j = i - 1; j >= 0; j--) { var p = hs.indexOf(want[j]); if (p >= 0) { after = p + 1; break; } }
      if (hs.length && after < hs.length) { if (after) sh.insertColumnAfter(after); else sh.insertColumnBefore(1); }
      sh.getRange(1, after + 1).setValue(h);
      sh.getRange(2, after + 1, sh.getMaxRows() - 1, 1).clearDataValidations();   // a new column copies its neighbour's dropdown
    });
    var hs = headers_(sh), rows = sh.getMaxRows() - 1;
    var filled = sh.getLastRow() - 1, shown = filled > 0 ? sh.getRange(2, 1, filled, hs.length).getDisplayValues() : [];
    d.cols.forEach(function (c) {
      var col = hs.indexOf(c[0]) + 1, body = sh.getRange(2, col, rows, 1);
      body.setNumberFormat(c[1] === 'n' ? '0.##' : '@');
      body.setWrap(c[3] >= 250).setVerticalAlignment('top');
      sh.setColumnWidth(col, c[3]);
      if (c[2]) {
        var dd = ss.getSheetByName('Days'), dc = dd ? headers_(dd).indexOf('Date') + 1 : 0;
        var src = c[2] === 'Days!Date' ? (dc ? dd.getRange(2, dc, TRIP_DAYS, 1) : null) : lists.getRange(2, lh.indexOf(c[2]) + 1, 300, 1);
        if (src) body.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(src, true).setAllowInvalid(true).build());
      }
    });
    sh.getRange(2, hs.indexOf(ID) + 1, rows, 1).setNumberFormat('@');
    if (filled > 0) {                              // a real date or time turned into text must still read the same
      var after2 = sh.getRange(2, 1, filled, hs.length).getDisplayValues();
      d.cols.forEach(function (c) {
        var k = hs.indexOf(c[0]);
        if (c[1] === 't') shown.forEach(function (r, i) { if (r[k] !== after2[i][k]) sh.getRange(i + 2, k + 1).setValue(clean_(r[k])); });
      });
    }
    sh.hideColumns(hs.indexOf(ID) + 1);
    [GEO, ARCH].forEach(function (x) { if (hs.indexOf(x) >= 0) sh.hideColumns(hs.indexOf(x) + 1); });
    styleHeader_(sh, hs.length, d.color);
    sh.setTabColor(d.color);
    if (d.name === 'Days' && sh.getLastRow() < 2) {
      var out = [], names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      for (var i = 0; i < TRIP_DAYS; i++) {
        var dt = new Date(Date.UTC(TRIP_START[0], TRIP_START[1] - 1, TRIP_START[2] + i)), row = hs.map(function () { return ''; });
        row[hs.indexOf('Day')] = i + 1;
        row[hs.indexOf('Date')] = dt.toISOString().slice(0, 10);
        row[hs.indexOf('Weekday')] = names[dt.getUTCDay()];
        row[hs.indexOf(ID)] = 'd' + (i + 1);
        out.push(row);
      }
      sh.getRange(2, 1, out.length, hs.length).setValues(out);
    }
  });
  moveOldHotels_(ss);
  splitOldLinks_(ss);
  sortShopping_(ss);
  moveMapLinks_(ss);

  // 3. The passcode tab
  var app = ss.getSheetByName(APP_TAB) || ss.insertSheet(APP_TAB);
  app.getRange('A1').setValue('Passcode');
  app.getRange('B1').setNumberFormat('@');
  if (!app.getRange('B1').getDisplayValue()) app.getRange('B1').setValue(newPasscode_());
  app.getRange('A3').setValue('Type this passcode once on each phone. To change it, type a new one in B1 (both phones will ask again).');
  app.getRange('A4').setValue('Anyone who has the app link AND this passcode can read and change the trip data. Do not post it anywhere.');
  app.setColumnWidth(1, 120); app.setColumnWidth(2, 220);
  app.getRange('A1:B1').setFontWeight('bold').setFontSize(14);

  // 4. Remove the empty starter tab, if any
  var keep = DEF.sheets.map(function (d) { return d.name; }).concat(['Lists', APP_TAB]);
  ss.getSheets().forEach(function (sh) { if (keep.indexOf(sh.getName()) < 0 && sh.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sh); });

  // 5. Keep the Itinerary up to date every 15 minutes (catches edits made straight in the sheet)
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'timer'; })) {
    ScriptApp.newTrigger('timer').timeBased().everyMinutes(15).create();
  }
  reconcile_();
  var n = fillPlaces_(ss, 150000);
  if (n.done || n.left) Logger.log('Map links read: ' + n.done + (n.left ? '. The other ' + n.left + ' follow by themselves in the next 15-minute rounds.' : '.') + (n.why ? ' Last problem: ' + n.why : ''));
  Logger.log('Setup finished. Passcode: ' + app.getRange('B1').getDisplayValue());
}

// The layout before version 2.8: "Itinerary" was one row per day, "Day plan" one row per item, "Bookings" the attractions.
function migrate_(ss) {
  var it = ss.getSheetByName('Itinerary');
  if (!ss.getSheetByName('Days') && it && headers_(it).indexOf('Weekday') >= 0) it.setName('Days');
  var dp = ss.getSheetByName('Day plan');
  if (dp && !ss.getSheetByName('Itinerary')) {
    dp.setName('Itinerary');
    var h = headers_(dp), f = h.indexOf('From');
    if (f >= 0 && h.indexOf('Type') < 0) dp.getRange(1, f + 1).setValue('Type');
  }
  var shp = ss.getSheetByName('Shopping'), shh = shp ? headers_(shp) : [], li = ss.getSheetByName('Lists');   // 3.0
  if (shh.indexOf('Category') >= 0 && shh.indexOf('Product type') < 0) shp.getRange(1, shh.indexOf('Category') + 1).setValue('Product type');
  var lc = li ? headers_(li).indexOf('Shopping category') + 1 : 0;
  if (lc && headers_(li).indexOf('Product type') < 0) {
    var rng = li.getRange(2, lc, 300, 1), keepL = rng.getDisplayValues().map(function (x) { return x[0]; }).filter(function (x) { return x && !SHOP_FOR[x]; });
    li.getRange(1, lc).setValue('Product type');
    rng.setValue('');
    if (keepL.length) li.getRange(2, lc, keepL.length, 1).setValues(keepL.map(function (x) { return [x]; }));
  }
  var bk = ss.getSheetByName('Bookings');
  if (bk && !ss.getSheetByName('Attractions')) bk.setName('Attractions');
  var bu = ss.getSheetByName('Budget');                    // 2.8: the Budget tab became Expenses
  if (bu && !ss.getSheetByName('Expenses')) {
    bu.setName('Expenses');
    if (bu.getLastRow() <= 1 && bu.getLastColumn() > 0) { bu.getRange(1, 1, 1, bu.getLastColumn()).setValue(''); bu.showColumns(1, bu.getMaxColumns()); }   // still empty: start its columns fresh
    var bh = headers_(bu);
    [['Item / description', 'Name'], ['Actual amount', 'Price']].forEach(function (x) {
      var c = bh.indexOf(x[0]); if (c >= 0 && bh.indexOf(x[1]) < 0) bu.getRange(1, c + 1).setValue(x[1]);
    });
  }
}
// 3.0: Shopping's Category became Product type, and what a thing is for (souvenir, gift...) got its own column.
function sortShopping_(ss) {
  var t = table_(ss.getSheetByName('Shopping'));
  if (!t) return;
  var pc = t.heads.indexOf('Product type') + 1, sc = t.heads.indexOf('Shop category') + 1;
  if (!pc || !sc) return;
  t.rows.forEach(function (r) {
    var to = SHOP_FOR[r.v['Product type']];
    if (!to) return;
    if (!r.v['Shop category']) t.sh.getRange(r.r, sc).setValue(to);
    t.sh.getRange(r.r, pc).setValue('');
  });
}
// 3.0: Google Maps links kept in Notes or in the booking box go to the new Map link column. A note with other words is kept as it is.
function moveMapLinks_(ss) {
  ['Shopping', 'Attractions', 'Transport', 'Emergency', 'Itinerary'].forEach(function (name) {
    var t = table_(ss.getSheetByName(name)), mc = t ? t.heads.indexOf('Map link') + 1 : 0;
    if (!mc) return;
    t.rows.forEach(function (r) {
      if (r.v['Map link'] || r.v.Source) return;
      var from = '', url = '';
      ['Where to book (link)', 'Email / website', 'Website'].forEach(function (h) { if (!url && isMap_(r.v[h]) && /^https?:\/\/\S+$/.test(String(r.v[h]).trim())) { url = String(r.v[h]).trim(); from = h; } });
      if (!url) {
        var maps = (String(r.v.Notes || '').match(/https?:\/\/\S+/g) || []).filter(isMap_);
        if (maps.length !== 1) return;               // none, or several: yours to choose
        url = maps[0]; if (String(r.v.Notes).trim() === url) from = 'Notes';
      }
      t.sh.getRange(r.r, mc).setValue(clean_(url));
      if (from) t.sh.getRange(r.r, t.heads.indexOf(from) + 1).setValue('');
    });
  });
}
// Before 2.8 the day's hotels were items ("Hotel", "Start hotel"); now they are columns of Days.
function moveOldHotels_(ss) {
  var it = table_(ss.getSheetByName('Itinerary')), days = table_(ss.getSheetByName('Days'));
  if (!it || !days) return;
  var dCol = { start: days.heads.indexOf('Start hotel'), end: days.heads.indexOf('End hotel') }, gone = [];
  var TYPE = { Places: 'Place', Food: 'Food', Attractions: 'Attraction', Bookings: 'Attraction', Shopping: 'Shopping', Transport: 'Transport', Flights: 'Flight', Ideas: 'Own', '': 'Own' };
  it.rows.forEach(function (r) {
    var part = r.v.Part || '', col = part === 'Hotel' ? dCol.end : part === 'Start hotel' ? dCol.start : -1;
    if (col >= 0) {
      var day = days.rows.filter(function (x) { return x.v.Date === r.v.Date; })[0];
      if (day && !day.v[days.heads[col]] && r.v.Name) days.sh.getRange(day.r, col + 1).setValue(clean_(r.v.Name));
      gone.push(r.r); return;
    }
    if (part === 'Bookings' || part === 'Any time') it.sh.getRange(r.r, it.heads.indexOf('Part') + 1).setValue(r.v.Time ? partOf_(r.v.Time) : 'Evening');
    var tc = it.heads.indexOf('Type');
    if (tc >= 0 && !r.v.Source && (r.v.Type || '') in TYPE) it.sh.getRange(r.r, tc + 1).setValue(TYPE[r.v.Type || '']);
  });
  gone.sort(function (a, b) { return b - a; }).forEach(function (n) { it.sh.deleteRow(n); });
}

// Before 2.7 a hotel had one "Map / booking link" and an app one "Download link"; each link now goes to its own column.
function splitOldLinks_(ss) {
  [['Hotels', 'Map / booking link', function (u) { return isMap_(u) ? 'Map link' : 'Booking link'; }],
   ['Apps', 'Download link', function (u) { return /apps\.apple\.com|itunes\.apple\.com/i.test(u) ? 'iPhone download' : /play\.google\.com/i.test(u) ? 'Android download' : 'Other link'; }]
  ].forEach(function (x) {
    var t = table_(ss.getSheetByName(x[0]));
    if (!t || t.heads.indexOf(x[1]) < 0) return;
    var old = t.heads.indexOf(x[1]) + 1, ok = true;
    t.rows.forEach(function (r) {
      var u = r.v[x[1]];
      if (!u) return;
      var to = t.heads.indexOf(x[2](u)) + 1;
      if (!to) { ok = false; return; }
      var cur = t.sh.getRange(r.r, to).getDisplayValue();
      if (!cur) t.sh.getRange(r.r, to).setValue(clean_(u));
      else if (cur !== u) ok = false;                // the new column already holds something else: keep the old column
    });
    if (ok) t.sh.deleteColumn(old);                 // every link was copied, so the old column is no longer needed
  });
}

/** Runs every 15 minutes (set up by setup). */
function timer() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try { reconcile_(); } finally { lock.releaseLock(); }
  fillPlaces_(SpreadsheetApp.getActiveSpreadsheet(), 90000);
}

/** Opening the web address in a browser shows this line - a quick way to check the service is up. */
function doGet() {
  return ContentService.createTextOutput('Japan Planner data service is running.');
}

/** The phone app talks to this. */
function doPost(e) {
  try {
    var req;
    try { req = JSON.parse(e.postData.contents); } catch (x) { req = e.parameter || {}; }   // the iPhone Shortcut may send a plain form
    if (!keyOk_(req.key)) return json_({ error: 'key' });
    if (req.action === 'resolve') return json_({ name: resolveName_(String(req.url || '')) });
    if (req.action === 'where') return json_(where_(parseFloat(req.lat), parseFloat(req.lng)));
    if (req.action === 'translate') return json_({ ja: LanguageApp.translate(String(req.text || '').slice(0, 400), '', 'ja') });
    if (req.action === 'rate') return json_({ rate: rate_() });
    var lock = LockService.getScriptLock();
    lock.waitLock(25000);                         // one phone at a time, so two saves never collide
    try {
      var res = { script: VERSION };
      if (req.share != null) return json_(share_(req));   // something sent from a phone's Share menu
      if (req.action === 'push') {
        res.skipped = push_(req.ops || []);
        if ((req.ops || []).some(function (o) { return WATCH.indexOf(o.sheet) >= 0; })) reconcile_();
      }
      res.data = pull_();
      return json_(res);
    } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({ error: 'server', message: String(err && err.message || err) });
  }
}

// ---------------------------------------------------------------- reading
function pull_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), out = { sheets: {}, lists: {} };
  ss.getSheets().forEach(function (sh) {
    var name = sh.getName(), lr = sh.getLastRow(), lc = sh.getLastColumn();
    if (name.charAt(0) === '_' || lr < 1 || lc < 1) return;
    var vals = sh.getRange(1, 1, lr, lc).getDisplayValues(), heads = vals[0], r, c;
    if (name === 'Lists') {
      for (c = 0; c < lc; c++) {
        if (!heads[c]) continue;
        var arr = [];
        for (r = 1; r < lr; r++) if (vals[r][c] !== '') arr.push(vals[r][c]);
        out.lists[heads[c]] = arr;
      }
      return;
    }
    var idCol = heads.indexOf(ID);
    if (idCol < 0) return;                         // not one of the planner's tabs
    var rows = [];
    for (r = 1; r < lr; r++) {
      var v = {}, any = false;
      for (c = 0; c < lc; c++) if (c !== idCol && heads[c] && vals[r][c] !== '') { v[heads[c]] = vals[r][c]; if (heads[c] !== GEO && heads[c] !== ARCH) any = true; }
      if (!any) continue;
      var id = vals[r][idCol];
      if (!id) { id = newId_(); sh.getRange(r + 1, idCol + 1).setValue(id); }   // a row somebody typed straight into the sheet
      rows.push({ id: id, v: v });
    }
    out.sheets[name] = rows;
  });
  return out;
}

// ---------------------------------------------------------------- writing
// ops: [{sheet, rid, isNew, v: {header: text}, del}]   Returns how many edits were skipped (their row no longer exists).
function push_(ops) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), skipped = 0;
  ops.forEach(function (op) {
    var sh = ss.getSheetByName(op.sheet);
    if (!sh || !op.rid) { skipped++; return; }
    var heads = headers_(sh), idCol = heads.indexOf(ID), lr = sh.getLastRow();
    if (idCol < 0) { skipped++; return; }
    var ids = lr > 1 ? sh.getRange(2, idCol + 1, lr - 1, 1).getDisplayValues().map(function (x) { return x[0]; }) : [];
    var at = ids.indexOf(String(op.rid)), v = op.v || {};
    if (op.sheet === 'Shopping' && 'Category' in v && heads.indexOf('Category') < 0) {   // from a phone that still runs 2.9
      if (SHOP_FOR[v.Category]) v['Shop category'] = SHOP_FOR[v.Category]; else v['Product type'] = v.Category;
      delete v.Category;
    }
    if (at < 0) {
      if (op.del) return;
      if (!op.isNew) { skipped++; return; }
      sh.appendRow(heads.map(function (h) { return h === ID ? String(op.rid) : clean_(v[h]); }));
      return;
    }
    var row = at + 2;
    if (op.del) { if (op.sheet !== 'Days') sh.deleteRow(row); return; }
    Object.keys(v).forEach(function (h) {
      var c = heads.indexOf(h);
      if (c < 0 || h === ID) return;
      if (op.sheet === 'Days' && (h === 'Day' || h === 'Date' || h === 'Weekday')) return;
      sh.getRange(row, c + 1).setValue(clean_(v[h]));
    });
  });
  return skipped;
}

// ---------------------------------------------------------------- the automatic Itinerary
// Every dated row of a source tab has one Itinerary row (Source = "<tab>:<row id>"). Rows without a Source are your own.
// The hotels of each day follow the Hotels tab: End hotel = where you sleep that night, Start hotel = where you woke up.
function reconcile_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), it = table_(ss.getSheetByName('Itinerary'));
  if (!it) return;
  var H = it.heads, col = function (h) { return H.indexOf(h); }, want = {}, order = [];
  SOURCES.forEach(function (s) {
    var t = table_(ss.getSheetByName(s.sheet));
    if (!t) return;
    t.rows.forEach(function (r) {
      var d = r.v[s.date] || '';
      if (archived_(r.v)) return;                  // in the archive: off the Itinerary until it is brought back
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      var key = s.sheet + ':' + r.id, time = /^\d{1,2}:\d{2}$/.test(r.v[s.time] || '') ? pad_(r.v[s.time]) : '';
      var urls = (s.links || []).map(function (h) { return r.v[h] || ''; }).filter(String), map = urls.filter(isMap_)[0] || '';
      var web = urls.filter(function (u) { return !isMap_(u); })[0] || '', fixed = typeof s.part === 'function' ? s.part(r.v) : s.part;
      want[key] = { Date: d, Time: time, Name: s.name(r.v) || '(no name)', Type: s.type, part: fixed || (time ? partOf_(time) : ''),
        'Map link': map, Website: web, Source: key, id: autoId_(s.sheet, r.id), t: t, r: r, s: s };
      order.push(key);
    });
  });
  // an item picked from a list before 2.8 has no Source: it is the same thing as that list row, so it becomes its automatic item
  var adopt = {};
  it.rows.forEach(function (r) {
    if (r.v.Source || !r.v.Type || r.v.Type === 'Own') return;
    Object.keys(want).some(function (key) {
      var w = want[key];
      if (adopt[key] || w.Type !== r.v.Type || w.Date !== r.v.Date || w.Name !== (r.v.Name || '')) return false;
      adopt[key] = r; r.v.Source = key;
      it.sh.getRange(r.r, col('Source') + 1).setValue(key);
      var t = /^\d{1,2}:\d{2}$/.test(r.v.Time || '') ? pad_(r.v.Time) : '';
      if (t && !w.Time && w.s.time && w.t.heads.indexOf(w.s.time) >= 0) {   // its hour moves to the list row, where hours live now
        w.t.sh.getRange(w.r.r, w.t.heads.indexOf(w.s.time) + 1).setValue(t);
        w.Time = t; if (!w.part) w.part = partOf_(t);
      }
      return true;
    });
  });
  var seen = {}, gone = [];
  it.rows.slice().sort(function (a, b) { return (adopt[b.v.Source] === b ? 1 : 0) - (adopt[a.v.Source] === a ? 1 : 0); }).forEach(function (r) {
    var key = r.v.Source;
    if (!key) return;                             // your own item: never touched
    var w = want[key];
    if (!w || seen[key]) { gone.push(r.r); return; }   // its source lost its date, or was deleted
    seen[key] = 1;
    var part = w.part || (FREE.indexOf(r.v.Part) >= 0 ? r.v.Part : 'Evening');
    var vals = { Date: w.Date, Time: w.Time, Part: part, Name: w.Name, Type: w.Type, 'Map link': w['Map link'], Website: w.Website };
    Object.keys(vals).forEach(function (h) { if (col(h) >= 0 && (r.v[h] || '') !== vals[h]) it.sh.getRange(r.r, col(h) + 1).setValue(clean_(vals[h])); });
  });
  gone.sort(function (a, b) { return b - a; }).forEach(function (n) { it.sh.deleteRow(n); });
  order.forEach(function (key) {
    if (seen[key]) return;
    var w = want[key], vals = { Date: w.Date, Time: w.Time, Part: w.part || 'Evening', Name: w.Name, Type: w.Type, 'Map link': w['Map link'], Website: w.Website, Source: key };
    vals[ID] = w.id;
    it.sh.appendRow(H.map(function (h) { return clean_(vals[h] || ''); }));
  });
  sortItinerary_(it.sh);
  hotels_(ss);
}
function sortItinerary_(sh) {                  // by day, then hour; items without an hour at the end of their day
  var lr = sh.getLastRow(), lc = sh.getLastColumn();
  if (lr < 3) return;
  var h = headers_(sh), dc = h.indexOf('Date'), tc = h.indexOf('Time'), rng = sh.getRange(2, 1, lr - 1, lc), vals = rng.getDisplayValues();
  var key = function (r) { return (r[dc] || '9999') + ' ' + (r[tc] ? pad_(r[tc]) : '99'); };
  var sorted = vals.map(function (r, i) { return { r: r, i: i }; }).sort(function (a, b) { var x = key(a.r), y = key(b.r); return x < y ? -1 : x > y ? 1 : a.i - b.i; });
  if (sorted.every(function (x, i) { return x.i === i; })) return;        // already in order
  rng.setValues(sorted.map(function (x) { return x.r.map(clean_); }));
}
function hotels_(ss) {
  var days = table_(ss.getSheetByName('Days')), hot = table_(ss.getSheetByName('Hotels'));
  if (!days || !hot) return;
  var stays = hot.rows.filter(function (r) { return !archived_(r.v); }).map(function (r) { return { name: r.v['Hotel name'] || '', ci: r.v['Check-in'] || '', co: r.v['Check-out'] || '' }; })
    .filter(function (s) { return s.name && /^\d{4}-\d{2}-\d{2}$/.test(s.ci) && /^\d{4}-\d{2}-\d{2}$/.test(s.co) && s.co > s.ci; });
  var dated = {}; stays.forEach(function (s) { dated[s.name] = 1; });
  hot.rows.forEach(function (r) { if (archived_(r.v)) dated[r.v['Hotel name'] || ''] = 1; });      // a hotel in the archive leaves its days too
  var cs = days.heads.indexOf('Start hotel'), ce = days.heads.indexOf('End hotel');
  days.rows.forEach(function (r) {
    var d = r.v.Date || '';
    if (!d) return;
    var end = stays.filter(function (s) { return s.ci <= d && d < s.co; })[0], start = stays.filter(function (s) { return s.ci < d && d <= s.co; })[0];
    [[ce, end, 'End hotel'], [cs, start, 'Start hotel']].forEach(function (x) {
      if (x[0] < 0) return;
      var cur = r.v[x[2]] || '', now = x[1] ? x[1].name : (dated[cur] ? '' : cur);   // a dated hotel outside its dates is cleared; your own choice stays
      if (now !== cur) days.sh.getRange(r.r, x[0] + 1).setValue(clean_(now));
    });
  });
}

// ---------------------------------------------------------------- where the places are
// A row with a Google Maps link gets its position (hidden column _geo) and, inside Japan, its address in Japanese when that box is empty.
// _geo = "lat,lng | link | the address written by this script | version of this reading". A new link is read again; an address you typed yourself is never replaced.
// The links are opened without holding the lock, so the phones never wait for this.
var PLACE_TABS = ['Hotels', 'Places', 'Food', 'Attractions', 'Shopping', 'Transport', 'Emergency', 'Itinerary'], AJ = 'Address (Japanese)';
function fillPlaces_(ss, ms) {
  var stop = Date.now() + ms, todo = [], done = 0, failed = 0, why = '';
  PLACE_TABS.forEach(function (name) {
    var t = table_(ss.getSheetByName(name));
    if (!t || t.heads.indexOf(GEO) < 0 || t.heads.indexOf('Map link') < 0) return;
    t.rows.forEach(function (r) {
      if (r.v.Source) return;                      // an automatic Itinerary row: its place is in its own tab
      var link = String(r.v['Map link'] || '').trim(), g = geoOf_(r.v[GEO]);
      if (isMap_(link) && /^https?:\/\//i.test(link) && (g.link !== link || (g.addr && !jpGood_(g.addr) && g.ver !== '2'))) todo.push({ tab: name, id: r.id, link: link });
    });
  });
  for (var i = 0; i < todo.length && failed < 6 && Date.now() < stop; i++) {
    var x = todo[i], p;
    try { p = readPlace_(x.link); } catch (e) { p = null; why = String((e && e.message) || e); }
    if (!p) { failed++; continue; }                // no answer now: tried again in the next round
    if (savePlace_(ss, x, p)) done++;
  }
  if (todo.length) {                               // a short note in the _App tab, so a problem can be found later
    var app = ss.getSheetByName(APP_TAB);
    if (app) app.getRange(4, 1, 1, 2).setNumberFormat('@').setValues([['Map links, last round', Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm') + ': ' + done + ' read, ' + (todo.length - done) + ' left' + (why ? ' (' + why.slice(0, 300) + ')' : '')]]);
  }
  return { done: done, left: todo.length - done, why: why };
}
function geoOf_(s) { var a = String(s || '').split(' | '); return { at: a[0] || '', link: a[1] || '', addr: a[2] || '', ver: a[3] || '' }; }
function savePlace_(ss, x, p) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return false;
  try {
    var t = table_(ss.getSheetByName(x.tab)), r = t && t.rows.filter(function (y) { return y.id === x.id; })[0];
    if (!r || String(r.v['Map link'] || '').trim() !== x.link) return false;      // changed or deleted meanwhile
    var old = geoOf_(r.v[GEO]), now = r.v[AJ] || '', ac = t.heads.indexOf(AJ), mine = !now || (old.addr && now === old.addr);
    if (ac >= 0 && mine && now !== p.addr) t.sh.getRange(r.r, ac + 1).setValue(clean_(p.addr));
    t.sh.getRange(r.r, t.heads.indexOf(GEO) + 1).setValue([p.at, x.link, mine ? p.addr : '', '2'].join(' | '));
    return true;
  } finally { lock.releaseLock(); }
}
// -> {at: 'lat,lng' or '?' when the link has no place in it, addr: address in Japanese or ''}. Throws when Google gives no answer.
// A link shared from a phone opens to .../maps/place/<name>, <address>/... without a position: the address is looked up, Google's page is not loaded.
function readPlace_(link) {
  var u = link, at = null, page = '';
  for (var i = 0; i < 6; i++) {
    at = pointFromUrl_(u);
    if (at || /,/.test(placeText_(u))) break;
    var next = null;
    if (/^https?:\/\/([a-z0-9-]+\.)*(goo\.gl|google\.[a-z.]+)\//i.test(u)) {
      var r = UrlFetchApp.fetch(u, { followRedirects: false, muteHttpExceptions: true }), hd = r.getHeaders();
      next = hd.Location || hd.location;
      if (!next) { if (r.getResponseCode() >= 400) throw new Error('link answered ' + r.getResponseCode() + ' at step ' + (i + 1)); page = r.getContentText(); }
    }
    if (!next) break;
    var c = /[?&]continue=([^&#]+)/.exec(next);    // Google's cookie page: the real address is inside
    u = c && /consent\.google/i.test(next) ? decodeURIComponent(c[1]) : next;
  }
  var q = placeText_(u), addr = '';
  if (!at && !/,/.test(q)) {                       // only a name: the position of the small map picture on the page is surer than a search
    var pm = /staticmap\?center=(-?\d+\.\d+)(?:%2C|,)(-?\d+\.\d+)/.exec(page);
    if (pm) at = [parseFloat(pm[1]), parseFloat(pm[2])];
  }
  if (!at) {                                       // a name and address, no position: ask Google where it is
    var g = q ? Maps.newGeocoder().setLanguage('ja').setRegion('jp').geocode(q) : null;
    if (g && g.status && g.status !== 'OK' && g.status !== 'ZERO_RESULTS') throw new Error('address search answered ' + g.status);
    var best = g && g.results && g.results[0];
    if (!best) return { at: '?', addr: '' };
    at = [best.geometry.location.lat, best.geometry.location.lng];
    if (inJapan_(at) && isAddr_(best)) addr = jpAddr_(best);
  }
  if (!jpGood_(addr) && inJapan_(at)) {            // none, or half in English: take the address of that spot
    var b = Maps.newGeocoder().setLanguage('ja').reverseGeocode(at[0], at[1]);
    if (b && b.status && b.status !== 'OK' && b.status !== 'ZERO_RESULTS') throw new Error('address search answered ' + b.status);
    var near = ((b && b.results) || []).filter(isAddr_).map(jpAddr_);
    addr = near.filter(jpGood_)[0] || addr || near[0] || '';
  }
  return { at: (+at[0]).toFixed(6) + ',' + (+at[1]).toFixed(6), addr: addr };
}
function isAddr_(y) { return !!y.formatted_address && (y.types || []).indexOf('plus_code') < 0 && !/^[0-9A-Z]{4,8}\+/.test(y.formatted_address); }
function jpGood_(a) {                              // a Japanese address a driver can read; a building's name may be in English
  var m = /^(?:〒?\s*\d{3}-?\d{4}\s*)?(\S+)/.exec(String(a || ''));
  return !!m && /^[^A-Za-z]{2,4}[都道府県]/.test(m[1]);
}
function jpAddr_(y) { return String(y.formatted_address).replace(/^日本[、,]\s*/, '').replace(/\s+/g, ' ').trim(); }
function pointFromUrl_(u) {
  var m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(u) || /[?&](?:q|ll|query|center|destination)=(?:loc:)?(-?\d+\.\d+)(?:,|%2C)\+?(?:%20)?(-?\d+\.\d+)/i.exec(u) ||
    /\/maps\/(?:search|place|dir)\/(-?\d+\.\d+),\+?(-?\d+\.\d+)/.exec(u) || /\/@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(u);
  return m ? [parseFloat(m[1]), parseFloat(m[2])] : null;
}
function placeText_(u) {                           // "name, address" of a Maps address, or ''
  var m = /\/maps\/place\/([^\/@?#]+)/.exec(u) || /[?&](?:q|query)=([^&#]+)/.exec(u);
  if (!m) return '';
  try { return decodeURIComponent(m[1].replace(/\+/g, ' ')).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/יפן\s*$/, 'Japan').trim(); } catch (e) { return ''; }
}
function inJapan_(p) { return p[0] > 24 && p[0] < 46 && p[1] > 122.5 && p[1] < 154; }

// ---------------------------------------------------------------- small services for the phones (nothing is saved in the sheet)
// "Where am I?": the address of a position, in Japanese and in English
function where_(lat, lng) {
  if (isNaN(lat) || isNaN(lng)) return { ja: '', en: '' };
  function near(lang) {
    var b = Maps.newGeocoder().setLanguage(lang).reverseGeocode(lat, lng), list = ((b && b.results) || []).filter(isAddr_);
    return { first: list[0] ? jpAddr_(list[0]) : '', good: list.map(jpAddr_).filter(jpGood_)[0] || '' };
  }
  var j = near('ja');
  return { ja: j.good || j.first, en: near('en').first };
}
// how much 1 yen is in shekels, dollars and euros
function rate_() {
  var j = JSON.parse(UrlFetchApp.fetch('https://open.er-api.com/v6/latest/JPY', { muteHttpExceptions: true }).getContentText()), r = j.rates || {};
  return r.ILS ? { ILS: r.ILS, USD: r.USD, EUR: r.EUR } : null;
}

// ---------------------------------------------------------------- the Ideas inbox
// Whatever was shared (a name, a link, or both) becomes one new row in the Ideas tab.
function share_(req) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName('Ideas')) return { error: 'server', message: 'The Ideas tab is missing. Run setup again.' };
  var all = String(req.share || ''), m = /https?:\/\/\S+/.exec(all), link = m ? m[0] : '';
  link = link.replace(/([?&])g_st=[^&#]*(&?)/, function (m, sep, amp) { return amp ? sep : ''; }).replace(/[?&]$/, '');
  var idea = cleanName_(all.replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300));
  if (!idea && !link) return { error: 'server', message: 'Nothing was shared.' };
  if (!idea) idea = resolveName_(link);          // a bare Google Maps link: read the place name; otherwise empty, the app asks
  push_([{ sheet: 'Ideas', rid: newId_(), isNew: true,
    v: { 'Idea': idea, 'Link': link, 'Added': Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd'), 'Added by': String(req.who || '') } }]);
  return { ok: true, saved: idea };
}
// The place name behind a short Google Maps link (maps.app.goo.gl/...), or '' when it cannot be read.
function resolveName_(link) {
  if (!/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(link)) return '';
  try {
    var u = link;
    for (var i = 0; i < 4; i++) {
      var n = nameFromMapsUrl_(u);
      if (n) return n;
      var r = UrlFetchApp.fetch(u, { followRedirects: false, muteHttpExceptions: true }), hd = r.getHeaders();
      var next = hd.Location || hd.location;
      if (!next) return '';
      u = next;
    }
    return nameFromMapsUrl_(u);
  } catch (e) { return ''; }
}
function nameFromMapsUrl_(u) {
  var m = /\/maps\/place\/([^\/@?#]+)/.exec(u), q;
  if (m) q = m[1];
  else { m = /[?&]q=([^&#]+)/.exec(u); if (m) q = m[1]; }
  if (!q) return '';
  try { q = decodeURIComponent(q.replace(/\+/g, ' ')); } catch (e) { return ''; }
  if (/^-?\d+(\.\d+)?\s*,\s*-?\d/.test(q)) return '';   // only coordinates, no name
  return cleanName_(q.split(',')[0]).slice(0, 120);
}

// words that apps put around a shared name ("בדוק את ...", "Check out ...", "... on Google Play")
function cleanName_(s) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (/^\([^()]*\)$/.test(s)) return '';
  s = s.replace(/^(check (this )?out|look at|בדוק את|בדקי את|בדקו את|תבדוק את|תבדקי את|כדאי לבדוק את)\s*[:\-–]?\s*/i, '');
  s = s.replace(/\s*(on|in|at) (the )?(Google Play|App Store)( Store)?\s*[!.]?$/i, '').replace(/\s*ב-?\s?(Google Play|App Store)\s*[!.]?$/, '');
  return s.replace(/^["'“”„׳״]+|["'“”„׳״]+$/g, '').trim();
}

// ---------------------------------------------------------------- small helpers
// A tab as {sh, heads, rows: [{r: row number, id, v: {header: text}}]}; rows without an id get one.
function table_(sh) {
  if (!sh) return null;
  var lr = sh.getLastRow(), lc = sh.getLastColumn();
  if (lc < 1) return null;
  var vals = sh.getRange(1, 1, Math.max(lr, 1), lc).getDisplayValues(), heads = vals[0], idCol = heads.indexOf(ID), rows = [];
  if (idCol < 0) return null;
  for (var r = 1; r < vals.length; r++) {
    var v = {}, any = false;
    for (var c = 0; c < lc; c++) if (c !== idCol && heads[c] && vals[r][c] !== '') { v[heads[c]] = vals[r][c]; if (heads[c] !== GEO && heads[c] !== ARCH) any = true; }
    if (!any) continue;
    var id = vals[r][idCol];
    if (!id) { id = newId_(); sh.getRange(r + 1, idCol + 1).setValue(id); }
    rows.push({ r: r + 1, id: id, v: v });
  }
  return { sh: sh, heads: heads, rows: rows };
}
function archived_(v) { return /^yes/i.test(v[ARCH] || ''); }
function partOf_(t) { var h = parseInt(t, 10); return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'; }
function pad_(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t); return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : t; }
function isMap_(u) { return /(^|\.)google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.|maps\.apple\./i.test(u || ''); }
function join_(a, sep) { return a.filter(function (x) { return x; }).join(sep); }
function autoId_(sheet, id) { return 'auto-' + sheet.replace(/[^A-Za-z]/g, '') + '-' + id; }
function newId_() { return 'r' + Utilities.getUuid().replace(/-/g, '').slice(0, 12); }
function headers_(sh) {
  var lc = sh.getLastColumn();
  return lc < 1 ? [] : sh.getRange(1, 1, 1, lc).getDisplayValues()[0];
}
function clean_(x) {
  x = x == null ? '' : String(x);
  return x.charAt(0) === '=' ? "'" + x : x;        // text from the phone is never run as a formula
}
function styleHeader_(sh, n, color) {
  if (n < 1) return;
  sh.getRange(1, 1, 1, n).setFontWeight('bold').setBackground(color).setWrap(true).setVerticalAlignment('middle');
  sh.setFrozenRows(1);
}
function norm_(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function keyOk_(k) {
  var app = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APP_TAB);
  var real = app ? norm_(app.getRange('B1').getDisplayValue()) : '';
  return real.length >= 6 && norm_(k) === real;
}
function newPasscode_() {
  var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), s = '';
  for (var i = 0; i < 12; i++) { s += abc.charAt(parseInt(hex.substr(i * 2, 2), 16) % 32); if (i === 3 || i === 7) s += '-'; }
  return s;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

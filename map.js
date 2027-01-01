/* Japan Planner - the map.
   The streets come from OpenStreetMap, cut into one file per city (…/maps/tokyo.pmtiles). With internet the map reads only the small pieces it needs.
   "Download" keeps a whole city on this phone, in pieces of 2 MB, so a broken download goes on where it stopped; after that it works offline.
   The live and the preview app share the downloaded cities. This file knows nothing about the trip: app.js gives it the pins. */
(function (root) {
  'use strict';
  var PREVIEW = /\/preview\//.test(root.location.pathname), BASE = new URL(PREVIEW ? '../maps/' : 'maps/', root.location.href).href;
  var BOX = 'jpmaps-1', PIECE = 2 * 1024 * 1024, LS = root.localStorage;
  // the same areas as cities.json on the "maps" branch: [west, south, east, north]
  var AREAS = [
    { id: 'tokyo', name: 'Tokyo', re: /tokyo|東京|טוקיו/i, boxes: [[139.55, 35.53, 139.93, 35.83]], at: [139.755, 35.675] },
    { id: 'yokohama', name: 'Yokohama', re: /yok[oa]hama|横浜|יוקוהמה/i, boxes: [[139.55, 35.37, 139.72, 35.53]], at: [139.635, 35.45] },
    { id: 'hakone', name: 'Hakone', re: /hakone|箱根|הקונה/i, boxes: [[138.94, 35.16, 139.18, 35.32]], at: [139.05, 35.235] },
    { id: 'izu', name: 'Shuzenji · Izu', re: /shuzenji|izu|修善寺|伊豆|mishima|atami|שוזנג/i, boxes: [[138.72, 34.84, 139.13, 35.16]], at: [138.93, 34.97] },
    { id: 'kyoto', name: 'Kyoto', re: /kyoto|京都|קיוטו/i, boxes: [[135.62, 34.86, 135.85, 35.1]], at: [135.76, 35.005] },
    { id: 'osaka', name: 'Osaka', re: /osaka|大阪|אוסקה/i, boxes: [[135.38, 34.58, 135.62, 34.78]], at: [135.5, 34.68] },
    { id: 'paris', name: 'Paris', re: /paris|פריז/i, boxes: [[2.22, 48.8, 2.43, 48.91], [2.5, 48.97, 2.62, 49.04]], at: [2.345, 48.86] }
  ];
  var OVER = { id: 'base', name: 'Overview' };     // all of Japan from far away; comes along with the first city
  function byId(id) { return id === 'base' ? OVER : AREAS.filter(function (a) { return a.id === id; })[0]; }
  function inBox(b, lng, lat) { return lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3]; }
  function areaAt(lng, lat) { return AREAS.filter(function (a) { return a.boxes.some(function (b) { return inBox(b, lng, lat); }); })[0] || null; }
  function areaNamed(s) { return s ? AREAS.filter(function (a) { return a.re.test(s); })[0] || null : null; }
  function friendly(msg) { var e = new Error(msg); e.friendly = true; return e; }

  // ---------------------------------------------------------------- what is on this phone
  function getLS(k, d) { try { return JSON.parse(LS.getItem(k)) || d; } catch (e) { return d; } }
  function setLS(k, v) { try { LS.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked: the map still works online */ } }
  var have = getLS('jpmaps_have', {}), index = getLS('jpmaps_index', null), absent = false, busy = {}, listeners = [];   // have: {tokyo: {v: version, size, n: pieces, done}}
  function tell() { listeners.forEach(function (f) { f(); }); }
  function pieceUrl(id, v, i) { return BASE + id + '.pmtiles?v=' + v + '&piece=' + i; }
  function loadIndex() {                          // sizes and date of the city files
    return fetch(BASE + 'index.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) { absent = true; tell(); throw friendly('The street maps are not online yet.'); } absent = false; return r.json(); })
      .then(function (j) { index = j; setLS('jpmaps_index', j); tell(); return j; });
  }
  function sizeOf(id) { var c = index && index.cities.filter(function (x) { return x.id === id; })[0]; return c ? c.size || 0 : 0; }
  function state(id) {                             // {has: on this phone, part: 0..1 while loading or stopped half way, busy, size, error}
    var x = have[id], b = busy[id];
    return { has: !!(x && x.done), part: x && !x.done ? x.got / x.n : 0, busy: !!b, size: x ? x.size : sizeOf(id), error: (b && b.error) || (x && x.error) || '', old: !!(x && x.done && index && x.v !== index.date) };
  }
  // the phone may clean its storage by itself: a city counts as downloaded only while its last piece is there
  function check() {
    if (!root.caches) return Promise.resolve();
    return caches.open(BOX).then(function (c) {
      return Promise.all(Object.keys(have).filter(function (id) { return have[id].done; }).map(function (id) {
        var x = have[id];
        return Promise.all([c.match(pieceUrl(id, x.v, 0)), c.match(pieceUrl(id, x.v, x.n - 1))]).then(function (r) { if (!r[0] || !r[1]) { delete have[id]; setLS('jpmaps_have', have); forget(id); tell(); } });
      }));
    }).catch(function () { /* no storage here */ });
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function grab(url, a, b, tries) {
    return fetch(url, { headers: { Range: 'bytes=' + a + '-' + b }, cache: 'no-store' }).then(function (r) {
      if (r.status === 206) return r.arrayBuffer().then(function (x) { if (x.byteLength !== b - a + 1) throw new Error('short piece'); return x; });
      if (r.status === 200) return r.arrayBuffer().then(function (x) { return x.slice(a, b + 1); });
      throw new Error('answer ' + r.status);
    }).catch(function (e) { if (tries <= 0) throw e; return wait(1500).then(function () { return grab(url, a, b, tries - 1); }); });
  }
  function download(id) {
    if (busy[id]) return busy[id].p;
    if (!root.caches) return Promise.reject(friendly('This browser cannot keep maps on the phone.'));
    var job = busy[id] = { stop: false };
    job.p = loadIndex().catch(function (e) { if (!index || absent) throw e; }).then(function () {
      var size = sizeOf(id), v = index.date, url = BASE + id + '.pmtiles', n = Math.ceil(size / PIECE);
      if (!size) throw friendly('The map of ' + byId(id).name + ' is not ready yet.');
      var x = have[id] && have[id].v === v && have[id].size === size ? have[id] : { v: v, size: size, n: n, got: 0 };
      var old = have[id] && have[id].v !== v ? have[id] : null;
      delete x.error;
      return caches.open(BOX).then(function (c) {
        function next(i) {
          if (job.stop) throw friendly('Stopped.');
          if (i >= n) return null;
          var key = pieceUrl(id, v, i);
          return c.match(key).then(function (hit) {
            if (hit) return null;
            return grab(url + '?v=' + v, i * PIECE, Math.min(size, (i + 1) * PIECE) - 1, 2).then(function (buf) { return c.put(key, new Response(buf, { headers: { 'Content-Type': 'application/octet-stream' } })); });
          }).then(function () { x.got = Math.max(x.got, i + 1); if (!old) { have[id] = x; setLS('jpmaps_have', have); } tell(); return next(i + 1); });
        }
        return Promise.resolve(next(0)).then(function () {
          x.done = true; have[id] = x; setLS('jpmaps_have', have); forget(id);
          if (!old) return null;
          return Promise.all(Array.from({ length: old.n }, function (_, i) { return c.delete(pieceUrl(id, old.v, i)); }));
        });
      });
    }).then(function () { delete busy[id]; tell(); refresh(); }, function (e) {
      delete busy[id];
      var full = e && /quota/i.test(e.name + e.message), msg = e && e.friendly ? e.message : full ? 'The phone has no room for this map.' : 'The download stopped. It goes on where it stopped when you tap again.';
      if (have[id] && !have[id].done) { have[id].error = msg; setLS('jpmaps_have', have); }
      tell(); throw friendly(msg);
    });
    tell();
    return job.p;
  }
  function stop(id) { if (busy[id]) busy[id].stop = true; }
  function remove(id) {
    var x = have[id]; if (!x) return Promise.resolve();
    delete have[id]; setLS('jpmaps_have', have); forget(id); tell();
    return caches.open(BOX).then(function (c) { return Promise.all(Array.from({ length: x.n }, function (_, i) { return c.delete(pieceUrl(id, x.v, i)); })); });
  }

  // ---------------------------------------------------------------- reading the city files
  var files = {}, recent = [];                    // recent: the last pieces read, kept in memory
  function forget(id) { delete files[id]; recent = recent.filter(function (r) { return r.id !== id; }); }
  function piece(id, x, i) {
    for (var k = 0; k < recent.length; k++) if (recent[k].id === id && recent[k].i === i) return recent[k].p;
    var p = caches.open(BOX).then(function (c) { return c.match(pieceUrl(id, x.v, i)); }).then(function (r) { if (!r) throw new Error('piece missing'); return r.arrayBuffer(); });
    recent.push({ id: id, i: i, p: p }); if (recent.length > 8) recent.shift();
    p.catch(function () { recent = recent.filter(function (r) { return r.p !== p; }); });
    return p;
  }
  function fileOf(id) {
    if (files[id]) return files[id];
    var src = {
      getKey: function () { return id + (have[id] && have[id].done ? '-phone' : '-net'); },
      getBytes: function (off, len) {
        var x = have[id];
        if (!x || !x.done) return fetch(BASE + id + '.pmtiles' + (index ? '?v=' + index.date : ''), { headers: { Range: 'bytes=' + off + '-' + (off + len - 1) } }).then(function (r) {
          if (r.status !== 206 && r.status !== 200) throw new Error('map answer ' + r.status);
          return r.arrayBuffer().then(function (b) { return { data: r.status === 200 ? b.slice(off, off + len) : b }; });
        });
        var end = Math.min(off + len, x.size), a = Math.floor(off / PIECE), z = Math.floor((end - 1) / PIECE), jobs = [];
        for (var i = a; i <= z; i++) jobs.push(piece(id, x, i));
        return Promise.all(jobs).then(function (bufs) {
          if (bufs.length === 1) return { data: bufs[0].slice(off - a * PIECE, end - a * PIECE) };
          var out = new Uint8Array(end - off), at = 0;
          bufs.forEach(function (b, k) { var s = k === 0 ? off - a * PIECE : 0, e = Math.min(b.byteLength, end - (a + k) * PIECE); out.set(new Uint8Array(b, s, e - s), at); at += e - s; });
          return { data: out.buffer };
        });
      }
    };
    return (files[id] = new root.pmtiles.PMTiles(src));
  }
  function tileBox(z, x, y) {
    var n = Math.pow(2, z), lat = function (t) { return Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * 180 / Math.PI; };
    return [x / n * 360 - 180, lat(y + 1), (x + 1) / n * 360 - 180, lat(y)];
  }
  function areasOf(z, x, y) { var t = tileBox(z, x, y); return AREAS.filter(function (a) { return a.boxes.some(function (b) { return b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]; }); }); }
  var missing = false;                             // some street pieces could not be read: no internet and not downloaded
  function tile(params) {
    var m = /^jp:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)/.exec(params.url), z = +m[2], x = +m[3], y = +m[4], empty = { data: new ArrayBuffer(0) };
    var list = m[1] === 'base' ? [OVER] : areasOf(z, x, y).sort(function (a, b) { return (state(b.id).has ? 1 : 0) - (state(a.id).has ? 1 : 0); });   // next to another city: the downloaded one first
    function next(i) {
      if (i >= list.length) return Promise.resolve(empty);
      return fileOf(list[i].id).getZxy(z, x, y).then(function (t) { return t && t.data ? { data: t.data } : next(i + 1); }, function () { files[list[i].id] = null; missing = true; tell(); return next(i + 1); });
    }
    return next(0);
  }

  // ---------------------------------------------------------------- how the map looks
  var LOOK = {
    light: { land: '#F5F2EB', park: '#D3E8C8', wood: '#DCEBD2', water: '#BFDDEA', build: '#E9E4DA', road: '#FFFFFF', edge: '#DDD8CD', big: '#FBE3AE', path: '#D8D2C6', rail: '#9A9CA6', text: '#3A404D', soft: '#6A707D', halo: '#FFFFFF', waterText: '#4F7F97', pink: '#F3E9E4' },
    dark: { land: '#15181D', park: '#1B2B20', wood: '#18251C', water: '#16303F', build: '#1E222A', road: '#353C48', edge: '#15181D', big: '#55503C', path: '#2A303A', rail: '#6B7280', text: '#D5DAE3', soft: '#98A0AE', halo: '#15181D', waterText: '#7FA9BF', pink: '#1C1E24' }
  };
  function style(dark) {
    var C = LOOK[dark ? 'dark' : 'light'], F = ['Map', 'Roboto', 'Helvetica Neue', 'Hiragino Sans', 'Noto Sans JP', 'Noto Sans CJK JP'], FB = ['Map bold'].concat(F.slice(1));
    var local = ['coalesce', ['get', 'name'], ['get', 'pgf:name'], ''], en = ['coalesce', ['get', 'name:en'], local];
    // English first, the Japanese name small below it
    var two = ['case', ['all', ['has', 'name:en'], ['!=', ['get', 'name:en'], local]], ['format', ['get', 'name:en'], {}, '\n', {}, local, { 'font-scale': 0.8 }], ['format', local, {}]];
    function kind(list) { return ['in', ['get', 'kind'], ['literal', list]]; }
    function w() { return ['interpolate', ['exponential', 1.6], ['zoom']].concat(Array.prototype.slice.call(arguments)); }
    function line(id, src, filter, color, width, more) { return Object.assign({ id: id, type: 'line', source: src, 'source-layer': 'roads', filter: filter, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width } }, more || {}); }
    function label(id, src, layer, filter, size, color, bold, more) {
      var l = { id: id, type: 'symbol', source: src, 'source-layer': layer, filter: filter, layout: { 'text-field': two, 'text-font': bold ? FB : F, 'text-size': size, 'text-max-width': 8, 'text-padding': 6 }, paint: { 'text-color': color, 'text-halo-color': C.halo, 'text-halo-width': 1.4 } };
      more = more || {}; Object.assign(l.layout, more.layout); delete more.layout; return Object.assign(l, more);
    }
    function ground(src, p) {
      return [
        { id: p + 'earth', type: 'fill', source: src, 'source-layer': 'earth', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': C.land } },
        { id: p + 'wood', type: 'fill', source: src, 'source-layer': 'landuse', filter: kind(['forest', 'wood', 'nature_reserve', 'national_park', 'protected_area', 'grassland', 'scrub']), paint: { 'fill-color': C.wood } },
        { id: p + 'park', type: 'fill', source: src, 'source-layer': 'landuse', filter: kind(['park', 'cemetery', 'golf_course', 'grass', 'playground', 'village_green', 'zoo', 'garden', 'allotments']), paint: { 'fill-color': C.park } },
        { id: p + 'other', type: 'fill', source: src, 'source-layer': 'landuse', filter: kind(['hospital', 'school', 'university', 'college', 'aerodrome', 'industrial', 'pedestrian']), paint: { 'fill-color': C.pink } },
        { id: p + 'water', type: 'fill', source: src, 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': C.water } },
        { id: p + 'river', type: 'line', source: src, 'source-layer': 'water', filter: kind(['river', 'stream', 'canal']), paint: { 'line-color': C.water, 'line-width': w(9, 0.8, 14, 2, 18, 10) } }];
    }
    var big = kind(['highway']), major = kind(['major_road']), minor = kind(['minor_road']), small = kind(['path', 'other']), rail = kind(['rail']);
    return { version: 8, sources: {
      base: { type: 'vector', tiles: ['jp://base/{z}/{x}/{y}'], minzoom: 0, maxzoom: 9 },
      city: { type: 'vector', tiles: ['jp://city/{z}/{x}/{y}'], minzoom: 10, maxzoom: 15 } },
    layers: [{ id: 'bg', type: 'background', paint: { 'background-color': C.land } }].concat(ground('base', 'b_'), [
      line('b_big', 'base', big, C.big, w(5, 0.5, 10, 2, 14, 5), { maxzoom: 12 }), line('b_rail', 'base', rail, C.rail, w(8, 0.4, 12, 1), { maxzoom: 12 }),
      label('b_city', 'base', 'places', ['==', ['get', 'kind'], 'locality'], w(4, 11, 10, 15), C.text, true, { maxzoom: 10.5 })], ground('city', 'c_'), [
      { id: 'c_build', type: 'fill', source: 'city', 'source-layer': 'buildings', minzoom: 14, paint: { 'fill-color': C.build } },
      line('c_path', 'city', small, C.path, w(14, 0.5, 18, 3), { minzoom: 14 }),
      line('c_minor0', 'city', minor, C.edge, w(13, 0.8, 16, 6, 18, 16), { minzoom: 13 }), line('c_major0', 'city', major, C.edge, w(11, 1.2, 16, 11, 18, 26)),
      line('c_minor', 'city', minor, C.road, w(12, 0.4, 16, 4.5, 18, 14), { minzoom: 12 }), line('c_major', 'city', major, C.road, w(10, 0.7, 16, 9, 18, 24)), line('c_big', 'city', big, C.big, w(10, 1.2, 16, 9, 18, 22)),
      line('c_rail', 'city', rail, C.rail, w(10, 0.6, 14, 1.4, 18, 3), { layout: { 'line-cap': 'butt' } }),
      line('c_rail2', 'city', rail, C.halo, w(13, 0.5, 18, 1.6), { minzoom: 13, layout: { 'line-cap': 'butt' }, paint: { 'line-color': C.halo, 'line-width': w(13, 0.5, 18, 1.6), 'line-dasharray': [5, 5] } }),
      label('c_street', 'city', 'roads', ['all', ['any', big, major, minor], ['has', 'name']], 11.5, C.soft, false, { minzoom: 15, layout: { 'symbol-placement': 'line', 'text-field': en, 'text-padding': 20 } }),
      label('c_wname', 'city', 'water', kind(['river', 'bay', 'lake', 'sea', 'canal', 'water']), 12, C.waterText, false),
      label('c_shop', 'city', 'pois', ['all', kind(['convenience', 'toilets', 'supermarket', 'hospital', 'post_office', 'atm', 'bank', 'pharmacy', 'marketplace']), ['>=', ['zoom'], 16]], 11, C.soft, false, { minzoom: 16 }),
      label('c_see', 'city', 'pois', ['all', kind(['attraction', 'museum', 'park', 'garden', 'zoo', 'stadium', 'theatre', 'aerodrome', 'peak', 'beach', 'aquarium', 'viewpoint', 'artwork', 'place_of_worship']), ['>=', ['zoom'], ['coalesce', ['get', 'min_zoom'], 14]]], 12, C.soft, false, { minzoom: 12 }),
      { id: 'c_dot', type: 'circle', source: 'city', 'source-layer': 'pois', minzoom: 12, filter: ['==', ['get', 'kind'], 'station'], paint: { 'circle-radius': w(12, 2.5, 16, 5), 'circle-color': C.halo, 'circle-stroke-color': C.rail, 'circle-stroke-width': 2 } },
      label('c_near', 'city', 'places', kind(['neighbourhood', 'macrohood']), 12.5, C.soft, false, { minzoom: 12 }),
      label('c_station', 'city', 'pois', ['==', ['get', 'kind'], 'station'], w(12, 11.5, 16, 14), C.text, true, { minzoom: 12, layout: { 'text-anchor': 'top', 'text-offset': [0, 0.5], 'symbol-sort-key': ['coalesce', ['get', 'min_zoom'], 20] } }),
      label('c_city', 'city', 'places', ['==', ['get', 'kind'], 'locality'], w(9, 12, 14, 16), C.text, true, { maxzoom: 14 })]) };
  }

  // ---------------------------------------------------------------- the map itself (made once, then kept)
  var map = null, pins = {}, me = null, loading = null;
  function script(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { s.remove(); no(friendly('The map could not be loaded. Check the internet connection.')); }; document.head.appendChild(s); }); }
  function libs() {
    if (root.maplibregl && root.pmtiles) return Promise.resolve();
    if (!loading) loading = new Promise(function (ok) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'lib/maplibre-gl.css'; l.onload = l.onerror = ok; document.head.appendChild(l); })
      .then(function () { return script('lib/pmtiles.js'); }).then(function () { return script('lib/maplibre-gl.js'); })
      .then(function () { root.maplibregl.addProtocol('jp', tile); }).catch(function (e) { loading = null; throw e; });
    return loading;
  }
  // o: {dark, center: [lng, lat], zoom, onGround: tap beside the pins}
  function open(el, o) {
    if (map) return Promise.resolve(map);
    return libs().then(function () {
      if (map) return map;
      el.lang = 'ja';                              // Japanese shapes for the kanji, not Chinese ones
      try {
        map = new root.maplibregl.Map({ container: el, style: style(o.dark), center: o.center, zoom: o.zoom || 12, minZoom: 3, maxZoom: 18.5, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, fadeDuration: 100 });
      } catch (e) { map = null; throw friendly('This phone cannot show the map.'); }
      map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
      map.on('click', function (e) { if (!e.originalEvent.target.closest('.pin') && o.onGround) o.onGround(); });
      map.on('error', function () { /* a street piece that could not be read: the pins still work */ });
      check(); loadIndex().catch(function () { /* offline */ });
      return map;
    });
  }
  function refresh() {                             // read the street pieces again: a city was downloaded, or the internet is back
    missing = false;
    if (!map || !map.getSource || !map.isStyleLoaded()) return;
    ['base', 'city'].forEach(function (s) { var x = map.getSource(s); if (x && x.setTiles) x.setTiles(['jp://' + s + '/{z}/{x}/{y}?' + Date.now()]); });
  }
  root.addEventListener('online', function () { loadIndex().catch(function () { /* later */ }); if (missing) refresh(); });
  function theme(dark) { if (map) map.setStyle(style(dark), { diff: false }); }
  // list: [{id, lng, lat, el: () => element}]
  function setPins(list) {
    if (!map) return;
    var now = {};
    list.forEach(function (p) {
      var k = p.id + '|' + p.key, old = pins[k]; now[k] = 1;
      if (old) { old.setLngLat([p.lng, p.lat]); return; }
      pins[k] = new root.maplibregl.Marker({ element: p.el(), anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(map);
    });
    Object.keys(pins).forEach(function (k) { if (!now[k]) { pins[k].remove(); delete pins[k]; } });
  }
  function setMe(p) {
    if (!map) return;
    if (!p) { if (me) me.remove(); me = null; return; }
    if (!me) { var d = document.createElement('div'); d.className = 'medot'; me = new root.maplibregl.Marker({ element: d }).setLngLat([p.lng, p.lat]).addTo(map); }
    me.setLngLat([p.lng, p.lat]);
  }
  // pts: [[lng, lat]…]. One point: close to it; several: all of them in view
  function show(pts, o) {
    if (!map || !pts.length) return;
    o = o || {};
    if (pts.length === 1) { map[o.slow ? 'easeTo' : 'jumpTo']({ center: pts[0], zoom: o.zoom || 15, offset: o.offset || [0, 0] }); return; }
    var b = new root.maplibregl.LngLatBounds(); pts.forEach(function (p) { b.extend(p); });
    map.fitBounds(b, { padding: { top: 130, bottom: 100, left: 40, right: 40 }, maxZoom: o.maxZoom || 15, animate: !!o.slow });
  }
  root.JPMap = { AREAS: AREAS, areaAt: areaAt, areaNamed: areaNamed, state: state, sizeOf: sizeOf, download: download, stop: stop, remove: remove, check: check, loadIndex: loadIndex,
    open: open, setPins: setPins, setMe: setMe, show: show, theme: theme, refresh: refresh, resize: function () { if (map) map.resize(); }, isOpen: function () { return !!map; }, isMissing: function () { return missing; }, notOnline: function () { return absent; },
    on: function (f) { listeners.push(f); }, map: function () { return map; } };
})(window);

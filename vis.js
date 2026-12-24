// Vis: finds the best upcoming fishing times near you, and the lowest tides for picking mussels.
// Runs only when the Vis tile is opened, so it never slows down the rest of the app.
// Forecasts come from Open-Meteo (free, no account): tides and swell from the marine API,
// wind, pressure, rain and sunrise/sunset from the weather API.
(function () {
  // Coastal points along the South African coast: [name, latitude, longitude].
  // Used to name where you are and to ask the marine forecast for a point at sea, not inland.
  var SPOTS = [
    ['Port Nolloth', -29.25, 16.87], ['Kleinsee', -29.68, 17.08], ['Hondeklip Bay', -30.32, 17.27],
    ['Strandfontein', -31.75, 18.23], ['Doringbaai', -31.82, 18.23], ['Lamberts Bay', -32.09, 18.30],
    ['Elands Bay', -32.31, 18.34], ['Velddrif', -32.78, 18.16], ['St Helena Bay', -32.76, 18.03],
    ['Paternoster', -32.81, 17.89], ['Saldanha', -33.01, 17.94], ['Langebaan', -33.09, 18.03],
    ['Yzerfontein', -33.34, 18.16], ['Melkbosstrand', -33.73, 18.44], ['Bloubergstrand', -33.80, 18.46],
    ['Cape Town', -33.91, 18.42], ['Hout Bay', -34.05, 18.35], ['Kommetjie', -34.14, 18.32],
    ['Scarborough', -34.20, 18.37], ['Cape Point', -34.36, 18.47], ['Simons Town', -34.19, 18.43],
    ['Kalk Bay', -34.13, 18.45], ['Muizenberg', -34.11, 18.47], ['Strand', -34.12, 18.82],
    ["Gordon's Bay", -34.16, 18.86], ['Rooi-Els', -34.30, 18.82], ['Pringle Bay', -34.35, 18.83],
    ["Betty's Bay", -34.37, 18.92], ['Kleinmond', -34.34, 19.03], ['Hawston', -34.39, 19.13],
    ['Vermont', -34.41, 19.16], ['Sandbaai', -34.42, 19.19], ['Hermanus', -34.42, 19.24],
    ['De Kelders', -34.55, 19.37], ['Gansbaai', -34.58, 19.35], ['Pearly Beach', -34.66, 19.50],
    ['Cape Agulhas', -34.83, 20.01], ['Struisbaai', -34.80, 20.05], ['Arniston', -34.67, 20.23],
    ['Witsand', -34.40, 20.83], ['Still Bay', -34.37, 21.42], ['Gouritz', -34.35, 21.89],
    ['Vleesbaai', -34.28, 21.92], ['Mossel Bay', -34.18, 22.15], ['Groot Brak', -34.05, 22.24],
    ['Herolds Bay', -34.05, 22.39], ['Wilderness', -33.99, 22.58], ['Sedgefield', -34.02, 22.80],
    ['Buffels Bay', -34.08, 22.97], ['Knysna', -34.04, 23.05], ['Plettenberg Bay', -34.05, 23.37],
    ['Keurboomstrand', -34.00, 23.45], ["Nature's Valley", -33.98, 23.56], ['Storms River', -34.02, 23.90],
    ['Oyster Bay', -34.17, 24.66], ['Cape St Francis', -34.20, 24.83], ['Jeffreys Bay', -34.05, 24.92],
    ['Gamtoos Mouth', -33.97, 25.04], ['Gqeberha', -33.96, 25.62], ['Cannon Rocks', -33.75, 26.55],
    ['Kenton-on-Sea', -33.68, 26.67], ['Port Alfred', -33.60, 26.90], ['Hamburg', -33.29, 27.50],
    ["Kidd's Beach", -33.15, 27.70], ['East London', -33.02, 27.91], ['Morgan Bay', -32.71, 28.34],
    ['Kei Mouth', -32.68, 28.38], ['Mbashe', -32.24, 28.90], ['Coffee Bay', -31.98, 29.15],
    ['Hluleka', -31.82, 29.31], ["Port St Johns", -31.63, 29.54], ['Port Edward', -31.05, 30.23],
    ['Southbroom', -30.92, 30.33], ['Margate', -30.86, 30.37], ['Port Shepstone', -30.74, 30.45],
    ['Hibberdene', -30.58, 30.57], ['Pennington', -30.38, 30.69], ['Scottburgh', -30.29, 30.75],
    ['Umkomaas', -30.20, 30.80], ['Amanzimtoti', -30.05, 30.89], ['Bluff', -29.93, 31.03],
    ['Durban', -29.86, 31.03], ['Umhlanga', -29.73, 31.09], ['Ballito', -29.54, 31.21],
    ['Tugela Mouth', -29.22, 31.50], ['Mtunzini', -28.95, 31.76], ['Richards Bay', -28.80, 32.09],
    ['St Lucia', -28.37, 32.42], ['Sodwana Bay', -27.54, 32.68], ['Kosi Bay', -26.90, 32.87]
  ];

  var H = 3600 * 1000;
  var DAYS = 4;

  function km(lat1, lon1, lat2, lon2) {
    var r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function nearest(lat, lon) {
    var best = null;
    SPOTS.forEach(function (s) {
      var d = km(lat, lon, s[1], s[2]);
      if (!best || d < best.km) best = { name: s[0], lat: s[1], lon: s[2], km: d };
    });
    return best;
  }
  function getJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function fetchForecast(lat, lon) {
    var q = 'latitude=' + lat + '&longitude=' + lon + '&timezone=auto&forecast_days=' + DAYS;
    return Promise.all([
      getJSON('https://api.open-meteo.com/v1/forecast?' + q +
        '&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,pressure_msl,precipitation_probability,cloud_cover' +
        '&daily=sunrise,sunset&wind_speed_unit=kmh'),
      getJSON('https://marine-api.open-meteo.com/v1/marine?' + q +
        '&hourly=sea_level_height_msl,wave_height,swell_wave_height,sea_surface_temperature&cell_selection=sea')
    ]).then(function (res) { return { wx: res[0], sea: res[1] }; });
  }

  // ---------- Analysis ----------
  // Open-Meteo gives local times like "2026-12-21T05:00" (no offset). The phone is in the same
  // time zone as the coast it is near, so reading them as local time is right.
  function t(s) { return new Date(s).getTime(); }

  // High and low tides from the hourly sea level, refined to the minute with a parabola.
  function tideTurns(times, lvl) {
    var out = [];
    for (var i = 1; i < lvl.length - 1; i++) {
      var a = lvl[i - 1], b = lvl[i], c = lvl[i + 1];
      if (a == null || b == null || c == null) continue;
      var hi = b > a && b >= c, lo = b < a && b <= c;
      if (!hi && !lo) continue;
      var den = a - 2 * b + c, off = den ? 0.5 * (a - c) / den : 0;
      out.push({ at: t(times[i]) + off * H, high: hi, h: b - 0.25 * (a - c) * off });
    }
    return out;
  }

  // Moon age in days (0 = new moon, ~14.8 = full moon).
  function moonAge(ms) {
    var syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
    var age = ((ms - ref) / 86400000) % syn;
    return age < 0 ? age + syn : age;
  }
  function moonInfo(ms) {
    var a = moonAge(ms);
    if (a < 2 || a > 27.5) return { name: 'New moon', strong: true };
    if (Math.abs(a - 14.77) < 2) return { name: 'Full moon', strong: true };
    if (a < 14.77) return { name: 'Waxing moon', strong: false };
    return { name: 'Waning moon', strong: false };
  }
  var COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function compass(deg) { return COMPASS[Math.round(((deg % 360) + 360) % 360 / 45) % 8]; }

  function analyse(data) {
    var wx = data.wx.hourly, sea = data.sea.hourly;
    var times = wx.time, n = times.length;
    var seaIdx = {};
    sea.time.forEach(function (s, i) { seaIdx[s] = i; });
    var lvl = times.map(function (s) { var i = seaIdx[s]; return i == null ? null : sea.sea_level_height_msl[i]; });
    var haveTide = lvl.some(function (v) { return v != null; });
    var turns = haveTide ? tideTurns(times, lvl) : [];
    var maxRate = 0;
    for (var i = 1; i < n; i++) if (lvl[i] != null && lvl[i - 1] != null) maxRate = Math.max(maxRate, Math.abs(lvl[i] - lvl[i - 1]));
    var suns = [];
    data.wx.daily.sunrise.forEach(function (s, i) { suns.push({ rise: t(s), set: t(data.wx.daily.sunset[i]) }); });

    function seaVal(key, i) { var j = seaIdx[times[i]]; return j == null ? null : sea[key][j]; }

    var hours = [];
    for (i = 0; i < n; i++) {
      var at = t(times[i]), score = 30, why = [], unsafe = false;

      // Tide: moving water is good, the push of a rising tide towards high is best.
      if (haveTide && lvl[i] != null) {
        var prev = lvl[i - 1] != null ? lvl[i - 1] : lvl[i], next = lvl[i + 1] != null ? lvl[i + 1] : lvl[i];
        var rate = maxRate ? Math.abs(next - prev) / 2 / maxRate : 0;
        var rising = next > prev;
        score += Math.round(12 * Math.min(rate, 1));
        var near = null;
        turns.forEach(function (tt) { if (!near || Math.abs(tt.at - at) < Math.abs(near.at - at)) near = tt; });
        if (near && near.high && Math.abs(near.at - at) <= 2 * H) { score += 14; why.push('Around high tide ' + hm(near.at)); }
        else if (rising) { score += 10; why.push('Incoming tide'); }
        else if (near && !near.high && Math.abs(near.at - at) <= 1 * H) { score -= 6; why.push('Slack low tide'); }
        else why.push('Outgoing tide');
      }

      // Light: fish feed most at dawn and dusk.
      var sun = suns.filter(function (s) { return new Date(s.rise).toDateString() === new Date(at).toDateString(); })[0];
      if (sun) {
        if (Math.abs(at - sun.rise) <= 1.5 * H) { score += 18; why.push('Dawn'); }
        else if (Math.abs(at - sun.set) <= 1.5 * H) { score += 18; why.push('Dusk'); }
        else if (at < sun.rise || at > sun.set) { score += 4; why.push('Night'); }
      }

      // Wind: light is best, strong is unpleasant, very strong is unsafe.
      var w = wx.wind_speed_10m[i], g = wx.wind_gusts_10m[i], dir = compass(wx.wind_direction_10m[i]);
      if (w != null) {
        if (w < 15) { score += 12; why.push('Light ' + dir + ' wind ' + Math.round(w) + ' km/h'); }
        else if (w < 25) { score += 5; why.push(dir + ' wind ' + Math.round(w) + ' km/h'); }
        else if (w < 35) { score -= 8; why.push('Windy ' + dir + ' ' + Math.round(w) + ' km/h'); }
        else { score -= 30; unsafe = true; why.push('Strong ' + dir + ' wind ' + Math.round(w) + ' km/h'); }
        if (g != null && g >= 55) { score -= 15; unsafe = true; why.push('Gusts ' + Math.round(g) + ' km/h'); }
      }

      // Swell.
      var wave = seaVal('wave_height', i);
      if (wave != null) {
        if (wave < 1.5) { score += 8; why.push('Calm sea ' + wave.toFixed(1) + ' m'); }
        else if (wave < 2.5) { score += 3; why.push('Swell ' + wave.toFixed(1) + ' m'); }
        else if (wave < 3.5) { score -= 8; why.push('Big swell ' + wave.toFixed(1) + ' m'); }
        else { score -= 30; unsafe = true; why.push('Dangerous swell ' + wave.toFixed(1) + ' m'); }
      }

      // Pressure: a falling barometer before a front often switches fish on.
      var p0 = wx.pressure_msl[Math.max(0, i - 3)], p1 = wx.pressure_msl[i];
      if (p0 != null && p1 != null) {
        var dp = p1 - p0;
        if (dp <= -1) { score += 8; why.push('Pressure dropping'); }
        else if (dp >= 1.5) { score -= 4; why.push('Pressure rising'); }
      }

      // Rain.
      var rain = wx.precipitation_probability[i];
      if (rain != null && rain >= 70) { score -= 5; why.push('Rain likely'); }

      // Moon: new and full moon bring the strongest tides.
      var moon = moonInfo(at);
      if (moon.strong) { score += 6; why.push(moon.name + ', strong tides'); }

      hours.push({ at: at, score: Math.max(0, Math.min(100, score)), why: why, unsafe: unsafe });
    }

    // Best windows: 2-hour blocks from now on, not overlapping, never unsafe.
    var now = Date.now() - H / 2, cands = [];
    for (i = 0; i < n - 1; i++) {
      if (hours[i].at < now) continue;
      if (hours[i].unsafe || hours[i + 1].unsafe) continue;
      cands.push({ i: i, avg: (hours[i].score + hours[i + 1].score) / 2 });
    }
    cands.sort(function (a, b) { return b.avg - a.avg; });
    var picks = [];
    cands.forEach(function (c) {
      if (picks.length >= 4) return;
      if (picks.some(function (p) { return Math.abs(p.i - c.i) < 4; })) return;
      picks.push(c);
    });
    picks.sort(function (a, b) { return a.i - b.i; });
    var windows = picks.map(function (p) {
      var a = hours[p.i], b = hours[p.i + 1], top = a.score >= b.score ? a : b;
      return { from: a.at, to: b.at + H, score: Math.round(p.avg), why: top.why };
    });

    return {
      hours: hours, windows: windows, haveTide: haveTide,
      turns: turns.filter(function (tt) { return tt.at > now; }),
      water: seaVal('sea_surface_temperature', Math.max(0, hours.findIndex(function (h) { return h.at >= now; })))
    };
  }

  // ---------- Mussels: the lowest daylight tides of the next two weeks ----------
  var PICK_DAYS = 14;
  var PICK_H = 1.5;             // hours either side of low tide
  var ROUGH_M = 2.5;            // stricter than fishing (3.5 m), because you stand on the rocks
  // Speeds of the main tides, in degrees per hour (M2, S2, N2, K2, K1, O1, P1, Q1, L2, NU2, MU2, M4).
  var TIDES = [28.9841042, 30, 28.4397295, 30.0821373, 15.0410686, 13.9430356, 14.9589314,
    13.3986609, 29.5284789, 28.5125831, 27.9682084, 57.9682084];

  // The sea forecast stops after about 9 days, but tides follow the moon and sun. So the tide
  // pattern of the past 3 months is worked out here (least squares) and carried forward.
  // Returns { mean, at(i) } for hour i of the list, or null if there is too little history.
  function fitTide(lvl) {
    var n = 1 + 2 * TIDES.length, mid = lvl.length / 2, used = 0, A = [], i, j, k;
    for (i = 0; i < n; i++) { A.push([]); for (j = 0; j <= n; j++) A[i].push(0); }
    function row(h) {
      var out = [1];
      TIDES.forEach(function (sp) { var a = sp * (h - mid) * Math.PI / 180; out.push(Math.cos(a), Math.sin(a)); });
      return out;
    }
    lvl.forEach(function (v, h) {
      if (v == null) return;
      used++;
      var b = row(h);
      for (i = 0; i < n; i++) { for (j = 0; j < n; j++) A[i][j] += b[i] * b[j]; A[i][n] += b[i] * v; }
    });
    if (used < 60 * 24) return null;
    for (i = 0; i < n; i++) {
      var p = i;
      for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      var swap = A[i]; A[i] = A[p]; A[p] = swap;
      if (Math.abs(A[i][i]) < 1e-9) return null;
      for (j = 0; j < n; j++) {
        if (j === i) continue;
        var f = A[j][i] / A[i][i];
        for (k = i; k <= n; k++) A[j][k] -= f * A[i][k];
      }
    }
    var c = A.map(function (r, x) { return r[n] / r[x]; });
    return { mean: c[0], at: function (h) { return row(h).reduce(function (sum, b, x) { return sum + b * c[x]; }, 0); } };
  }

  // Gets the sea and weather, and keeps only what the page needs (from today on), so it saves small.
  function fetchMussels(lat, lon) {
    var q = 'latitude=' + lat + '&longitude=' + lon + '&timezone=auto&forecast_days=16';
    return Promise.all([
      getJSON('https://api.open-meteo.com/v1/forecast?' + q + '&hourly=wind_speed_10m,wind_gusts_10m&daily=sunrise,sunset&wind_speed_unit=kmh'),
      getJSON('https://marine-api.open-meteo.com/v1/marine?' + q + '&past_days=92&hourly=sea_level_height_msl,wave_height&cell_selection=sea')
    ]).then(function (res) {
      var wx = res[0], sea = res[1].hourly, raw = sea.sea_level_height_msl, fit = fitTide(raw);
      var start = Math.max(0, sea.time.indexOf(wx.hourly.time[0])), last = -1, sum = 0, cnt = 0;
      raw.forEach(function (v, i) { if (v != null) { last = i; sum += v; cnt++; } });
      var mean = fit ? fit.mean : cnt ? sum / cnt : 0;
      function round(v) { return v == null ? null : Math.round(v * 1000) / 1000; }
      return {
        times: sea.time.slice(start),
        // Heights from the average sea level at this spot over the past 3 months.
        lvl: raw.slice(start).map(function (v, i) {
          if (v == null && fit && i + start > last) v = fit.at(i + start);
          return v == null ? null : round(v - mean);
        }),
        wave: sea.wave_height.slice(start),
        wind: wx.hourly.wind_speed_10m, gust: wx.hourly.wind_gusts_10m, windTimes: wx.hourly.time,
        rise: wx.daily.sunrise, set: wx.daily.sunset,
        known: last < start ? null : sea.time[last]
      };
    });
  }

  function analyseMussels(d) {
    var ms = d.times.map(t), now = Date.now(), known = d.known ? t(d.known) : 0;
    // Smooth curve through the hourly heights.
    function level(at) {
      var x = (at - ms[0]) / H, i = Math.floor(x), f = x - i;
      var b = d.lvl[i], c = d.lvl[i + 1];
      if (b == null || c == null) return b == null ? null : b;
      var a = d.lvl[i - 1] != null ? d.lvl[i - 1] : b, e = d.lvl[i + 2] != null ? d.lvl[i + 2] : c;
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a)));
    }
    // Worst value in the picking window. null when the forecast doesn't cover all of it.
    function worst(times, vals, from, to) {
      var out = null, gap = false;
      times.forEach(function (at, i) {
        if (at < from - H / 2 || at > to + H / 2) return;
        if (vals[i] == null) gap = true; else out = Math.max(out == null ? 0 : out, vals[i]);
      });
      return gap ? null : out;
    }
    var windMs = d.windTimes.map(t), lows = [];
    tideTurns(d.times, d.lvl).forEach(function (tt) {
      if (tt.high || tt.at > now + PICK_DAYS * 24 * H) return;
      // Shellfish may only be collected between sunrise and sunset.
      var day = -1;
      d.rise.forEach(function (s, i) { if (tt.at >= t(s) && tt.at <= t(d.set[i])) day = i; });
      if (day < 0) return;
      var from = Math.max(tt.at - PICK_H * H, t(d.rise[day])), to = Math.min(tt.at + PICK_H * H, t(d.set[day]));
      if (to < now) return;
      var wave = worst(ms, d.wave, from, to), wind = worst(windMs, d.wind, from, to), gust = worst(windMs, d.gust, from, to);
      lows.push({
        at: tt.at, h: tt.h, from: from, to: to, wave: wave, wind: wind, gust: gust,
        guess: to > known,
        unsafe: (wave != null && wave >= ROUGH_M) || (wind != null && wind >= 35) || (gust != null && gust >= 55)
      });
    });
    var best = lows.slice().sort(function (a, b) { return a.h - b.h; }).slice(0, 4);

    // Every hour from today, for the hour-by-hour strip: the lower the tide, the better (0 to 1).
    var end = new Date(); end.setHours(0, 0, 0, 0); end.setDate(end.getDate() + PICK_DAYS);
    var windAt = {}, hours = [];
    d.windTimes.forEach(function (s, i) { windAt[s] = i; });
    d.times.forEach(function (s, i) {
      if (ms[i] >= end.getTime()) return;
      var mid = ms[i] + H / 2, w = windAt[s];
      hours.push({
        at: ms[i], h: level(mid), noSwell: d.wave[i] == null,
        day: d.rise.some(function (r, k) { return mid >= t(r) && mid <= t(d.set[k]); }),
        unsafe: d.wave[i] >= ROUGH_M || (w != null && (d.wind[w] >= 35 || d.gust[w] >= 55))
      });
    });
    var deep = Math.min.apply(null, hours.map(function (o) { return o.day && o.h != null ? o.h : 0; }));
    hours.forEach(function (o) { o.good = o.h != null && o.h < 0 && deep < 0 ? o.h / deep : 0; });
    return { lows: lows, best: best, level: level, known: known, hours: hours };
  }

  // ---------- Display ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dayName(ms) {
    var d = new Date(ms), today = new Date(); today.setHours(0, 0, 0, 0);
    var diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - today.getTime()) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()];
  }
  function rating(s) { return s >= 75 ? 'Great' : s >= 60 ? 'Good' : s >= 45 ? 'Fair' : 'Poor'; }

  function render(app, esc, res, place) {
    var html = '';
    html += '<div class="stats">Forecast for the coast at <b>' + esc(place.name) + '</b>' +
      (place.manual ? ' (picked by you)' : place.km > 3 ? ', ' + Math.round(place.km) + ' km from you' : '') +
      (res.water != null ? ' · water ' + Math.round(res.water) + '°C' : '') + '</div>';

    if (!res.windows.length) {
      html += '<div class="card panel c-stuff"><h2>No good times coming up</h2><p>Wind or swell looks unsafe for the next few days. Check again later.</p></div>';
    }
    res.windows.forEach(function (w, k) {
      html += '<div class="card panel vis-win ' + (k % 2 ? 'c-stuff' : 'c-meals') + '">' +
        '<div class="vis-when"><span>' + dayName(w.from) + ' ' + hm(w.from) + '–' + hm(w.to) + '</span>' +
        '<span class="vis-rate r-' + rating(w.score).toLowerCase() + '">' + rating(w.score) + '</span></div>' +
        '<div class="vis-why">' + w.why.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>';
    });

    // Hour-by-hour strip per day: darker means better.
    var byDay = {};
    res.hours.forEach(function (h) {
      var k = new Date(h.at).toDateString();
      (byDay[k] = byDay[k] || []).push(h);
    });
    html += '<div class="count">Hour by hour</div><div class="card panel c-meals vis-strips">';
    Object.keys(byDay).forEach(function (k) {
      var hs = byDay[k];
      html += '<div class="vis-day"><span class="vis-dname">' + dayName(hs[0].at).slice(0, 3) + '</span><span class="vis-strip">' +
        hs.map(function (h) {
          var past = h.at + H < Date.now();
          // Unsafe hours are one even red, whatever their score, so a dark red never looks "better".
          if (h.unsafe && !past) return '<i class="bad"></i>';
          return '<i style="opacity:' + (past ? 0.08 : (0.12 + 0.88 * h.score / 100).toFixed(2)) + '"></i>';
        }).join('') + '</span></div>';
    });
    html += '<div class="vis-day vis-axis"><span class="vis-dname"></span><span><b>00</b><b>06</b><b>12</b><b>18</b><b>24</b></span></div>' +
      '<div class="vis-key"><span><i class="k-good"></i>Darker = better fishing</span>' +
      '<span><i class="k-bad"></i>Unsafe: strong wind or big swell</span></div></div>';

    if (res.haveTide && res.turns.length) {
      html += '<div class="count">Tide times</div><div class="card panel c-stuff vis-tides">' +
        res.turns.slice(0, 10).map(function (tt) {
          return '<div><span>' + dayName(tt.at) + '</span><span>' + (tt.high ? 'High' : 'Low') + '</span><b>' + hm(tt.at) + '</b></div>';
        }).join('') + '</div>';
    } else {
      html += '<p class="vis-note">No tide data for this spot, so the scores use weather, light and moon only.</p>';
    }
    html += '<p class="vis-note">Tide times are computer estimates and can be a little off, so check a tide table before a big trip. Scores add up tide, dawn and dusk, wind, swell, pressure, rain and moon. Red hours have wind of 35 km/h or more, gusts of 55 km/h or more, or swell of 3.5 m or more, and are never suggested. Forecast from Open-Meteo.</p>';
    app.innerHTML = html;
  }

  var DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dateName(ms) { var d = new Date(ms); return DAY3[d.getDay()] + ' ' + d.getDate() + ' ' + MON3[d.getMonth()]; }
  function metres(v) { var s = Math.abs(v).toFixed(1); return (v < 0 && s !== '0.0' ? '−' : '') + s + ' m'; }

  // Tide curve around one low tide, with the picking window shaded. All cards share one height
  // scale (lo to hi), so a deeper dip really is a lower tide.
  var CW = 320, CH = 118, CTOP = 8, CBOT = 98, SPAN = 4 * H;
  function curveX(low, at) { return (at - low.at + SPAN) / (2 * SPAN) * CW; }
  function curve(low, k, level, lo, hi) {
    function y(v) { return CTOP + (hi - v) / (hi - lo) * (CBOT - CTOP); }
    function path(a, b) {
      var p = [];
      for (var at = a; at < b; at += H / 6) p.push(at);
      p.push(b);
      return p.map(function (at) { var v = level(at); return v == null ? null : curveX(low, at).toFixed(1) + ' ' + y(v).toFixed(1); })
        .filter(Boolean).join('L');
    }
    var x0 = curveX(low, low.from), x1 = curveX(low, low.to), mid = CW / 2;
    // Near sunrise or sunset the window is cut short, so skip a time that would sit on top of another.
    function time(x, at) { return x !== mid && Math.abs(x - mid) < 34 ? '' : '<text x="' + x.toFixed(1) + '" y="113" text-anchor="middle">' + hm(at) + '</text>'; }
    return '<svg class="mus-curve" data-k="' + k + '" viewBox="0 0 ' + CW + ' ' + CH + '" role="img" aria-label="Tide height around ' + hm(low.at) + '">' +
      '<rect class="m-win" x="' + x0.toFixed(1) + '" y="' + CTOP + '" width="' + (x1 - x0).toFixed(1) + '" height="' + (CBOT - CTOP) + '"/>' +
      '<line class="m-avg" x1="0" x2="' + CW + '" y1="' + y(0).toFixed(1) + '" y2="' + y(0).toFixed(1) + '"/>' +
      '<text x="' + (CW / 2) + '" y="' + (y(0) - 4).toFixed(1) + '" text-anchor="middle">average sea level</text>' +
      '<path class="m-line" d="M' + path(low.at - SPAN, low.at + SPAN) + '"/>' +
      '<circle class="m-dot" cx="' + (CW / 2) + '" cy="' + y(low.h).toFixed(1) + '" r="4.5"/>' +
      '<line class="m-cross" y1="' + CTOP + '" y2="' + CBOT + '" x1="0" x2="0" visibility="hidden"/>' +
      time(x0, low.from) + time(mid, low.at) + time(x1, low.to) + '</svg>';
  }

  // Hour-by-hour strip per day, like the fishing one: darker means a lower tide.
  function musselStrips(hours) {
    var html = '<div class="count">Hour by hour</div><div class="card panel c-meals vis-strips mus-strips">', day = '', told = false;
    hours.forEach(function (o, i) {
      var k = new Date(o.at).toDateString();
      if (k !== day) {
        if (day) html += '</span></div>';
        // Swell is only forecast for about 9 days, so say where that stops.
        if (!told && hours.slice(i, i + 24).some(function (x) { return x.day && x.noSwell; })) {
          told = true;
          html += '<div class="mus-gap">No swell forecast yet from here</div>';
        }
        html += '<div class="vis-day"><span class="vis-dname">' + DAY3[new Date(o.at).getDay()] + ' ' + new Date(o.at).getDate() + '</span><span class="vis-strip">';
        day = k;
      }
      var past = o.at + H < Date.now();
      if (!o.day) html += '<i class="night"></i>';
      else if (o.unsafe && !past) html += '<i class="bad"></i>';
      else html += '<i style="opacity:' + (past ? 0.08 : (0.1 + 0.9 * o.good).toFixed(2)) + '"></i>';
    });
    return html + '</span></div>' +
      '<div class="vis-day vis-axis"><span class="vis-dname"></span><span><b>00</b><b>06</b><b>12</b><b>18</b><b>24</b></span></div>' +
      '<div class="vis-key"><span><i class="k-good"></i>Darker = lower tide, better picking</span>' +
      '<span><i class="k-bad"></i>Unsafe: strong wind or big swell</span>' +
      '<span><i class="k-night"></i>Night: no picking allowed</span></div></div>';
  }

  function renderMussels(app, esc, res, place) {
    var html = '<div class="stats">Lowest daylight tides at <b>' + esc(place.name) + '</b>' +
      (place.manual ? ' (picked by you)' : place.km > 3 ? ', ' + Math.round(place.km) + ' km from you' : '') + ', next 2 weeks</div>';
    html += '<div class="card panel mus-warn"><b>Check for red tide before you eat any</b>' +
      '<p>This page only knows the tides. It can\'t tell whether mussels are safe to eat. Poisonous ones look normal, and cooking doesn\'t make them safe. ' +
      'Look for warnings from the <a href="https://www.dffe.gov.za" target="_blank" rel="noopener">fisheries department</a> or call <a href="tel:+27861112468">086 111 2468</a>.</p></div>';

    if (!res.lows.length) {
      app.innerHTML = html + '<div class="card panel c-stuff"><h2>No tide data for this spot</h2><p>Try a spot nearby.</p></div>';
      return;
    }
    var lo = 0, hi = 0;
    res.best.forEach(function (b) {
      for (var at = b.at - SPAN; at <= b.at + SPAN; at += H / 2) { var v = res.level(at); if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    });
    lo -= 0.1; hi += 0.1;

    html += '<div class="count">Lowest first</div>';
    res.best.forEach(function (b, k) {
      var chips = [];
      if (b.wave == null) chips.push(['Swell not known yet']);
      else chips.push([(b.wave >= ROUGH_M ? 'Too rough, swell ' : b.wave >= 1.5 ? 'Swell ' : 'Calmer sea ') + b.wave.toFixed(1) + ' m', b.wave >= ROUGH_M]);
      if (b.wind != null) chips.push([(b.wind >= 35 ? 'Unsafe wind ' : 'Wind ') + Math.round(b.wind) + ' km/h', b.wind >= 35]);
      if (b.gust != null && b.gust >= 55) chips.push(['Unsafe gusts ' + Math.round(b.gust) + ' km/h', true]);
      if (b.guess) chips.push(['Tide worked out ahead']);
      html += '<div class="card panel vis-win ' + (k % 2 ? 'c-stuff' : 'c-meals') + '">' +
        '<div class="vis-when"><span>' + dateName(b.at) + '</span><span class="mus-h">' + metres(b.h) + '</span></div>' +
        '<div class="mus-sub">Low tide <b>' + hm(b.at) + '</b> · pick <b>' + hm(b.from) + '–' + hm(b.to) + '</b></div>' +
        curve(b, k, res.level, lo, hi) +
        '<div class="mus-read" data-read="' + k + '">' + readout(b, res) + '</div>' +
        '<div class="vis-why">' + chips.map(function (c) { return '<span' + (c[1] ? ' class="bad"' : '') + '>' + esc(c[0]) + '</span>'; }).join('') + '</div></div>';
    });

    html += musselStrips(res.hours);

    html += '<div class="count">All daylight low tides</div><div class="card panel c-stuff vis-tides mus-all">' +
      res.lows.map(function (l) {
        return '<div' + (res.best.indexOf(l) > -1 ? ' class="top"' : '') + '><span>' + dateName(l.at) + '</span><span>' + hm(l.at) + '</span>' +
          '<em>' + (l.unsafe ? 'Unsafe' : '') + '</em><b>' + metres(l.h) + '</b></div>';
      }).join('') + '</div>';

    html += '<p class="vis-note">Heights are measured from the average sea level, so −0.8 m means 0.8 m below average. Printed tide tables count from a lower point, so their numbers are different. ' +
      (res.lows.some(function (l) { return l.guess; }) ? 'The sea forecast runs until ' + dateName(res.known) + '. Later tides are worked out from the past 3 months: usually within about 15 minutes and 0.3 m, and with no swell forecast yet. ' : '') +
      'Check a tide table before you go.</p>' +
      '<p class="vis-note">Picking times are 1½ hours either side of low tide. Unsafe means swell of 2.5 m or more, wind of 35 km/h or more, or gusts of 55 km/h or more. Those limits are a guide only, so always watch the sea first.</p>' +
      '<p class="vis-note">Rules: you need a permit for molluscs, may take up to 30 mussels a day each, and may only collect between sunrise and sunset. Some areas are closed, so check the current rules. Forecast from Open-Meteo.</p>';
    app.innerHTML = html;

    // Slide a finger along a curve to read the height at any time.
    Array.prototype.forEach.call(app.querySelectorAll('.mus-curve'), function (svg) {
      var b = res.best[+svg.dataset.k], out = app.querySelector('[data-read="' + svg.dataset.k + '"]'), cross = svg.querySelector('.m-cross');
      function move(e) {
        var r = svg.getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        var at = Math.round((b.at - SPAN + f * 2 * SPAN) / (5 * 60000)) * 5 * 60000, v = res.level(at);
        if (v == null) return;
        var x = curveX(b, at);
        cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
        out.innerHTML = '<span>' + hm(at) + ' <b>' + metres(v) + '</b></span>';
      }
      function clear() { cross.setAttribute('visibility', 'hidden'); out.innerHTML = readout(b, res); }
      svg.addEventListener('pointerdown', move);
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerleave', clear);
      svg.addEventListener('pointercancel', clear);
    });
  }
  function readout(b, res) {
    return [['Start', b.from, res.level(b.from)], ['Lowest', b.at, b.h], ['End', b.to, res.level(b.to)]].map(function (p) {
      return '<span>' + p[0] + ' <b>' + (p[2] == null ? '–' : metres(p[2])) + '</b></span>';
    }).join('');
  }

  // What each side of the switch loads, saves and shows.
  var MODES = {
    fish: { cache: 'visCache', get: fetchForecast, show: function (app, esc, data, place) { render(app, esc, analyse(data), place); } },
    mussels: { cache: 'musselCache', get: fetchMussels, show: function (app, esc, data, place) { renderMussels(app, esc, analyseMussels(data), place); } }
  };
  var runs = 0;

  // The daylight low tides for the meal plan (Eet), at the spot picked in Vis or else where the phone is.
  // Shares its saved forecast with the Mussels page. Rejects with 'far', 'location' or 'forecast'.
  var COAST_KM = 80;
  window.HomeMussels = function (h) {
    var manual = h.load('visSpot', null), cache = h.load('musselCache', null);
    function result(data, place) {
      if (!manual && place.km > COAST_KM) throw 'far';
      return { lows: analyseMussels(data).lows, place: place };
    }
    function get(place) {
      if (!manual && place.km > COAST_KM) return Promise.reject('far');
      return fetchMussels(place.lat, place.lon).then(function (data) {
        h.save('musselCache', { at: Date.now(), data: data, place: place });
        return result(data, place);
      }).catch(function () { throw 'forecast'; });
    }
    var sameSpot = cache && (manual ? cache.place.manual && cache.place.name === manual.name : !cache.place.manual);
    if (sameSpot && Date.now() - cache.at < 3 * H) {
      return new Promise(function (resolve) { resolve(result(cache.data, cache.place)); });
    }
    if (manual) return get(manual);
    return new Promise(function (resolve, reject) {
      if (!('geolocation' in navigator)) { reject('location'); return; }
      navigator.geolocation.getCurrentPosition(function (pos) {
        resolve(nearest(pos.coords.latitude, pos.coords.longitude));
      }, function () { reject('location'); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
    }).then(get);
  };

  // Entry point, called by app.js when the Vis page opens.
  // A spot picked in the search box is remembered until "Use my location" is tapped.
  window.HomeVis = function (root, h) {
    // Only the newest run may draw, so a slow answer never lands on the other side of the switch.
    var run = ++runs, alive = function () { return root.dataset.view === 'vis' && run === runs; };
    var modeName = h.load('visMode', 'fish') === 'mussels' ? 'mussels' : 'fish', mode = MODES[modeName];
    var manual = h.load('visSpot', null);
    root.innerHTML =
      '<div class="vis-mode" id="visMode">' + [['fish', '🎣 Fish'], ['mussels', '🦪 Mussels']].map(function (m) {
        return '<button data-mode="' + m[0] + '" aria-pressed="' + (m[0] === modeName) + '">' + m[1] + '</button>';
      }).join('') + '</div>' +
      '<input class="search" id="visQ" aria-label="Search a beach or town" type="search" placeholder="Search a beach or town…" autocomplete="off">' +
      '<div class="tidelist" id="visFound"></div>' +
      '<div class="pills vis-recent" id="visRecent"></div>' +
      '<div id="visBody"></div>';
    var app = document.getElementById('visBody');
    document.getElementById('visMode').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mode]'); if (!b || b.dataset.mode === modeName) return;
      h.save('visMode', b.dataset.mode); window.HomeVis(root, h);
    });
    var q = document.getElementById('visQ'), found = document.getElementById('visFound');
    q.addEventListener('input', function () {
      var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.length) { found.innerHTML = ''; return; }
      var hits = SPOTS.filter(function (s) {
        var hay = s[0].toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) > -1; });
      }).slice(0, 8);
      found.innerHTML = hits.map(function (s, i) {
        return '<button class="card tidecard c-meals" data-i="' + SPOTS.indexOf(s) + '"><span class="tname">' + h.esc(s[0]) + '</span></button>';
      }).join('') || '<div class="empty small">No spot with that name.</div>';
    });
    // Recently picked spots (newest first) as quick buttons, with "My location" always first.
    var recent = h.load('visRecent', []).filter(function (n) { return SPOTS.some(function (s) { return s[0] === n; }); }).slice(0, 3);
    var recentEl = document.getElementById('visRecent');
    recentEl.innerHTML = '<button class="pill' + (manual ? '' : ' on') + '" aria-pressed="' + !manual + '" data-here="1">📍 Me</button>' +
      recent.map(function (n) {
        return '<button class="pill' + (manual && manual.name === n ? ' on' : '') + '" aria-pressed="' + !!(manual && manual.name === n) + '" data-name="' + h.esc(n) + '">' + h.esc(n) + '</button>';
      }).join('');
    function pick(name) {
      var s = SPOTS.filter(function (x) { return x[0] === name; })[0]; if (!s) return;
      h.save('visSpot', { name: s[0], lat: s[1], lon: s[2], km: 0, manual: true });
      h.save('visRecent', [s[0]].concat(recent.filter(function (n) { return n !== s[0]; })).slice(0, 3));
      window.HomeVis(root, h);
    }
    found.addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]'); if (b) pick(SPOTS[+b.dataset.i][0]);
    });
    recentEl.addEventListener('click', function (e) {
      var b = e.target.closest('.pill'); if (!b) return;
      if (b.dataset.here) { h.save('visSpot', null); window.HomeVis(root, h); }
      else pick(b.dataset.name);
    });

    var cache = h.load(mode.cache, null);
    var sameSpot = cache && (manual ? cache.place.manual && cache.place.name === manual.name : !cache.place.manual);
    if (sameSpot && Date.now() - cache.at < 3 * H) {
      try { mode.show(app, h.esc, cache.data, cache.place); } catch (e) { cache = null; }
    } else cache = null;

    function fail(msg) {
      if (!alive() || cache) return;
      app.innerHTML = '<div class="card panel c-stuff"><h2>Couldn\'t get the forecast</h2><p>' + msg + '</p><button class="btn" id="visRetry">Try again</button></div>';
      document.getElementById('visRetry').addEventListener('click', function () { window.HomeVis(root, h); });
    }
    function go(place) {
      if (!cache) app.innerHTML = '<div class="card panel c-stuff"><h2>Getting the forecast for ' + h.esc(place.name) + '…</h2></div>';
      mode.get(place.lat, place.lon).then(function (data) {
        h.save(mode.cache, { at: Date.now(), data: data, place: place });
        if (alive()) mode.show(app, h.esc, data, place);
      }).catch(function () { fail('No internet, or the forecast service is down. Try again in a moment.'); });
    }

    if (manual) return go(manual);
    if (!cache) app.innerHTML = '<div class="card panel c-stuff"><h2>Finding where you are…</h2><p>Allow location when your phone asks, or search for a spot above.</p></div>';
    if (!('geolocation' in navigator)) return fail('This phone or browser can\'t share your location. Search for a spot above.');
    navigator.geolocation.getCurrentPosition(function (pos) {
      var place = nearest(pos.coords.latitude, pos.coords.longitude);
      if (place.km > 600) return fail('You seem to be far from the South African coast. Search for a spot above.');
      go(place);
    }, function (err) {
      fail(err.code === 1
        ? 'Location is switched off for this app. Turn it on in your phone\'s Settings (Privacy › Location Services), or search for a spot above.'
        : 'Couldn\'t find your location right now. Search for a spot above.');
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
  };
})();

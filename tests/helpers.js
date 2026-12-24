// Opens the app at a page with saved data in place, a fixed date and a made-up forecast.
const { expect } = require('@playwright/test');

const NOW = '2026-12-23T18:00:00+02:00'; // a Wednesday evening
const pad = (n) => String(n).padStart(2, '0');

function forecast(url) {
  const past = +(url.searchParams.get('past_days') || 0), days = +url.searchParams.get('forecast_days');
  const time = [], sunrise = [], sunset = [], tide = [], flat = (v) => time.map(() => v);
  for (let d = -past; d < days; d++) {
    const day = new Date(Date.UTC(2026, 11, 23 + d)).toISOString().slice(0, 10);
    if (d >= 0) { sunrise.push(day + 'T05:30'); sunset.push(day + 'T19:55'); }
    for (let h = 0; h < 24; h++) {
      time.push(day + 'T' + pad(h) + ':00');
      tide.push(0.8 * Math.cos((d * 24 + h) * 2 * Math.PI / 12.42));
    }
  }
  return {
    hourly: {
      time, sea_level_height_msl: tide, wave_height: flat(1), swell_wave_height: flat(1), sea_surface_temperature: flat(17),
      wind_speed_10m: flat(10), wind_gusts_10m: flat(15), wind_direction_10m: flat(180), pressure_msl: flat(1015),
      precipitation_probability: flat(5), cloud_cover: flat(40)
    },
    daily: { sunrise, sunset }
  };
}

async function open(page, hash, saved) {
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  await page.route(/open-meteo\.com/, (route) => route.fulfill({ json: forecast(new URL(route.request().url())) }));
  await page.clock.install({ time: new Date(NOW) });
  await page.addInitScript((data) => {
    if (sessionStorage.seeded) return;
    sessionStorage.seeded = 1;
    Object.keys(data).forEach((k) => localStorage.setItem('remmers:' + k, JSON.stringify(data[k])));
  }, saved || {});
  await page.goto('index.html' + (hash || ''));
  await expect(page.locator('#app > *').first()).toBeVisible();
}
const stored = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem('remmers:' + k)), key);

const GROCERY = [
  { id: 'a', text: 'Milk', recipe: 'Other', done: false },
  { id: 'b', text: '2 eggs', recipe: 'Lemon Poppy Muffins', done: false },
  { id: 'c', text: 'Flour', recipe: 'Lemon Poppy Muffins', done: true }
];
const TODOS = { lists: [
  { id: 'todo', name: 'To Do', items: [{ id: 'q', text: 'Paint the gate', done: false }, { id: 'w', text: 'Water plants', done: true }] },
  { id: 'l2', name: 'Holiday', items: [] }
] };
const VIS = { visSpot: { name: 'Mossel Bay', lat: -34.18, lon: 22.15, km: 0, manual: true }, visRecent: ['Mossel Bay'] };
const HOLIDAY = { holiday: { from: '2026-12-23', until: '2027-01-03' }, musselIdeas: { on: true, no: {} } };

module.exports = { NOW, open, stored, GROCERY, TODOS, VIS, HOLIDAY };

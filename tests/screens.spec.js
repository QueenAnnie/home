// Every screen: opens without errors, has names for screen readers, and is easy to tap.
const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const { NOW, open, GROCERY, TODOS, VIS, HOLIDAY } = require('./helpers');

const plan = { days: { '2026-12-23': { recipe: 'mussels-white-wine' }, '2026-12-24': { text: 'Braai' } }, slots: {} };
const xmas = { days: { '2026-12-23': { recipe: 'roast-leg-of-lamb', extra: ['mustard-gammon', 'lamb-gravy', 'green-beans', 'coconut-rice'] } }, sat: { '2026-12-23': 'lunch' } };
const fast = { plan: 16, active: null, history: [{ start: Date.parse(NOW) - 9e7, end: Date.parse(NOW) - 3e7, goal: 16 }] };
const SCREENS = {
  home: ['', { grocery: GROCERY }],
  recipes: ['#/recipes'],
  'what can I make, ticking': ['#/make'],
  'what can I make, results': ['#/make', { makeHave: ['onion', 'vinegar', 'sugar', 'flour', 'egg', 'milk'] }],
  recipe: ['#/r/lemon-poppy-muffins', { notes: { 'lemon-poppy-muffins': 'Less sugar' } }],
  'recipe on mauve, ticked': ['#/r/kombucha', { 'ticks:kombucha': { '0.0': 1 } }],
  'two open recipes': ['#/r/roast-leg-of-lamb', { openRecipes: [{ id: 'roast-leg-of-lamb', y: 0, k: 1 }, { id: 'mustard-gammon', y: 0, k: 1 }] }],
  'grocery by meal': ['#/list', { grocery: GROCERY }],
  'grocery combined': ['#/list', { grocery: GROCERY, groceryCombined: true }],
  'to-do lists': ['#/todo', { todos: TODOS }],
  'to-do list': ['#/todo/todo', { todos: TODOS, todoShowDone: true }],
  fasting: ['#/fast', { fasting: fast }],
  'fasting, busy': ['#/fast', { fasting: { ...fast, active: { start: Date.parse(NOW) - 3e7, goal: 16 } } }],
  'work week': ['#/plan', { plan }],
  holiday: ['#/plan', { plan, ...HOLIDAY, ...VIS }],
  'meal with several dishes': ['#/plan', { plan: xmas }],
  'cook plan': ['#/cook/2026-12-23', { plan: xmas, 'cookTicks': { '2026-12-23': { 'mustard-gammon.0': 1 } } }],
  fishing: ['#/vis', VIS],
  mussels: ['#/vis', { ...VIS, visMode: 'mussels' }],
  settings: ['#/settings']
};
const POPUPS = {
  'timers': ['#/recipes', '#tOpen', { timers: [{ id: 't', name: 'Rice', secs: 600, end: Date.parse(NOW) + 5e5, left: null }] }],
  'add to list': ['#/r/lemon-poppy-muffins', '#addList'],
  'send to to-do': ['#/list', '[data-tolist=a]', { grocery: GROCERY, todos: TODOS }],
  'send to grocery': ['#/todo/todo', '[data-shop=q]', { todos: TODOS }],
  'pick a meal': ['#/plan', '.meal'],
  'add a dish': ['#/plan', '[data-adddish]', { plan }],
  'serve time': ['#/plan', '[data-cook]', { plan: xmas }],
  'put a saved plan on a day': ['#/plan', '[data-useplan]'],
  'save a cook plan': ['#/cook/2026-12-23', '#cookSave', { plan: xmas }]
};

async function check(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.clock.runFor(1000);
  // Contrast is left out on purpose: the app keeps its original, lighter colours.
  const axe = await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze();
  expect(axe.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target + ' ' + (n.any[0] ? n.any[0].message : '')).join('\n'))).toEqual([]);
  // Tap areas of at least 44 by 44. A tick box counts as its whole row, a box in a label as the label.
  const small = await page.evaluate(() => {
    const out = [];
    const root = document.querySelector('dialog[open]') || document;
    root.querySelectorAll('button, a[href], input, select, textarea').forEach((el) => {
      const box = (el.matches('.tick') && el.closest('li')) || (el.matches('[type=checkbox]') && el.closest('label')) || el;
      const r = box.getBoundingClientRect();
      if (!r.width || el.closest('p, .hint, .vis-note, .musfoot p')) return; // links inside a sentence are fine
      const after = getComputedStyle(box, '::after');
      const bigger = after.content !== 'none' && after.position === 'absolute'; // a tap area larger than the button looks
      const w = bigger ? parseFloat(after.width) : r.width, h = bigger ? parseFloat(after.height) : r.height;
      if (w < 43.5 || h < 43.5) out.push((el.id || el.className || el.textContent) + ' ' + Math.round(w) + 'x' + Math.round(h));
    });
    return out;
  });
  expect(small).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(page.problems).toEqual([]);
}

for (const name in SCREENS) test(name, async ({ page }) => {
  const [hash, saved] = SCREENS[name];
  await open(page, hash, saved);
  if (hash === '#/vis') await expect(page.locator('.vis-strips').first()).toBeVisible();
  await expect(page.locator('h1:visible')).toHaveCount(1);
  await check(page);
});
for (const name in POPUPS) test('pop-up: ' + name, async ({ page }) => {
  const [hash, button, saved] = POPUPS[name];
  await open(page, hash, saved);
  await page.locator(button).first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await check(page);
});

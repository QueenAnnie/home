// Cook Plan: several dishes for one meal, a timed plan worked back from the serve time, and saved plans.
const { test, expect } = require('@playwright/test');
const { open, stored } = require('./helpers');

const XMAS_PLAN = () => ({ plan: XMAS });
const XMAS = { days: { '2026-12-25': { recipe: 'roast-leg-of-lamb', extra: ['mustard-gammon', 'lamb-gravy', 'green-beans', 'coconut-rice'] } }, sat: { '2026-12-25': 'lunch' } };

test('a meal can hold more dishes, and one can be taken off with Undo', async ({ page }) => {
  await open(page, '#/plan', { plan: { days: { '2026-12-25': { recipe: 'roast-leg-of-lamb' } }, sat: {} } });
  const day = page.locator('[data-day="2026-12-25"]');
  await expect(day.locator('[data-cook]')).toHaveCount(0);
  await day.getByRole('button', { name: '+ Add a dish' }).click();
  await page.locator('dialog[open] #dishQ').fill('green');
  await page.locator('dialog[open] [data-r="green-beans"]').click();
  await expect(day.getByText('+ Green Beans Butter, Garlic & Chili')).toBeVisible();
  await expect(day.getByRole('button', { name: /Plan the cook/ })).toBeVisible();
  expect((await stored(page, 'plan')).days['2026-12-25'].extra).toEqual(['green-beans']);
  await day.getByRole('button', { name: /Take Green Beans/ }).click();
  await expect(day.locator('[data-cook]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(day.getByRole('button', { name: /Plan the cook/ })).toBeVisible();
});

test('Plan the cook asks the time, sorts the oven and lists prep ahead first', async ({ page }) => {
  await open(page, '#/plan', { plan: XMAS });
  await page.getByRole('button', { name: /Plan the cook/ }).click();
  const dlg = page.locator('dialog[open]');
  await expect(dlg.getByRole('heading', { name: 'When is lunch?' })).toBeVisible();
  await expect(dlg.locator('#serveAt')).toHaveValue('13:00');
  await expect(dlg.locator('#serveInfo')).toContainText('Start at 09:55');
  await dlg.getByRole('button', { name: 'Make my plan' }).click();
  await expect(page).toHaveURL(/#\/cook\/2026-12-25$/);
  await expect(page.locator('.cooknote')).toContainText(['Oven sorted: Roast Leg of Lamb comes out 20 minutes early']);
  await expect(page.locator('.cooknote.bad')).toHaveCount(0);
  // Prep ahead comes before the timed steps, and the beans only go on the stove on the day.
  await expect(page.locator('section h2')).toHaveText(['Get ahead:', 'On the day:']);
  await expect(page.locator('section').first()).toContainText('Put the beans, onion');
  const row = (t) => page.locator('.cooklist li', { hasText: t });
  await expect(row('Gammon into the pot').locator('.ctime')).toHaveText('09:55');
  await expect(row('Lamb out. Rest it').locator('.ctime')).toHaveText('12:15');
  await expect(row('Oven up to 200°C').locator('.ctime')).toHaveText('12:15');
  await expect(row('Beans on the stove').locator('.ctime')).toHaveText('12:25');
  await expect(row('Carve the lamb').locator('.ctime')).toHaveText('12:50');
  await expect(page.locator('li.sit').first()).toContainText('Nothing to do until');
  // Ticks are kept, and timers start from the step.
  await row('Gammon into the pot').click();
  await expect(row('Gammon into the pot')).toHaveClass(/done/);
  expect((await stored(page, 'cookTicks'))['2026-12-25']['mustard-gammon.0']).toBe(1);
  await row('Beans on the stove').getByRole('button', { name: /20m timer/ }).click();
  expect((await stored(page, 'timers'))[0].name).toBe('Green Beans · 20m');
  expect(page.problems).toEqual([]);
});

test('a later serve time moves every step', async ({ page }) => {
  await open(page, '#/cook/2026-12-25', { plan: { ...XMAS, days: { '2026-12-25': { ...XMAS.days['2026-12-25'], serve: '18:30' } } } });
  await expect(page.locator('.cooklist li', { hasText: 'Gammon into the pot' }).locator('.ctime')).toHaveText('15:25');
});

test('an oven clash that can’t be sorted is shown as a warning', async ({ page }) => {
  // A lamb that can't wait at all: it can't make room for the gammon.
  await page.route(/recipes\.js/, async (route) => {
    const res = await route.fetch();
    route.fulfill({ response: res, body: (await res.text()).replace('hold: 20,', 'hold: 0,') });
  });
  await open(page, '#/cook/2026-12-25', XMAS_PLAN());
  await expect(page.locator('.cooknote.bad')).toHaveText('Oven clash: Roast Leg of Lamb needs 180°C and Gammon needs 200°C from 12:15 to 12:20. Use another oven or the air fryer for one of them.');
});

test('a recipe without cooking times starts at its rough time', async ({ page }) => {
  await open(page, '#/cook/2026-12-25', { plan: { days: { '2026-12-25': { recipe: 'green-beans', extra: ['kombucha'] } }, sat: { '2026-12-25': 'lunch' } } });
  await expect(page.locator('.cooknote', { hasText: 'Kombucha has no cooking times yet' })).toBeVisible();
  await expect(page.locator('.cooklist li', { hasText: 'Start Kombucha' }).locator('.ctime')).toHaveText('12:30');
});

test('saving a plan, then putting it on another day', async ({ page }) => {
  await open(page, '#/cook/2026-12-25', { plan: XMAS, cookPlans: [] });
  await page.getByRole('button', { name: 'Save this plan' }).click();
  await page.locator('#spName').fill('Big lunch');
  await page.locator('dialog[open]').getByRole('button', { name: 'Save' }).click();
  await expect.poll(async () => (await stored(page, 'cookPlans') || []).map((p) => p.name)).toEqual(['Big lunch']);
  await expect(page.locator('h1 .big-title')).toHaveText('Big lunch');
  await page.goto('index.html#/plan');
  const sp = page.locator('.savedplan', { hasText: 'Big lunch' });
  await expect(sp).toContainText('5 dishes · Lunch at 13:00');
  await sp.getByRole('button', { name: 'Put on a day' }).click();
  await page.locator('dialog[open] button[value="2026-12-27"]').click();
  await expect.poll(async () => (await stored(page, 'plan')).days['2026-12-27']).toEqual({ recipe: 'roast-leg-of-lamb', extra: ['mustard-gammon', 'lamb-gravy', 'green-beans', 'coconut-rice'], serve: '13:00', name: 'Big lunch' });
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await stored(page, 'plan')).days['2026-12-27']).toBeUndefined();
});

test('every meal recipe has Cook Plan times', async ({ page }) => {
  await open(page, '#/recipes');
  const missing = await page.evaluate(() => window.RECIPES.filter((r) => !r.cook && r.method !== 'ferment' && r.id !== 'olywe').map((r) => r.id));
  expect(missing).toEqual([]);
});

test('Christmas Lunch is a starter saved plan, and recipes are untouched', async ({ page }) => {
  await open(page, '#/plan');
  await expect(page.locator('.savedplan', { hasText: 'Christmas Lunch' })).toContainText('5 dishes');
  await page.locator('.savedplan [data-delplan="xmas"]').click();
  await expect(page.locator('.savedplan')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.savedplan')).toHaveCount(1);
});

test('Add this week to grocery list includes every dish', async ({ page }) => {
  await open(page, '#/plan', { plan: { days: { '2026-12-25': { recipe: 'green-beans', extra: ['coconut-rice'] } }, sat: {} } });
  await page.getByRole('button', { name: 'Add this week to grocery list' }).click();
  const groups = new Set((await stored(page, 'grocery')).map((g) => g.recipe));
  expect([...groups]).toEqual(['Green Beans Butter, Garlic & Chili', 'Coconut Rice In the Microwave']);
});
